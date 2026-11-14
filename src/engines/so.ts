import type { EngineConfig, GlobalConfig } from '../types/config';
import {
  type EngineAdapter,
  type ResultItemRole,
  findFirstExternalLink,
  hasStandaloneAdBadge,
  safeUrl,
} from './base';

export class SoAdapter implements EngineAdapter {
  public readonly id = 'so' as const;
  public readonly displayName = '360搜索';

  public isSearchPage(url: URL): boolean {
    return url.hostname === 'www.so.com' && url.pathname === '/s' && url.searchParams.has('q');
  }

  public getLayoutRoot(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#container') ?? doc.querySelector<HTMLElement>('#main');
  }

  public getResultsContainer(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('ul.result');
  }

  public getResultItems(container: HTMLElement): HTMLElement[] {
    return Array.from(container.children).filter((child): child is HTMLElement => {
      if (!(child instanceof HTMLElement)) return false;
      if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') return false;
      return Boolean(child.textContent?.trim() || child.querySelector('img'));
    });
  }

  public classifyItem(el: HTMLElement): ResultItemRole {
    if (el.matches('#page, .page')) return 'pagination';
    if (
      el.matches('#e_idea_pp, .e_idea_list, li[data-ad], #m-spread-left') ||
      hasStandaloneAdBadge(el, ['广告', '商业推广'])
    ) {
      return 'ad';
    }
    if (
      el.matches('.res-mediav-ai, [data-ai], #so-ai-answer, [data-tpl*="ai"]') ||
      el.querySelector('[data-ai], #so-ai-answer') !== null ||
      /^(360AI|AI回答|智能回答)/.test((el.querySelector('h2, h3')?.textContent ?? '').trim())
    ) {
      return 'ai';
    }
    if (el.matches('#rs, .rs-wrap')) return 'prediction';
    if (el.matches('li.res-list')) return 'organic';
    return 'widget';
  }

  public getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null {
    return findFirstExternalLink(el);
  }

  public getSidebarSelectors(): string[] {
    return ['#side'];
  }

  public getAdSelectors(): string[] {
    return ['#e_idea_pp', '.e_idea_list', 'li[data-ad]', '#m-spread-left', '#right_ad', '.ad-wrap'];
  }

  public getPredictionSelectors(): string[] {
    return ['.ac_wrap', '#rs', '.rs-wrap'];
  }

  public getNextPageUrl(doc: Document): string | null {
    const next = doc.querySelector<HTMLAnchorElement>('#snext');
    return next?.href || null;
  }

  public extractNextPageItems(nextDoc: Document): HTMLElement[] {
    const list = this.getResultsContainer(nextDoc);
    if (!list) return [];
    return this.getResultItems(list).filter((item) => {
      const role = this.classifyItem(item);
      return role === 'organic' || role === 'widget';
    });
  }

  public decodeSyncRedirect(rawUrl: string): string | null {
    const parsed = safeUrl(rawUrl, 'https://www.so.com');
    if (!parsed) return null;
    if (parsed.hostname === 'www.so.com' && parsed.pathname === '/link') {
      const target = parsed.searchParams.get('url');
      if (target && (target.startsWith('http://') || target.startsWith('https://'))) {
        return target;
      }
    }
    return null;
  }

  public isOpaqueRedirectUrl(rawUrl: string): boolean {
    const parsed = safeUrl(rawUrl, 'https://www.so.com');
    if (!parsed) return false;
    return parsed.hostname === 'www.so.com' && parsed.pathname === '/link' && !parsed.searchParams.get('url');
  }

  public getEngineResetCss(engineCfg: EngineConfig, _globalCfg: GlobalConfig): string {
    if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') return '';
    return `
      #container {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        width: 100% !important;
        max-width: 100% !important;
        padding-left: 16px !important;
        padding-right: 16px !important;
        margin-inline: auto !important;
        box-sizing: border-box !important;
      }
      #main {
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        padding-left: 0 !important;
        margin-left: 0 !important;
        float: none !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
      }
      ul.result {
        width: 100% !important;
      }
      #side {
        float: none !important;
        margin-left: 0 !important;
        flex: 0 0 340px !important;
      }
      #page {
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
        padding-left: 0 !important;
      }
    `;
  }
}
