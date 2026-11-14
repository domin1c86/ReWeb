# ReWeb 搜索引擎排版增强

用于将主流搜索引擎结果页重新排版为居中单列 / 双列 / 三列 / 四列卡片布局的 Tampermonkey / Violentmonkey 油猴脚本。

## 支持的搜索引擎

- **Google** (`google.com` 及各地区域名 `/search*`)
- **微软必应** (`www.bing.com`, `cn.bing.com`, `www4.bing.com`)
- **百度** (`www.baidu.com`)
- **搜狗** (`www.sogou.com`，含搜狐默认搜索入口)
- **360搜索** (`www.so.com`)
- **DuckDuckGo** (`duckduckgo.com`, `html.duckduckgo.com`)

## 核心功能

- **多列卡片重排**：支持 `原始模式`、`单列模式`、`单列居中`、`双列居中`（默认）、`三列`、`四列`。
- **AI 模块单独置顶通栏**：自动识别各引擎 AI 概览 / 智能回答卡片并置于顶部，多列模式下默认占满全部列宽。
- **隐藏右侧栏与去广告**：支持一键隐藏右侧广告/知识图谱/相关搜索栏，并过滤商业推广条目。
- **引擎专属配置 & 全局配置**：
  - 支持标记当前引擎不支持的特性（如 `Lite 显示样式` 仅百度支持，`移除搜索预测` 在 DuckDuckGo 上标记为不支持）。
  - 支持异步/同步去重定向、站点/关键词/正则黑名单拦截、自动翻页、Favicon 补全、序号编号、移除链接下划线、护眼模式、暗黑模式、自定义背景图，以及**内置离线 Less.js** 自定义样式表编译。

## 构建与安装

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

构建产物位于 `dist/reweb-search-layout.user.js`。

### 安装到 Tampermonkey / Violentmonkey

1. 打开浏览器扩展 **Tampermonkey** 或 **Violentmonkey** 的管理面板。
2. 点击「添加新脚本」并将 `dist/reweb-search-layout.user.js` 的内容完整粘贴保存（或开启扩展的“允许访问文件网址”后直接将 `.user.js` 文件拖入浏览器安装）。
3. 打开任意支持的搜索引擎搜索结果页，点击右下角 **「排版设置」** 悬浮按钮或油猴菜单即可随时调整配置。
