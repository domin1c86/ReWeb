import type { EngineAdapter } from '../engines/base';
import { ENGINE_CAPABILITIES, WARM_BACKGROUND } from '../storage/defaults';
import type { EngineConfig, EngineId, GlobalConfig } from '../types/config';
import { removeElementById, upsertStyleElement } from '../utils/dom';
import { logger } from '../utils/logger';
import { compileLess } from './lessCompiler';

const THEME_STYLE_ID = 'reweb-theme-style';
const BG_IMAGE_STYLE_ID = 'reweb-bg-image-style';
const GLOBAL_LESS_STYLE_ID = 'reweb-custom-global-css';
const ENGINE_LESS_STYLE_ID = 'reweb-custom-engine-css';

const searchSurfaces: Record<EngineId, string> = {
  google: '#searchform, #searchform .sfbg, #tsf .RNNXgb, #tsf .gLFyf, #hdtb',
  bing: '#b_header, #b_header .b_scopebar, #sb_form .b_searchboxForm, #sb_form_q',
  baidu: '#head, #head .s_form, #s_tab, #head .s_ipt_wr, #head #kw, #chat-input-main, #chat-input-main .chat-input-wrapper, #chat-textarea',
  sogou: '#sogou_wrap_id .header, .header-box, #querybox_up, #querybox_up .qborder, #querybox_up .qborder2, #upquery',
  so: '#g-hd-nav, #tabs-wrap, #ai-input-main, #ai-input-wrapper, #ai-input-wrapper .ai-input-container, #ai-textarea',
  duckduckgo: '.header-wrap, #header, #react-duckbar, #search_form, #search_form div:has(#search_form_input), #search_form_input, .header__form, .search__input',
};

function isSafeBackgroundUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function escapeCssUrl(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, '');
}

export class ThemeManager {
  private lastGlobalLessSource: string | null = null;
  private lastEngineLessKey: string | null = null;
  private lastBgImageUrl: string | null = null;
  private lessRunId = 0;

  public applyTheme(
    adapter: EngineAdapter,
    engineCfg: EngineConfig,
    globalCfg: GlobalConfig
  ): void {
    const root = document.documentElement;
    if (!root) return;

    const isDark = globalCfg.darkMode;
    const isEyeCare = !isDark && engineCfg.eyeCareMode;

    if (isDark) {
      root.setAttribute('data-reweb-theme', 'dark');
    } else if (isEyeCare) {
      root.setAttribute('data-reweb-theme', 'eyecare');
    } else {
      root.removeAttribute('data-reweb-theme');
    }

    // Clear live slider preview overrides so persisted values take effect
    root.style.removeProperty('--reweb-card-opacity');
    root.style.removeProperty('--reweb-bg-filter');
    root.style.removeProperty('--reweb-bg-transform');

    const cssChunks: string[] = [];

    // Design tokens for cards, canvas, borders, text, AI highlight
    if (isDark) {
      cssChunks.push(`
        :root {
          color-scheme: dark;
          --reweb-page-bg: #121316;
          --reweb-card-bg: #1b1d22;
          --reweb-card-border: #2c313b;
          --reweb-card-shadow: 0 2px 8px rgba(0, 0, 0, 0.36);
          --reweb-card-hover-border: #3d4452;
          --reweb-card-hover-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
          --reweb-ai-bg: linear-gradient(135deg, #1b2232 0%, #1a1f29 100%);
          --reweb-ai-border: #33476b;
          --reweb-text-primary: #e5e7eb;
          --reweb-text-muted: #9ca3af;
          --reweb-link-color: #8ab4f8;
          --reweb-link-visited: #c58af9;
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper {
          background-color: var(--reweb-page-bg) !important;
          color: var(--reweb-text-primary) !important;
        }
        #head, .s_form, #s_tab, #hdtb, #b_header, .header-wrap {
          background-color: #17191e !important;
          color: var(--reweb-text-primary) !important;
          border-color: var(--reweb-card-border) !important;
        }
        input[type="text"], input[type="search"], textarea, .s_ipt, #sb_form_q, #kw {
          background-color: #23262e !important;
          color: var(--reweb-text-primary) !important;
          border-color: #373c48 !important;
        }
        [data-reweb-card="1"],
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          background: var(--reweb-card-bg) !important;
          color: var(--reweb-text-primary) !important;
          border-color: var(--reweb-card-border) !important;
        }
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          background: var(--reweb-ai-bg) !important;
          border-color: var(--reweb-ai-border) !important;
        }
        [data-reweb-card="1"] :where(p, div, span, li, h1, h2, h3, h4, h5, h6, dt, dd, em, strong, b, i, small, cite):not(.reweb-ai-badge):not(.reweb-result-num),
        [data-reweb-role="ai"] :where(p, div, span, li, h1, h2, h3, h4, h5, h6, dt, dd, em, strong, b, i, small, cite):not(.reweb-ai-badge):not(.reweb-result-num),
        [data-reweb-ai-banner="1"] :where(p, div, span, li, h1, h2, h3, h4, h5, h6, dt, dd, em, strong, b, i, small, cite):not(.reweb-ai-badge):not(.reweb-result-num) {
          color: var(--reweb-text-primary) !important;
        }
        [data-reweb-card="1"] a,
        [data-reweb-role="ai"] a,
        [data-reweb-ai-banner="1"] a {
          color: var(--reweb-link-color) !important;
        }
        [data-reweb-card="1"] a:visited {
          color: var(--reweb-link-visited) !important;
        }
        .reweb-ai-badge {
          color: #93c5fd !important;
          background: rgba(59, 130, 246, 0.18) !important;
          border-color: rgba(96, 165, 250, 0.35) !important;
        }
        .reweb-result-num {
          background: rgba(59, 130, 246, 0.2) !important;
          color: #bfdbfe !important;
        }
      `);
    } else if (isEyeCare) {
      cssChunks.push(`
        :root {
          color-scheme: light;
          --reweb-page-bg: ${WARM_BACKGROUND};
          --reweb-card-bg: #fbf8ee;
          --reweb-card-border: #e2dac4;
          --reweb-card-shadow: 0 1px 4px rgba(85, 72, 42, 0.08);
          --reweb-card-hover-border: #cbbd99;
          --reweb-card-hover-shadow: 0 4px 14px rgba(85, 72, 42, 0.12);
          --reweb-ai-bg: #ffffff;
          --reweb-ai-border: #d5c7a3;
          --reweb-text-primary: #2d2922;
          --reweb-text-muted: #665d4f;
          --reweb-link-color: #1a56db;
          --reweb-link-visited: #6b21a8;
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper {
          background-color: var(--reweb-page-bg) !important;
          color: var(--reweb-text-primary) !important;
        }
      `);
    } else {
      cssChunks.push(`
        :root {
          --reweb-page-bg: ${globalCfg.pageBackgroundColor};
          --reweb-card-bg: #ffffff;
          --reweb-card-border: #e5e7eb;
          --reweb-card-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
          --reweb-card-hover-border: #cbd5e1;
          --reweb-card-hover-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
          --reweb-ai-bg: #ffffff;
          --reweb-ai-border: #bfdbfe;
          --reweb-text-primary: #1f2937;
          --reweb-text-muted: #6b7280;
          --reweb-link-color: #1a56db;
          --reweb-link-visited: #6d28d9;
        }
      `);
      if (engineCfg.layoutEnabled && engineCfg.layoutMode !== 'original') {
        cssChunks.push(`
          html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper {
            background-color: var(--reweb-page-bg) !important;
          }
        `);
      }
    }

    if (isEyeCare || (!isDark && globalCfg.pageBackgroundColor.toLowerCase() === WARM_BACKGROUND &&
      engineCfg.layoutEnabled && engineCfg.layoutMode !== 'original')) {
      cssChunks.push(`
        :root {
          --reweb-card-bg: var(--reweb-page-bg);
          --reweb-ai-bg: var(--reweb-page-bg);
        }
        ${searchSurfaces[adapter.id]} {
          background-color: var(--reweb-page-bg) !important;
        }
      `);
      if (adapter.id === 'baidu') {
        cssChunks.push(`
          #chat-input-main .chat-input-wrapper {
            background: var(--reweb-page-bg) padding-box !important;
          }
        `);
      } else if (adapter.id === 'google') {
        cssChunks.push(`
          :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .iIXkZe {
            background: linear-gradient(transparent, var(--reweb-page-bg) 75%) !important;
          }
          :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .RDmXvc {
            background-color: var(--reweb-page-bg) !important;
          }
        `);
      }
    }

    // 附加6: 移除文字下划线
    if (globalCfg.removeUnderline) {
      cssChunks.push(`
        #rso a, #b_results a, #content_left a, .results a, ul.result a, #links a,
        [data-reweb-card="1"] a, [data-reweb-card="1"] a * {
          text-decoration: none !important;
        }
      `);
    }

    // 独有1: 移除搜索预测 (only when supported by engine)
    const cap = ENGINE_CAPABILITIES[adapter.id];
    if (cap.removePrediction.supported && engineCfg.removePrediction) {
      const predSelectors = adapter.getPredictionSelectors();
      if (predSelectors.length > 0) {
        cssChunks.push(`
          ${predSelectors.join(',\n')} {
            display: none !important;
          }
        `);
      }
    }

    // 背景图选项：分离静态图片 URL 层与动态透明度/模糊变量层，避免滑动条拖动重绘整个大图数据
    if (engineCfg.backgroundEnabled && isSafeBackgroundUrl(engineCfg.backgroundUrl)) {
      const trimmedUrl = engineCfg.backgroundUrl.trim();
      const blurPx = Math.max(0, Math.min(24, engineCfg.backgroundBlur));
      const opacity = Math.max(0.3, Math.min(1, engineCfg.backgroundOpacity));

      if (this.lastBgImageUrl !== trimmedUrl || !document.getElementById(BG_IMAGE_STYLE_ID)) {
        const escaped = escapeCssUrl(trimmedUrl);
        upsertStyleElement(
          BG_IMAGE_STYLE_ID,
          `
            body::before {
              content: '' !important;
              position: fixed !important;
              inset: 0 !important;
              z-index: -1 !important;
              background-image: url("${escaped}") !important;
              background-size: cover !important;
              background-position: center !important;
              background-repeat: no-repeat !important;
              filter: var(--reweb-bg-filter, none) !important;
              transform: var(--reweb-bg-transform, none) !important;
              pointer-events: none !important;
            }
          `
        );
        this.lastBgImageUrl = trimmedUrl;
      }

      cssChunks.push(`
        :root {
          --reweb-bg-filter: ${blurPx > 0 ? `blur(${blurPx}px)` : 'none'};
          --reweb-bg-transform: ${blurPx > 0 ? 'scale(1.03)' : 'none'};
          --reweb-card-opacity: ${opacity};
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper, #cnt, #warper {
          background-color: transparent !important;
        }
        [data-reweb-card="1"],
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          opacity: var(--reweb-card-opacity, ${opacity}) !important;
          backdrop-filter: blur(8px) !important;
        }
      `);
    } else {
      removeElementById(BG_IMAGE_STYLE_ID);
      this.lastBgImageUrl = null;
    }

    upsertStyleElement(THEME_STYLE_ID, cssChunks.join('\n'));
  }

  public previewBackgroundMetrics(opacity: number, blur: number): void {
    const root = document.documentElement;
    if (!root) return;
    const clampedOpacity = Math.max(0.3, Math.min(1, opacity));
    const clampedBlur = Math.max(0, Math.min(24, blur));
    root.style.setProperty('--reweb-card-opacity', String(clampedOpacity));
    root.style.setProperty(
      '--reweb-bg-filter',
      clampedBlur > 0 ? `blur(${clampedBlur}px)` : 'none'
    );
    root.style.setProperty(
      '--reweb-bg-transform',
      clampedBlur > 0 ? 'scale(1.03)' : 'none'
    );
  }

  public applyCustomLess(
    engineId: EngineId,
    engineCfg: EngineConfig,
    globalCfg: GlobalConfig
  ): Promise<{ globalError?: string; engineError?: string }>;
  public applyCustomLess(
    engineCfg: EngineConfig,
    globalCfg: GlobalConfig
  ): Promise<{ globalError?: string; engineError?: string }>;
  public async applyCustomLess(
    engineIdOrCfg: EngineId | EngineConfig,
    engineCfgOrGlobal: EngineConfig | GlobalConfig,
    maybeGlobalCfg?: GlobalConfig
  ): Promise<{ globalError?: string; engineError?: string }> {
    const engineId: EngineId = typeof engineIdOrCfg === 'string' ? engineIdOrCfg : 'baidu';
    const engineCfg: EngineConfig =
      typeof engineIdOrCfg === 'string'
        ? (engineCfgOrGlobal as EngineConfig)
        : engineIdOrCfg;
    const globalCfg: GlobalConfig =
      typeof engineIdOrCfg === 'string'
        ? (maybeGlobalCfg as GlobalConfig)
        : (engineCfgOrGlobal as GlobalConfig);

    const runId = ++this.lessRunId;
    const errors: { globalError?: string; engineError?: string } = {};

    const compileGlobalTask = async (): Promise<void> => {
      if (!globalCfg.customLessEnabled || !globalCfg.customLessCode.trim()) {
        removeElementById(GLOBAL_LESS_STYLE_ID);
        this.lastGlobalLessSource = null;
        return;
      }

      const stylePresent = Boolean(document.getElementById(GLOBAL_LESS_STYLE_ID));
      if (this.lastGlobalLessSource === globalCfg.customLessCode && stylePresent) {
        return;
      }

      const res = await compileLess(globalCfg.customLessCode);
      if (runId !== this.lessRunId) return;

      if (res.ok) {
        upsertStyleElement(GLOBAL_LESS_STYLE_ID, res.css);
        this.lastGlobalLessSource = globalCfg.customLessCode;
      } else {
        errors.globalError = res.line ? `第 ${res.line} 行: ${res.error}` : res.error;
        logger.warn('LessCompiler', 'Global Less compile error:', errors.globalError);
      }
    };

    const compileEngineTask = async (): Promise<void> => {
      if (!engineCfg.customLessEnabled || !engineCfg.customLessCode.trim()) {
        removeElementById(ENGINE_LESS_STYLE_ID);
        this.lastEngineLessKey = null;
        return;
      }

      const nextKey = `${engineId}:${engineCfg.customLessCode}`;
      const stylePresent = Boolean(document.getElementById(ENGINE_LESS_STYLE_ID));
      if (this.lastEngineLessKey === nextKey && stylePresent) {
        return;
      }

      const res = await compileLess(engineCfg.customLessCode);
      if (runId !== this.lessRunId) return;

      if (res.ok) {
        upsertStyleElement(ENGINE_LESS_STYLE_ID, res.css);
        this.lastEngineLessKey = nextKey;
      } else {
        errors.engineError = res.line ? `第 ${res.line} 行: ${res.error}` : res.error;
        logger.warn('LessCompiler', 'Engine Less compile error:', errors.engineError);
      }
    };

    await Promise.all([compileGlobalTask(), compileEngineTask()]);
    return errors;
  }

  public teardown(): void {
    this.lessRunId++;
    this.lastGlobalLessSource = null;
    this.lastEngineLessKey = null;
    this.lastBgImageUrl = null;
    removeElementById(THEME_STYLE_ID);
    removeElementById(BG_IMAGE_STYLE_ID);
    removeElementById(GLOBAL_LESS_STYLE_ID);
    removeElementById(ENGINE_LESS_STYLE_ID);
    const root = document.documentElement;
    if (root) {
      root.removeAttribute('data-reweb-theme');
      root.style.removeProperty('--reweb-card-opacity');
      root.style.removeProperty('--reweb-bg-filter');
      root.style.removeProperty('--reweb-bg-transform');
    }
  }
}
