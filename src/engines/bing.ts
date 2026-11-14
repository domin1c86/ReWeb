import type { EngineConfig, GlobalConfig } from '../types/config';
import {
  type EngineAdapter,
  type ResultItemRole,
  decodeBase64UrlUtf8,
  findFirstExternalLink,
  hasStandaloneAdBadge,
  safeUrl,
} from './base';

export class BingAdapter implements EngineAdapter {
  public readonly id = 'bing' as const;
  public readonly displayName = '微软必应';

  public isSearchPage(url: URL): boolean {
    if (!/(^|\.)bing\.com$/i.test(url.hostname)) return false;
    return url.pathname === '/search' && url.searchParams.has('q');
  }

  public getLayoutRoot(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#b_content');
  }

  public getResultsContainer(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#b_results');
  }

  public getResultItems(container: HTMLElement): HTMLElement[] {
    return Array.from(container.children).filter((child): child is HTMLElement => {
      if (!(child instanceof HTMLElement)) return false;
      if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') return false;
      return Boolean(child.textContent?.trim() || child.querySelector('img'));
    });
  }

  public classifyItem(el: HTMLElement): ResultItemRole {
    if (el.matches('li.b_pag, .b_pag')) return 'pagination';
    if (
      el.matches('li.b_ad, li.b_adTop, li.b_adBottom, .b_ad') ||
      hasStandaloneAdBadge(el, ['广告', 'Ad', 'Sponsored'])
    ) {
      return 'ad';
    }
    if (
      el.matches('#b_copilot_search, .b_copilot, [data-bm*="copilot"], li.b_ans.b_mop') ||
      el.querySelector('#b_copilot_search, .b_copilot, .cdx_ans, [aria-label*="Copilot"]') !== null
    ) {
      return 'ai';
    }
    if (el.matches('li.b_rrsr, .b_rs')) return 'prediction';
    if (el.matches('li.b_algo')) return 'organic';
    if (el.matches('li.b_ans')) return 'widget';
    return 'ignore';
  }

  public getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null {
    return findFirstExternalLink(el, /(^|\.)bing\.com$/i);
  }

  public getSidebarSelectors(): string[] {
    return ['#b_context'];
  }

  public getAdSelectors(): string[] {
    return ['li.b_ad', 'li.b_adTop', 'li.b_adBottom', '.b_ad', '.b_adLastChild'];
  }

  public getPredictionSelectors(): string[] {
    return ['#sa_ul', '.sa_as', 'li.b_rrsr', '.b_rs'];
  }

  public getNextPageUrl(doc: Document): string | null {
    const next = doc.querySelector<HTMLAnchorElement>('a.sb_pagN');
    return next?.href || null;
  }

  public extractNextPageItems(nextDoc: Document): HTMLElement[] {
    const results = this.getResultsContainer(nextDoc);
    if (!results) return [];
    return this.getResultItems(results).filter((item) => {
      const role = this.classifyItem(item);
      return role === 'organic' || role === 'widget';
    });
  }

  public decodeSyncRedirect(rawUrl: string): string | null {
    const parsed = safeUrl(rawUrl, 'https://www.bing.com');
    if (!parsed) return null;
    if (!/(^|\.)bing\.com$/i.test(parsed.hostname)) return null;
    if (!parsed.pathname.startsWith('/ck/a')) return null;

    const uParam = parsed.searchParams.get('u');
    if (!uParam) return null;
    const encoded = uParam.startsWith('a1') ? uParam.slice(2) : uParam;
    const decoded = decodeBase64UrlUtf8(encoded);
    if (decoded && (decoded.startsWith('http://') || decoded.startsWith('https://'))) {
      return decoded;
    }
    return null;
  }

  public isOpaqueRedirectUrl(rawUrl: string): boolean {
    const parsed = safeUrl(rawUrl, 'https://www.bing.com');
    if (!parsed) return false;
    return /(^|\.)bing\.com$/i.test(parsed.hostname) && parsed.pathname.startsWith('/ck/a');
  }

  public getEngineResetCss(engineCfg: EngineConfig, _globalCfg: GlobalConfig): string {
    if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') return '';
    return `
      #b_content {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        padding-left: 16px !important;
        padding-right: 16px !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      #b_content > main {
        flex: 1 1 auto !important;
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        min-width: 0 !important;
      }
      #b_results {
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
      }
      #b_results > li.b_pag {
        grid-column: 1 / -1 !important;
      }
      #b_context {
        margin-left: 0 !important;
        flex: 0 0 340px !important;
      }
    `;
  }
}
