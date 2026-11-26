import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('does not crash on localStorage QuotaExceededError during persist and unregisters GM listener on destroy', () => {
    const store = new ConfigStore();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    try {
      expect(() => store.updateGlobal({ darkMode: true })).not.toThrow();
      expect(store.getGlobal().darkMode).toBe(true);
    } finally {
      setItemSpy.mockRestore();
      store.destroy();
    }

    const g = globalThis as unknown as {
      GM_getValue?: unknown;
      GM_setValue?: unknown;
      GM_addValueChangeListener?: unknown;
      GM_removeValueChangeListener?: unknown;
    };
    const prevGet = g.GM_getValue;
    const prevSet = g.GM_setValue;
    const prevAdd = g.GM_addValueChangeListener;
    const prevRem = g.GM_removeValueChangeListener;
    const removeSpy = vi.fn();

    g.GM_getValue = () => null;
    g.GM_setValue = () => {};
    g.GM_addValueChangeListener = () => 42;
    g.GM_removeValueChangeListener = removeSpy;

    try {
      const gmStore = new ConfigStore();
      gmStore.destroy();
      expect(removeSpy).toHaveBeenCalledWith(42);
    } finally {
      g.GM_getValue = prevGet;
      g.GM_setValue = prevSet;
      g.GM_addValueChangeListener = prevAdd;
      g.GM_removeValueChangeListener = prevRem;
    }
  });
});
