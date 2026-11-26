import type { AppConfig, EngineCapabilities, EngineConfig, EngineId, GlobalConfig } from '../types/config';

export const CONFIG_SCHEMA_VERSION = 1;
export const WHITE_BACKGROUND = '#ffffff';
export const WARM_BACKGROUND = '#fff8ed';

export const ENGINE_ORDER: EngineId[] = [
  'baidu',
  'google',
  'bing',
  'sogou',
  'so',
  'duckduckgo',
];

export const ENGINE_LABELS: Record<EngineId, string> = {
  baidu: '百度',
  google: 'Google',
  bing: '微软必应',
  sogou: '搜狗 (含搜狐)',
  so: '360搜索',
  duckduckgo: 'DuckDuckGo',
};

export const ENGINE_CAPABILITIES: Record<EngineId, EngineCapabilities> = {
  baidu: {
    id: 'baidu',
    label: '百度',
    removePrediction: { supported: true },
    liteStyle: { supported: true },
    eyeCareMode: { supported: true },
    layoutModes: { supported: true },
    pinAiFullWidth: { supported: true },
    backgroundImage: { supported: true },
    customLess: { supported: true },
    redirectResolve: { supported: true },
    autoPaging: { supported: true },
    rightSidebar: { supported: true },
  },
  google: {
    id: 'google',
    label: 'Google',
    removePrediction: { supported: true },
    liteStyle: { supported: false, reason: '仅百度支持 Lite 显示样式，Google 页面无需此项' },
    eyeCareMode: { supported: true },
    layoutModes: { supported: true },
    pinAiFullWidth: { supported: true },
    backgroundImage: { supported: true },
    customLess: { supported: true },
    redirectResolve: { supported: true },
    autoPaging: { supported: true },
    rightSidebar: { supported: true },
  },
  bing: {
    id: 'bing',
    label: '微软必应',
    removePrediction: { supported: true },
    liteStyle: { supported: false, reason: '仅百度支持 Lite 显示样式，Bing 页面不支持' },
    eyeCareMode: { supported: true },
    layoutModes: { supported: true },
    pinAiFullWidth: { supported: true },
    backgroundImage: { supported: true },
    customLess: { supported: true },
    redirectResolve: { supported: true },
    autoPaging: { supported: true },
    rightSidebar: { supported: true },
  },
  sogou: {
    id: 'sogou',
    label: '搜狗 (含搜狐)',
    removePrediction: { supported: true },
    liteStyle: { supported: false, reason: '仅百度支持 Lite 显示样式，搜狗页面不支持' },
    eyeCareMode: { supported: true },
    layoutModes: { supported: true },
    pinAiFullWidth: { supported: true },
    backgroundImage: { supported: true },
    customLess: { supported: true },
    redirectResolve: { supported: true },
    autoPaging: { supported: true },
    rightSidebar: { supported: true },
  },
  so: {
    id: 'so',
    label: '360搜索',
    removePrediction: { supported: true },
    liteStyle: { supported: false, reason: '仅百度支持 Lite 显示样式，360搜索不支持' },
    eyeCareMode: { supported: true },
    layoutModes: { supported: true },
    pinAiFullWidth: { supported: true },
    backgroundImage: { supported: true },
    customLess: { supported: true },
    redirectResolve: { supported: true },
    autoPaging: { supported: true },
    rightSidebar: { supported: true },
  },
  duckduckgo: {
    id: 'duckduckgo',
    label: 'DuckDuckGo',
    removePrediction: { supported: false, reason: 'DuckDuckGo 默认无强干扰热词预测，当前引擎不支持' },
    liteStyle: { supported: false, reason: '仅百度支持 Lite 显示样式，DuckDuckGo 不支持' },
    eyeCareMode: { supported: true },
    layoutModes: { supported: true },
    pinAiFullWidth: { supported: true },
    backgroundImage: { supported: true },
    customLess: { supported: true },
    redirectResolve: { supported: true },
    autoPaging: { supported: true },
    rightSidebar: { supported: true },
  },
};

export function createDefaultEngineConfig(engineId: EngineId): EngineConfig {
  return {
    removePrediction: engineId === 'baidu',
    liteStyle: false,
    eyeCareMode: false,
    layoutEnabled: true,
    layoutMode: 'double-center',
    pinAiFullWidth: true,
    backgroundEnabled: false,
    backgroundUrl: '',
    backgroundOpacity: 0.92,
    backgroundBlur: 0,
    customLessEnabled: false,
    customLessCode: '',
  };
}

export function createDefaultGlobalConfig(): GlobalConfig {
  return {
    debugLog: false,
    resolveRedirects: false,
    removeAds: true,
    autoPaging: false,
    enableFavicon: true,
    showRightSidebar: false,
    enableNumbering: false,
    removeUnderline: true,
    darkMode: false,
    pageBackgroundColor: WHITE_BACKGROUND,
    blockerEnabled: false,
    blockerRules: [],
    customLessEnabled: false,
    customLessCode: '',
  };
}

export function createDefaultConfig(): AppConfig {
  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    global: createDefaultGlobalConfig(),
    engines: {
      baidu: createDefaultEngineConfig('baidu'),
      google: createDefaultEngineConfig('google'),
      bing: createDefaultEngineConfig('bing'),
      sogou: createDefaultEngineConfig('sogou'),
      so: createDefaultEngineConfig('so'),
      duckduckgo: createDefaultEngineConfig('duckduckgo'),
    },
  };
}
