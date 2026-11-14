import type { EngineAdapter } from '../engines/base';
import { logger } from '../utils/logger';

export type HtmlFetcher = (url: string) => Promise<string | null>;

const UNSAFE_TAGS = new Set(['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'BASE', 'META']);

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
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === 'href' || name === 'src' || name === 'action') && val.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  }

  const base = parsed.createElement('base');
  base.href = baseUrl;
  parsed.head?.prepend(base);

  return parsed;
}

async function defaultHtmlFetcher(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { credentials: 'include' });
    if (res.ok) {
      return await res.text();
    }
  } catch {
    // Fallback to GM_xmlhttpRequest if fetch fails
  }

  if (typeof GM_xmlhttpRequest === 'function') {
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        timeout: 10000,
        onload: (r) => resolve(r.status >= 200 && r.status < 400 ? r.responseText : null),
        onerror: () => resolve(null),
        ontimeout: () => resolve(null),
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
  private visitedUrls = new Set<string>();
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
    if (!enabled || !container) {
      this.teardown();
      return;
    }

    if (!this.nextUrl) {
      this.nextUrl = adapter.getNextPageUrl(doc);
    }

    if (!this.nextUrl) {
      this.state = 'done';
      this.teardown();
      return;
    }

    this.ensureSentinel(doc, container, adapter, onItemsAppended);
  }

  public reset(): void {
    this.teardown();
    this.state = 'idle';
    this.pageNumber = 1;
    this.nextUrl = null;
    this.visitedUrls.clear();
  }

  private ensureSentinel(
    doc: Document,
    container: HTMLElement,
    adapter: EngineAdapter,
    onItemsAppended: () => void
  ): void {
    if (!this.sentinel || !this.sentinel.isConnected) {
      this.sentinel = doc.createElement('div');
      this.sentinel.className = 'reweb-autopager-sentinel';
      this.sentinel.style.gridColumn = '1 / -1';
      this.sentinel.style.height = '1px';
      container.after(this.sentinel);
    }

    if (!this.observer && typeof IntersectionObserver === 'function') {
      this.observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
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
    if (!url || this.visitedUrls.has(url)) {
      this.state = 'done';
      return 0;
    }

    this.state = 'loading';
    this.visitedUrls.add(url);
    logger.debug('AutoPager', `Loading page ${this.pageNumber + 1}: ${url}`);

    const html = await this.fetcher(url);
    if (!html) {
      this.state = 'error';
      return 0;
    }

    const sanitizedDoc = sanitizeDocumentFragment(html, url);
    const nextItems = adapter.extractNextPageItems(sanitizedDoc);
    this.nextUrl = adapter.getNextPageUrl(sanitizedDoc);

    if (nextItems.length === 0) {
      this.state = 'done';
      return 0;
    }

    this.pageNumber += 1;
    const divider = doc.createElement('div');
    divider.className = 'reweb-page-divider';
    divider.textContent = `第 ${this.pageNumber} 页`;
    container.appendChild(divider);

    const frag = doc.createDocumentFragment();
    for (const item of nextItems) {
      const imported = doc.importNode(item, true);
      frag.appendChild(imported);
    }
    container.appendChild(frag);

    this.state = this.nextUrl ? 'idle' : 'done';
    onItemsAppended();
    return nextItems.length;
  }

  public teardown(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.sentinel?.remove();
    this.sentinel = null;
  }
}
