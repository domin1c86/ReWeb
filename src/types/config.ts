export type EngineId = 'baidu' | 'google' | 'bing' | 'sogou' | 'so' | 'duckduckgo';

export type LayoutMode =
  | 'original'
  | 'single'
  | 'single-center'
  | 'double-center'
  | 'triple'
  | 'quad';

export interface EngineConfig {
  /** 独有1: 移除搜索预测（下拉热词联想 / 相关推荐） */
  removePrediction: boolean;
  /** 独有2: Lite 显示样式（仅百度支持） */
  liteStyle: boolean;
  /** 护眼模式 */
  eyeCareMode: boolean;
  /** 显示模式优化开关 */
  layoutEnabled: boolean;
  /** 排版列数模式 */
  layoutMode: LayoutMode;
  /** AI 模块置顶并默认占满所有列 */
  pinAiFullWidth: boolean;
  /** 背景图开关 */
  backgroundEnabled: boolean;
  /** 背景图 URL 或 Data URL */
  backgroundUrl: string;
  /** 卡片透明度 (0.6 ~ 1) */
  backgroundOpacity: number;
  /** 背景模糊半径 (px) */
  backgroundBlur: number;
  /** 当前引擎专属自定义 Less/CSS 开关 */
  customLessEnabled: boolean;
  /** 当前引擎专属 Less/CSS 源码 */
  customLessCode: string;
}

export interface GlobalConfig {
  /** 开启调试日志输出 */
  debugLog: boolean;
  /** 附加0: 是否处理重定向问题-按需开启 */
  resolveRedirects: boolean;
  /** 附加1: 去广告功能 */
  removeAds: boolean;
  /** 附加2: 自动翻页 */
  autoPaging: boolean;
  /** 附加3: 启用Favicon */
  enableFavicon: boolean;
  /** 附加4: 显示右侧栏 (默认 false 隐藏右侧广告与相关搜索) */
  showRightSidebar: boolean;
  /** 附加5: 编号功能-建议关闭 */
  enableNumbering: boolean;
  /** 附加6: 移除文字下划线-建议开启 */
  removeUnderline: boolean;
  /** 附加7: 暗黑主题色-暗黑模式开启 */
  darkMode: boolean;
  pageBackgroundColor: string;
  /** 拦截功能-按需开启 */
  blockerEnabled: boolean;
  /** 域名/通配符/关键词/正则屏蔽规则 */
  blockerRules: string[];
  /** 全局自定义样式表-支持Less.js 开关 */
  customLessEnabled: boolean;
  /** 全局 Less/CSS 源码 */
  customLessCode: string;
}

export interface AppConfig {
  schemaVersion: number;
  global: GlobalConfig;
  engines: Record<EngineId, EngineConfig>;
}

export interface FeatureCapability {
  supported: boolean;
  reason?: string;
}

export interface EngineCapabilities {
  id: EngineId;
  label: string;
  removePrediction: FeatureCapability;
  liteStyle: FeatureCapability;
  eyeCareMode: FeatureCapability;
  layoutModes: FeatureCapability;
  pinAiFullWidth: FeatureCapability;
  backgroundImage: FeatureCapability;
  customLess: FeatureCapability;
  redirectResolve: FeatureCapability;
  autoPaging: FeatureCapability;
  rightSidebar: FeatureCapability;
}
