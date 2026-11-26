import type { EngineConfig, GlobalConfig } from '../types/config';
import {
  type EngineAdapter,
  type ResultItemRole,
  collectResultChildren,
  findFirstExternalLink,
  hasStandaloneAdBadge,
  safeUrl,
} from './base';

export class SogouAdapter implements EngineAdapter {
  public readonly id = 'sogou' as const;
  public readonly displayName = '搜狗 (含搜狐)';

  public isSearchPage(url: URL): boolean {
    if (url.hostname !== 'www.sogou.com') return false;
    if (
      url.pathname !== '/web' &&
      url.pathname !== '/sogou' &&
      url.pathname !== '/tx' &&
      url.pathname !== '/sohu' &&
      url.pathname !== '/sie'
    ) {
      return false;
    }
    return url.searchParams.has('query');
  }

  public getLayoutRoot(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#main') ?? doc.querySelector<HTMLElement>('#wrapper');
  }

  public getResultsContainer(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('.results');
  }

  public getAdditionalResultsContainers(doc: Document, first: HTMLElement): HTMLElement[] {
    return Array.from(doc.querySelectorAll<HTMLElement>('#main > .js-page-results > .results'))
      .filter((container) => container !== first);
  }

  public getResultItems(container: HTMLElement): HTMLElement[] {
    return collectResultChildren(container);
  }

  public classifyItem(el: HTMLElement): ResultItemRole {
    if (el.matches('#pagebar_container, .p')) return 'pagination';
    if (
      el.matches('.sponsored, #sogou_vr_ad, .biz_sponsor, .ec_ad_results, [id*="ad_result"]') ||
      hasStandaloneAdBadge(el, ['广告', '商业推广'])
    ) {
      return 'ad';
    }
    if (
      el.matches('[id*="sogou_vr_ai"], [data-type="ai"], .ai-summary-card') ||
      el.querySelector('.ai-tag, [data-type="ai"]') !== null ||
      /^(AI回答|智能回答|腾讯元宝)/.test((el.querySelector('h2, h3')?.textContent ?? '').trim())
    ) {
      return 'ai';
    }
    if (el.matches('#hint_container, #sogou_vr_hint, #rse')) return 'prediction';
    if (el.matches('.vrwrap, .rb')) return 'organic';
    return 'widget';
  }

  public getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null {
    return findFirstExternalLink(el);
  }

  public getSidebarSelectors(): string[] {
    return ['#right'];
  }

  public getAdSelectors(): string[] {
    return ['.sponsored', '#sogou_vr_ad', '.biz_sponsor', '.ec_ad_results', '[id*="ad_result"]'];
  }

  public getPredictionSelectors(): string[] {
    return ['.suglist', '#hint_container', '#sogou_vr_hint', '#rse'];
  }

  public getNextPageUrl(doc: Document): string | null {
    const next = doc.querySelector<HTMLAnchorElement>('#sogou_next');
    return next?.href || null;
  }

  public extractNextPageItems(nextDoc: Document): HTMLElement[] {
    const results = this.getResultsContainer(nextDoc);
    if (!results) return [];
    const groups = [results, ...this.getAdditionalResultsContainers(nextDoc, results)];
    return groups.flatMap((group) => this.getResultItems(group)).filter((item) => {
      const role = this.classifyItem(item);
      return role === 'organic' || role === 'widget';
    });
  }

  public decodeSyncRedirect(_rawUrl: string): string | null {
    return null;
  }

  public isOpaqueRedirectUrl(rawUrl: string): boolean {
    const parsed = safeUrl(rawUrl, 'https://www.sogou.com');
    if (!parsed) return false;
    return parsed.hostname === 'www.sogou.com' && parsed.pathname === '/link' && parsed.searchParams.has('url');
  }

  public getEngineResetCss(engineCfg: EngineConfig, _globalCfg: GlobalConfig): string {
    if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') return '';
    return `
      #wrapper {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        width: 100% !important;
        padding-inline: 16px !important;
        box-sizing: border-box !important;
      }
      #main {
        display: block !important;
        float: none !important;
        flex: 0 1 var(--reweb-max-width, 1320px) !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        min-width: 0 !important;
        margin-inline: 0 !important;
      }
      #main > .js-page-results, #main .results {
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        float: none !important;
      }
      #right {
        margin-inline: 0 !important;
        flex: 0 1 340px !important;
      }
      #pagebar_container {
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
        padding-left: 0 !important;
      }
    `;
  }
}
