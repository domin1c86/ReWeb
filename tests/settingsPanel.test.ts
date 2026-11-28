import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ENGINE_LABELS, ENGINE_ORDER } from '../src/storage/defaults';
import { ConfigStore } from '../src/storage/store';
import { SettingsPanel } from '../src/ui/settingsPanel';

describe('SettingsPanel UI', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    localStorage.clear();
  });

  it('mounts inside Shadow DOM, switches tabs, and shows only applicable engine options', () => {
    const store = new ConfigStore();
    const panel = new SettingsPanel(store, {
      getActiveEngineId: () => 'google',
      getBlockedCount: () => 2,
    });

    panel.open();

    const host = document.getElementById('reweb-settings-host');
    expect(host).not.toBeNull();
    const shadow = host?.shadowRoot;
    expect(shadow).not.toBeNull();

    const dialog = shadow?.querySelector('dialog');
    expect(dialog?.hasAttribute('open')).toBe(true);
    expect(dialog?.getAttribute('role')).toBeNull(); // Native dialog semantics

    for (const id of ENGINE_ORDER) {
      const pills = Array.from(shadow!.querySelectorAll<HTMLButtonElement>('.rw-engine-pill'));
      pills.find((pill) => pill.textContent?.startsWith(ENGINE_LABELS[id]))!.click();
      expect(Boolean(shadow!.querySelector('#eng-' + id + '-lite'))).toBe(id === 'baidu');
      expect(Boolean(shadow!.querySelector('#eng-' + id + '-pred'))).toBe(id !== 'duckduckgo');
      expect(shadow!.querySelector('#eng-' + id + '-eyecare')).not.toBeNull();
      expect(shadow!.querySelector('#global-autopage')).toBeNull();
    }

    // Switch to Global tab (Figure 2 items)
    const tabGlobal = shadow?.querySelectorAll<HTMLButtonElement>('.rw-tab-btn')[1];
    tabGlobal?.click();
    expect(shadow?.textContent).toContain('附加0.是否处理重定向问题-按需开启');
    expect(shadow?.textContent).toContain('附加7-暗黑主题色');
    expect(shadow?.textContent).toContain('拦截功能-按需开启');

    // Toggle dark mode -> syncs host data-theme
    const darkCheckbox = shadow?.querySelector<HTMLInputElement>('#global-dark');
    darkCheckbox!.checked = true;
    darkCheckbox!.dispatchEvent(new Event('change'));
    expect(store.getGlobal().darkMode).toBe(true);
    expect(host?.getAttribute('data-theme')).toBe('dark');
  });

  it('previews wallpaper only for the active page while saving the selected engine', () => {
    const store = new ConfigStore();
    const preview = vi.fn();
    store.updateEngine('bing', { backgroundEnabled: true });
    store.updateEngine('google', { backgroundEnabled: true });
    const panel = new SettingsPanel(store, {
      getActiveEngineId: () => 'google', getBlockedCount: () => 0, onPreviewBackground: preview,
    });
    panel.open();
    const root = document.getElementById('reweb-settings-host')!.shadowRoot!;
    const adjust = () => {
      const range = root.querySelector<HTMLInputElement>('input[type=range]')!;
      range.value = '0.5';
      range.dispatchEvent(new Event('input'));
      range.dispatchEvent(new Event('change'));
    };
    Array.from(root.querySelectorAll<HTMLButtonElement>('.rw-engine-pill'))
      .find((pill) => pill.textContent === ENGINE_LABELS.bing)!.click();
    adjust();
    expect(preview).not.toHaveBeenCalled();
    expect(store.getEngine('bing').backgroundOpacity).toBe(0.5);
    expect(store.getEngine('google').backgroundOpacity).not.toBe(0.5);
    panel.open();
    adjust();
    expect(preview).toHaveBeenCalledWith(0.5, 0);
  });

  it('saves the warm white preset and a custom page color across reloads', () => {
    const store = new ConfigStore();
    const panel = new SettingsPanel(store, { getActiveEngineId: () => 'google', getBlockedCount: () => 0 });
    panel.open('global');
    const shadow = document.getElementById('reweb-settings-host')!.shadowRoot!;
    const picker = shadow.querySelector<HTMLInputElement>('#rw-page-color')!;
    expect(picker.value).toBe('#ffffff');
    const warm = shadow.querySelector<HTMLButtonElement>('button[value="#fff8ed"]')!;
    warm.click();
    expect(picker.value).toBe('#fff8ed');
    expect(warm.getAttribute('aria-pressed')).toBe('true');
    picker.value = '#f4f0ea';
    picker.dispatchEvent(new Event('change'));
    expect(warm.getAttribute('aria-pressed')).toBe('false');
    expect(new ConfigStore().getGlobal().pageBackgroundColor).toBe('#f4f0ea');
  });

  it('supports accessible tabpanel semantics, arrow-key tab switching, and resets pending reset confirmation on close', () => {
    const store = new ConfigStore();
    const panel = new SettingsPanel(store, {
      getActiveEngineId: () => 'baidu',
      getBlockedCount: () => 0,
    });

    panel.open();
    const shadow = document.getElementById('reweb-settings-host')!.shadowRoot!;
    const tablist = shadow.querySelector<HTMLElement>('.rw-tabs')!;
    const tabEngine = shadow.querySelector<HTMLButtonElement>('#rw-tab-engine')!;
    const tabGlobal = shadow.querySelector<HTMLButtonElement>('#rw-tab-global')!;
    const body = shadow.querySelector<HTMLElement>('.rw-body')!;

    expect(tablist.getAttribute('focusgroup')).toBe('tablist nomemory');
    expect(body.getAttribute('role')).toBe('tabpanel');
    expect(body.getAttribute('aria-labelledby')).toBe('rw-tab-engine');
    expect(tabEngine.hasAttribute('focusgroupstart')).toBe(true);

    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tabGlobal.getAttribute('aria-selected')).toBe('true');
    expect(tabGlobal.hasAttribute('focusgroupstart')).toBe(true);
    expect(tabEngine.hasAttribute('focusgroupstart')).toBe(false);
    expect(body.getAttribute('aria-labelledby')).toBe('rw-tab-global');

    tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(tabEngine.getAttribute('aria-selected')).toBe('true');
    expect(body.getAttribute('aria-labelledby')).toBe('rw-tab-engine');

    // Click reset once -> enters confirmation state; closing panel clears confirmation label
    const resetBtn = shadow.querySelector<HTMLButtonElement>('.rw-btn.danger')!;
    resetBtn.click();
    expect(resetBtn.textContent).toBe('再次点击确认重置');

    panel.close();
    panel.open();
    expect(resetBtn.textContent).toBe('恢复默认');
  });
});
