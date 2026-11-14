import { beforeEach, describe, expect, it } from 'vitest';
import { ENGINE_CAPABILITIES, ENGINE_ORDER, createDefaultConfig } from '../src/storage/defaults';
import { ConfigStore, normalizeConfig } from '../src/storage/store';

describe('ConfigStore & defaults', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates valid defaults covering all 6 engines', () => {
    const defaults = createDefaultConfig();
    expect(defaults.global.showRightSidebar).toBe(false);
    expect(defaults.global.removeAds).toBe(true);
    expect(defaults.global.enableFavicon).toBe(true);
    expect(defaults.global.removeUnderline).toBe(true);
    expect(defaults.global.resolveRedirects).toBe(false);

    for (const id of ENGINE_ORDER) {
      expect(defaults.engines[id].layoutEnabled).toBe(true);
      expect(defaults.engines[id].layoutMode).toBe('double-center');
      expect(defaults.engines[id].pinAiFullWidth).toBe(true);
    }
  });

  it('marks engine-specific unsupported features explicitly', () => {
    expect(ENGINE_CAPABILITIES.baidu.liteStyle.supported).toBe(true);
    expect(ENGINE_CAPABILITIES.google.liteStyle.supported).toBe(false);
    expect(ENGINE_CAPABILITIES.bing.liteStyle.supported).toBe(false);
    expect(ENGINE_CAPABILITIES.sogou.liteStyle.supported).toBe(false);
    expect(ENGINE_CAPABILITIES.so.liteStyle.supported).toBe(false);
    expect(ENGINE_CAPABILITIES.duckduckgo.liteStyle.supported).toBe(false);
    expect(ENGINE_CAPABILITIES.duckduckgo.removePrediction.supported).toBe(false);
  });

  it('persists updates and supports JSON export/import validation', () => {
    const store = new ConfigStore();
    store.updateGlobal({ darkMode: true, blockerEnabled: true, blockerRules: ['csdn.net'] });
    store.updateEngine('google', { layoutMode: 'triple', eyeCareMode: true });

    const reloaded = new ConfigStore();
    expect(reloaded.getGlobal().darkMode).toBe(true);
    expect(reloaded.getGlobal().blockerRules).toEqual(['csdn.net']);
    expect(reloaded.getEngine('google').layoutMode).toBe('triple');
    expect(reloaded.getEngine('google').eyeCareMode).toBe(true);

    const exported = reloaded.exportJson();
    reloaded.reset();
    expect(reloaded.getGlobal().darkMode).toBe(false);
    reloaded.importJson(exported);
    expect(reloaded.getGlobal().darkMode).toBe(true);
    expect(reloaded.getEngine('google').layoutMode).toBe('triple');
  });

  it('rejects malformed JSON imports and clamps out-of-range numeric fields', () => {
    const store = new ConfigStore();
    expect(() => store.importJson('[]')).toThrow();
    expect(() => store.importJson('{}')).toThrow();

    const normalized = normalizeConfig({
      engines: {
        baidu: {
          layoutMode: 'invalid-mode',
          backgroundOpacity: 5,
          backgroundBlur: -10,
        },
      },
    });
    expect(normalized.engines.baidu.layoutMode).toBe('double-center');
    expect(normalized.engines.baidu.backgroundOpacity).toBe(1);
    expect(normalized.engines.baidu.backgroundBlur).toBe(0);
  });
});
