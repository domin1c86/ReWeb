# ReWeb

English · [简体中文](README_ZH.md)

ReWeb is a userscript for people who want to scan more search results on a wide screen. It turns results into a centered, two-column grid by default, gives the search engine’s own AI answer a full row, and appends the next page as you scroll. You can choose a different layout for each engine.

**Supported web searches:** Google (including regional domains), Bing, Baidu, Sogou (including the Sohu search entry), 360 Search, and DuckDuckGo (including its HTML results page).

![Bing web results with an AI overview above two result cards and the ReWeb settings button in the lower right](reports/2026-11-26-search-layout/bing-after.jpg)

## Install

1. Install Violentmonkey or Tampermonkey in your browser.
2. Download or clone this repository. With Node.js and pnpm installed, run these commands from the repository root:

   ```sh
   pnpm install
   pnpm build
   ```

3. Open `dist/reweb-search-layout.user.js` in a text editor. In your userscript manager, create a new script, replace the editor contents with the **entire built file**, and save. If you already have the built file, start here.
4. Run a web search on a supported engine or refresh an existing results tab. The **排版设置** (Layout settings) button appears in the lower-right corner. You can also open the panel from the userscript manager’s menu.

## Choose what changes

| In the settings panel | What you can do |
| --- | --- |
| **引擎配置项** · Per engine | Choose original, single, centered single, centered double, triple, or quadruple columns. Pin a recognized AI answer across all columns. Narrow windows automatically use fewer columns. |
| **引擎配置项** · Appearance | Enable eye-care mode or use a local image or image URL as wallpaper. Adjust card opacity and background blur. Baidu also offers a Lite layout. Search prediction removal is available on all supported engines except DuckDuckGo. |
| **全局配置项** · Results and links | Hide detected ads, toggle the right sidebar, resolve supported redirect links, show site icons or result numbers, and remove link underlines. Ads are filtered and the sidebar is hidden by default. |
| **全局配置项** · Colors | Use pure white (default), warm white, or a custom light background. Switch on dark mode for results and the settings panel. |
| **全局配置项** · Continuous scrolling | Leave **滚动到底部自动翻页** enabled to append results when you approach the bottom. On supported DuckDuckGo pages, ReWeb activates the native “More results” button. |

![Per-engine controls showing the layout choices, full-width AI toggle, wallpaper, and Baidu Lite mode](docs/screenshots/engine.png)

![Global controls for background color, ads, automatic paging, site icons, sidebar, numbering, and dark mode](docs/screenshots/global.png)

On link-paginated engines, a divider marks where the appended results begin. This screenshot shows the page boundary in a local Bing test page.

![The last result on page one, a Page 2 divider, and the first appended result](docs/screenshots/auto-paging.png)

## Filter and customize

- Under **全局配置项**, enable **拦截功能** to hide matching results. Enter one domain, wildcard, keyword, or regular expression per line (for example, `*.example.com` or `/sponsored/i`), then click **保存屏蔽规则**. You can also block a domain from a result card.
- Enable **自定义样式表** under either tab for global or per-engine CSS and Less. Click **编译并应用** to apply your edits. The bundled Less compiler works offline.
- Switches and layout choices apply immediately. Use **导出配置** and **导入配置** at the bottom of the panel to back up or restore your settings as JSON.

![Dark settings panel with example blocking rules and the Less editor](docs/screenshots/filters.png)

## Report a problem

I use Google and Bing most often, so I encounter fewer layout variants and issues on the other engines. Reports from those engines are especially welcome. Open an issue in this repository using the [bug report template](.github/ISSUE_TEMPLATE/bug_report.md). A public search query and a screenshot showing the affected section help me reproduce it.

**Example report (illustrative)**

```text
Title: [Sogou] Scrolling to the bottom repeats page two
Search: www.sogou.com · “TypeScript array map” · web results · Chinese
Environment: Windows 11 · Chrome 142 · Violentmonkey 2.31 · ReWeb 1.0.0
Settings: Centered double columns, automatic paging on, sidebar off
Steps: Run the search. Scroll past the Page 2 divider, then scroll to the bottom again.
Expected: Page 3 appears below page 2.
Actual: The first result from page 2 appears again.
Evidence: Attach a screenshot showing the divider and the repeated result.
```
