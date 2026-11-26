import type { EngineId } from '../types/config';

const resultColumns: Record<EngineId, [root: string, main: string]> = {
  google: ['#rcnt', '#center_col'],
  baidu: ['#container', '#content_left'],
  bing: ['#b_content', 'main'],
  sogou: ['#wrapper', '#main'],
  so: ['#container', '#main'],
  duckduckgo: ['[data-testid="web-vertical"]', 'section[data-testid="mainline"]'],
};

export function getResultColumnCss(id: EngineId, sidebars: string[], showSidebar: boolean): string {
  const [root, main] = resultColumns[id];
  const direct = root + ':has(> ' + main + ')';
  // Google also exposes result-column siblings through a display: contents wrapper.
  const wrapped = root + ':has(> div > ' + main + ')';
  const hosts = id === 'google' ? [direct, wrapped] : [direct];
  const parents = id === 'google' ? [...hosts, wrapped + ' > div:has(> ' + main + ')'] : hosts;
  const children = (suffix: string) => parents.map(parent => parent + ' > ' + suffix).join(', ');
  const side = sidebars.map(selector => selector.replace(/^#rcnt > /, '')).join(', ');
  const withSidebar = parents.map(parent => parent + ':has(> :is(' + side + '))');
  if (id === 'google') withSidebar.push(wrapped + ':has(> div > :is(' + side + '))');
  return `
    ${hosts.join(', ')} {
      display: grid !important;
      grid-template: none / minmax(0, var(--reweb-max-width)) !important;
      grid-auto-flow: row dense !important;
      justify-content: center !important;
      align-items: start !important;
    }
    ${id === 'google' ? wrapped + ' > div:has(> ' + main + ') { display: contents !important; }' : ''}
    ${children('*')} {
      grid-column: 1 / -1 !important;
      grid-row: auto !important;
      min-width: 0 !important;
    }
    ${children(main)} {
      grid-column: 1 !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }
    ${showSidebar ? `
      @media (min-width: 781px) {
        ${withSidebar.join(', ')} {
          grid-template-columns: minmax(0, var(--reweb-max-width)) minmax(0, 340px) !important;
        }
        ${children(':is(' + side + ')')} { grid-column: 2 !important; }
      }
    ` : ''}
  `;
}
