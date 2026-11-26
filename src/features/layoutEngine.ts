import { getCenteredHeaderCss } from './searchHeader';
import { getResultColumnCss } from './resultColumns';
import type { EngineAdapter, ResultItemRole } from '../engines/base';
import type { EngineConfig, GlobalConfig, LayoutMode } from '../types/config';
import { removeElementById, upsertStyleElement } from '../utils/dom';
import { logger } from '../utils/logger';

const LAYOUT_STYLE_ID = 'reweb-layout-style';

function getLayoutMetrics(mode: LayoutMode): { cols: number; maxWidth: string; centered: boolean } {
  switch (mode) {
    case 'single':
      return { cols: 1, maxWidth: '840px', centered: false };
    case 'single-center':
      return { cols: 1, maxWidth: '900px', centered: true };
    case 'double-center':
      return { cols: 2, maxWidth: 'min(1320px, 94vw)', centered: true };
    case 'triple':
      return { cols: 3, maxWidth: 'min(1640px, 95vw)', centered: true };
    case 'quad':
      return { cols: 4, maxWidth: 'min(1920px, 96vw)', centered: true };
    case 'original':
    default:
      return { cols: 1, maxWidth: 'none', centered: false };
  }
}

export function applyLayoutCss(
  adapter: EngineAdapter,
  engineCfg: EngineConfig,
  globalCfg: GlobalConfig
): void {
  const sidebarSelectors = adapter.getSidebarSelectors();
  const sidebarHideCss =
    !globalCfg.showRightSidebar && sidebarSelectors.length > 0
      ? `
      ${sidebarSelectors.join(',\n')} {
        display: none !important;
      }
    `
      : '';

  const engineResetCss = adapter.getEngineResetCss(engineCfg, globalCfg);

  if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') {
    const combinedOriginalCss = [sidebarHideCss, engineResetCss].filter(Boolean).join('\n');
    if (combinedOriginalCss) {
      upsertStyleElement(LAYOUT_STYLE_ID, combinedOriginalCss);
    } else {
      removeElementById(LAYOUT_STYLE_ID);
    }
    return;
  }

  const metrics = getLayoutMetrics(engineCfg.layoutMode);

  const css = `
    :root {
      --reweb-cols: ${metrics.cols};
      --reweb-max-width: ${metrics.maxWidth};
    }

    ${sidebarHideCss}
    ${engineResetCss}
    ${getResultColumnCss(adapter.id, sidebarSelectors, globalCfg.showRightSidebar)}
    ${metrics.centered ? getCenteredHeaderCss(adapter.id) : ''}

    [data-reweb-grid="1"] {
      display: grid !important;
      grid-template-columns: repeat(var(--reweb-cols, 2), minmax(0, 1fr)) !important;
      gap: 16px !important;
      align-items: stretch !important;
      width: 100% !important;
      max-width: var(--reweb-max-width, 1320px) !important;
      ${metrics.centered ? 'margin-inline: auto !important;' : ''}
      box-sizing: border-box !important;
      list-style: none !important;
    }

    ${
      metrics.cols >= 4
        ? `@media (max-width: 1440px) {
             [data-reweb-grid="1"] {
               grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
             }
           }`
        : ''
    }
    ${
      metrics.cols >= 3
        ? `@media (max-width: 1120px) {
             [data-reweb-grid="1"] {
               grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
             }
           }`
        : ''
    }
    ${
      metrics.cols >= 2
        ? `@media (max-width: 780px) {
             [data-reweb-grid="1"] {
               grid-template-columns: minmax(0, 1fr) !important;
             }
           }`
        : ''
    }

    [data-reweb-card="1"] {
      position: relative !important;
      background: var(--reweb-card-bg, #ffffff) !important;
      border: 1px solid var(--reweb-card-border, #e5e7eb) !important;
      border-radius: 12px !important;
      padding: 16px 20px !important;
      margin: 0 !important;
      box-shadow: var(--reweb-card-shadow, 0 1px 3px rgba(15, 23, 42, 0.05)) !important;
      min-width: 0 !important;
      max-width: 100% !important;
      width: 100% !important;
      box-sizing: border-box !important;
      overflow-wrap: anywhere !important;
      transition: box-shadow 180ms ease, border-color 180ms ease !important;
    }

    [data-reweb-card="1"]:hover {
      border-color: var(--reweb-card-hover-border, #cbd5e1) !important;
      box-shadow: var(--reweb-card-hover-shadow, 0 4px 14px rgba(15, 23, 42, 0.08)) !important;
    }

    [data-reweb-card="1"] img,
    [data-reweb-card="1"] video,
    [data-reweb-card="1"] iframe,
    [data-reweb-card="1"] table {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    [data-reweb-role="ai"],
    [data-reweb-ai-banner="1"] {
      /* Contain native full-bleed fades without creating a scroll container. */
      overflow-x: clip !important;
      background: var(--reweb-ai-bg, #ffffff) !important;
      border: 1px solid var(--reweb-ai-border, #bfdbfe) !important;
      box-shadow: 0 2px 10px rgba(37, 99, 235, 0.07) !important;
      box-sizing: border-box !important;
      min-width: 0 !important;
    }

    [data-reweb-ai-pinned="1"],
    [data-reweb-ai-banner="1"] {
      grid-column: 1 / -1 !important;
      width: 100% !important;
      max-width: var(--reweb-max-width, 1320px) !important;
      ${metrics.centered ? 'margin-inline: auto !important;' : ''}
      border-radius: 14px !important;
      padding: 18px 22px !important;
      margin-bottom: 16px !important;
    }

    [data-reweb-role="pagination"],
    .reweb-page-divider {
      grid-column: 1 / -1 !important;
    }

    [data-reweb-hidden="ad"],
    [data-reweb-hidden="blocked"] {
      display: none !important;
    }

    .reweb-page-divider {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 8px 0;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 600;
      color: var(--reweb-text-muted, #64748b);
    }
    .reweb-page-divider::before,
    .reweb-page-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--reweb-card-border, #e5e7eb);
    }

    .reweb-ai-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 600;
      color: #1d4ed8;
      background: rgba(37, 99, 235, 0.1);
      border: 1px solid rgba(37, 99, 235, 0.22);
      border-radius: 999px;
      padding: 2px 10px;
      margin-bottom: 8px;
    }

    .reweb-result-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      margin-right: 8px;
      border-radius: 6px;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: 12px;
      font-weight: 700;
      vertical-align: middle;
    }

    .reweb-favicon {
      width: 16px;
      height: 16px;
      border-radius: 3px;
      vertical-align: -3px;
      margin-right: 6px;
      object-fit: contain;
      display: inline-block;
    }

    .reweb-block-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      border: 1px solid var(--reweb-card-border, #e5e7eb);
      background: var(--reweb-card-bg, #ffffff);
      color: var(--reweb-text-muted, #64748b);
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 11px;
      cursor: pointer;
      opacity: 0;
      transition: opacity 150ms ease, color 150ms ease, border-color 150ms ease;
      z-index: 2;
    }
    [data-reweb-card="1"]:hover .reweb-block-btn,
    .reweb-block-btn:focus-visible {
      opacity: 1;
    }
    .reweb-block-btn:hover {
      color: #dc2626;
      border-color: #fca5a5;
    }
  `;

  upsertStyleElement(LAYOUT_STYLE_ID, css);
}

export function applyLayoutDom(
  doc: Document,
  adapter: EngineAdapter,
  engineCfg: EngineConfig
): { container: HTMLElement | null; items: HTMLElement[]; roles: Map<HTMLElement, ResultItemRole> } {
  const container = adapter.getResultsContainer(doc);
  const roles = new Map<HTMLElement, ResultItemRole>();
  if (!container) {
    return { container: null, items: [], roles };
  }

  const items: HTMLElement[] = [];
  const containers = [container, ...(adapter.getAdditionalResultsContainers?.(doc, container) ?? [])];
  for (const group of containers) {
    const groupItems = adapter.getResultItems(group);
    applyResultGroup(group, groupItems, roles, adapter, engineCfg);
    items.push(...groupItems);
  }
  if (!engineCfg.layoutEnabled || engineCfg.layoutMode === 'original') {
    doc.querySelectorAll<HTMLElement>('[data-reweb-ai-banner]').forEach((el) => {
      delete el.dataset.rewebAiBanner;
    });
    doc.querySelectorAll('.reweb-ai-badge').forEach((badge) => badge.remove());
    return { container, items, roles };
  }
  const externalAi = adapter.findExternalAiElements?.(doc, container) ?? [];
  for (const extAi of externalAi) {
    if (engineCfg.pinAiFullWidth) {
      extAi.dataset.rewebAiBanner = '1';
      ensureAiBadge(extAi);
    } else {
      delete extAi.dataset.rewebAiBanner;
      extAi.querySelector(':scope > .reweb-ai-badge')?.remove();
    }
  }
  return { container, items, roles };
}

function applyResultGroup(
  container: HTMLElement,
  items: HTMLElement[],
  roles: Map<HTMLElement, ResultItemRole>,
  adapter: EngineAdapter,
  engineCfg: EngineConfig
): void {
  for (const item of items) {
    if (item.classList.contains('reweb-page-divider')) continue;
    roles.set(item, adapter.classifyItem(item));
  }

  const layoutActive = engineCfg.layoutEnabled && engineCfg.layoutMode !== 'original';

  if (!layoutActive) {
    delete container.dataset.rewebGrid;
    for (const item of items) {
      delete item.dataset.rewebCard;
      delete item.dataset.rewebRole;
      delete item.dataset.rewebAiPinned;
    }
    return;
  }

  container.dataset.rewebGrid = '1';

  const aiNodesInside: HTMLElement[] = [];

  for (const item of items) {
    const role = roles.get(item);
    if (!role) continue;

    if (role !== 'ai') item.querySelector(':scope > .reweb-ai-badge')?.remove();

    if (role === 'pagination') {
      item.dataset.rewebRole = 'pagination';
      delete item.dataset.rewebCard;
      delete item.dataset.rewebAiPinned;
      continue;
    }

    if (role === 'ai') {
      item.dataset.rewebRole = 'ai';
      if (engineCfg.pinAiFullWidth) {
        item.dataset.rewebAiPinned = '1';
        delete item.dataset.rewebCard;
        aiNodesInside.push(item);
      } else {
        delete item.dataset.rewebAiPinned;
        item.dataset.rewebCard = '1';
        item.querySelector(':scope > .reweb-ai-badge')?.remove();
      }
      continue;
    }

    delete item.dataset.rewebAiPinned;
    if (role === 'organic' || role === 'widget') {
      item.dataset.rewebCard = '1';
      item.dataset.rewebRole = role;
    } else if (role === 'ad') {
      item.dataset.rewebRole = 'ad';
    } else if (role === 'prediction') {
      item.dataset.rewebRole = 'prediction';
    }
  }

  // Pin internal AI cards at the very top spanning all columns when enabled (cursor preserves order with 0 DOM churn on repeat passes)
  if (engineCfg.pinAiFullWidth && aiNodesInside.length > 0) {
    let cursor: Element | null = container.firstElementChild;
    for (const aiEl of aiNodesInside) {
      ensureAiBadge(aiEl);
      if (cursor === aiEl) {
        cursor = cursor.nextElementSibling;
      } else {
        container.insertBefore(aiEl, cursor);
        logger.debug('LayoutEngine', 'Pinned AI block to top full-width slot');
      }
    }
  }
}

function ensureAiBadge(aiContainer: HTMLElement): void {
  if (aiContainer.querySelector(':scope > .reweb-ai-badge')) return;
  const badge = document.createElement('div');
  badge.className = 'reweb-ai-badge';
  badge.textContent = 'AI 智能回答 · 置顶通栏';
  aiContainer.prepend(badge);
}
