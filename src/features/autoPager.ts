import type { EngineAdapter } from '../engines/base';
import { logger } from '../utils/logger';

export type HtmlFetcher = (url: string, signal?: AbortSignal, body?: URLSearchParams) => Promise<string | null>;

const UNSAFE_TAGS = new Set([
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'NOSCRIPT',
  'BASE',
  'META',
  'TEMPLATE',
]);

const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);

function isUnsafeUri(value: string): boolean {
  const normalized = value.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html')
  );
}

export function sanitizeDocumentFragment(rawHtml: string, baseUrl: string): Document {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, 'text/html');

  const unsafeElements = parsed.querySelectorAll(Array.from(UNSAFE_TAGS).join(','));
  for (const el of unsafeElements) {
    el.remove();
  }

  const allElements = parsed.querySelectorAll('*');
  for (const el of allElements) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name);
        continue;
      }
      if (URL_ATTRS.has(name) && isUnsafeUri(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  }

  const base = parsed.createElement('base');
  base.href = baseUrl;
  parsed.head?.prepend(base);

  return parsed;
}

async function defaultHtmlFetcher(url: string, signal?: AbortSignal, body?: URLSearchParams): Promise<string | null> {
  if (signal?.aborted || new URL(url, location.href).origin !== location.origin) return null;

  const fetchSignal = signal
    ? AbortSignal.any([signal, AbortSignal.timeout(8_000)])
    : AbortSignal.timeout(8_000);

  try {
    const res = await fetch(url, { method: body ? 'POST' : 'GET', body, credentials: 'include', signal: fetchSignal });
    if (res.ok) {
      return await res.text();
    }
  } catch {
    if (signal?.aborted) return null;
    // Fallback to GM_xmlhttpRequest if fetch fails or times out
  }

  if (signal?.aborted) return null;

  if (typeof GM_xmlhttpRequest === 'function') {
    return new Promise((resolve) => {
      let settled = false;
      let handle: { abort?: () => void } | void;

      const cleanup = (): void => {
        signal?.removeEventListener('abort', onAbort);
      };

      const finish = (html: string | null): void => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(html);
      };

      const onAbort = (): void => {
        handle?.abort?.();
        finish(null);
      };

      signal?.addEventListener('abort', onAbort, { once: true });

      handle = GM_xmlhttpRequest({
        method: body ? 'POST' : 'GET',
        data: body?.toString(),
        headers: body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : undefined,
        url,
        timeout: 10000,
        onload: (r) => finish(r.status >= 200 && r.status < 400 ? r.responseText : null),
        onerror: () => finish(null),
        ontimeout: () => finish(null),
      });
    });
  }

  return null;
}

export class AutoPager {
  private observer: IntersectionObserver | null = null;
  private sentinel: HTMLElement | null = null;
  private state: 'idle' | 'loading' | 'done' | 'error' = 'idle';
  private pageNumber = 1;
  private nextUrl: string | null = null;
  private nextBody?: URLSearchParams;
  private container: HTMLElement | null = null;
  private nativeButton: HTMLElement | null = null;
  private observedContainer: HTMLElement | null = null;
  private visitedUrls = new Set<string>();
  private sessionId = 0;
  private abortController: AbortController | null = null;
  private readonly fetcher: HtmlFetcher;

  constructor(fetcher: HtmlFetcher = defaultHtmlFetcher) {
    this.fetcher = fetcher;
  }

  public sync(
    doc: Document,
    adapter: EngineAdapter,
    container: HTMLElement | null,
    enabled: boolean,
    onItemsAppended: () => void
  ): void {
    if (container && this.container !== container) {
      this.reset();
      this.container = container;
    }
    if (!enabled || !container || this.state === 'done') {
      this.teardown();
      return;
    }

    container = adapter.getAdditionalResultsContainers?.(doc, container).at(-1) ?? container;
    const button = adapter.getLoadMoreButton?.(doc);
    if (button) {
      if (button !== this.nativeButton && typeof IntersectionObserver === 'function') {
        this.teardown();
        this.nativeButton = button;
        this.observer = new IntersectionObserver((entries) => {
          if (this.nativeButton === button && button.isConnected && entries.some((entry) => entry.isIntersecting)) {
            button.click();
          }
        });
        this.observer.observe(button);
      }
      return;
    }
    if (this.nativeButton) this.teardown();
    if (!this.nextUrl) {
      this.nextUrl = adapter.getNextPageUrl(doc);
      this.nextBody = adapter.getNextPageBody?.(doc);
    }

    if (!this.nextUrl) {
      this.teardown();
      return;
    }

    if (this.observedContainer !== container) {
      this.teardown();
      this.observedContainer = container;
    }
    this.ensureSentinel(doc, container, adapter, onItemsAppended);
  }

  public reset(): void {
    this.teardown();
    this.state = 'idle';
    this.pageNumber = 1;
    this.nextUrl = null;
    this.nextBody = undefined;
    this.container = null;
    this.visitedUrls.clear();
  }

  private ensureSentinel(
    doc: Document,
    container: HTMLElement,
    adapter: EngineAdapter,
    onItemsAppended: () => void
  ): void {
    const isList = container.tagName === 'UL' || container.tagName === 'OL';
    if (!this.sentinel || !this.sentinel.isConnected) {
      this.sentinel = doc.createElement(isList ? 'li' : 'div');
      this.sentinel.className = 'reweb-autopager-sentinel';
      this.sentinel.setAttribute('aria-hidden', 'true');
      this.sentinel.style.cssText =
        'grid-column: 1 / -1; min-inline-size: 1px; min-block-size: 1px; height: 1px; pointer-events: none; list-style: none;';
      container.appendChild(this.sentinel);
    } else if (this.sentinel.parentElement !== container || container.lastElementChild !== this.sentinel) {
      container.appendChild(this.sentinel);
    }


    if (!this.observer && typeof IntersectionObserver === 'function') {
      this.observer = new IntersectionObserver(
        (entries) => {
          if (this.sentinel?.parentElement === container && entries.some((entry) => entry.isIntersecting)) {
            void this.loadNextPage(doc, adapter, container, onItemsAppended);
          }
        },
        { rootMargin: '420px' }
      );
      this.observer.observe(this.sentinel);
    }
  }

  public async loadNextPage(
    doc: Document,
    adapter: EngineAdapter,
    container: HTMLElement,
    onItemsAppended: () => void
  ): Promise<number> {
    if (this.state === 'loading' || this.state === 'done') return 0;
    const url = this.nextUrl ?? adapter.getNextPageUrl(doc);
    const body = this.nextUrl ? this.nextBody : adapter.getNextPageBody?.(doc);
    const key = JSON.stringify([url, body?.toString()]);
    if (!url || this.visitedUrls.has(key)) {
      this.state = 'done';
      return 0;
    }

    const currentSession = this.sessionId;
    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;

    this.state = 'loading';
    logger.debug('AutoPager', `Loading page ${this.pageNumber + 1}: ${url}`);

    const html = await this.fetcher(url, controller.signal, body);
    if (currentSession !== this.sessionId || controller.signal.aborted || !container.isConnected) {
      return 0;
    }

    if (!html) {
      this.state = 'error';
      return 0;
    }

    this.visitedUrls.add(key);
    const sanitizedDoc = sanitizeDocumentFragment(html, url);
    const nextItems = adapter.extractNextPageItems(sanitizedDoc);
    this.nextUrl = adapter.getNextPageUrl(sanitizedDoc);
    this.nextBody = adapter.getNextPageBody?.(sanitizedDoc);

    if (nextItems.length === 0) {
      this.state = 'done';
      return 0;
    }

    this.pageNumber += 1;
    const isList = container.tagName === 'UL' || container.tagName === 'OL';
    const divider = doc.createElement(isList ? 'li' : 'div');
    divider.className = 'reweb-page-divider';
    divider.textContent = `第 ${this.pageNumber} 页`;
    const pagination = adapter.getResultItems(container).find((item) => adapter.classifyItem(item) === 'pagination' && item.parentElement === container);
    const insertionPoint = pagination ?? this.sentinel;
    container.insertBefore(divider, insertionPoint);

    const frag = doc.createDocumentFragment();
    for (const item of nextItems) {
      const imported = doc.importNode(item, true);
      frag.appendChild(imported);
    }
    container.insertBefore(frag, insertionPoint);

    if (this.sentinel?.isConnected && this.sentinel.parentElement === container) {
      container.appendChild(this.sentinel);
    }

    this.state = this.nextUrl ? 'idle' : 'done';
    onItemsAppended();

    if (this.state === 'idle' && this.observer && this.sentinel?.isConnected) {
      this.observer.unobserve(this.sentinel);
      this.observer.observe(this.sentinel);
    }
    return nextItems.length;
  }

  public teardown(): void {
    this.sessionId++;
    this.nativeButton = null;
    this.observedContainer = null;
    this.abortController?.abort();
    this.abortController = null;
    if (this.state === 'loading') {
      this.state = 'idle';
    }
    this.observer?.disconnect();
    this.observer = null;
    this.sentinel?.remove();
    this.sentinel = null;
  }
}
