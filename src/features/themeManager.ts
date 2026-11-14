import type { EngineAdapter } from '../engines/base';
import { ENGINE_CAPABILITIES } from '../storage/defaults';
import type { EngineConfig, GlobalConfig } from '../types/config';
import { removeElementById, upsertStyleElement } from '../utils/dom';
import { logger } from '../utils/logger';
import { compileLess } from './lessCompiler';

const THEME_STYLE_ID = 'reweb-theme-style';
const GLOBAL_LESS_STYLE_ID = 'reweb-custom-global-css';
const ENGINE_LESS_STYLE_ID = 'reweb-custom-engine-css';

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
  private lastEngineLessSource: string | null = null;

  public applyTheme(
    adapter: EngineAdapter,
    engineCfg: EngineConfig,
    globalCfg: GlobalConfig
  ): void {
    const root = document.documentElement;
    const isDark = globalCfg.darkMode;
    const isEyeCare = !isDark && engineCfg.eyeCareMode;

    if (isDark) {
      root.setAttribute('data-reweb-theme', 'dark');
    } else if (isEyeCare) {
      root.setAttribute('data-reweb-theme', 'eyecare');
    } else {
      root.removeAttribute('data-reweb-theme');
    }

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
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper {
          background-color: var(--reweb-page-bg) !important;
          color: var(--reweb-text-primary) !important;
        }
        #head, .s_form, #s_tab, #hdtb, #b_header, .header-wrap, .site-wrapper {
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
          --reweb-page-bg: #f3eedf;
          --reweb-card-bg: #fbf8ee;
          --reweb-card-border: #e2dac4;
          --reweb-card-shadow: 0 1px 4px rgba(85, 72, 42, 0.08);
          --reweb-card-hover-border: #cbbd99;
          --reweb-card-hover-shadow: 0 4px 14px rgba(85, 72, 42, 0.12);
          --reweb-ai-bg: linear-gradient(135deg, #f6f1de 0%, #fbf8ee 100%);
          --reweb-ai-border: #d5c7a3;
          --reweb-text-primary: #2d2922;
          --reweb-text-muted: #665d4f;
          --reweb-link-color: #1a56db;
          --reweb-link-visited: #6b21a8;
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper {
          background-color: var(--reweb-page-bg) !important;
          color: var(--reweb-text-primary) !important;
        }
      `);
    } else {
      cssChunks.push(`
        :root {
          --reweb-page-bg: #f6f8fa;
          --reweb-card-bg: #ffffff;
          --reweb-card-border: #e5e7eb;
          --reweb-card-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
          --reweb-card-hover-border: #cbd5e1;
          --reweb-card-hover-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
          --reweb-ai-bg: linear-gradient(135deg, #f0f6ff 0%, #ffffff 100%);
          --reweb-ai-border: #bfdbfe;
          --reweb-text-primary: #1f2937;
          --reweb-text-muted: #6b7280;
          --reweb-link-color: #1a56db;
          --reweb-link-visited: #6d28d9;
        }
      `);
      if (engineCfg.layoutEnabled && engineCfg.layoutMode !== 'original') {
        cssChunks.push(`
          html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper {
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

    // 背景图选项
    if (engineCfg.backgroundEnabled && isSafeBackgroundUrl(engineCfg.backgroundUrl)) {
      const escaped = escapeCssUrl(engineCfg.backgroundUrl.trim());
      const blurPx = Math.max(0, Math.min(24, engineCfg.backgroundBlur));
      const opacity = Math.max(0.3, Math.min(1, engineCfg.backgroundOpacity));
      cssChunks.push(`
        body::before {
          content: '' !important;
          position: fixed !important;
          inset: 0 !important;
          z-index: -1 !important;
          background-image: url("${escaped}") !important;
          background-size: cover !important;
          background-position: center !important;
          background-repeat: no-repeat !important;
          filter: ${blurPx > 0 ? `blur(${blurPx}px)` : 'none'} !important;
          transform: ${blurPx > 0 ? 'scale(1.03)' : 'none'} !important;
          pointer-events: none !important;
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper {
          background-color: transparent !important;
        }
        [data-reweb-card="1"],
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          opacity: ${opacity} !important;
          backdrop-filter: blur(8px) !important;
        }
      `);
    }

    upsertStyleElement(THEME_STYLE_ID, cssChunks.join('\n'));
  }

  public async applyCustomLess(
    engineCfg: EngineConfig,
    globalCfg: GlobalConfig
  ): Promise<{ globalError?: string; engineError?: string }> {
    const errors: { globalError?: string; engineError?: string } = {};

    if (!globalCfg.customLessEnabled || !globalCfg.customLessCode.trim()) {
      removeElementById(GLOBAL_LESS_STYLE_ID);
      this.lastGlobalLessSource = null;
    } else if (this.lastGlobalLessSource !== globalCfg.customLessCode) {
      const res = await compileLess(globalCfg.customLessCode);
      if (res.ok) {
        upsertStyleElement(GLOBAL_LESS_STYLE_ID, res.css);
        this.lastGlobalLessSource = globalCfg.customLessCode;
      } else {
        errors.globalError = res.line ? `第 ${res.line} 行: ${res.error}` : res.error;
        logger.warn('LessCompiler', 'Global Less compile error:', errors.globalError);
      }
    }

    if (!engineCfg.customLessEnabled || !engineCfg.customLessCode.trim()) {
      removeElementById(ENGINE_LESS_STYLE_ID);
      this.lastEngineLessSource = null;
    } else if (this.lastEngineLessSource !== engineCfg.customLessCode) {
      const res = await compileLess(engineCfg.customLessCode);
      if (res.ok) {
        upsertStyleElement(ENGINE_LESS_STYLE_ID, res.css);
        this.lastEngineLessSource = engineCfg.customLessCode;
      } else {
        errors.engineError = res.line ? `第 ${res.line} 行: ${res.error}` : res.error;
        logger.warn('LessCompiler', 'Engine Less compile error:', errors.engineError);
      }
    }

    return errors;
  }
}
