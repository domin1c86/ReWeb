import { compileLess } from '../features/lessCompiler';
import { ENGINE_CAPABILITIES, ENGINE_LABELS, ENGINE_ORDER, WARM_BACKGROUND, WHITE_BACKGROUND } from '../storage/defaults';
import type { ConfigStore } from '../storage/store';
import type { EngineId, LayoutMode } from '../types/config';
import { getPanelStyles } from './panelStyles';

const LAYOUT_OPTIONS: Array<{ value: LayoutMode; label: string }> = [
  { value: 'original', label: '原始模式' },
  { value: 'single', label: '单列模式' },
  { value: 'single-center', label: '单列居中' },
  { value: 'double-center', label: '双列居中' },
  { value: 'triple', label: '三列' },
  { value: 'quad', label: '四列' },
];

type ActiveTab = 'engine' | 'global';

export interface PanelCallbacks {
  getActiveEngineId: () => EngineId;
  getBlockedCount: () => number;
  onPreviewBackground?: (opacity: number, blur: number) => void;
}

export class SettingsPanel {
  private host: HTMLElement | null = null;
  private shadow: ShadowRoot | null = null;
  private dialog: HTMLDialogElement | null = null;
  private bodyEl: HTMLElement | null = null;
  private titleEl: HTMLElement | null = null;
  private tabEngineBtn: HTMLButtonElement | null = null;
  private tabGlobalBtn: HTMLButtonElement | null = null;
  private resetBtnEl: HTMLButtonElement | null = null;
  private activeTab: ActiveTab = 'engine';
  private editingEngineId: EngineId;
  private openTips = new Set<string>();
  private confirmResetPending = false;
  private footerStatusEl: HTMLElement | null = null;

  constructor(
    private readonly store: ConfigStore,
    private readonly callbacks: PanelCallbacks
  ) {
    this.editingEngineId = callbacks.getActiveEngineId();
  }

  public open(initialTab?: ActiveTab): void {
    this.editingEngineId = this.callbacks.getActiveEngineId();
    if (initialTab) {
      this.activeTab = initialTab;
    }
    this.ensureMounted();
    this.syncThemeAttribute();
    this.renderBody();
    if (this.dialog && !this.dialog.open) {
      if (typeof this.dialog.showModal === 'function') {
        this.dialog.showModal();
      } else {
        this.dialog.setAttribute('open', '');
      }
    }
  }

  public close(): void {
    this.clearResetConfirmation();
    if (this.dialog?.open) {
      if (typeof this.dialog.close === 'function') {
        this.dialog.close();
      } else {
        this.dialog.removeAttribute('open');
      }
    }
  }

  private clearResetConfirmation(): void {
    if (!this.confirmResetPending) return;
    this.confirmResetPending = false;
    if (this.resetBtnEl) {
      this.resetBtnEl.textContent = '恢复默认';
    }
    this.setFooterStatus('修改即自动保存并实时生效');
  }

  public syncThemeAttribute(): void {
    if (!this.host) return;
    if (this.store.getGlobal().darkMode) {
      this.host.setAttribute('data-theme', 'dark');
    } else {
      this.host.removeAttribute('data-theme');
    }
  }

  private ensureMounted(): void {
    if (this.host?.isConnected && this.dialog) return;

    this.host = document.createElement('div');
    this.host.id = 'reweb-settings-host';
    this.shadow = this.host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = getPanelStyles();
    this.shadow.appendChild(style);

    const dialog = document.createElement('dialog');
    dialog.className = 'rw-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'rw-modal-title');

    // Light-dismiss fallback for browsers without native closedby="any"
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent): boolean => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          this.close();
        }
        pressedOutside = false;
      });
    }

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      this.clearResetConfirmation();
    });

    // Header
    const header = document.createElement('div');
    header.className = 'rw-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'rw-title-wrap';
    const title = document.createElement('h1');
    title.className = 'rw-title';
    title.id = 'rw-modal-title';
    title.textContent = 'ReWeb 搜索排版设置';
    const subtitle = document.createElement('p');
    subtitle.className = 'rw-subtitle';
    subtitle.textContent = '支持多列卡片排版、AI 置顶通栏、隐藏右侧栏与离线 Less.js';
    titleWrap.append(title, subtitle);
    this.titleEl = title;

    const tabs = document.createElement('div');
    tabs.className = 'rw-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '设置分类');
    tabs.setAttribute('focusgroup', 'tablist nomemory');

    const tabEngine = document.createElement('button');
    tabEngine.type = 'button';
    tabEngine.id = 'rw-tab-engine';
    tabEngine.className = 'rw-tab-btn';
    tabEngine.setAttribute('role', 'tab');
    tabEngine.textContent = '引擎配置项';
    tabEngine.addEventListener('click', () => {
      this.activeTab = 'engine';
      this.renderBody();
    });

    const tabGlobal = document.createElement('button');
    tabGlobal.type = 'button';
    tabGlobal.id = 'rw-tab-global';
    tabGlobal.className = 'rw-tab-btn';
    tabGlobal.setAttribute('role', 'tab');
    tabGlobal.textContent = '全局配置项';
    tabGlobal.addEventListener('click', () => {
      this.activeTab = 'global';
      this.renderBody();
    });

    tabs.addEventListener('keydown', (e) => {
      let nextTab: ActiveTab | null = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        nextTab = this.activeTab === 'engine' ? 'global' : 'engine';
      } else if (e.key === 'Home') {
        nextTab = 'engine';
      } else if (e.key === 'End') {
        nextTab = 'global';
      }
      if (!nextTab) return;
      e.preventDefault();
      this.activeTab = nextTab;
      this.renderBody();
      const targetBtn = nextTab === 'engine' ? tabEngine : tabGlobal;
      targetBtn.focus();
    });

    this.tabEngineBtn = tabEngine;
    this.tabGlobalBtn = tabGlobal;
    tabs.append(tabEngine, tabGlobal);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'rw-close-btn';
    closeBtn.setAttribute('aria-label', '关闭设置面板');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.close());

    header.append(titleWrap, tabs, closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'rw-body';
    body.setAttribute('role', 'tabpanel');
    this.bodyEl = body;

    // Footer
    const footer = this.buildFooter();

    dialog.append(header, body, footer);
    this.shadow.appendChild(dialog);
    this.dialog = dialog;

    (document.body ?? document.documentElement).appendChild(this.host);
  }

  private buildFooter(): HTMLElement {
    const footer = document.createElement('div');
    footer.className = 'rw-footer';

    const status = document.createElement('span');
    status.className = 'rw-status-msg';
    status.textContent = '修改即自动保存并实时生效';
    this.footerStatusEl = status;

    const actions = document.createElement('div');
    actions.className = 'rw-footer-actions';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'rw-btn';
    exportBtn.textContent = '导出配置';
    exportBtn.addEventListener('click', () => {
      const json = this.store.exportJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reweb-search-config.json';
      a.click();
      URL.revokeObjectURL(url);
      this.setFooterStatus('已导出配置 JSON 文件', 'success');
    });

    const importInput = document.createElement('input');
    importInput.type = 'file';
    importInput.accept = '.json,application/json';
    importInput.style.display = 'none';
    importInput.addEventListener('change', async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        this.store.importJson(text);
        this.renderBody();
        this.setFooterStatus('配置导入成功', 'success');
      } catch (err) {
        this.setFooterStatus((err as Error).message || '导入失败', 'error');
      } finally {
        importInput.value = '';
      }
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'rw-btn';
    importBtn.textContent = '导入配置';
    importBtn.addEventListener('click', () => importInput.click());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'rw-btn danger';
    resetBtn.textContent = '恢复默认';
    this.resetBtnEl = resetBtn;
    resetBtn.addEventListener('click', () => {
      if (!this.confirmResetPending) {
        this.confirmResetPending = true;
        resetBtn.textContent = '再次点击确认重置';
        this.setFooterStatus('请再次点击以确认恢复全部默认设置', 'error');
        return;
      }
      this.confirmResetPending = false;
      resetBtn.textContent = '恢复默认';
      this.store.reset();
      this.renderBody();
      this.setFooterStatus('已恢复全部默认配置', 'success');
    });

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'rw-btn primary';
    doneBtn.textContent = '完成';
    doneBtn.addEventListener('click', () => this.close());

    actions.append(exportBtn, importInput, importBtn, resetBtn, doneBtn);
    footer.append(status, actions);
    return footer;
  }

  private setFooterStatus(message: string, kind: 'normal' | 'success' | 'error' = 'normal'): void {
    if (!this.footerStatusEl) return;
    this.footerStatusEl.textContent = message;
    this.footerStatusEl.className = `rw-status-msg ${kind === 'normal' ? '' : kind}`.trim();
  }

  private renderBody(): void {
    if (!this.bodyEl || !this.tabEngineBtn || !this.tabGlobalBtn) return;

    const isEngine = this.activeTab === 'engine';
    this.tabEngineBtn.setAttribute('aria-selected', String(isEngine));
    this.tabEngineBtn.tabIndex = isEngine ? 0 : -1;
    this.tabEngineBtn.toggleAttribute('focusgroupstart', isEngine);

    this.tabGlobalBtn.setAttribute('aria-selected', String(!isEngine));
    this.tabGlobalBtn.tabIndex = !isEngine ? 0 : -1;
    this.tabGlobalBtn.toggleAttribute('focusgroupstart', !isEngine);

    this.bodyEl.setAttribute('aria-labelledby', isEngine ? 'rw-tab-engine' : 'rw-tab-global');
    this.bodyEl.replaceChildren();
    if (isEngine) {
      if (this.titleEl) {
        this.titleEl.textContent = `${ENGINE_LABELS[this.editingEngineId]}配置项`;
      }
      this.renderEngineTab(this.bodyEl);
    } else {
      if (this.titleEl) {
        this.titleEl.textContent = '全局配置项（适用于所有搜索引擎）';
      }
      this.renderGlobalTab(this.bodyEl);
    }
  }

  private renderEngineTab(root: HTMLElement): void {
    const engineId = this.editingEngineId;
    const cfg = this.store.getEngine(engineId);
    const cap = ENGINE_CAPABILITIES[engineId];

    // Engine quick-switcher bar
    const switcher = document.createElement('div');
    switcher.className = 'rw-engine-switcher';
    for (const id of ENGINE_ORDER) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rw-engine-pill ${id === engineId ? 'active' : ''}`.trim();
      btn.textContent =
        id === this.callbacks.getActiveEngineId()
          ? `${ENGINE_LABELS[id]} (当前)`
          : ENGINE_LABELS[id];
      btn.addEventListener('click', () => {
        this.editingEngineId = id;
        this.renderBody();
      });
      switcher.appendChild(btn);
    }
    root.appendChild(switcher);

    const card = document.createElement('div');
    card.className = 'rw-card';

    const heading = document.createElement('h2');
    heading.className = 'rw-group-label';
    heading.textContent = '显示设置项：';
    card.appendChild(heading);

    // 独有1 - 移除搜索预测
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-pred`,
        label: '独有1-移除搜索预测',
        checked: cap.removePrediction.supported ? cfg.removePrediction : false,
        supported: cap.removePrediction.supported,
        unsupportedReason: cap.removePrediction.reason,
        helpText: '隐藏搜索引擎输入框下拉热词推荐、大家还在搜与相关预测建议区域。',
        onChange: (val) => this.store.updateEngine(engineId, { removePrediction: val }),
      })
    );

    // 独有2 - Lite 显示样式
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-lite`,
        label: `独有2-${ENGINE_LABELS[engineId]}Lite显示样式`,
        checked: cap.liteStyle.supported ? cfg.liteStyle : false,
        supported: cap.liteStyle.supported,
        unsupportedReason: cap.liteStyle.reason,
        helpText: '精简百度页面顶部统计栏、反馈浮标与页脚冗余元素，保留核心搜索结果。',
        onChange: (val) => this.store.updateEngine(engineId, { liteStyle: val }),
      })
    );

    card.appendChild(this.createDivider());

    // 护眼模式
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-eyecare`,
        label: `${ENGINE_LABELS[engineId]}护眼模式`,
        checked: cfg.eyeCareMode,
        supported: cap.eyeCareMode.supported,
        helpText: '启用温和低蓝光米黄纸质背景与护眼卡片配色（若开启全局暗黑模式则以暗黑模式优先）。',
        onChange: (val) => this.store.updateEngine(engineId, { eyeCareMode: val }),
      })
    );

    card.appendChild(this.createDivider());

    // 显示模式优化 + Radio 选项
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-layout-enabled`,
        label: '显示模式优化',
        checked: cfg.layoutEnabled,
        supported: cap.layoutModes.supported,
        helpText: '将搜索引擎结果从左侧窄栏重排为图三样式的居中多列圆角卡片布局。',
        onChange: (val) => {
          this.store.updateEngine(engineId, { layoutEnabled: val });
          this.renderBody();
        },
      })
    );

    const radioGroup = document.createElement('div');
    radioGroup.className = 'rw-radio-group';
    radioGroup.setAttribute('role', 'radiogroup');
    radioGroup.setAttribute('aria-label', '显示模式选择');
    for (const opt of LAYOUT_OPTIONS) {
      const lbl = document.createElement('label');
      lbl.className = 'rw-radio-item';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = `layout-mode-${engineId}`;
      radio.value = opt.value;
      radio.checked = cfg.layoutMode === opt.value;
      radio.disabled = !cfg.layoutEnabled;
      radio.addEventListener('change', () => {
        if (radio.checked) {
          this.store.updateEngine(engineId, { layoutMode: opt.value });
        }
      });
      const textSpan = document.createElement('span');
      textSpan.textContent = opt.label;
      lbl.append(radio, textSpan);
      radioGroup.appendChild(lbl);
    }
    card.appendChild(radioGroup);

    // AI 模块置顶占满全列
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-pin-ai`,
        label: 'AI 回答独立置顶并占满所有列',
        checked: cfg.pinAiFullWidth,
        supported: cap.pinAiFullWidth.supported,
        helpText: '自动识别当前引擎的 AI 概览 / 智能回答卡片并置于结果最顶端，多列模式下横跨全部列宽。',
        onChange: (val) => this.store.updateEngine(engineId, { pinAiFullWidth: val }),
      })
    );

    // 背景图选项
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-bg-enabled`,
        label: '背景图选项：',
        checked: cfg.backgroundEnabled,
        supported: cap.backgroundImage.supported,
        noIndent: true,
        onChange: (val) => {
          this.store.updateEngine(engineId, { backgroundEnabled: val });
          this.renderBody();
        },
      })
    );

    if (cfg.backgroundEnabled) {
      card.appendChild(this.createBackgroundSubpanel(engineId, cfg.backgroundUrl, cfg.backgroundOpacity, cfg.backgroundBlur));
    }

    card.appendChild(this.createDivider());

    // 当前引擎自定义 Less.js
    card.appendChild(
      this.createToggleRow({
        id: `eng-${engineId}-less-enabled`,
        label: '自定义样式表-支持Less.js：',
        checked: cfg.customLessEnabled,
        supported: cap.customLess.supported,
        noIndent: true,
        helpText: '仅作用于当前搜索引擎，使用内置离线 Less 编译器实时生成样式。',
        onChange: (val) => {
          this.store.updateEngine(engineId, { customLessEnabled: val });
          this.renderBody();
        },
      })
    );

    if (cfg.customLessEnabled) {
      card.appendChild(
        this.createLessEditorSubpanel({
          id: `eng-less-code-${engineId}`,
          initialCode: cfg.customLessCode,
          placeholder: `// 编写仅针对 ${ENGINE_LABELS[engineId]} 的 Less / CSS 规则\n@card-radius: 14px;\n[data-reweb-card="1"] {\n  border-radius: @card-radius !important;\n}`,
          onApply: (code) => {
            this.store.updateEngine(engineId, { customLessCode: code });
          },
        })
      );
    }

    root.appendChild(card);
  }

  private renderGlobalTab(root: HTMLElement): void {
    const globalCfg = this.store.getGlobal();

    const card = document.createElement('div');
    card.className = 'rw-card';
    const colors = document.createElement('fieldset');
    colors.className = 'rw-background-colors';
    const legend = document.createElement('legend');
    legend.textContent = '浅色页面背景';
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.id = 'rw-page-color';
    picker.value = globalCfg.pageBackgroundColor;
    const label = document.createElement('label');
    label.htmlFor = picker.id;
    label.textContent = '自定义';
    colors.append(legend);
    const applyColor = (value: string) => {
      this.store.updateGlobal({ pageBackgroundColor: value });
      picker.value = value;
      for (const preset of colors.querySelectorAll<HTMLButtonElement>('button')) {
        preset.setAttribute('aria-pressed', String(preset.value === value));
      }
    };
    for (const [name, value] of [['纯白', WHITE_BACKGROUND], ['护眼暖白', WARM_BACKGROUND]]) {
      const preset = document.createElement('button');
      preset.type = 'button';
      preset.className = 'rw-btn';
      preset.textContent = name;
      preset.value = value;
      preset.setAttribute('aria-pressed', String(value === picker.value));
      preset.addEventListener('click', () => applyColor(value));
      colors.append(preset);
    }
    picker.addEventListener('change', () => applyColor(picker.value));
    colors.append(label, picker);
    card.append(colors, this.createDivider());

    // 调试项
    const debugTitle = document.createElement('h2');
    debugTitle.className = 'rw-group-label';
    debugTitle.textContent = '调试项：';
    card.appendChild(debugTitle);

    const versionRow = document.createElement('div');
    versionRow.className = 'rw-row';
    const verLabel = document.createElement('span');
    verLabel.className = 'rw-row-label';
    verLabel.textContent = '脚本版本号';
    const verBadge = document.createElement('span');
    verBadge.className = 'rw-version-badge';
    const versionStr = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0';
    verBadge.textContent = `V ${versionStr}`;
    versionRow.append(verLabel, verBadge);
    card.appendChild(versionRow);

    card.appendChild(
      this.createToggleRow({
        id: 'global-debug-log',
        label: '开启调试日志输出',
        checked: globalCfg.debugLog,
        supported: true,
        onChange: (val) => this.store.updateGlobal({ debugLog: val }),
      })
    );

    // 全局项
    const globalTitle = document.createElement('h2');
    globalTitle.className = 'rw-group-label';
    globalTitle.textContent = '全局项：';
    card.appendChild(globalTitle);

    card.appendChild(
      this.createToggleRow({
        id: 'global-redirect',
        label: '✈ 附加0.是否处理重定向问题-按需开启',
        checked: globalCfg.resolveRedirects,
        supported: true,
        helpText: '自动解码 Google/Bing/DDG 跳转参数，并通过后台并发请求还原百度、搜狗等加密跳转链接为直达目标 URL。',
        onChange: (val) => this.store.updateGlobal({ resolveRedirects: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-ads',
        label: '🚫 附加1-去广告功能',
        checked: globalCfg.removeAds,
        supported: true,
        helpText: '识别并隐藏搜索结果流中的推广卡片与右侧广告位。',
        onChange: (val) => this.store.updateGlobal({ removeAds: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-autopage',
        label: '🙃 附加2-自动翻页',
        checked: globalCfg.autoPaging,
        supported: true,
        helpText: '页面滚动接近底部时自动安全解析并追加下一页搜索结果，并保持多列卡片连续排版。',
        onChange: (val) => this.store.updateGlobal({ autoPaging: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-favicon',
        label: '🐶 附加3-启用Favicon',
        checked: globalCfg.enableFavicon,
        supported: true,
        helpText: '为缺少原生站点图标的搜索结果自动补全网站 Favicon（加载失败时自动展示矢量地球兜底图标）。',
        onChange: (val) => this.store.updateGlobal({ enableFavicon: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-sidebar',
        label: '📄 附加4-显示右侧栏',
        checked: globalCfg.showRightSidebar,
        supported: true,
        helpText: '控制右侧知识图谱、相关搜索推荐栏的显示或隐藏；关闭可彻底消除右侧干扰与留白，让多列结果居中铺满。',
        onChange: (val) => this.store.updateGlobal({ showRightSidebar: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-numbering',
        label: '🔞 附加5-编号功能-建议关闭',
        checked: globalCfg.enableNumbering,
        supported: true,
        helpText: '在每条自然搜索结果标题前显示连续序号徽章 (1, 2, 3...)。',
        onChange: (val) => this.store.updateGlobal({ enableNumbering: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-underline',
        label: '📉 附加6-移除文字下划线-建议开启',
        checked: globalCfg.removeUnderline,
        supported: true,
        helpText: '移除搜索结果标题链接的默认或悬停下划线，使卡片阅读更清爽。',
        onChange: (val) => this.store.updateGlobal({ removeUnderline: val }),
      })
    );

    card.appendChild(
      this.createToggleRow({
        id: 'global-dark',
        label: '⬛ 附加7-暗黑主题色-【暗黑模式开启】',
        checked: globalCfg.darkMode,
        supported: true,
        helpText: '为全部 6 个搜索引擎与设置面板开启高对比度深色护眼主题。',
        onChange: (val) => {
          this.store.updateGlobal({ darkMode: val });
          this.syncThemeAttribute();
        },
      })
    );

    card.appendChild(this.createDivider());

    // 拦截功能
    card.appendChild(
      this.createToggleRow({
        id: 'global-blocker',
        label: '拦截功能-按需开启',
        checked: globalCfg.blockerEnabled,
        supported: true,
        noIndent: true,
        helpText: '自定义域名/通配符/关键词/正则屏蔽规则，隐藏不想看到的内容农场或站点结果；开启后结果卡片右上角还会显示快捷屏蔽按钮。',
        onChange: (val) => {
          this.store.updateGlobal({ blockerEnabled: val });
          this.renderBody();
        },
      })
    );

    if (globalCfg.blockerEnabled) {
      card.appendChild(this.createBlockerSubpanel(globalCfg.blockerRules));
    }

    card.appendChild(this.createDivider());

    // 全局自定义样式表 Less.js
    card.appendChild(
      this.createToggleRow({
        id: 'global-less',
        label: '自定义样式表-支持Less.js：',
        checked: globalCfg.customLessEnabled,
        supported: true,
        noIndent: true,
        helpText: '作用于所有支持的搜索引擎，完全基于内置离线 Less 编译器。',
        onChange: (val) => {
          this.store.updateGlobal({ customLessEnabled: val });
          this.renderBody();
        },
      })
    );

    if (globalCfg.customLessEnabled) {
      card.appendChild(
        this.createLessEditorSubpanel({
          id: 'global-less-code',
          initialCode: globalCfg.customLessCode,
          placeholder:
            '// 全局 Less / CSS 规则，作用于所有支持的搜索引擎\n@border-hover: #3b82f6;\n[data-reweb-card="1"]:hover {\n  border-color: @border-hover !important;\n}',
          onApply: (code) => {
            this.store.updateGlobal({ customLessCode: code });
          },
        })
      );
    }

    root.appendChild(card);
  }

  private createToggleRow(opts: {
    id: string;
    label: string;
    checked: boolean;
    supported: boolean;
    unsupportedReason?: string;
    helpText?: string;
    noIndent?: boolean;
    onChange: (checked: boolean) => void;
  }): HTMLElement {
    const wrapper = document.createElement('div');

    const row = document.createElement('div');
    row.className = `rw-row ${opts.noIndent ? 'no-indent' : ''} ${
      opts.supported ? '' : 'disabled'
    }`.trim();

    const labelWrap = document.createElement('div');
    labelWrap.className = 'rw-row-label-wrap';

    const labelEl = document.createElement('label');
    labelEl.className = 'rw-row-label';
    labelEl.setAttribute('for', opts.id);
    labelEl.textContent = opts.label;
    labelWrap.appendChild(labelEl);

    if (!opts.supported) {
      const badge = document.createElement('span');
      badge.className = 'rw-unsupported-tag';
      badge.textContent = '当前引擎不支持';
      labelWrap.appendChild(badge);
    }

    const tipText = !opts.supported && opts.unsupportedReason ? opts.unsupportedReason : opts.helpText;
    let tipEl: HTMLElement | null = null;

    if (tipText) {
      const helpBtn = document.createElement('button');
      helpBtn.type = 'button';
      helpBtn.className = 'rw-help-btn';
      helpBtn.textContent = '?';
      helpBtn.setAttribute('aria-label', `${opts.label} 帮助说明`);
      helpBtn.setAttribute('aria-expanded', String(this.openTips.has(opts.id)));

      tipEl = document.createElement('div');
      tipEl.className = 'rw-help-tip';
      tipEl.textContent = tipText;
      tipEl.hidden = !this.openTips.has(opts.id);

      helpBtn.addEventListener('click', () => {
        const nextOpen = !this.openTips.has(opts.id);
        if (nextOpen) {
          this.openTips.add(opts.id);
        } else {
          this.openTips.delete(opts.id);
        }
        helpBtn.setAttribute('aria-expanded', String(nextOpen));
        if (tipEl) tipEl.hidden = !nextOpen;
      });
      labelWrap.appendChild(helpBtn);
    }

    const switchLabel = document.createElement('label');
    switchLabel.className = `rw-switch ${opts.supported ? '' : 'is-disabled'}`.trim();

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = opts.id;
    input.checked = opts.checked;
    input.disabled = !opts.supported;

    const track = document.createElement('span');
    track.className = 'rw-switch-track';
    track.setAttribute('aria-hidden', 'true');
    track.textContent = opts.checked ? '开启' : '关闭';

    input.addEventListener('change', () => {
      track.textContent = input.checked ? '开启' : '关闭';
      opts.onChange(input.checked);
    });

    switchLabel.append(input, track);
    row.append(labelWrap, switchLabel);
    wrapper.appendChild(row);
    if (tipEl) wrapper.appendChild(tipEl);

    return wrapper;
  }

  private createBackgroundSubpanel(
    engineId: EngineId,
    url: string,
    opacity: number,
    blur: number
  ): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'rw-subpanel';

    const inputLabel = document.createElement('label');
    inputLabel.className = 'rw-status-msg';
    inputLabel.setAttribute('for', `bg-url-${engineId}`);
    inputLabel.textContent = '背景图链接 (支持 https:// 或本地上传图片)';

    const urlRow = document.createElement('div');
    urlRow.className = 'rw-input-row';

    const urlInput = document.createElement('input');
    urlInput.type = 'url';
    urlInput.id = `bg-url-${engineId}`;
    urlInput.className = 'rw-input';
    urlInput.placeholder = 'https://example.com/wallpaper.jpg';
    urlInput.value = url;

    const applyUrlBtn = document.createElement('button');
    applyUrlBtn.type = 'button';
    applyUrlBtn.className = 'rw-btn primary';
    applyUrlBtn.textContent = '应用';
    applyUrlBtn.addEventListener('click', () => {
      this.store.updateEngine(engineId, { backgroundUrl: urlInput.value.trim() });
      this.setFooterStatus('背景图已更新', 'success');
    });

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if (file.size > 3 * 1024 * 1024) {
        this.setFooterStatus('图片超过 3MB，请压缩后再上传或使用外链 URL', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          urlInput.value = reader.result;
          this.store.updateEngine(engineId, { backgroundUrl: reader.result });
          this.setFooterStatus('本地背景图已应用', 'success');
        }
      };
      reader.readAsDataURL(file);
    });

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'rw-btn';
    uploadBtn.textContent = '选择本地图片';
    uploadBtn.addEventListener('click', () => fileInput.click());

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'rw-btn';
    clearBtn.textContent = '清除';
    clearBtn.addEventListener('click', () => {
      urlInput.value = '';
      this.store.updateEngine(engineId, { backgroundUrl: '' });
    });

    urlRow.append(urlInput, applyUrlBtn, fileInput, uploadBtn, clearBtn);

    let currentOpacity = opacity;
    let currentBlur = blur;

    const opacityRow = document.createElement('label');
    opacityRow.className = 'rw-slider-wrap';
    const opText = document.createElement('span');
    opText.textContent = `卡片不透明度 (${Math.round(opacity * 100)}%)`;
    const opRange = document.createElement('input');
    opRange.type = 'range';
    opRange.min = '0.3';
    opRange.max = '1';
    opRange.step = '0.02';
    opRange.value = String(opacity);
    opRange.addEventListener('input', () => {
      currentOpacity = Number(opRange.value);
      opText.textContent = `卡片不透明度 (${Math.round(currentOpacity * 100)}%)`;
      if (this.callbacks.onPreviewBackground) {
        this.callbacks.onPreviewBackground(currentOpacity, currentBlur);
      } else {
        this.store.updateEngine(engineId, { backgroundOpacity: currentOpacity });
      }
    });
    opRange.addEventListener('change', () => {
      currentOpacity = Number(opRange.value);
      this.store.updateEngine(engineId, { backgroundOpacity: currentOpacity });
    });
    opacityRow.append(opText, opRange);

    const blurRow = document.createElement('label');
    blurRow.className = 'rw-slider-wrap';
    const blurText = document.createElement('span');
    blurText.textContent = `背景模糊 (${blur}px)`;
    const blurRange = document.createElement('input');
    blurRange.type = 'range';
    blurRange.min = '0';
    blurRange.max = '20';
    blurRange.step = '1';
    blurRange.value = String(blur);
    blurRange.addEventListener('input', () => {
      currentBlur = Number(blurRange.value);
      blurText.textContent = `背景模糊 (${currentBlur}px)`;
      if (this.callbacks.onPreviewBackground) {
        this.callbacks.onPreviewBackground(currentOpacity, currentBlur);
      } else {
        this.store.updateEngine(engineId, { backgroundBlur: currentBlur });
      }
    });
    blurRange.addEventListener('change', () => {
      currentBlur = Number(blurRange.value);
      this.store.updateEngine(engineId, { backgroundBlur: currentBlur });
    });
    blurRow.append(blurText, blurRange);

    panel.append(inputLabel, urlRow, opacityRow, blurRow);
    return panel;
  }

  private createBlockerSubpanel(rules: string[]): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'rw-subpanel';

    const label = document.createElement('label');
    label.className = 'rw-status-msg';
    label.setAttribute('for', 'rw-blocker-rules');
    label.textContent = `每行一条规则（支持域名如 csdn.net、通配符 *.example.com、关键词或 /正则/）· 当前页已拦截 ${this.callbacks.getBlockedCount()} 条`;

    const textarea = document.createElement('textarea');
    textarea.id = 'rw-blocker-rules';
    textarea.className = 'rw-textarea';
    textarea.placeholder = 'csdn.net\n*.contentfarm.org\n/ads\\.example/';
    textarea.value = rules.join('\n');

    const actionRow = document.createElement('div');
    actionRow.className = 'rw-input-row';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'rw-btn primary';
    saveBtn.textContent = '保存屏蔽规则';
    saveBtn.addEventListener('click', () => {
      const parsed = textarea.value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      this.store.updateGlobal({ blockerRules: parsed });
      this.setFooterStatus(`已保存 ${parsed.length} 条屏蔽规则`, 'success');
      this.renderBody();
    });

    actionRow.appendChild(saveBtn);
    panel.append(label, textarea, actionRow);
    return panel;
  }

  private createLessEditorSubpanel(opts: {
    id: string;
    initialCode: string;
    placeholder: string;
    onApply: (code: string) => void;
  }): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'rw-subpanel';

    const label = document.createElement('label');
    label.className = 'rw-status-msg';
    label.setAttribute('for', opts.id);
    label.textContent = 'Less / CSS 源码（完全离线编译，禁用 JS 求值）';

    const textarea = document.createElement('textarea');
    textarea.id = opts.id;
    textarea.className = 'rw-textarea';
    textarea.placeholder = opts.placeholder;
    textarea.value = opts.initialCode;

    const statusMsg = document.createElement('span');
    statusMsg.className = 'rw-status-msg';
    statusMsg.textContent = opts.initialCode.trim() ? '就绪' : '留空则不注入自定义样式';

    const actionRow = document.createElement('div');
    actionRow.className = 'rw-input-row';

    const compileBtn = document.createElement('button');
    compileBtn.type = 'button';
    compileBtn.className = 'rw-btn primary';
    compileBtn.textContent = '编译并应用';
    compileBtn.addEventListener('click', async () => {
      const code = textarea.value;
      const result = await compileLess(code);
      if (result.ok) {
        statusMsg.className = 'rw-status-msg success';
        statusMsg.textContent = code.trim()
          ? `编译成功（输出 ${result.css.length} 字符 CSS）`
          : '已清空自定义样式';
        opts.onApply(code);
      } else {
        statusMsg.className = 'rw-status-msg error';
        statusMsg.textContent = result.line
          ? `编译错误 (第 ${result.line} 行): ${result.error}`
          : `编译错误: ${result.error}`;
      }
    });

    actionRow.append(compileBtn, statusMsg);
    panel.append(label, textarea, actionRow);
    return panel;
  }

  private createDivider(): HTMLElement {
    const div = document.createElement('div');
    div.className = 'rw-divider';
    return div;
  }
}
