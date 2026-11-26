import type { EngineAdapter } from '../engines/base';
import { logger } from '../utils/logger';

interface RequestOutcome {
  finalUrl?: string;
  bodyText: string;
}

export type HttpRequester = (url: string, signal?: AbortSignal) => Promise<RequestOutcome | null>;

function isDirectExternalHttpUrl(raw: string | null | undefined, adapter: EngineAdapter): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
  return !adapter.isOpaqueRedirectUrl(trimmed);
}

function defaultGmRequester(url: string, signal?: AbortSignal): Promise<RequestOutcome | null> {
  return new Promise((resolve) => {
    if (signal?.aborted || typeof GM_xmlhttpRequest !== 'function') {
      resolve(null);
      return;
    }

    let settled = false;
    let handle: { abort?: () => void } | void;

    const cleanup = (): void => {
      signal?.removeEventListener('abort', onAbort);
    };

    const finish = (outcome: RequestOutcome | null): void => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(outcome);
    };

    const onAbort = (): void => {
      handle?.abort?.();
      finish(null);
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    handle = GM_xmlhttpRequest({
      method: 'GET',
      url,
      timeout: 7000,
      onreadystatechange(res) {
        if (settled) return;
        if ((res.readyState ?? 0) >= 2 && res.finalUrl && res.finalUrl !== url) {
          finish({
            finalUrl: res.finalUrl,
            bodyText: '',
          });
          queueMicrotask(() => {
            handle?.abort?.();
          });
        }
      },
      onload(res) {
        finish({
          finalUrl: res.finalUrl,
          bodyText: res.responseText ?? '',
        });
      },
      onerror() {
        finish(null);
      },
      ontimeout() {
        finish(null);
      },
    });
  });
}

export function extractTargetFromRedirectHtml(html: string): string | null {
  if (!html) return null;

  const metaMatch = html.match(
    /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i
  );
  if (metaMatch?.[1]) {
    const candidate = metaMatch[1].replace(/&amp;/g, '&');
    if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
      return candidate;
    }
  }

  const jsReplaceMatch = html.match(
    /(?:window\.)?location\.replace\(\s*["'](https?:\/\/[^"']+)["']\s*\)/i
  );
  if (jsReplaceMatch?.[1]) {
    return jsReplaceMatch[1];
  }

  const baiduUrlMatch = html.match(/URL=['"](https?:\/\/[^"']+)['"]/i);
  if (baiduUrlMatch?.[1]) {
    return baiduUrlMatch[1];
  }

  return null;
}

interface QueuedTask {
  run: () => void;
  cancel: () => void;
}

export class RedirectResolver {
  private cache = new Map<string, string>();
  private failedUrls = new Set<string>();
  private inFlight = new Map<string, Promise<string | null>>();
  private queue: QueuedTask[] = [];
  private activeCount = 0;
  private observer: IntersectionObserver | null = null;
  private abortController = new AbortController();
  private onResolved?: () => void;
  private readonly maxConcurrency = 8;
  private readonly maxCacheSize = 500;
  private readonly requester: HttpRequester;

  constructor(requester: HttpRequester = defaultGmRequester) {
    this.requester = requester;
  }

  public resolveBatch(
    adapter: EngineAdapter,
    items: HTMLElement[],
    enabled: boolean,
    onResolved?: () => void
  ): void {
    if (!enabled) {
      this.disconnect();
      return;
    }

    this.onResolved = onResolved;
    const linksToResolve: HTMLAnchorElement[] = [];

    for (const item of items) {
      const cardMu = item.getAttribute('mu');
      const primaryLink = isDirectExternalHttpUrl(cardMu, adapter)
        ? adapter.getPrimaryLink(item)
        : null;

      if (primaryLink && cardMu && isDirectExternalHttpUrl(cardMu, adapter)) {
        const primaryHref = primaryLink.href || primaryLink.getAttribute('href') || '';
        if (
          primaryLink.dataset.rewebRedirectResolved !== '1' &&
          adapter.isOpaqueRedirectUrl(primaryHref)
        ) {
          this.applyResolvedUrl(primaryLink, cardMu.trim());
        }
      }

      const anchors = item.querySelectorAll<HTMLAnchorElement>('a[href]');
      for (const anchor of anchors) {
        if (anchor.dataset.rewebRedirectResolved === '1') continue;
        const href = anchor.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;

        const landUrl = anchor.getAttribute('data-landurl');
        if (isDirectExternalHttpUrl(landUrl, adapter)) {
          this.applyResolvedUrl(anchor, landUrl.trim());
          continue;
        }

        const absUrl = anchor.href || href;
        const syncTarget = adapter.decodeSyncRedirect(absUrl);
        if (syncTarget) {
          this.applyResolvedUrl(anchor, syncTarget);
          continue;
        }

        if (adapter.isOpaqueRedirectUrl(absUrl)) {
          if (this.failedUrls.has(absUrl)) continue;
          const cached = this.cache.get(absUrl);
          if (cached) {
            this.applyResolvedUrl(anchor, cached);
          } else {
            linksToResolve.push(anchor);
          }
        }
      }
    }

    if (linksToResolve.length === 0) return;

    if (typeof IntersectionObserver === 'function') {
      this.ensureObserver(adapter);
      for (const link of linksToResolve) {
        this.observer?.observe(link);
      }
    } else {
      void this.resolveAll(adapter, linksToResolve);
    }
  }

  public async resolveAll(
    adapter: EngineAdapter,
    anchors: HTMLAnchorElement[]
  ): Promise<Array<string | null>> {
    return Promise.all(anchors.map((anchor) => this.resolveOpaqueAnchor(adapter, anchor)));
  }

  private ensureObserver(adapter: EngineAdapter): void {
    if (this.observer) return;
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const anchor = entry.target as HTMLAnchorElement;
          this.observer?.unobserve(anchor);
          void this.resolveOpaqueAnchor(adapter, anchor);
        }
      },
      { rootMargin: '300px' }
    );
  }

  public async resolveOpaqueAnchor(
    adapter: EngineAdapter,
    anchor: HTMLAnchorElement
  ): Promise<string | null> {
    if (anchor.dataset.rewebRedirectResolved === '1') {
      return anchor.href;
    }

    const originalUrl = anchor.href;
    if (!adapter.isOpaqueRedirectUrl(originalUrl)) return null;
    if (this.failedUrls.has(originalUrl)) return null;

    const cached = this.cache.get(originalUrl);
    if (cached) {
      this.applyResolvedUrl(anchor, cached);
      return cached;
    }

    const signal = this.abortController.signal;
    let pending = this.inFlight.get(originalUrl);
    if (!pending) {
      pending = this.enqueueTask(async () => {
        if (signal.aborted) return null;
        const outcome = await this.requester(originalUrl, signal);
        if (signal.aborted || !outcome) return null;

        let target: string | null = null;
        if (
          outcome.finalUrl &&
          outcome.finalUrl !== originalUrl &&
          !adapter.isOpaqueRedirectUrl(outcome.finalUrl)
        ) {
          target = outcome.finalUrl;
        } else {
          target = extractTargetFromRedirectHtml(outcome.bodyText);
        }

        if (target && (target.startsWith('http://') || target.startsWith('https://'))) {
          this.setCache(originalUrl, target);
          return target;
        }
        return null;
      });
      this.inFlight.set(originalUrl, pending);
      pending.finally(() => {
        this.inFlight.delete(originalUrl);
      });
    }

    const resolved = await new Promise<string | null>((resolve) => {
      if (signal.aborted) {
        resolve(null);
        return;
      }
      const onAbort = (): void => resolve(null);
      signal.addEventListener('abort', onAbort, { once: true });
      pending!.then(
        (val) => {
          signal.removeEventListener('abort', onAbort);
          resolve(val);
        },
        () => {
          signal.removeEventListener('abort', onAbort);
          resolve(null);
        }
      );
    });
    if (signal.aborted) return null;

    if (resolved) {
      this.applyResolvedUrl(anchor, resolved);
      this.onResolved?.();
      logger.debug('RedirectResolver', `Resolved ${originalUrl} -> ${resolved}`);
    } else {
      this.failedUrls.add(originalUrl);
    }
    return resolved;
  }

  private applyResolvedUrl(anchor: HTMLAnchorElement, targetUrl: string): void {
    anchor.href = targetUrl;
    anchor.removeAttribute('onmousedown');
    anchor.removeAttribute('ping');
    anchor.removeAttribute('data-landurl');
    anchor.dataset.rewebRedirectResolved = '1';
  }

  private setCache(key: string, value: string): void {
    if (this.cache.size >= this.maxCacheSize) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, value);
  }

  private enqueueTask(task: () => Promise<string | null>): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const run = (): void => {
        this.activeCount++;
        task()
          .then(resolve, reject)
          .finally(() => {
            this.activeCount--;
            const next = this.queue.shift();
            if (next) next.run();
          });
      };

      if (this.activeCount < this.maxConcurrency) {
        run();
      } else {
        this.queue.push({
          run,
          cancel: () => resolve(null),
        });
      }
    });
  }

  public disconnect(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.abortController.abort();
    this.abortController = new AbortController();
    const queued = this.queue.splice(0, this.queue.length);
    for (const item of queued) {
      item.cancel();
    }
    this.inFlight.clear();
    this.failedUrls.clear();
    this.onResolved = undefined;
  }
}
