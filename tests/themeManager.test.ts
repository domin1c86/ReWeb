import { beforeEach, describe, expect, it } from 'vitest';
import { GoogleAdapter } from '../src/engines/google';
import { ThemeManager } from '../src/features/themeManager';
import { createDefaultEngineConfig, createDefaultGlobalConfig, WARM_BACKGROUND } from '../src/storage/defaults';

describe('ThemeManager', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-reweb-theme');
    document.documentElement.style.cssText = '';
  });

  it('compiles global and engine Less in parallel and tracks engineId cache keys', async () => {
    const tm = new ThemeManager();
    const globalCfg = {
      ...createDefaultGlobalConfig(),
      customLessEnabled: true,
      customLessCode: '@c: #112233; .g { color: @c; }',
    };
    const googleCfg = {
      ...createDefaultEngineConfig('google'),
      customLessEnabled: true,
      customLessCode: '@r: 8px; .e { border-radius: @r; }',
    };

    const errors = await tm.applyCustomLess('google', googleCfg, globalCfg);
    expect(errors).toEqual({});
    expect(document.getElementById('reweb-custom-global-css')?.textContent).toContain('#112233');
    expect(document.getElementById('reweb-custom-engine-css')?.textContent).toContain('8px');

    // Removing the style element triggers re-injection on next call
    document.getElementById('reweb-custom-engine-css')?.remove();
    await tm.applyCustomLess('google', googleCfg, globalCfg);
    expect(document.getElementById('reweb-custom-engine-css')?.textContent).toContain('8px');
  });

  it('prevents stale in-flight Less compilation from injecting after teardown', async () => {
    const tm = new ThemeManager();
    const globalCfg = {
      ...createDefaultGlobalConfig(),
      customLessEnabled: true,
      customLessCode: '.slow { color: red; }',
    };
    const engineCfg = createDefaultEngineConfig('baidu');

    const pending = tm.applyCustomLess('baidu', engineCfg, globalCfg);
    tm.teardown();
    await pending;

    expect(document.getElementById('reweb-custom-global-css')).toBeNull();
  });

  it('matches card and AI surfaces to both warm modes and restores other palettes', () => {
    const manager = new ThemeManager();
    const adapter = new GoogleAdapter();
    const engine = createDefaultEngineConfig('google');
    const global = createDefaultGlobalConfig();
    for (const [eyeCareMode, pageBackgroundColor, darkMode, warm] of [
      [false, WARM_BACKGROUND, false, true], [true, '#ffffff', false, true],
      [true, WARM_BACKGROUND, true, false], [false, '#abcdef', false, false],
    ] as const) {
      manager.applyTheme(adapter, { ...engine, eyeCareMode }, { ...global, pageBackgroundColor, darkMode });
      const root = getComputedStyle(document.documentElement);
      for (const token of ['--reweb-card-bg', '--reweb-ai-bg']) {
        expect(root.getPropertyValue(token).trim() === 'var(--reweb-page-bg)').toBe(warm);
      }
    }
  });

  it('splits static wallpaper URL style from live opacity/blur preview variables', () => {
    const tm = new ThemeManager();
    const google = new GoogleAdapter();
    const engineCfg = {
      ...createDefaultEngineConfig('google'),
      backgroundEnabled: true,
      backgroundUrl: 'https://example.com/bg.jpg',
      backgroundOpacity: 0.85,
      backgroundBlur: 4,
    };
    const globalCfg = { ...createDefaultGlobalConfig(), darkMode: true };

    tm.applyTheme(google, engineCfg, globalCfg);

    const bgStyle = document.getElementById('reweb-bg-image-style');
    const themeStyle = document.getElementById('reweb-theme-style');
    expect(bgStyle?.textContent).toContain('https://example.com/bg.jpg');
    expect(themeStyle?.textContent).toContain('--reweb-card-opacity: 0.85');
    expect(themeStyle?.textContent).not.toContain('.site-wrapper {\n          background-color: #17191e');

    tm.previewBackgroundMetrics(0.6, 12);
    expect(document.documentElement.style.getPropertyValue('--reweb-card-opacity')).toBe('0.6');
    expect(document.documentElement.style.getPropertyValue('--reweb-bg-filter')).toBe('blur(12px)');
    expect(document.documentElement.style.getPropertyValue('--reweb-bg-transform')).toBe('scale(1.03)');

    // teardown removes all theme styles & attributes
    tm.teardown();
    expect(document.getElementById('reweb-bg-image-style')).toBeNull();
    expect(document.getElementById('reweb-theme-style')).toBeNull();
    expect(document.documentElement.hasAttribute('data-reweb-theme')).toBe(false);
  });
});
