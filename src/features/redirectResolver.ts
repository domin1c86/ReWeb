import type { EngineAdapter } from '../engines/base';
import { logger } from '../utils/logger';

interface RequestOutcome {
  finalUrl?: string;
  bodyText: string;
}

export type HttpRequester = (url: string) => Promise<RequestOutcome | null>;

function defaultGmRequester(url: string): Promise<RequestOutcome | null> {
  return new Promise((resolve) => {
    if (typeof GM_xmlhttpRequest !== 'function') {
      resolve(null);
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url,
      timeout: 7000,
      onload(res) {
        resolve({
          finalUrl: res.finalUrl,
          bodyText: res.responseText ?? '',
        });
      },
      onerror() {
        resolve(null);
      },
      ontimeout() {
        resolve(null);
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

export class RedirectResolver {
  private cache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string | null>>();
  private queue: Array<() => void> = [];
  private activeCount = 0;
  private observer: IntersectionObserver | null = null;
  private readonly maxConcurrency = 4;
  private readonly maxCacheSize = 500;
  private readonly requester: HttpRequester;

  constructor(requester: HttpRequester = defaultGmRequester) {
    this.requester = requester;
  }

  public resolveBatch(adapter: EngineAdapter, items: HTMLElement[], enabled: boolean): void {
    if (!enabled) return;

    const linksToResolve: HTMLAnchorElement[] = [];
    for (const item of items) {
      const anchors = item.querySelectorAll<HTMLAnchorElement>('a[href]');
      for (const anchor of anchors) {
        if (anchor.dataset.rewebRedirectResolved === '1') continue;
        const href = anchor.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;

        const absUrl = anchor.href || href;
        const syncTarget = adapter.decodeSyncRedirect(absUrl);
        if (syncTarget) {
          this.applyResolvedUrl(anchor, syncTarget);
          continue;
        }

        if (adapter.isOpaqueRedirectUrl(absUrl)) {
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
      for (const link of linksToResolve) {
        void this.resolveOpaqueAnchor(adapter, link);
      }
    }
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

    const cached = this.cache.get(originalUrl);
    if (cached) {
      this.applyResolvedUrl(anchor, cached);
      return cached;
    }

    let pending = this.inFlight.get(originalUrl);
    if (!pending) {
      pending = this.enqueueTask(async () => {
        const outcome = await this.requester(originalUrl);
        if (!outcome) return null;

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

    const resolved = await pending;
    if (resolved) {
      this.applyResolvedUrl(anchor, resolved);
      logger.debug('RedirectResolver', `Resolved ${originalUrl} -> ${resolved}`);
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

  private enqueueTask<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const run = (): void => {
        this.activeCount++;
        task()
          .then(resolve, reject)
          .finally(() => {
            this.activeCount--;
            const next = this.queue.shift();
            if (next) next();
          });
      };

      if (this.activeCount < this.maxConcurrency) {
        run();
      } else {
        this.queue.push(run);
      }
    });
  }

  public disconnect(): void {
    this.observer?.disconnect();
    this.observer = null;
  }
}
