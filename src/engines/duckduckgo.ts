import type { EngineConfig, GlobalConfig } from '../types/config';
import {
  type EngineAdapter,
  type ResultItemRole,
  collectResultChildren,
  findFirstExternalLink,
  hasStandaloneAdBadge,
  safeUrl,
} from './base';

export class DuckDuckGoAdapter implements EngineAdapter {
  public readonly id = 'duckduckgo' as const;
  public readonly displayName = 'DuckDuckGo';

  public isSearchPage(url: URL): boolean {
    if (url.hostname !== 'duckduckgo.com' && url.hostname !== 'html.duckduckgo.com') return false;
    const iax = url.searchParams.get('iax');
    if (iax && iax !== 'web') return false;
    return url.searchParams.has('q');
  }

  public getLayoutRoot(doc: Document): HTMLElement | null {
    return (
      doc.querySelector<HTMLElement>('#links_wrapper') ??
      doc.querySelector<HTMLElement>('.results--main') ??
      doc.querySelector<HTMLElement>('#links')
    );
  }

  public getResultsContainer(doc: Document): HTMLElement | null {
    return (
      doc.querySelector<HTMLElement>('ol.react-results--main') ??
      doc.querySelector<HTMLElement>('#links.results') ??
      doc.querySelector<HTMLElement>('#links')
    );
  }

  public getResultItems(container: HTMLElement): HTMLElement[] {
    return collectResultChildren(container);
  }

  public findExternalAiElements(doc: Document, container: HTMLElement): HTMLElement[] {
    const selectors = [
      '[data-testid="duck-assist"]',
      '[data-area="duckassist"]',
      '.module--duckassist',
    ];
    const seen = new Set<HTMLElement>();
    const found: HTMLElement[] = [];
    for (const sel of selectors) {
      const el = doc.querySelector<HTMLElement>(sel);
      if (el && !container.contains(el) && !seen.has(el)) {
        seen.add(el);
        found.push(el);
      }
    }
    return found;
  }

  public classifyItem(el: HTMLElement): ResultItemRole {
    if (el.matches('#more-results, .result--more, .nav-link') || el.querySelector('#more-results')) {
      return 'pagination';
    }
    if (
      el.matches('[data-layout="ad"], [data-testid="ad"], .result--ad') ||
      el.querySelector('[data-testid="ad"], .badge--ad') !== null ||
      hasStandaloneAdBadge(el, ['Ad', '广告'])
    ) {
      return 'ad';
    }
    if (
      el.matches('[data-testid="duck-assist"], [data-area="duckassist"], .module--duckassist') ||
      el.querySelector('[data-testid="duck-assist"], [data-testid="duckassist-answer-content"], [data-area="duckassist"]') !== null
    ) {
      return 'ai';
    }
    if (
      el.matches('[data-layout="organic"], .result') ||
      el.querySelector('article[data-testid="result"]') !== null
    ) {
      return 'organic';
    }
    return 'widget';
  }

  public getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null {
    return findFirstExternalLink(el, /(^|\.)duckduckgo\.com$/i);
  }

  public getSidebarSelectors(): string[] {
    return ['[data-area="sidebar"]', '.results--sidebar', '.js-sidebar-modules'];
  }

  public getAdSelectors(): string[] {
    return ['[data-layout="ad"]', '[data-testid="ad"]', '.result--ad', '.badge--ad'];
  }

  public getPredictionSelectors(): string[] {
    // Unsupported on DuckDuckGo per capability matrix
    return [];
  }

  public getNextPageUrl(doc: Document): string | null {
    const form = this.getNextForm(doc);
    if (form) return new URL(form.getAttribute('action') || '', doc.baseURI).href;
    const link = doc.querySelector<HTMLAnchorElement>('.result--more__btn[href]:not([href^="#"])');
    return link && /^https?:$/.test(link.protocol) ? link.href : null;
  }

  private getNextForm(doc: Document): HTMLFormElement | null {
    const forms = doc.querySelectorAll<HTMLFormElement>('.nav-link form[method="post" i]:has(input[name="s"])');
    return Array.from(forms).find((form) => !form.querySelector('input[name="s"][value="0"], input[type="submit"][value*="previous" i]')) ?? null;
  }

  public getNextPageBody(doc: Document): URLSearchParams | undefined {
    const form = this.getNextForm(doc);
    if (!form) return undefined;
    const params = new URLSearchParams();
    new FormData(form).forEach((value, name) => {
      if (typeof value === 'string') params.append(name, value);
    });
    return params;
  }

  public getLoadMoreButton(doc: Document): HTMLElement | null {
    return doc.querySelector('button#more-results:not(:disabled), a#more-results[href^="#"], button[data-testid="more-results"]:not(:disabled)');
  }

  public extractNextPageItems(nextDoc: Document): HTMLElement[] {
    const container = this.getResultsContainer(nextDoc);
    if (!container) return [];
    return this.getResultItems(container).filter((item) => {
      const role = this.classifyItem(item);
      return role === 'organic' || role === 'widget';
    });
  }

  public decodeSyncRedirect(rawUrl: string): string | null {
    const parsed = safeUrl(rawUrl, 'https://duckduckgo.com');
    if (!parsed) return null;
    if (parsed.hostname.endsWith('duckduckgo.com') && parsed.pathname.startsWith('/l/')) {
      const target = parsed.searchParams.get('uddg');
      if (target && (target.startsWith('http://') || target.startsWith('https://'))) {
        return target;
      }
    }
    return null;
  }

  public isOpaqueRedirectUrl(_rawUrl: string): boolean {
    return false;
  }

  public getEngineResetCss(engineCfg: EngineConfig, _globalCfg: GlobalConfig): string {
    if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') return '';
    return `
      [data-area="mainline"],
      section[data-testid="mainline"],
      .results--main,
      #links_wrapper {
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
        padding-inline: 16px !important;
        box-sizing: border-box !important;
      }
      [data-testid="web-vertical"]:has(ol.react-results--main) {
        margin-inline: auto !important;
      }
      section[data-testid="mainline"]:has(ol.react-results--main) {
        flex: 0 1 var(--reweb-max-width, 1320px) !important;
        min-width: 0 !important;
      }
      ol.react-results--main {
        max-width: 100% !important;
      }
    `;
  }
}
