import type { EngineAdapter, ResultItemRole } from '../engines/base';
import { removeElementById, upsertStyleElement } from '../utils/dom';
import { logger } from '../utils/logger';

const AD_STYLE_ID = 'reweb-adblocker-style';

export function applyAdBlockerCss(adapter: EngineAdapter, enabled: boolean): void {
  if (!enabled) {
    removeElementById(AD_STYLE_ID);
    return;
  }
  const selectors = adapter.getAdSelectors();
  const rules: string[] = [];
  if (selectors.length > 0) {
    rules.push(`
      ${selectors.join(',\n')} {
        display: none !important;
      }
    `);
  }
  rules.push(`
    [data-reweb-hidden="ad"] {
      display: none !important;
    }
  `);
  upsertStyleElement(AD_STYLE_ID, rules.join('\n'));
}

export function tagAdItems(
  adapter: EngineAdapter,
  items: HTMLElement[],
  enabled: boolean,
  roles?: ReadonlyMap<HTMLElement, ResultItemRole>
): number {
  let hiddenCount = 0;
  for (const el of items) {
    const role = roles?.get(el) ?? adapter.classifyItem(el);
    if (role === 'ad') {
      if (enabled) {
        el.dataset.rewebHidden = 'ad';
        hiddenCount++;
      } else if (el.dataset.rewebHidden === 'ad') {
        delete el.dataset.rewebHidden;
      }
    } else if (!enabled && el.dataset.rewebHidden === 'ad') {
      delete el.dataset.rewebHidden;
    }
  }
  if (enabled && hiddenCount > 0) {
    logger.debug('AdBlocker', `Hidden ${hiddenCount} ad item(s)`);
  }
  return hiddenCount;
}
