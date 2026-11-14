import type { EngineAdapter } from '../engines/base';
import { createSvgIcon, getHostname } from '../utils/dom';

const NATIVE_FAVICON_SELECTORS = [
  'img[src*="favicon"]',
  '.TbwUpd img',
  '.q0vRI img',
  '.b_attribution img',
  '.c-img-icon',
  '[class*="fav"] img',
  '[data-testid="result-extras-url-link"] img',
].join(', ');

function createFallbackGlobeBadge(): SVGSVGElement {
  const svg = createSvgIcon('0 0 24 24', [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z',
    'M2 12h20',
    'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z',
  ]);
  svg.classList.add('reweb-favicon');
  return svg;
}

export function applyFaviconAndNumbering(
  adapter: EngineAdapter,
  items: HTMLElement[],
  options: {
    enableFavicon: boolean;
    enableNumbering: boolean;
    blockerEnabled: boolean;
    onBlockDomain?: (domain: string) => void;
  }
): void {
  let visibleIndex = 0;

  for (const el of items) {
    const isHidden =
      el.dataset.rewebHidden === 'ad' || el.dataset.rewebHidden === 'blocked';
    const role = el.dataset.rewebRole ?? adapter.classifyItem(el);

    // Clean up existing numbering badge if disabled or hidden
    const existingNum = el.querySelector<HTMLElement>(':scope .reweb-result-num');
    if (!options.enableNumbering || isHidden || role !== 'organic') {
      existingNum?.remove();
    }

    // Clean up existing favicon if disabled
    const existingFav = el.querySelector<HTMLElement>(':scope .reweb-favicon');
    if (!options.enableFavicon) {
      existingFav?.remove();
    }

    // Clean up block button if blocker disabled
    const existingBlockBtn = el.querySelector<HTMLElement>(':scope > .reweb-block-btn');
    if (!options.blockerEnabled || isHidden || (role !== 'organic' && role !== 'widget')) {
      existingBlockBtn?.remove();
    }

    if (isHidden) continue;

    const primaryLink = adapter.getPrimaryLink(el);
    const titleHost =
      el.querySelector<HTMLElement>('h3, h2, .c-title a, .vr-title a, .res-title a') ?? primaryLink;

    if (options.enableNumbering && role === 'organic' && titleHost) {
      visibleIndex += 1;
      const numBadge = existingNum ?? document.createElement('span');
      numBadge.className = 'reweb-result-num';
      numBadge.textContent = String(visibleIndex);
      if (!existingNum) {
        titleHost.prepend(numBadge);
      }
    }

    if (
      options.enableFavicon &&
      (role === 'organic' || role === 'widget') &&
      primaryLink &&
      titleHost &&
      !existingFav &&
      !el.querySelector(NATIVE_FAVICON_SELECTORS)
    ) {
      const hostname = getHostname(primaryLink.href);
      if (hostname) {
        const img = document.createElement('img');
        img.className = 'reweb-favicon';
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.src = `https://${hostname}/favicon.ico`;
        img.addEventListener(
          'error',
          () => {
            if (img.parentNode) {
              img.replaceWith(createFallbackGlobeBadge());
            }
          },
          { once: true }
        );
        const currentNum = el.querySelector<HTMLElement>(':scope .reweb-result-num');
        if (currentNum && currentNum.parentElement === titleHost) {
          currentNum.after(img);
        } else {
          titleHost.prepend(img);
        }
      }
    }

    if (
      options.blockerEnabled &&
      (role === 'organic' || role === 'widget') &&
      primaryLink &&
      !existingBlockBtn &&
      options.onBlockDomain
    ) {
      const domain = getHostname(primaryLink.href);
      if (domain) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'reweb-block-btn';
        btn.textContent = `屏蔽 ${domain}`;
        btn.setAttribute('aria-label', `将域名 ${domain} 加入黑名单`);
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          options.onBlockDomain?.(domain);
        });
        el.appendChild(btn);
      }
    }
  }
}
