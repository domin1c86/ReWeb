import type { AppConfig, EngineConfig, EngineId, GlobalConfig, LayoutMode } from '../types/config';
import { logger } from '../utils/logger';
import {
  CONFIG_SCHEMA_VERSION,
  ENGINE_ORDER,
  createDefaultConfig,
  createDefaultEngineConfig,
  createDefaultGlobalConfig,
} from './defaults';

const STORAGE_KEY = 'reweb_search_layout_config_v1';
const VALID_LAYOUT_MODES: LayoutMode[] = [
  'original',
  'single',
  'single-center',
  'double-center',
  'triple',
  'quad',
];

type ChangeListener = (config: AppConfig) => void;

function hasGmStorage(): boolean {
  return typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizeEngineConfig(raw: unknown, engineId: EngineId): EngineConfig {
  const defaults = createDefaultEngineConfig(engineId);
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const layoutMode =
    typeof obj.layoutMode === 'string' && VALID_LAYOUT_MODES.includes(obj.layoutMode as LayoutMode)
      ? (obj.layoutMode as LayoutMode)
      : defaults.layoutMode;

  return {
    removePrediction:
      typeof obj.removePrediction === 'boolean' ? obj.removePrediction : defaults.removePrediction,
    liteStyle: typeof obj.liteStyle === 'boolean' ? obj.liteStyle : defaults.liteStyle,
    eyeCareMode: typeof obj.eyeCareMode === 'boolean' ? obj.eyeCareMode : defaults.eyeCareMode,
    layoutEnabled:
      typeof obj.layoutEnabled === 'boolean' ? obj.layoutEnabled : defaults.layoutEnabled,
    layoutMode,
    pinAiFullWidth:
      typeof obj.pinAiFullWidth === 'boolean' ? obj.pinAiFullWidth : defaults.pinAiFullWidth,
    backgroundEnabled:
      typeof obj.backgroundEnabled === 'boolean' ? obj.backgroundEnabled : defaults.backgroundEnabled,
    backgroundUrl: typeof obj.backgroundUrl === 'string' ? obj.backgroundUrl : defaults.backgroundUrl,
    backgroundOpacity: clampNumber(obj.backgroundOpacity, 0.3, 1, defaults.backgroundOpacity),
    backgroundBlur: clampNumber(obj.backgroundBlur, 0, 24, defaults.backgroundBlur),
    customLessEnabled:
      typeof obj.customLessEnabled === 'boolean' ? obj.customLessEnabled : defaults.customLessEnabled,
    customLessCode:
      typeof obj.customLessCode === 'string' ? obj.customLessCode : defaults.customLessCode,
  };
}

function sanitizeGlobalConfig(raw: unknown): GlobalConfig {
  const defaults = createDefaultGlobalConfig();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const blockerRules = Array.isArray(obj.blockerRules)
    ? obj.blockerRules
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
    : defaults.blockerRules;

  return {
    debugLog: typeof obj.debugLog === 'boolean' ? obj.debugLog : defaults.debugLog,
    resolveRedirects:
      typeof obj.resolveRedirects === 'boolean' ? obj.resolveRedirects : defaults.resolveRedirects,
    removeAds: typeof obj.removeAds === 'boolean' ? obj.removeAds : defaults.removeAds,
    autoPaging: typeof obj.autoPaging === 'boolean' ? obj.autoPaging : defaults.autoPaging,
    enableFavicon: typeof obj.enableFavicon === 'boolean' ? obj.enableFavicon : defaults.enableFavicon,
    showRightSidebar:
      typeof obj.showRightSidebar === 'boolean' ? obj.showRightSidebar : defaults.showRightSidebar,
    enableNumbering:
      typeof obj.enableNumbering === 'boolean' ? obj.enableNumbering : defaults.enableNumbering,
    removeUnderline:
      typeof obj.removeUnderline === 'boolean' ? obj.removeUnderline : defaults.removeUnderline,
    darkMode: typeof obj.darkMode === 'boolean' ? obj.darkMode : defaults.darkMode,
    pageBackgroundColor:
      typeof obj.pageBackgroundColor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.pageBackgroundColor)
        ? obj.pageBackgroundColor.toLowerCase()
        : defaults.pageBackgroundColor,
    blockerEnabled:
      typeof obj.blockerEnabled === 'boolean' ? obj.blockerEnabled : defaults.blockerEnabled,
    blockerRules,
    customLessEnabled:
      typeof obj.customLessEnabled === 'boolean' ? obj.customLessEnabled : defaults.customLessEnabled,
    customLessCode:
      typeof obj.customLessCode === 'string' ? obj.customLessCode : defaults.customLessCode,
  };
}

export function normalizeConfig(raw: unknown): AppConfig {
  const defaults = createDefaultConfig();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;
  const enginesRaw =
    obj.engines && typeof obj.engines === 'object'
      ? (obj.engines as Record<string, unknown>)
      : {};

  const engines = {} as Record<EngineId, EngineConfig>;
  for (const id of ENGINE_ORDER) {
    engines[id] = sanitizeEngineConfig(enginesRaw[id], id);
  }

  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    global: sanitizeGlobalConfig(obj.global),
    engines,
  };
}

export class ConfigStore {
  private current: AppConfig;
  private listeners = new Set<ChangeListener>();
  private gmListenerId: number | string | null = null;

  constructor() {
    this.current = this.loadFromStorage();
    this.bindExternalListener();
  }

  private loadFromStorage(): AppConfig {
    try {
      if (hasGmStorage()) {
        const raw = GM_getValue<unknown>(STORAGE_KEY, null);
        if (typeof raw === 'string') {
          return normalizeConfig(JSON.parse(raw));
        }
        return normalizeConfig(raw);
      }
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (raw) {
        return normalizeConfig(JSON.parse(raw));
      }
    } catch {
      // Fallback to defaults on corrupted stored config
    }
    return createDefaultConfig();
  }

  private persist(config: AppConfig): void {
    try {
      const serialized = JSON.stringify(config);
      if (hasGmStorage()) {
        GM_setValue(STORAGE_KEY, serialized);
      } else {
        globalThis.localStorage?.setItem(STORAGE_KEY, serialized);
      }
    } catch (err) {
      logger.error('ConfigStore', 'Failed to persist config:', err);
    }
  }

  private bindExternalListener(): void {
    if (typeof GM_addValueChangeListener !== 'function') return;
    this.gmListenerId = GM_addValueChangeListener<unknown>(
      STORAGE_KEY,
      (_name, _oldVal, newVal, remote) => {
        if (!remote) return;
        try {
          const parsed = typeof newVal === 'string' ? JSON.parse(newVal) : newVal;
          this.current = normalizeConfig(parsed);
          this.notify();
        } catch {
          // Ignore malformed remote payload
        }
      }
    );
  }

  private notify(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  public getSnapshot(): AppConfig {
    return structuredClone(this.current);
  }

  public getGlobal(): GlobalConfig {
    return structuredClone(this.current.global);
  }

  public getEngine(engineId: EngineId): EngineConfig {
    return structuredClone(this.current.engines[engineId]);
  }

  public updateGlobal(patch: Partial<GlobalConfig>): AppConfig {
    const next = normalizeConfig({
      ...this.current,
      global: { ...this.current.global, ...patch },
    });
    this.current = next;
    this.persist(next);
    this.notify();
    return this.getSnapshot();
  }

  public updateEngine(engineId: EngineId, patch: Partial<EngineConfig>): AppConfig {
    const next = normalizeConfig({
      ...this.current,
      engines: {
        ...this.current.engines,
        [engineId]: { ...this.current.engines[engineId], ...patch },
      },
    });
    this.current = next;
    this.persist(next);
    this.notify();
    return this.getSnapshot();
  }

  public reset(): AppConfig {
    const defaults = createDefaultConfig();
    this.current = defaults;
    this.persist(defaults);
    this.notify();
    return this.getSnapshot();
  }

  public exportJson(): string {
    return JSON.stringify(this.current, null, 2);
  }

  public importJson(jsonText: string): AppConfig {
    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('配置格式无效：根节点必须是 JSON 对象');
    }
    const obj = parsed as Record<string, unknown>;
    if (!obj.global && !obj.engines) {
      throw new Error('配置格式无效：缺少 global 或 engines 字段');
    }
    const normalized = normalizeConfig(obj);
    this.current = normalized;
    this.persist(normalized);
    this.notify();
    return this.getSnapshot();
  }

  public subscribe(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public destroy(): void {
    this.listeners.clear();
    if (this.gmListenerId !== null && typeof GM_removeValueChangeListener === 'function') {
      GM_removeValueChangeListener(this.gmListenerId);
      this.gmListenerId = null;
    }
  }
}
