import type { EngineAdapter } from './engines/base';
import { detectEngineByUrl } from './engines/registry';
import { applyAdBlockerCss, tagAdItems } from './features/adBlocker';
import { AutoPager } from './features/autoPager';
import { applyFaviconAndNumbering } from './features/faviconEnhancer';
import { applyLayoutCss, applyLayoutDom } from './features/layoutEngine';
import { RedirectResolver } from './features/redirectResolver';
import { applySiteBlocker } from './features/siteBlocker';
import { ThemeManager } from './features/themeManager';
import { ConfigStore } from './storage/store';
import { FloatingTrigger } from './ui/floatingTrigger';
import { SettingsPanel } from './ui/settingsPanel';
import { logger } from './utils/logger';

class ReWebController {
  private readonly store = new ConfigStore();
  private readonly themeManager = new ThemeManager();
  private readonly redirectResolver = new RedirectResolver();
  private readonly autoPager = new AutoPager();
  private readonly trigger = new FloatingTrigger();
  private readonly panel: SettingsPanel;

  private activeAdapter: EngineAdapter | null = null;
  private lastHref = '';
  private blockedCount = 0;
  private observer: MutationObserver | null = null;
  private rafPending = false;
  private menuRegistered = false;

  constructor() {
    this.panel = new SettingsPanel(this.store, {
      getActiveEngineId: () => this.activeAdapter?.id ?? 'baidu',
      getBlockedCount: () => this.blockedCount,
    });

    this.store.subscribe(() => {
      this.refreshAll();
    });
  }

  public init(): void {
    this.lastHref = window.location.href;
    this.activeAdapter = detectEngineByUrl(this.lastHref);

    if (this.activeAdapter) {
      this.applyEarlyStyles();
    }

    const onReady = (): void => {
      this.syncForCurrentUrl();
      this.installNavigationHooks();
      this.registerMenuCommand();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
    } else {
      onReady();
    }
  }

  private applyEarlyStyles(): void {
    if (!this.activeAdapter) return;
    const globalCfg = this.store.getGlobal();
    const engineCfg = this.store.getEngine(this.activeAdapter.id);

    logger.setEnabled(globalCfg.debugLog);
    applyAdBlockerCss(this.activeAdapter, globalCfg.removeAds);
    this.themeManager.applyTheme(this.activeAdapter, engineCfg, globalCfg);
    applyLayoutCss(this.activeAdapter, engineCfg, globalCfg);
  }

  private syncForCurrentUrl(): void {
    const currentHref = window.location.href;
    const nextAdapter = detectEngineByUrl(currentHref);

    if (currentHref !== this.lastHref) {
      this.lastHref = currentHref;
      this.autoPager.reset();
      this.redirectResolver.disconnect();
    }

    this.activeAdapter = nextAdapter;

    if (!this.activeAdapter) {
      this.observer?.disconnect();
      this.observer = null;
      this.trigger.unmount();
      this.autoPager.teardown();
      return;
    }

    this.trigger.mount(() => this.panel.open(), this.store.getGlobal().darkMode);
    this.refreshAll();
    this.startDomObserver();
  }

  public refreshAll(): void {
    if (!this.activeAdapter) return;

    const globalCfg = this.store.getGlobal();
    const engineCfg = this.store.getEngine(this.activeAdapter.id);
    logger.setEnabled(globalCfg.debugLog);

    this.trigger.setTheme(globalCfg.darkMode);
    this.panel.syncThemeAttribute();

    applyAdBlockerCss(this.activeAdapter, globalCfg.removeAds);
    this.themeManager.applyTheme(this.activeAdapter, engineCfg, globalCfg);
    applyLayoutCss(this.activeAdapter, engineCfg, globalCfg);
    void this.themeManager.applyCustomLess(engineCfg, globalCfg);

    const { container, items } = applyLayoutDom(document, this.activeAdapter, engineCfg);

    tagAdItems(this.activeAdapter, items, globalCfg.removeAds);
    this.blockedCount = applySiteBlocker(
      this.activeAdapter,
      items,
      globalCfg.blockerEnabled,
      globalCfg.blockerRules
    );

    this.redirectResolver.resolveBatch(this.activeAdapter, items, globalCfg.resolveRedirects);

    applyFaviconAndNumbering(this.activeAdapter, items, {
      enableFavicon: globalCfg.enableFavicon,
      enableNumbering: globalCfg.enableNumbering,
      blockerEnabled: globalCfg.blockerEnabled,
      onBlockDomain: (domain) => {
        const current = this.store.getGlobal().blockerRules;
        if (!current.includes(domain)) {
          this.store.updateGlobal({ blockerRules: [...current, domain] });
        }
      },
    });

    this.autoPager.sync(document, this.activeAdapter, container, globalCfg.autoPaging, () => {
      this.scheduleRefresh();
    });
  }

  private scheduleRefresh(): void {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.refreshAll();
    });
  }

  private startDomObserver(): void {
    if (this.observer) {
      this.observer.disconnect();
    }

    const root = document.body ?? document.documentElement;
    this.observer = new MutationObserver((mutations) => {
      if (window.location.href !== this.lastHref) {
        this.syncForCurrentUrl();
        return;
      }

      const relevant = mutations.some((m) => {
        const target = m.target as HTMLElement | null;
        if (!target) return false;
        if (
          target.id === 'reweb-settings-host' ||
          target.id === 'reweb-trigger-host' ||
          target.tagName === 'STYLE' ||
          target.classList?.contains('reweb-favicon') ||
          target.classList?.contains('reweb-result-num')
        ) {
          return false;
        }
        return m.addedNodes.length > 0;
      });

      if (relevant) {
        this.scheduleRefresh();
      }
    });

    this.observer.observe(root, { childList: true, subtree: true });
  }

  private installNavigationHooks(): void {
    const checkUrl = (): void => {
      if (window.location.href !== this.lastHref) {
        this.syncForCurrentUrl();
      }
    };

    const wrapHistory = (method: 'pushState' | 'replaceState'): void => {
      const original = history[method];
      history[method] = function (this: History, ...args: Parameters<History['pushState']>) {
        const result = original.apply(this, args);
        queueMicrotask(checkUrl);
        return result;
      };
    };

    wrapHistory('pushState');
    wrapHistory('replaceState');
    window.addEventListener('popstate', checkUrl);
    window.addEventListener('hashchange', checkUrl);
  }

  private registerMenuCommand(): void {
    if (this.menuRegistered || typeof GM_registerMenuCommand !== 'function') return;
    this.menuRegistered = true;
    GM_registerMenuCommand('⚙️ 打开 ReWeb 搜索排版设置', () => {
      this.panel.open();
    });
  }
}

const controller = new ReWebController();
controller.init();
