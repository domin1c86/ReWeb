import { type EngineAdapter, type ResultItemRole, resolveEffectiveTargetUrl } from '../engines/base';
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

function createFallbackGlobeBadge(domain: string): SVGSVGElement {
  const svg = createSvgIcon('0 0 24 24', [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z',
    'M2 12h20',
    'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z',
  ]);
  svg.classList.add('reweb-favicon');
  svg.dataset.rewebDomain = domain;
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
    roles?: ReadonlyMap<HTMLElement, ResultItemRole>;
  }
): void {
  let visibleIndex = 0;

  for (const el of items) {
    const isHidden =
      el.dataset.rewebHidden === 'ad' || el.dataset.rewebHidden === 'blocked';
    const role = options.roles?.get(el) ?? el.dataset.rewebRole ?? adapter.classifyItem(el);

    // Clean up existing numbering badge if disabled or hidden
    const existingNum = el.querySelector<HTMLElement>(':scope .reweb-result-num');
    if (!options.enableNumbering || isHidden || role !== 'organic') {
      existingNum?.remove();
    }

    const effectiveUrl = isHidden ? '' : resolveEffectiveTargetUrl(adapter, el);
    const hostname = effectiveUrl ? getHostname(effectiveUrl) : '';

    // Clean up existing favicon if disabled, hidden, or resolved domain changed
    let existingFav = el.querySelector<HTMLElement>(':scope .reweb-favicon');
    if (
      existingFav &&
      (!options.enableFavicon ||
        isHidden ||
        !hostname ||
        (existingFav.dataset.rewebDomain && existingFav.dataset.rewebDomain !== hostname))
    ) {
      existingFav.remove();
      existingFav = null;
    }

    // Clean up block button if disabled, hidden, or resolved domain changed
    let existingBlockBtn = el.querySelector<HTMLElement>(':scope > .reweb-block-btn');
    if (
      existingBlockBtn &&
      (!options.blockerEnabled ||
        isHidden ||
        (role !== 'organic' && role !== 'widget') ||
        !hostname ||
        (existingBlockBtn.dataset.rewebDomain && existingBlockBtn.dataset.rewebDomain !== hostname))
    ) {
      existingBlockBtn.remove();
      existingBlockBtn = null;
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
      if (!existingNum || existingNum.parentElement !== titleHost) {
        titleHost.prepend(numBadge);
      }
    }

    if (
      options.enableFavicon &&
      (role === 'organic' || role === 'widget') &&
      hostname &&
      titleHost &&
      !existingFav &&
      !el.querySelector(NATIVE_FAVICON_SELECTORS)
    ) {
      const img = document.createElement('img');
      img.className = 'reweb-favicon';
      img.dataset.rewebDomain = hostname;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = `https://${hostname}/favicon.ico`;
      img.addEventListener(
        'error',
        () => {
          if (img.parentNode) {
            img.replaceWith(createFallbackGlobeBadge(hostname));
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

    if (
      options.blockerEnabled &&
      (role === 'organic' || role === 'widget') &&
      hostname &&
      !existingBlockBtn &&
      options.onBlockDomain
    ) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reweb-block-btn';
      btn.dataset.rewebDomain = hostname;
      btn.textContent = `屏蔽 ${hostname}`;
      btn.setAttribute('aria-label', `将域名 ${hostname} 加入黑名单`);
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        options.onBlockDomain?.(hostname);
      });
      el.appendChild(btn);
    }
  }
}
