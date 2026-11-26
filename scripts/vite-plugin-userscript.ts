import type { Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface UserscriptOptions {
  fileName: string;
  metaFileName: string;
}

function buildUserscriptBanner(version: string): string {
  return [
    '// ==UserScript==',
    '// @name         ReWeb 搜索引擎排版增强',
    '// @namespace    https://github.com/reweb/search-layout',
    `// @version      ${version}`,
    '// @description  重排 Google、Bing、百度、搜狗、360搜索、DuckDuckGo 为居中单列/多列卡片布局，AI回答置顶通栏占满全列，支持隐藏右侧栏/广告、去重定向、自动翻页、暗黑/护眼模式、黑名单拦截与离线 Less.js 自定义样式。',
    '// @author       ReWeb',
    '// @license      MIT',
    '// @match        https://www.google.com/search*',
    '// @match        https://www.google.com.hk/search*',
    '// @match        https://www.google.co.jp/search*',
    '// @match        https://www.google.co.uk/search*',
    '// @match        https://www.google.com.tw/search*',
    '// @match        https://www.google.com.sg/search*',
    '// @match        https://www.google.de/search*',
    '// @match        https://www.google.fr/search*',
    '// @match        https://www.google.ca/search*',
    '// @match        https://www.google.com.au/search*',
    '// @include      /^https:\\/\\/www\\.google\\.[a-z.]+\\/search/',
    '// @match        https://www.bing.com/*',
    '// @match        https://cn.bing.com/*',
    '// @match        https://www4.bing.com/*',
    '// @match        https://www.baidu.com/*',
    '// @match        https://www.sogou.com/*',
    '// @match        https://www.so.com/*',
    '// @match        https://duckduckgo.com/*',
    '// @match        https://html.duckduckgo.com/*',
    '// @run-at       document-start',
    '// @noframes',
    '// @grant        GM_getValue',
    '// @grant        GM_setValue',
    '// @grant        GM_deleteValue',
    '// @grant        GM_addValueChangeListener',
    '// @grant        GM_removeValueChangeListener',
    '// @grant        GM_registerMenuCommand',
    '// @grant        GM_xmlhttpRequest',
    '// @grant        GM_addStyle',
    '// @connect      *',
    '// ==/UserScript==',
    '',
  ].join('\n');
}

export function userscriptBannerPlugin(options: UserscriptOptions): Plugin {
  let version = '1.0.0';
  try {
    const pkgRaw = readFileSync(resolve(process.cwd(), 'package.json'), 'utf8');
    const pkg = JSON.parse(pkgRaw) as { version?: string };
    if (pkg.version) version = pkg.version;
  } catch {
    // Fallback to default version when package.json cannot be read
  }

  const banner = buildUserscriptBanner(version);

  return {
    name: 'reweb-userscript-banner',
    generateBundle(_outputOptions, bundle) {
      for (const [key, asset] of Object.entries(bundle)) {
        if (asset.type === 'chunk' && key === options.fileName) {
          asset.code = `${banner}\n${asset.code}`;
        }
      }
      this.emitFile({
        type: 'asset',
        fileName: options.metaFileName,
        source: banner,
      });
    },
  };
}
