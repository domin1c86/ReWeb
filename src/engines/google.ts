import type { EngineConfig, GlobalConfig } from '../types/config';
import {
  type EngineAdapter,
  type ResultItemRole,
  findFirstExternalLink,
  hasStandaloneAdBadge,
  isRewebInternalElement,
  safeUrl,
} from './base';

const GOOGLE_AI_PATTERNS = [
  '[data-attrid*="ai_overview"]',
  '[data-mcpr]',
  '.M8OgIe',
  '.GcKpu',
  '.Fzsovc',
  '[data-mg-cp]',
];

function hasResultContent(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return Boolean(node.textContent?.trim());
  if (!(node instanceof Element)) return false;
  if (node.matches('script, style, template, noscript, [hidden], .reweb-ai-badge')) return false;
  if (node.matches('img, video, iframe, svg, canvas, input, button')) return true;
  return Array.from(node.childNodes).some(hasResultContent);
}

export class GoogleAdapter implements EngineAdapter {
  public readonly id = 'google' as const;
  public readonly displayName = 'Google';

  public isSearchPage(url: URL): boolean {
    if (!/(^|\.)google\./i.test(url.hostname)) return false;
    if (url.pathname !== '/search') return false;
    const tbm = url.searchParams.get('tbm');
    const udm = url.searchParams.get('udm');
    if (tbm && tbm !== 'nws') return false;
    if (udm === '2' || udm === '28' || udm === '50') return false;
    return Boolean(url.searchParams.get('q')?.trim());
  }

  public getLayoutRoot(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#rcnt') ?? doc.querySelector<HTMLElement>('#center_col');
  }

  public getResultsContainer(doc: Document): HTMLElement | null {
    return doc.querySelector<HTMLElement>('#rso');
  }

  public getResultItems(container: HTMLElement): HTMLElement[] {
    const items: HTMLElement[] = [];
    const collect = (child: Element): void => {
      if (!(child instanceof HTMLElement) || isRewebInternalElement(child)) return;
      if (child.matches('script, style, template, noscript')) return;
      if (child.classList.contains('hlcw0c')) {
        Array.from(child.children).forEach(collect);
        return;
      }
      const hasContent = hasResultContent(child);
      child.toggleAttribute('data-reweb-placeholder', !hasContent);
      if (hasContent) items.push(child);
    };
    Array.from(container.children).forEach(collect);
    return items;
  }

  public findExternalAiElements(doc: Document, container: HTMLElement): HTMLElement[] {
    const found: HTMLElement[] = [];
    const seen = new Set<HTMLElement>();
    const searchRoots = [
      doc.querySelector('#m-x-content'),
      doc.querySelector('#center_col'),
      doc.querySelector('#main'),
    ].filter((el): el is HTMLElement => el instanceof HTMLElement);

    for (const root of searchRoots) {
      for (const selector of GOOGLE_AI_PATTERNS) {
        const candidates = root.querySelectorAll<HTMLElement>(selector);
        for (const el of candidates) {
          if (container.contains(el)) continue;
          const topBlock = this.resolveTopLevelAiBlock(el, container);
          if (topBlock && !seen.has(topBlock)) {
            seen.add(topBlock);
            found.push(topBlock);
          }
        }
      }
    }
    return found;
  }

  private resolveTopLevelAiBlock(el: HTMLElement, container: HTMLElement): HTMLElement | null {
    let curr: HTMLElement | null = el;
    while (curr && curr.parentElement) {
      if (
        curr.parentElement.id === 'center_col' ||
        curr.parentElement.id === 'm-x-content' ||
        curr.parentElement === container
      ) {
        return curr;
      }
      curr = curr.parentElement;
    }
    return el;
  }

  public classifyItem(el: HTMLElement): ResultItemRole {
    if (el.matches('#botstuff, #bres, [role="navigation"], #xjs')) {
      return 'pagination';
    }
    if (
      el.matches('[data-text-ad], .uEierd, #taw, #tvcap, #bottomads, #tads, #tadsb') ||
      el.querySelector('[data-text-ad]') !== null ||
      hasStandaloneAdBadge(el, ['Sponsored', '赞助商广告', '广告', 'Ad'])
    ) {
      return 'ad';
    }
    if (this.isAiElement(el)) {
      return 'ai';
    }
    if (el.matches('.ULSxyf, .oIk2Cb') || el.querySelector('.related-question-pair') !== null) {
      return 'widget';
    }
    if (el.querySelector('a[href] h3, a[href] [role="heading"]')) {
      return 'organic';
    }
    return 'widget';
  }

  private isAiElement(el: HTMLElement): boolean {
    for (const selector of GOOGLE_AI_PATTERNS) {
      if (el.matches(selector) || el.querySelector(selector)) {
        return true;
      }
    }
    return Array.from(el.querySelectorAll('h1, h2, [role="heading"]')).some(
      (heading) => !heading.closest('a') &&
        /^(AI 概览|AI Overview|Generative AI)$/i.test(heading.textContent?.trim() ?? '')
    );
  }

  public getPrimaryLink(el: HTMLElement): HTMLAnchorElement | null {
    return findFirstExternalLink(el, /(^|\.)google\./i);
  }

  public getSidebarSelectors(): string[] {
    return ['#rhs', '#rcnt > .TQc1id'];
  }

  public getAdSelectors(): string[] {
    return [
      '#taw',
      '#tvcap',
      '#tads',
      '#tadsb',
      '#bottomads',
      '.commercial-unit-desktop-top',
      '.commercial-unit-desktop-rhs',
      '[data-text-ad]',
      '.uEierd',
    ];
  }

  public getPredictionSelectors(): string[] {
    return [
      'form[role="search"] .OBMEnb',
      '.erkvQe',
      '#bres',
      '.oIk2Cb',
    ];
  }

  public getNextPageUrl(doc: Document): string | null {
    const next = doc.querySelector<HTMLAnchorElement>('a#pnnext');
    return next?.href || null;
  }

  public extractNextPageItems(nextDoc: Document): HTMLElement[] {
    const rso = this.getResultsContainer(nextDoc);
    if (!rso) return [];
    return this.getResultItems(rso).filter((item) => {
      const role = this.classifyItem(item);
      return role === 'organic' || role === 'widget';
    });
  }

  public decodeSyncRedirect(rawUrl: string): string | null {
    const parsed = safeUrl(rawUrl, 'https://www.google.com');
    if (!parsed) return null;
    if (/(^|\.)google\./i.test(parsed.hostname) && parsed.pathname === '/url') {
      const target = parsed.searchParams.get('q') ?? parsed.searchParams.get('url');
      if (target && (target.startsWith('http://') || target.startsWith('https://'))) {
        return target;
      }
    }
    return null;
  }

  public isOpaqueRedirectUrl(_rawUrl: string): boolean {
    return false;
  }

  public getEngineResetCss(engineCfg: EngineConfig, globalCfg: GlobalConfig): string {
    if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') return '';
    return `
      #rcnt {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        margin-inline: auto !important;
        padding-inline: 16px !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      #rcnt:has([data-reweb-ai-banner]):not(:has(#center_col [data-reweb-ai-banner])) {
        display: grid !important;
        grid-template-columns: minmax(0, var(--reweb-max-width, 1320px)) ${globalCfg.showRightSidebar ? 'auto' : ''} !important;
      }
      #rso[data-reweb-grid] [data-reweb-placeholder] {
        display: none !important;
      }
      :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .iIXkZe {
        inset-inline: 0 !important;
      }
      /* Google caps its disclosure button at 652px beside the sources column. */
      :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .iIXkZe:has(+ .RDmXvc:not(.BgrTif)),
      :is([data-reweb-role="ai"], [data-reweb-ai-banner]) [data-disable-full-width-button] .iIXkZe {
        max-width: 652px !important;
      }
      #center_col {
        margin-left: 0 !important;
        margin-right: 0 !important;
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
      }
      #rhs {
        margin-left: 0 !important;
        flex: 0 0 340px !important;
      }
      #rso .hlcw0c {
        display: contents !important;
      }
      #botstuff, #xjs {
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
      }
    `;
  }
}
