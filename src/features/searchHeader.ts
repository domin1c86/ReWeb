import type { EngineId } from '../types/config';

// Keep the search control and its category bar on the same horizontal track.
const headerCss: Record<EngineId, string> = {
  bing: `
    body:has(> #b_header > #sb_form), #b_header:has(> #sb_form) {
      min-width: 0 !important;
    }
    #b_header:has(> #sb_form) {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) min(var(--reweb-header-width), var(--reweb-max-width), 68%) minmax(0, 1fr);
      align-items: center;
    }
    #b_header > #sb_form {
      grid-area: 1 / 2;
      position: relative;
      min-width: 0;
      margin: 0 !important;
    }
    #sb_form > .b_logoArea {
      position: absolute;
      inset-inline-end: calc(100% + 16px);
      margin-inline: 0 !important;
    }
    #sb_form > .b_searchboxForm {
      width: 100% !important;
      box-sizing: border-box;
    }
    #sb_form_q {
      max-width: calc(100% - 200px) !important;
    }
    #b_header > #id_h {
      grid-area: 1 / 3;
      justify-self: end;
    }
    #b_header > .b_scopebar {
      grid-area: 2 / 2;
      min-width: 0;
      margin-inline: 0 !important;
    }
    @media (max-width: 720px) {
      #b_header:has(> #sb_form) {
        grid-template-columns: 12px minmax(0, 1fr) 12px;
      }
      #b_header > #sb_form {
        grid-area: 2 / 2;
      }
      #sb_form > .b_logoArea {
        inset-inline-start: 0;
        inset-inline-end: auto;
        bottom: calc(100% + 6px);
      }
      #b_header > #id_h {
        grid-area: 1 / 2;
        min-height: 40px;
      }
      #b_header > .b_scopebar {
        grid-area: 3 / 2;
        overflow-x: auto;
      }
    }
  `,
  google: `
    #searchform > :has(> #tsf) {
      grid-column: 1 / -1 !important;
      padding-inline-start: calc((100% - var(--reweb-header-width)) / 2) !important;
      box-sizing: border-box !important;
    }
    #searchform #tsf, #tsf .A8SBwf {
      width: var(--reweb-header-width) !important;
      max-width: 100% !important;
      margin-inline: 0 !important;
    }
    .YNk70c > .GG4mbd {
      grid-column: 1 / -1 !important;
      width: var(--reweb-header-width) !important;
      margin-inline: auto !important;
    }
  `,
  baidu: `
    #head .s_form, #head .s_form_wrapper {
      width: 100% !important;
      box-sizing: border-box !important;
      padding-inline: 0 !important;
    }
    #head #main-wrapper, #head .s_form_wrapper > #form:not(.virtual-form), #s_tab_inner {
      float: none !important;
      width: var(--reweb-header-width) !important;
      margin-inline: auto !important;
      box-sizing: border-box !important;
    }
    #head #chat-input-main { max-width: var(--reweb-header-width) !important; }
    #head #main-wrapper {
      position: absolute !important;
      inset-inline-start: calc((100% - var(--reweb-header-width)) / 2) !important;
    }
    #s_tab_inner { padding-inline: 0 !important; }
  `,
  sogou: `
    body:has(#sogou_wrap_id), #sogou_wrap_id, #sogou_wrap_id .header,
    .header .centerBox, .header .header-box, .header #searchForm {
      min-width: 0 !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
    #searchForm #querybox_up, .header-box .searchnav {
      width: var(--reweb-header-width) !important;
      box-sizing: border-box !important;
      margin-inline: auto !important;
    }
    #querybox_up .qborder, #querybox_up .qborder2 { max-width: 100% !important; }
    #querybox_up .query { max-width: calc(100% - 32px) !important; }
    .header-box .searchnav {
      inset-inline: 0 !important;
      padding-inline: 0 !important;
    }
  `,
  so: `
    #g-hd-nav:has(#head) { width: 100% !important; }
    #g-hd-nav #head {
      position: absolute !important;
      inset-inline-start: calc((100% - var(--reweb-header-width)) / 2) !important;
      width: var(--reweb-header-width) !important;
    }
    #head #ai-textarea-form, #head #ai-input-main {
      width: 100% !important;
      max-width: var(--reweb-header-width) !important;
    }
    #tabs-wrap { padding-inline: 0 !important; }
    #tabs-wrap #g-hd-tabs {
      width: var(--reweb-header-width) !important;
      margin-inline: auto !important;
    }
  `,
  duckduckgo: `
    #header .header__search-wrap, #header #react-duckbar > div {
      width: var(--reweb-header-width) !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      padding-inline: 0 !important;
      margin-inline: auto !important;
    }
    #header .header__search { inset-inline-start: 0 !important; }
    #react-duckbar section:has(> nav) { min-width: 0 !important; max-width: 100% !important; }
  `,
};

const nativeWidths: Record<EngineId, number> = {
  bing: 900, google: 861, baidu: 748, sogou: 729, so: 747, duckduckgo: 690,
};

export function getCenteredHeaderCss(engine: EngineId): string {
  return `
    :root { --reweb-header-width: min(${nativeWidths[engine]}px, 72vw); }
    ${headerCss[engine]}
  `;
}
