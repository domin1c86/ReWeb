import type { EngineConfig, GlobalConfig } from '../types/config';
import {
  type EngineAdapter,
  type ResultItemRole,
  collectResultChildren,
  findFirstExternalLink,
  hasStandaloneAdBadge,
  safeUrl,
} from './base';

export class BaiduAdapter implements EngineAdapter {
  public readonly id = 'baidu' as const;
  public readonly displayName = '百度';

  public isSearchPage(url: URL): boolean {
    if (url.hostname !== 'www.baidu.com') return false;
    if (url.pathname !== '/s' && url.pathname !== '/baidu') return false;
    return url.searchParams.has('wd') || url.searchParams.has('word');
  }

  public getLayoutRoot(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#container') ?? doc.querySelector<HTMLElement>('#wrapper_wrapper');
  }

  public getResultsContainer(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#content_left');
  }

  public getResultItems(container: HTMLElement): HTMLElement[] {
    return collectResultChildren(container);
  }

  public classifyItem(el: HTMLElement): ResultItemRole {
    if (el.matches('#page, .page_2022, .hit_top_new')) return 'pagination';
    if (
      el.matches('[data-tuiguang], .ec-tuiguang, .ec_wise_ad, [data-cmatchid]') ||
      el.querySelector('.ec-tuiguang, [data-tuiguang]') !== null ||
      hasStandaloneAdBadge(el, ['广告', '商业推广'])
    ) {
      return 'ad';
    }

    const tpl = el.getAttribute('tpl') ?? '';
    if (
      tpl.includes('ai') ||
      tpl === 'wenda_generate' ||
      el.matches('[data-module="ai"], .ai-answer-container') ||
      el.querySelector('[data-module="ai"], .ai-answer-header') !== null ||
      /^(AI 回答|AI智能回答|智能回答|文心一言)/.test(
        (el.querySelector('h2, h3, .c-title')?.textContent ?? '').trim()
      )
    ) {
      return 'ai';
    }

    if (el.matches('#rs, #rs_new, [tpl="recommend_list"], .cr-offset')) {
      return 'prediction';
    }
    if (el.matches('.result, .c-container') && !el.matches('.result-op')) {
      return 'organic';
    }
    if (el.matches('.result-op, .c-container')) {
      return 'widget';
    }
    return 'ignore';
  }

  public getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null {
    return findFirstExternalLink(el);
  }

  public getSidebarSelectors(): string[] {
    return ['#content_right'];
  }

  public getAdSelectors(): string[] {
    return [
      '[data-tuiguang]',
      '.ec-tuiguang',
      '.ec_wise_ad',
      '[data-cmatchid]',
      '#content_right [data-tuiguang]',
    ];
  }

  public getPredictionSelectors(): string[] {
    return ['.bdsug', '#rs', '#rs_new', '[tpl="recommend_list"]', '.cr-offset'];
  }

  public getNextPageUrl(doc: Document): string | null {
    const links = Array.from(doc.querySelectorAll<HTMLAnchorElement>('#page a[href], .page_2022 a[href]'));
    const next = links.find((a) => /下一页/.test(a.textContent ?? ''));
    return next?.href || null;
  }

  public extractNextPageItems(nextDoc: Document): HTMLElement[] {
    const left = this.getResultsContainer(nextDoc);
    if (!left) return [];
    return this.getResultItems(left).filter((item) => {
      const role = this.classifyItem(item);
      return role === 'organic' || role === 'widget';
    });
  }

  public decodeSyncRedirect(_rawUrl: string): string | null {
    return null;
  }

  public isOpaqueRedirectUrl(rawUrl: string): boolean {
    const parsed = safeUrl(rawUrl, 'https://www.baidu.com');
    if (!parsed) return false;
    return parsed.hostname === 'www.baidu.com' && parsed.pathname === '/link' && parsed.searchParams.has('url');
  }

  public getEngineResetCss(engineCfg: EngineConfig, globalCfg: GlobalConfig): string {
    const parts: string[] = [];

    if (engineCfg.liteStyle) {
      parts.push(`
        #foot,
        #help,
        .c-feedback,
        .head_nums_cont_outer,
        .hint_common_restop,
        .s-top-right-text,
        #s_tab .s-tab-more,
        .to-top-wrap {
          display: none !important;
        }
        #head {
          box-shadow: 0 1px 0 rgba(0, 0, 0, 0.06) !important;
        }
      `);
    }

    if (engineCfg.layoutEnabled && engineCfg.layoutMode !== 'original') {
      parts.push(`
        body:has(#container.sam_newgrid) {
          max-width: 100% !important;
        }
        #container,
        #container.sam_newgrid {
          display: flex !important;
          justify-content: center !important;
          align-items: flex-start !important;
          gap: 24px !important;
          width: 100% !important;
          max-width: 100% !important;
          margin-inline: auto !important;
          padding-inline: 16px !important;
          box-sizing: border-box !important;
        }
        ${!globalCfg.showRightSidebar && engineCfg.layoutMode !== 'single' ? `
          #container.sam_newgrid {
            display: block !important;
          }
          #container.sam_newgrid > #content_left {
            margin-inline: auto !important;
          }
        ` : ''}
        #content_left {
          width: 100% !important;
          max-width: var(--reweb-max-width, 1320px) !important;
          padding-left: 0 !important;
          margin-left: 0 !important;
          float: none !important;
          flex: 1 1 auto !important;
          min-width: 0 !important;
        }
        #content_left .c-container,
        #content_left .result,
        #content_left .result-op {
          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        #content_right {
          float: none !important;
          margin-left: 0 !important;
          flex: 0 0 340px !important;
        }
        #page {
          width: 100% !important;
          max-width: var(--reweb-max-width, 1320px) !important;
          margin-inline: auto !important;
          padding-left: 0 !important;
          display: flex !important;
          justify-content: center !important;
        }
      `);
    }

    return parts.join('\n');
  }
}
