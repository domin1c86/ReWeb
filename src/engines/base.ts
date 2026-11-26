import type { EngineConfig, EngineId, GlobalConfig } from '../types/config';

export type ResultItemRole =
  | 'ai'
  | 'ad'
  | 'prediction'
  | 'organic'
  | 'widget'
  | 'pagination'
  | 'ignore';

export interface EngineAdapter {
  readonly id: EngineId;
  readonly displayName: string;
  isSearchPage(url: URL): boolean;
  getLayoutRoot(doc: Document): HTMLElement | null;
  getResultsContainer(doc: Document): HTMLElement | null;
  getAdditionalResultsContainers?(doc: Document, first: HTMLElement): HTMLElement[];
  getResultItems(container: HTMLElement): HTMLElement[];
  /** Search elements outside container (e.g. above #rso) that represent AI answers */
  findExternalAiElements?(doc: Document, container: HTMLElement): HTMLElement[];
  classifyItem(el: HTMLElement): ResultItemRole;
  getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null;
  getSidebarSelectors(): string[];
  getAdSelectors(): string[];
  getPredictionSelectors(): string[];
  getNextPageUrl(doc: Document): string | null;
  getLoadMoreButton?(doc: Document): HTMLElement | null;
  getNextPageBody?(doc: Document): URLSearchParams | undefined;
  extractNextPageItems(nextDoc: Document): HTMLElement[];
  decodeSyncRedirect(rawUrl: string): string | null;
  isOpaqueRedirectUrl(rawUrl: string): boolean;
  getEngineResetCss(engineCfg: EngineConfig, globalCfg: GlobalConfig): string;
}

export function decodeBase64UrlUtf8(encoded: string): string | null {
  try {
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    if (pad > 0) {
      base64 += '='.repeat(4 - pad);
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return null;
  }
}

export function safeUrl(raw: string, base = 'https://example.com'): URL | null {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
}

export function hasStandaloneAdBadge(el: HTMLElement, labels: string[]): boolean {
  const candidates = el.querySelectorAll('span, div, a, em, b, strong');
  for (const node of candidates) {
    if (node.children.length > 0) continue;
    const text = (node.textContent ?? '').trim();
    if (!text || text.length > 16) continue;
    for (const label of labels) {
      if (text === label || text.toLowerCase() === label.toLowerCase()) {
        return true;
      }
    }
  }
  return false;
}

export function isRewebInternalElement(el: Element): boolean {
  return (
    el.classList.contains('reweb-page-divider') ||
    el.classList.contains('reweb-autopager-sentinel') ||
    el.id === 'reweb-settings-host' ||
    el.id === 'reweb-trigger-host'
  );
}

export function collectResultChildren(container: HTMLElement): HTMLElement[] {
  return Array.from(container.children).filter((child): child is HTMLElement => {
    if (!(child instanceof HTMLElement)) return false;
    if (
      child.tagName === 'SCRIPT' ||
      child.tagName === 'STYLE' ||
      child.tagName === 'NOSCRIPT' ||
      child.tagName === 'TEMPLATE'
    ) {
      return false;
    }
    if (isRewebInternalElement(child)) return false;
    return Boolean(child.textContent?.trim() || child.querySelector('img'));
  });
}

function isDirectHttpUrl(raw: string | null | undefined, adapter: EngineAdapter): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
  if (!safeUrl(trimmed)) return false;
  return !adapter.isOpaqueRedirectUrl(trimmed);
}

export function resolveEffectiveTargetUrl(adapter: EngineAdapter, el: HTMLElement): string {
  const muAttr = el.getAttribute('mu');
  if (isDirectHttpUrl(muAttr, adapter)) {
    return muAttr.trim();
  }

  const link = adapter.getPrimaryLink(el);
  if (!link) return '';

  const landUrl = link.getAttribute('data-landurl');
  if (isDirectHttpUrl(landUrl, adapter)) {
    return landUrl.trim();
  }

  const rawHref = link.href;
  const decoded = adapter.decodeSyncRedirect(rawHref);
  if (decoded) {
    return decoded;
  }

  if (adapter.isOpaqueRedirectUrl(rawHref)) {
    return '';
  }

  return rawHref;
}

export function findFirstExternalLink(el: HTMLElement, ownHostPattern?: RegExp): HTMLAnchorElement | null {
  const headingLink = el.querySelector<HTMLAnchorElement>('h1 a[href], h2 a[href], h3 a[href], a[href] h3, a[href] h2');
  if (headingLink) {
    const anchor = headingLink.tagName === 'A' ? headingLink : headingLink.closest('a');
    if (anchor && anchor.href.startsWith('http')) return anchor;
  }
  const links = el.querySelectorAll<HTMLAnchorElement>('a[href^="http"]');
  for (const link of links) {
    if (!ownHostPattern || !ownHostPattern.test(link.hostname)) {
      return link;
    }
  }
  return links[0] ?? null;
}
