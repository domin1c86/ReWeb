// ==UserScript==
// @name         ReWeb 搜索引擎排版增强
// @namespace    https://github.com/reweb/search-layout
// @version      1.0.0
// @description  重排 Google、Bing、百度、搜狗、360搜索、DuckDuckGo 为居中单列/多列卡片布局，AI回答置顶通栏占满全列，支持隐藏右侧栏/广告、去重定向、自动翻页、暗黑/护眼模式、黑名单拦截与离线 Less.js 自定义样式。
// @author       ReWeb
// @license      MIT
// @match        https://www.google.com/search*
// @match        https://www.google.com.hk/search*
// @match        https://www.google.co.jp/search*
// @match        https://www.google.co.uk/search*
// @match        https://www.google.com.tw/search*
// @match        https://www.google.com.sg/search*
// @match        https://www.google.de/search*
// @match        https://www.google.fr/search*
// @match        https://www.google.ca/search*
// @match        https://www.google.com.au/search*
// @include      /^https:\/\/www\.google\.[a-z.]+\/search/
// @match        https://www.bing.com/*
// @match        https://cn.bing.com/*
// @match        https://www4.bing.com/*
// @match        https://www.baidu.com/*
// @match        https://www.sogou.com/*
// @match        https://www.so.com/*
// @match        https://duckduckgo.com/*
// @match        https://html.duckduckgo.com/*
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @connect      *
// ==/UserScript==

(function(){"use strict";function Lr(s){try{let e=s.replace(/-/g,"+").replace(/_/g,"/");const t=e.length%4;t>0&&(e+="=".repeat(4-t));const r=atob(e),i=new Uint8Array(r.length);for(let a=0;a<r.length;a++)i[a]=r.charCodeAt(a);return new TextDecoder("utf-8").decode(i)}catch{return null}}function ae(s,e="https://example.com"){try{return new URL(s,e)}catch{return null}}function xe(s,e){const t=s.querySelectorAll("span, div, a, em, b, strong");for(const r of t){if(r.children.length>0)continue;const i=(r.textContent??"").trim();if(!(!i||i.length>16)){for(const a of e)if(i===a||i.toLowerCase()===a.toLowerCase())return!0}}return!1}function Rt(s){return s.classList.contains("reweb-page-divider")||s.classList.contains("reweb-autopager-sentinel")||s.id==="reweb-settings-host"||s.id==="reweb-trigger-host"}function Le(s){return Array.from(s.children).filter(e=>!(e instanceof HTMLElement)||e.tagName==="SCRIPT"||e.tagName==="STYLE"||e.tagName==="NOSCRIPT"||e.tagName==="TEMPLATE"||Rt(e)?!1:!!(e.textContent?.trim()||e.querySelector("img")))}function It(s,e){if(!s)return!1;const t=s.trim();return!t.startsWith("http://")&&!t.startsWith("https://")||!ae(t)?!1:!e.isOpaqueRedirectUrl(t)}function Pt(s,e){const t=e.getAttribute("mu");if(It(t,s))return t.trim();const r=s.getPrimaryLink(e);if(!r)return"";const i=r.getAttribute("data-landurl");if(It(i,s))return i.trim();const a=r.href,n=s.decodeSyncRedirect(a);return n||(s.isOpaqueRedirectUrl(a)?"":a)}function Se(s,e){const t=s.querySelector("h1 a[href], h2 a[href], h3 a[href], a[href] h3, a[href] h2");if(t){const i=t.tagName==="A"?t:t.closest("a");if(i&&i.href.startsWith("http"))return i}const r=s.querySelectorAll('a[href^="http"]');for(const i of r)if(!e||!e.test(i.hostname))return i;return r[0]??null}class Mr{id="baidu";displayName="百度";isSearchPage(e){return e.hostname!=="www.baidu.com"||e.pathname!=="/s"&&e.pathname!=="/baidu"?!1:e.searchParams.has("wd")||e.searchParams.has("word")}getLayoutRoot(e){return e.querySelector("#container")??e.querySelector("#wrapper_wrapper")}getResultsContainer(e){return e.querySelector("#content_left")}getResultItems(e){return Le(e)}classifyItem(e){if(e.matches("#page, .page_2022, .hit_top_new"))return"pagination";if(e.matches("[data-tuiguang], .ec-tuiguang, .ec_wise_ad, [data-cmatchid]")||e.querySelector(".ec-tuiguang, [data-tuiguang]")!==null||xe(e,["广告","商业推广"]))return"ad";const t=e.getAttribute("tpl")??"";return t.includes("ai")||t==="wenda_generate"||e.matches('[data-module="ai"], .ai-answer-container')||e.querySelector('[data-module="ai"], .ai-answer-header')!==null||/^(AI 回答|AI智能回答|智能回答|文心一言)/.test((e.querySelector("h2, h3, .c-title")?.textContent??"").trim())?"ai":e.matches('#rs, #rs_new, [tpl="recommend_list"], .cr-offset')?"prediction":e.matches(".result, .c-container")&&!e.matches(".result-op")?"organic":e.matches(".result-op, .c-container")?"widget":"ignore"}getPrimaryLink(e){return Se(e)}getSidebarSelectors(){return["#content_right"]}getAdSelectors(){return["[data-tuiguang]",".ec-tuiguang",".ec_wise_ad","[data-cmatchid]","#content_right [data-tuiguang]"]}getPredictionSelectors(){return[".bdsug","#rs","#rs_new",'[tpl="recommend_list"]',".cr-offset"]}getNextPageUrl(e){return Array.from(e.querySelectorAll("#page a[href], .page_2022 a[href]")).find(i=>/下一页/.test(i.textContent??""))?.href||null}extractNextPageItems(e){const t=this.getResultsContainer(e);return t?this.getResultItems(t).filter(r=>{const i=this.classifyItem(r);return i==="organic"||i==="widget"}):[]}decodeSyncRedirect(e){return null}isOpaqueRedirectUrl(e){const t=ae(e,"https://www.baidu.com");return t?t.hostname==="www.baidu.com"&&t.pathname==="/link"&&t.searchParams.has("url"):!1}getEngineResetCss(e,t){const r=[];return e.liteStyle&&r.push(`
        #foot,
        #help,
        .c-feedback,
        .head_nums_cont_outer,
        .hint_common_restop,
        .s-top-right-text,
        #s_tab .s-tab-more,
        .to-top-wrap {
          display: none !important;
        }
        #head {
          box-shadow: 0 1px 0 rgba(0, 0, 0, 0.06) !important;
        }
      `),e.layoutEnabled&&e.layoutMode!=="original"&&r.push(`
        body:has(#container.sam_newgrid) {
          max-width: 100% !important;
        }
        #container,
        #container.sam_newgrid {
          display: flex !important;
          justify-content: center !important;
          align-items: flex-start !important;
          gap: 24px !important;
          width: 100% !important;
          max-width: 100% !important;
          margin-inline: auto !important;
          padding-inline: 16px !important;
          box-sizing: border-box !important;
        }
        ${!t.showRightSidebar&&e.layoutMode!=="single"?`
          #container.sam_newgrid {
            display: block !important;
          }
          #container.sam_newgrid > #content_left {
            margin-inline: auto !important;
          }
        `:""}
        #content_left {
          width: 100% !important;
          max-width: var(--reweb-max-width, 1320px) !important;
          padding-left: 0 !important;
          margin-left: 0 !important;
          float: none !important;
          flex: 1 1 auto !important;
          min-width: 0 !important;
        }
        #content_left .c-container,
        #content_left .result,
        #content_left .result-op {
          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        #content_right {
          float: none !important;
          margin-left: 0 !important;
          flex: 0 0 340px !important;
        }
        #page {
          width: 100% !important;
          max-width: var(--reweb-max-width, 1320px) !important;
          margin-inline: auto !important;
          padding-left: 0 !important;
          display: flex !important;
          justify-content: center !important;
        }
      `),r.join(`
`)}}class Fr{id="bing";displayName="微软必应";isSearchPage(e){return/(^|\.)bing\.com$/i.test(e.hostname)?e.pathname==="/search"&&e.searchParams.has("q"):!1}getLayoutRoot(e){return e.querySelector("#b_content")}getResultsContainer(e){return e.querySelector("#b_results")}getResultItems(e){return Le(e)}classifyItem(e){return e.matches("li.b_pag, .b_pag")?"pagination":e.matches("li.b_ad, li.b_adTop, li.b_adBottom, .b_ad")||xe(e,["广告","Ad","Sponsored"])?"ad":e.matches('#b_copilot_search, .b_copilot, [data-bm*="copilot"], li.b_ans.b_mop')||e.querySelector('#b_copilot_search, .b_copilot, .cdx_ans, [aria-label*="Copilot"]')!==null?"ai":e.matches("li.b_rrsr, .b_rs")?"prediction":e.matches("li.b_algo")?"organic":e.matches("li.b_ans")?"widget":"ignore"}getPrimaryLink(e){return Se(e,/(^|\.)bing\.com$/i)}getSidebarSelectors(){return["#b_context"]}getAdSelectors(){return["li.b_ad","li.b_adTop","li.b_adBottom",".b_ad",".b_adLastChild"]}getPredictionSelectors(){return["#sa_ul",".sa_as","li.b_rrsr",".b_rs"]}getNextPageUrl(e){return e.querySelector("a.sb_pagN")?.href||null}extractNextPageItems(e){const t=this.getResultsContainer(e);return t?this.getResultItems(t).filter(r=>{const i=this.classifyItem(r);return i==="organic"||i==="widget"}):[]}decodeSyncRedirect(e){const t=ae(e,"https://www.bing.com");if(!t||!/(^|\.)bing\.com$/i.test(t.hostname)||!t.pathname.startsWith("/ck/a"))return null;const r=t.searchParams.get("u");if(!r)return null;const i=r.startsWith("a1")?r.slice(2):r,a=Lr(i);return a&&(a.startsWith("http://")||a.startsWith("https://"))?a:null}isOpaqueRedirectUrl(e){const t=ae(e,"https://www.bing.com");return t?/(^|\.)bing\.com$/i.test(t.hostname)&&t.pathname.startsWith("/ck/a"):!1}getEngineResetCss(e,t){return!e.layoutEnabled||e.layoutMode==="original"?"":`
      #b_content {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        padding-left: 16px !important;
        padding-right: 16px !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      #b_content > main {
        flex: 1 1 auto !important;
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        min-width: 0 !important;
      }
      #b_mcw:has(> #b_results) {
        width: 100% !important;
        box-sizing: border-box !important;
      }
      #b_results {
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
      }
      #b_results > li.b_pag {
        grid-column: 1 / -1 !important;
      }
      #b_context {
        margin-left: 0 !important;
        flex: 0 0 340px !important;
      }
    `}}class Or{id="duckduckgo";displayName="DuckDuckGo";isSearchPage(e){if(e.hostname!=="duckduckgo.com"&&e.hostname!=="html.duckduckgo.com")return!1;const t=e.searchParams.get("iax");return t&&t!=="web"?!1:e.searchParams.has("q")}getLayoutRoot(e){return e.querySelector("#links_wrapper")??e.querySelector(".results--main")??e.querySelector("#links")}getResultsContainer(e){return e.querySelector("ol.react-results--main")??e.querySelector("#links.results")??e.querySelector("#links")}getResultItems(e){return Le(e)}findExternalAiElements(e,t){const r=['[data-testid="duck-assist"]','[data-area="duckassist"]',".module--duckassist"],i=new Set,a=[];for(const n of r){const o=e.querySelector(n);o&&!t.contains(o)&&!i.has(o)&&(i.add(o),a.push(o))}return a}classifyItem(e){return e.matches("#more-results, .result--more, .nav-link")||e.querySelector("#more-results")?"pagination":e.matches('[data-layout="ad"], [data-testid="ad"], .result--ad')||e.querySelector('[data-testid="ad"], .badge--ad')!==null||xe(e,["Ad","广告"])?"ad":e.matches('[data-testid="duck-assist"], [data-area="duckassist"], .module--duckassist')||e.querySelector('[data-testid="duck-assist"], [data-testid="duckassist-answer-content"], [data-area="duckassist"]')!==null?"ai":e.matches('[data-layout="organic"], .result')||e.querySelector('article[data-testid="result"]')!==null?"organic":"widget"}getPrimaryLink(e){return Se(e,/(^|\.)duckduckgo\.com$/i)}getSidebarSelectors(){return['[data-area="sidebar"]',".results--sidebar",".js-sidebar-modules"]}getAdSelectors(){return['[data-layout="ad"]','[data-testid="ad"]',".result--ad",".badge--ad"]}getPredictionSelectors(){return[]}getNextPageUrl(e){const t=this.getNextForm(e);if(t)return new URL(t.getAttribute("action")||"",e.baseURI).href;const r=e.querySelector('.result--more__btn[href]:not([href^="#"])');return r&&/^https?:$/.test(r.protocol)?r.href:null}getNextForm(e){const t=e.querySelectorAll('.nav-link form[method="post" i]:has(input[name="s"])');return Array.from(t).find(r=>!r.querySelector('input[name="s"][value="0"], input[type="submit"][value*="previous" i]'))??null}getNextPageBody(e){const t=this.getNextForm(e);if(!t)return;const r=new URLSearchParams;return new FormData(t).forEach((i,a)=>{typeof i=="string"&&r.append(a,i)}),r}getLoadMoreButton(e){return e.querySelector('button#more-results:not(:disabled), a#more-results[href^="#"], button[data-testid="more-results"]:not(:disabled)')}extractNextPageItems(e){const t=this.getResultsContainer(e);return t?this.getResultItems(t).filter(r=>{const i=this.classifyItem(r);return i==="organic"||i==="widget"}):[]}decodeSyncRedirect(e){const t=ae(e,"https://duckduckgo.com");if(!t)return null;if(t.hostname.endsWith("duckduckgo.com")&&t.pathname.startsWith("/l/")){const r=t.searchParams.get("uddg");if(r&&(r.startsWith("http://")||r.startsWith("https://")))return r}return null}isOpaqueRedirectUrl(e){return!1}getEngineResetCss(e,t){return!e.layoutEnabled||e.layoutMode==="original"?"":`
      [data-area="mainline"],
      section[data-testid="mainline"],
      .results--main,
      #links_wrapper {
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
        padding-inline: 16px !important;
        box-sizing: border-box !important;
      }
      [data-testid="web-vertical"]:has(ol.react-results--main) {
        margin-inline: auto !important;
      }
      section[data-testid="mainline"]:has(ol.react-results--main) {
        flex: 0 1 var(--reweb-max-width, 1320px) !important;
        min-width: 0 !important;
      }
      ol.react-results--main {
        max-width: 100% !important;
      }
    `}}const $t=['[data-attrid*="ai_overview"]',"[data-mcpr]",".M8OgIe",".GcKpu",".Fzsovc","[data-mg-cp]"];function Lt(s){return s.nodeType===Node.TEXT_NODE?!!s.textContent?.trim():!(s instanceof Element)||s.matches("script, style, template, noscript, [hidden], .reweb-ai-badge")?!1:s.matches("img, video, iframe, svg, canvas, input, button")?!0:Array.from(s.childNodes).some(Lt)}class Br{id="google";displayName="Google";isSearchPage(e){if(!/(^|\.)google\./i.test(e.hostname)||e.pathname!=="/search")return!1;const t=e.searchParams.get("tbm"),r=e.searchParams.get("udm");return t&&t!=="nws"||r==="2"||r==="28"||r==="50"?!1:!!e.searchParams.get("q")?.trim()}getLayoutRoot(e){return e.querySelector("#rcnt")??e.querySelector("#center_col")}getResultsContainer(e){return e.querySelector("#rso")}getResultItems(e){const t=[],r=i=>{if(!(i instanceof HTMLElement)||Rt(i)||i.matches("script, style, template, noscript"))return;if(i.classList.contains("hlcw0c")){Array.from(i.children).forEach(r);return}const a=Lt(i);i.toggleAttribute("data-reweb-placeholder",!a),a&&t.push(i)};return Array.from(e.children).forEach(r),t}findExternalAiElements(e,t){const r=[],i=new Set,a=[e.querySelector("#m-x-content"),e.querySelector("#center_col"),e.querySelector("#main")].filter(n=>n instanceof HTMLElement);for(const n of a)for(const o of $t){const l=n.querySelectorAll(o);for(const c of l){if(t.contains(c))continue;const d=this.resolveTopLevelAiBlock(c,t);d&&!i.has(d)&&(i.add(d),r.push(d))}}return r}resolveTopLevelAiBlock(e,t){let r=e;for(;r&&r.parentElement;){if(r.parentElement.id==="center_col"||r.parentElement.id==="m-x-content"||r.parentElement===t)return r;r=r.parentElement}return e}classifyItem(e){return e.matches('#botstuff, #bres, [role="navigation"], #xjs')?"pagination":e.matches("[data-text-ad], .uEierd, #taw, #tvcap, #bottomads, #tads, #tadsb")||e.querySelector("[data-text-ad]")!==null||xe(e,["Sponsored","赞助商广告","广告","Ad"])?"ad":this.isAiElement(e)?"ai":e.matches(".ULSxyf, .oIk2Cb")||e.querySelector(".related-question-pair")!==null?"widget":e.querySelector('a[href] h3, a[href] [role="heading"]')?"organic":"widget"}isAiElement(e){for(const t of $t)if(e.matches(t)||e.querySelector(t))return!0;return Array.from(e.querySelectorAll('h1, h2, [role="heading"]')).some(t=>!t.closest("a")&&/^(AI 概览|AI Overview|Generative AI)$/i.test(t.textContent?.trim()??""))}getPrimaryLink(e){return Se(e,/(^|\.)google\./i)}getSidebarSelectors(){return["#rhs","#rcnt > .TQc1id"]}getAdSelectors(){return["#taw","#tvcap","#tads","#tadsb","#bottomads",".commercial-unit-desktop-top",".commercial-unit-desktop-rhs","[data-text-ad]",".uEierd"]}getPredictionSelectors(){return['form[role="search"] .OBMEnb',".erkvQe","#bres",".oIk2Cb"]}getNextPageUrl(e){return e.querySelector("a#pnnext")?.href||null}extractNextPageItems(e){const t=this.getResultsContainer(e);return t?this.getResultItems(t).filter(r=>{const i=this.classifyItem(r);return i==="organic"||i==="widget"}):[]}decodeSyncRedirect(e){const t=ae(e,"https://www.google.com");if(!t)return null;if(/(^|\.)google\./i.test(t.hostname)&&t.pathname==="/url"){const r=t.searchParams.get("q")??t.searchParams.get("url");if(r&&(r.startsWith("http://")||r.startsWith("https://")))return r}return null}isOpaqueRedirectUrl(e){return!1}getEngineResetCss(e,t){return!e.layoutEnabled||e.layoutMode==="original"?"":`
      #rcnt {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        margin-inline: auto !important;
        padding-inline: 16px !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      #rcnt:has([data-reweb-ai-banner]):not(:has(#center_col [data-reweb-ai-banner])) {
        display: grid !important;
        grid-template-columns: minmax(0, var(--reweb-max-width, 1320px)) ${t.showRightSidebar?"auto":""} !important;
      }
      #rso[data-reweb-grid] [data-reweb-placeholder] {
        display: none !important;
      }
      :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .iIXkZe {
        inset-inline: 0 !important;
      }
      /* Google caps its disclosure button at 652px beside the sources column. */
      :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .iIXkZe:has(+ .RDmXvc:not(.BgrTif)),
      :is([data-reweb-role="ai"], [data-reweb-ai-banner]) [data-disable-full-width-button] .iIXkZe {
        max-width: 652px !important;
      }
      #center_col {
        margin-left: 0 !important;
        margin-right: 0 !important;
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
      }
      #rhs {
        margin-left: 0 !important;
        flex: 0 0 340px !important;
      }
      #rso .hlcw0c {
        display: contents !important;
      }
      #botstuff, #xjs {
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
      }
    `}}class Nr{id="so";displayName="360搜索";isSearchPage(e){return e.hostname==="www.so.com"&&e.pathname==="/s"&&e.searchParams.has("q")}getLayoutRoot(e){return e.querySelector("#container")??e.querySelector("#main")}getResultsContainer(e){return e.querySelector("ul.result")}getResultItems(e){return Le(e)}classifyItem(e){return e.matches("#page, .page")?"pagination":e.matches("#e_idea_pp, .e_idea_list, li[data-ad], #m-spread-left")||xe(e,["广告","商业推广"])?"ad":e.matches('.res-mediav-ai, [data-ai], #so-ai-answer, [data-tpl*="ai"]')||e.querySelector('[data-ai], #so-ai-answer, #mohe-ai_qa_ads_online, .g-mohe[id^="mohe-ai_"][id$="_agent"]')!==null||/^(360AI|AI回答|智能回答)/.test((e.querySelector("h2, h3")?.textContent??"").trim())?"ai":e.matches("#rs, .rs-wrap")?"prediction":e.matches("li.res-list")?"organic":"widget"}getPrimaryLink(e){return Se(e)}getSidebarSelectors(){return["#side"]}getAdSelectors(){return["#e_idea_pp",".e_idea_list","li[data-ad]","#m-spread-left","#right_ad",".ad-wrap"]}getPredictionSelectors(){return[".ac_wrap","#rs",".rs-wrap"]}getNextPageUrl(e){return e.querySelector("#snext")?.href||null}extractNextPageItems(e){const t=this.getResultsContainer(e);return t?this.getResultItems(t).filter(r=>{const i=this.classifyItem(r);return i==="organic"||i==="widget"}):[]}decodeSyncRedirect(e){const t=ae(e,"https://www.so.com");if(!t)return null;if(t.hostname==="www.so.com"&&t.pathname==="/link"){const r=t.searchParams.get("url");if(r&&(r.startsWith("http://")||r.startsWith("https://")))return r}return null}isOpaqueRedirectUrl(e){const t=ae(e,"https://www.so.com");return t?t.hostname==="www.so.com"&&t.pathname==="/link"&&!t.searchParams.get("url"):!1}getEngineResetCss(e,t){return!e.layoutEnabled||e.layoutMode==="original"?"":`
      #container {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        width: 100% !important;
        max-width: 100% !important;
        padding-left: 16px !important;
        padding-right: 16px !important;
        margin-inline: auto !important;
        box-sizing: border-box !important;
      }
      #main {
        width: 100% !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        padding-left: 0 !important;
        margin-left: 0 !important;
        float: none !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
      }
      ul.result {
        width: 100% !important;
      }
      #side {
        float: none !important;
        margin-left: 0 !important;
        flex: 0 0 340px !important;
      }
      #page {
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
        padding-left: 0 !important;
      }
    `}}class Ur{id="sogou";displayName="搜狗 (含搜狐)";isSearchPage(e){return e.hostname!=="www.sogou.com"||e.pathname!=="/web"&&e.pathname!=="/sogou"&&e.pathname!=="/tx"&&e.pathname!=="/sohu"&&e.pathname!=="/sie"?!1:e.searchParams.has("query")}getLayoutRoot(e){return e.querySelector("#main")??e.querySelector("#wrapper")}getResultsContainer(e){return e.querySelector(".results")}getAdditionalResultsContainers(e,t){return Array.from(e.querySelectorAll("#main > .js-page-results > .results")).filter(r=>r!==t)}getResultItems(e){return Le(e)}classifyItem(e){return e.matches("#pagebar_container, .p")?"pagination":e.matches('.sponsored, #sogou_vr_ad, .biz_sponsor, .ec_ad_results, [id*="ad_result"]')||xe(e,["广告","商业推广"])?"ad":e.matches('[id*="sogou_vr_ai"], [data-type="ai"], .ai-summary-card')||e.querySelector('.ai-tag, [data-type="ai"]')!==null||/^(AI回答|智能回答|腾讯元宝)/.test((e.querySelector("h2, h3")?.textContent??"").trim())?"ai":e.matches("#hint_container, #sogou_vr_hint, #rse")?"prediction":e.matches(".vrwrap, .rb")?"organic":"widget"}getPrimaryLink(e){return Se(e)}getSidebarSelectors(){return["#right"]}getAdSelectors(){return[".sponsored","#sogou_vr_ad",".biz_sponsor",".ec_ad_results",'[id*="ad_result"]']}getPredictionSelectors(){return[".suglist","#hint_container","#sogou_vr_hint","#rse"]}getNextPageUrl(e){return e.querySelector("#sogou_next")?.href||null}extractNextPageItems(e){const t=this.getResultsContainer(e);return t?[t,...this.getAdditionalResultsContainers(e,t)].flatMap(i=>this.getResultItems(i)).filter(i=>{const a=this.classifyItem(i);return a==="organic"||a==="widget"}):[]}decodeSyncRedirect(e){return null}isOpaqueRedirectUrl(e){const t=ae(e,"https://www.sogou.com");return t?t.hostname==="www.sogou.com"&&t.pathname==="/link"&&t.searchParams.has("url"):!1}getEngineResetCss(e,t){return!e.layoutEnabled||e.layoutMode==="original"?"":`
      #wrapper {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        gap: 24px !important;
        width: 100% !important;
        padding-inline: 16px !important;
        box-sizing: border-box !important;
      }
      #main {
        display: block !important;
        float: none !important;
        flex: 0 1 var(--reweb-max-width, 1320px) !important;
        max-width: var(--reweb-max-width, 1320px) !important;
        min-width: 0 !important;
        margin-inline: 0 !important;
      }
      #main > .js-page-results, #main .results {
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        float: none !important;
      }
      #right {
        margin-inline: 0 !important;
        flex: 0 1 340px !important;
      }
      #pagebar_container {
        max-width: var(--reweb-max-width, 1320px) !important;
        margin-inline: auto !important;
        padding-left: 0 !important;
      }
    `}}const Dr=[new Mr,new Br,new Fr,new Ur,new Nr,new Or];function Mt(s){try{const e=new URL(s);return Dr.find(t=>t.isSearchPage(e))??null}catch{return null}}function fe(s,e,t){const r=document.head??document.documentElement;let i=document.getElementById(s);return i?document.head&&i.parentNode!==document.head&&document.head.appendChild(i):(i=document.createElement("style"),i.id=s,r?.appendChild(i)),i.textContent!==e&&(i.textContent=e),i}function ee(s){document.getElementById(s)?.remove()}function Ft(s){try{return new URL(s).hostname.toLowerCase()}catch{return""}}function Ot(s,e,t){const r="http://www.w3.org/2000/svg",i=document.createElementNS(r,"svg");i.setAttribute("viewBox",s),i.setAttribute("fill","none"),i.setAttribute("stroke","currentColor"),i.setAttribute("stroke-width","1.8"),i.setAttribute("stroke-linecap","round"),i.setAttribute("stroke-linejoin","round"),i.setAttribute("aria-hidden","true");for(const a of e){const n=document.createElementNS(r,"path");n.setAttribute("d",a),i.appendChild(n)}return i}class Tr{enabled=!1;setEnabled(e){this.enabled=e}isEnabled(){return this.enabled}debug(e,t,...r){this.enabled&&console.debug(`[ReWeb][${e}] ${t}`,...r)}info(e,t,...r){this.enabled&&console.info(`[ReWeb][${e}] ${t}`,...r)}warn(e,t,...r){this.enabled&&console.warn(`[ReWeb][${e}] ${t}`,...r)}error(e,t,...r){console.error(`[ReWeb][${e}] ${t}`,...r)}}const te=new Tr,Bt="reweb-adblocker-style";function Nt(s,e){if(!e){ee(Bt);return}const t=s.getAdSelectors(),r=[];t.length>0&&r.push(`
      ${t.join(`,
`)} {
        display: none !important;
      }
    `),r.push(`
    [data-reweb-hidden="ad"] {
      display: none !important;
    }
  `),fe(Bt,r.join(`
`))}function qr(s,e,t,r){let i=0;for(const a of e)(r?.get(a)??s.classifyItem(a))==="ad"?t?(a.dataset.rewebHidden="ad",i++):a.dataset.rewebHidden==="ad"&&delete a.dataset.rewebHidden:!t&&a.dataset.rewebHidden==="ad"&&delete a.dataset.rewebHidden;return t&&i>0&&te.debug("AdBlocker",`Hidden ${i} ad item(s)`),i}const Vr=new Set(["SCRIPT","IFRAME","OBJECT","EMBED","NOSCRIPT","BASE","META","TEMPLATE"]),jr=new Set(["href","src","action","formaction","xlink:href"]);function Gr(s){const e=s.replace(/[\u0000-\u0020]+/g,"").toLowerCase();return e.startsWith("javascript:")||e.startsWith("vbscript:")||e.startsWith("data:text/html")}function zr(s,e){const r=new DOMParser().parseFromString(s,"text/html"),i=r.querySelectorAll(Array.from(Vr).join(","));for(const o of i)o.remove();const a=r.querySelectorAll("*");for(const o of a)for(const l of Array.from(o.attributes)){const c=l.name.toLowerCase();if(c.startsWith("on")||c==="srcdoc"){o.removeAttribute(l.name);continue}jr.has(c)&&Gr(l.value)&&o.removeAttribute(l.name)}const n=r.createElement("base");return n.href=e,r.head?.prepend(n),r}async function Wr(s,e,t){if(e?.aborted||new URL(s,location.href).origin!==location.origin)return null;const r=e?AbortSignal.any([e,AbortSignal.timeout(8e3)]):AbortSignal.timeout(8e3);try{const i=await fetch(s,{method:t?"POST":"GET",body:t,credentials:"include",signal:r});if(i.ok)return await i.text()}catch{if(e?.aborted)return null}return e?.aborted?null:typeof GM_xmlhttpRequest=="function"?new Promise(i=>{let a=!1,n;const o=()=>{e?.removeEventListener("abort",c)},l=d=>{a||(a=!0,o(),i(d))},c=()=>{n?.abort?.(),l(null)};e?.addEventListener("abort",c,{once:!0}),n=GM_xmlhttpRequest({method:t?"POST":"GET",data:t?.toString(),headers:t?{"Content-Type":"application/x-www-form-urlencoded"}:void 0,url:s,timeout:1e4,onload:d=>l(d.status>=200&&d.status<400?d.responseText:null),onerror:()=>l(null),ontimeout:()=>l(null)})}):null}class Hr{observer=null;sentinel=null;state="idle";pageNumber=1;nextUrl=null;nextBody;container=null;nativeButton=null;observedContainer=null;visitedUrls=new Set;sessionId=0;abortController=null;fetcher;constructor(e=Wr){this.fetcher=e}sync(e,t,r,i,a){if(r&&this.container!==r&&(this.reset(),this.container=r),!i||!r||this.state==="done"){this.teardown();return}r=t.getAdditionalResultsContainers?.(e,r).at(-1)??r;const n=t.getLoadMoreButton?.(e);if(n){n!==this.nativeButton&&typeof IntersectionObserver=="function"&&(this.teardown(),this.nativeButton=n,this.observer=new IntersectionObserver(o=>{this.nativeButton===n&&n.isConnected&&o.some(l=>l.isIntersecting)&&n.click()}),this.observer.observe(n));return}if(this.nativeButton&&this.teardown(),this.nextUrl||(this.nextUrl=t.getNextPageUrl(e),this.nextBody=t.getNextPageBody?.(e)),!this.nextUrl){this.teardown();return}this.observedContainer!==r&&(this.teardown(),this.observedContainer=r),this.ensureSentinel(e,r,t,a)}reset(){this.teardown(),this.state="idle",this.pageNumber=1,this.nextUrl=null,this.nextBody=void 0,this.container=null,this.visitedUrls.clear()}ensureSentinel(e,t,r,i){const a=t.tagName==="UL"||t.tagName==="OL";!this.sentinel||!this.sentinel.isConnected?(this.sentinel=e.createElement(a?"li":"div"),this.sentinel.className="reweb-autopager-sentinel",this.sentinel.setAttribute("aria-hidden","true"),this.sentinel.style.cssText="grid-column: 1 / -1; min-inline-size: 1px; min-block-size: 1px; height: 1px; pointer-events: none; list-style: none;",t.appendChild(this.sentinel)):(this.sentinel.parentElement!==t||t.lastElementChild!==this.sentinel)&&t.appendChild(this.sentinel),!this.observer&&typeof IntersectionObserver=="function"&&(this.observer=new IntersectionObserver(n=>{this.sentinel?.parentElement===t&&n.some(o=>o.isIntersecting)&&this.loadNextPage(e,r,t,i)},{rootMargin:"420px"}),this.observer.observe(this.sentinel))}async loadNextPage(e,t,r,i){if(this.state==="loading"||this.state==="done")return 0;const a=this.nextUrl??t.getNextPageUrl(e),n=this.nextUrl?this.nextBody:t.getNextPageBody?.(e),o=JSON.stringify([a,n?.toString()]);if(!a||this.visitedUrls.has(o))return this.state="done",0;const l=this.sessionId;this.abortController?.abort();const c=new AbortController;this.abortController=c,this.state="loading",te.debug("AutoPager",`Loading page ${this.pageNumber+1}: ${a}`);const d=await this.fetcher(a,c.signal,n);if(l!==this.sessionId||c.signal.aborted||!r.isConnected)return 0;if(!d)return this.state="error",0;this.visitedUrls.add(o);const p=zr(d,a),g=t.extractNextPageItems(p);if(this.nextUrl=t.getNextPageUrl(p),this.nextBody=t.getNextPageBody?.(p),g.length===0)return this.state="done",0;this.pageNumber+=1;const k=r.tagName==="UL"||r.tagName==="OL",v=e.createElement(k?"li":"div");v.className="reweb-page-divider",v.textContent=`第 ${this.pageNumber} 页`;const I=t.getResultItems(r).find(C=>t.classifyItem(C)==="pagination"&&C.parentElement===r)??this.sentinel;r.insertBefore(v,I);const y=e.createDocumentFragment();for(const C of g){const _=e.importNode(C,!0);y.appendChild(_)}return r.insertBefore(y,I),this.sentinel?.isConnected&&this.sentinel.parentElement===r&&r.appendChild(this.sentinel),this.state=this.nextUrl?"idle":"done",i(),this.state==="idle"&&this.observer&&this.sentinel?.isConnected&&(this.observer.unobserve(this.sentinel),this.observer.observe(this.sentinel)),g.length}teardown(){this.sessionId++,this.nativeButton=null,this.observedContainer=null,this.abortController?.abort(),this.abortController=null,this.state==="loading"&&(this.state="idle"),this.observer?.disconnect(),this.observer=null,this.sentinel?.remove(),this.sentinel=null}}const Kr=['img[src*="favicon"]',".TbwUpd img",".q0vRI img",".b_attribution img",".c-img-icon",'[class*="fav"] img','[data-testid="result-extras-url-link"] img'].join(", ");function Jr(s){const e=Ot("0 0 24 24",["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z","M2 12h20","M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"]);return e.classList.add("reweb-favicon"),e.dataset.rewebDomain=s,e}function Yr(s,e,t){let r=0;for(const i of e){const a=i.dataset.rewebHidden==="ad"||i.dataset.rewebHidden==="blocked",n=t.roles?.get(i)??i.dataset.rewebRole??s.classifyItem(i),o=i.querySelector(":scope .reweb-result-num");(!t.enableNumbering||a||n!=="organic")&&o?.remove();const l=a?"":Pt(s,i),c=l?Ft(l):"";let d=i.querySelector(":scope .reweb-favicon");d&&(!t.enableFavicon||a||!c||d.dataset.rewebDomain&&d.dataset.rewebDomain!==c)&&(d.remove(),d=null);let p=i.querySelector(":scope > .reweb-block-btn");if(p&&(!t.blockerEnabled||a||n!=="organic"&&n!=="widget"||!c||p.dataset.rewebDomain&&p.dataset.rewebDomain!==c)&&(p.remove(),p=null),a)continue;const g=s.getPrimaryLink(i),k=i.querySelector("h3, h2, .c-title a, .vr-title a, .res-title a")??g;if(t.enableNumbering&&n==="organic"&&k){r+=1;const v=o??document.createElement("span");v.className="reweb-result-num",v.textContent=String(r),(!o||o.parentElement!==k)&&k.prepend(v)}if(t.enableFavicon&&(n==="organic"||n==="widget")&&c&&k&&!d&&!i.querySelector(Kr)){const v=document.createElement("img");v.className="reweb-favicon",v.dataset.rewebDomain=c,v.alt="",v.loading="lazy",v.decoding="async",v.src=`https://${c}/favicon.ico`,v.addEventListener("error",()=>{v.parentNode&&v.replaceWith(Jr(c))},{once:!0});const w=i.querySelector(":scope .reweb-result-num");w&&w.parentElement===k?w.after(v):k.prepend(v)}if(t.blockerEnabled&&(n==="organic"||n==="widget")&&c&&!p&&t.onBlockDomain){const v=document.createElement("button");v.type="button",v.className="reweb-block-btn",v.dataset.rewebDomain=c,v.textContent=`屏蔽 ${c}`,v.setAttribute("aria-label",`将域名 ${c} 加入黑名单`),v.addEventListener("click",w=>{w.preventDefault(),w.stopPropagation(),t.onBlockDomain?.(c)}),i.appendChild(v)}}}const Zr={bing:`
    body:has(> #b_header > #sb_form), #b_header:has(> #sb_form) {
      min-width: 0 !important;
    }
    #b_header:has(> #sb_form) {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) min(var(--reweb-header-width), var(--reweb-max-width), 68%) minmax(0, 1fr);
      align-items: center;
    }
    #b_header > #sb_form {
      grid-area: 1 / 2;
      position: relative;
      min-width: 0;
      margin: 0 !important;
    }
    #sb_form > .b_logoArea {
      position: absolute;
      inset-inline-end: calc(100% + 16px);
      margin-inline: 0 !important;
    }
    #sb_form > .b_searchboxForm {
      width: 100% !important;
      box-sizing: border-box;
    }
    #sb_form_q {
      max-width: calc(100% - 200px) !important;
    }
    #b_header > #id_h {
      grid-area: 1 / 3;
      justify-self: end;
    }
    #b_header > .b_scopebar {
      grid-area: 2 / 2;
      min-width: 0;
      margin-inline: 0 !important;
    }
    @media (max-width: 720px) {
      #b_header:has(> #sb_form) {
        grid-template-columns: 12px minmax(0, 1fr) 12px;
      }
      #b_header > #sb_form {
        grid-area: 2 / 2;
      }
      #sb_form > .b_logoArea {
        inset-inline-start: 0;
        inset-inline-end: auto;
        bottom: calc(100% + 6px);
      }
      #b_header > #id_h {
        grid-area: 1 / 2;
        min-height: 40px;
      }
      #b_header > .b_scopebar {
        grid-area: 3 / 2;
        overflow-x: auto;
      }
    }
  `,google:`
    #searchform > :has(> #tsf) {
      grid-column: 1 / -1 !important;
      padding-inline-start: calc((100% - var(--reweb-header-width)) / 2) !important;
      box-sizing: border-box !important;
    }
    #searchform #tsf, #tsf .A8SBwf {
      width: var(--reweb-header-width) !important;
      max-width: 100% !important;
      margin-inline: 0 !important;
    }
    .YNk70c > .GG4mbd {
      grid-column: 1 / -1 !important;
      width: var(--reweb-header-width) !important;
      margin-inline: auto !important;
    }
  `,baidu:`
    #head .s_form, #head .s_form_wrapper {
      width: 100% !important;
      box-sizing: border-box !important;
      padding-inline: 0 !important;
    }
    #head #main-wrapper, #head .s_form_wrapper > #form:not(.virtual-form), #s_tab_inner {
      float: none !important;
      width: var(--reweb-header-width) !important;
      margin-inline: auto !important;
      box-sizing: border-box !important;
    }
    #head #chat-input-main { max-width: var(--reweb-header-width) !important; }
    #head #main-wrapper {
      position: absolute !important;
      inset-inline-start: calc((100% - var(--reweb-header-width)) / 2) !important;
    }
    #s_tab_inner { padding-inline: 0 !important; }
  `,sogou:`
    body:has(#sogou_wrap_id), #sogou_wrap_id, #sogou_wrap_id .header,
    .header .centerBox, .header .header-box, .header #searchForm {
      min-width: 0 !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
    #searchForm #querybox_up, .header-box .searchnav {
      width: var(--reweb-header-width) !important;
      box-sizing: border-box !important;
      margin-inline: auto !important;
    }
    #querybox_up .qborder, #querybox_up .qborder2 { max-width: 100% !important; }
    #querybox_up .query { max-width: calc(100% - 32px) !important; }
    .header-box .searchnav {
      inset-inline: 0 !important;
      padding-inline: 0 !important;
    }
  `,so:`
    #g-hd-nav:has(#head) { width: 100% !important; }
    #g-hd-nav #head {
      position: absolute !important;
      inset-inline-start: calc((100% - var(--reweb-header-width)) / 2) !important;
      width: var(--reweb-header-width) !important;
    }
    #head #ai-textarea-form, #head #ai-input-main {
      width: 100% !important;
      max-width: var(--reweb-header-width) !important;
    }
    #tabs-wrap { padding-inline: 0 !important; }
    #tabs-wrap #g-hd-tabs {
      width: var(--reweb-header-width) !important;
      margin-inline: auto !important;
    }
  `,duckduckgo:`
    #header .header__search-wrap, #header #react-duckbar > div {
      width: var(--reweb-header-width) !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      padding-inline: 0 !important;
      margin-inline: auto !important;
    }
    #header .header__search { inset-inline-start: 0 !important; }
    #react-duckbar section:has(> nav) { min-width: 0 !important; max-width: 100% !important; }
  `},Qr={bing:900,google:861,baidu:748,sogou:729,so:747,duckduckgo:690};function Xr(s){return`
    :root { --reweb-header-width: min(${Qr[s]}px, 72vw); }
    ${Zr[s]}
  `}const ei={google:["#rcnt","#center_col"],baidu:["#container","#content_left"],bing:["#b_content","main"],sogou:["#wrapper","#main"],so:["#container","#main"],duckduckgo:['[data-testid="web-vertical"]','section[data-testid="mainline"]']};function ti(s,e,t){const[r,i]=ei[s],a=r+":has(> "+i+")",n=r+":has(> div > "+i+")",o=s==="google"?[a,n]:[a],l=s==="google"?[...o,n+" > div:has(> "+i+")"]:o,c=g=>l.map(k=>k+" > "+g).join(", "),d=e.map(g=>g.replace(/^#rcnt > /,"")).join(", "),p=l.map(g=>g+":has(> :is("+d+"))");return s==="google"&&p.push(n+":has(> div > :is("+d+"))"),`
    ${o.join(", ")} {
      display: grid !important;
      grid-template: none / minmax(0, var(--reweb-max-width)) !important;
      grid-auto-flow: row dense !important;
      justify-content: center !important;
      align-items: start !important;
    }
    ${s==="google"?n+" > div:has(> "+i+") { display: contents !important; }":""}
    ${c("*")} {
      grid-column: 1 / -1 !important;
      grid-row: auto !important;
      min-width: 0 !important;
    }
    ${c(i)} {
      grid-column: 1 !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }
    ${t?`
      @media (min-width: 781px) {
        ${p.join(", ")} {
          grid-template-columns: minmax(0, var(--reweb-max-width)) minmax(0, 340px) !important;
        }
        ${c(":is("+d+")")} { grid-column: 2 !important; }
      }
    `:""}
  `}const tt="reweb-layout-style";function ri(s){switch(s){case"single":return{cols:1,maxWidth:"840px",centered:!1};case"single-center":return{cols:1,maxWidth:"900px",centered:!0};case"double-center":return{cols:2,maxWidth:"min(1320px, 94vw)",centered:!0};case"triple":return{cols:3,maxWidth:"min(1640px, 95vw)",centered:!0};case"quad":return{cols:4,maxWidth:"min(1920px, 96vw)",centered:!0};case"original":default:return{cols:1,maxWidth:"none",centered:!1}}}function Ut(s,e,t){const r=s.getSidebarSelectors(),i=!t.showRightSidebar&&r.length>0?`
      ${r.join(`,
`)} {
        display: none !important;
      }
    `:"",a=s.getEngineResetCss(e,t);if(!e.layoutEnabled||e.layoutMode==="original"){const l=[i,a].filter(Boolean).join(`
`);l?fe(tt,l):ee(tt);return}const n=ri(e.layoutMode),o=`
    :root {
      --reweb-cols: ${n.cols};
      --reweb-max-width: ${n.maxWidth};
    }

    ${i}
    ${a}
    ${ti(s.id,r,t.showRightSidebar)}
    ${n.centered?Xr(s.id):""}

    [data-reweb-grid="1"] {
      display: grid !important;
      grid-template-columns: repeat(var(--reweb-cols, 2), minmax(0, 1fr)) !important;
      gap: 16px !important;
      align-items: stretch !important;
      width: 100% !important;
      max-width: var(--reweb-max-width, 1320px) !important;
      ${n.centered?"margin-inline: auto !important;":""}
      box-sizing: border-box !important;
      list-style: none !important;
    }

    ${n.cols>=4?`@media (max-width: 1440px) {
             [data-reweb-grid="1"] {
               grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
             }
           }`:""}
    ${n.cols>=3?`@media (max-width: 1120px) {
             [data-reweb-grid="1"] {
               grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
             }
           }`:""}
    ${n.cols>=2?`@media (max-width: 780px) {
             [data-reweb-grid="1"] {
               grid-template-columns: minmax(0, 1fr) !important;
             }
           }`:""}

    [data-reweb-card="1"] {
      position: relative !important;
      background: var(--reweb-card-bg, #ffffff) !important;
      border: 1px solid var(--reweb-card-border, #e5e7eb) !important;
      border-radius: 12px !important;
      padding: 16px 20px !important;
      margin: 0 !important;
      box-shadow: var(--reweb-card-shadow, 0 1px 3px rgba(15, 23, 42, 0.05)) !important;
      min-width: 0 !important;
      max-width: 100% !important;
      width: 100% !important;
      box-sizing: border-box !important;
      overflow-wrap: anywhere !important;
      transition: box-shadow 180ms ease, border-color 180ms ease !important;
    }

    [data-reweb-card="1"]:hover {
      border-color: var(--reweb-card-hover-border, #cbd5e1) !important;
      box-shadow: var(--reweb-card-hover-shadow, 0 4px 14px rgba(15, 23, 42, 0.08)) !important;
    }

    [data-reweb-card="1"] img,
    [data-reweb-card="1"] video,
    [data-reweb-card="1"] iframe,
    [data-reweb-card="1"] table {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    [data-reweb-role="ai"],
    [data-reweb-ai-banner="1"] {
      /* Contain native full-bleed fades without creating a scroll container. */
      overflow-x: clip !important;
      background: var(--reweb-ai-bg, #ffffff) !important;
      border: 1px solid var(--reweb-ai-border, #bfdbfe) !important;
      box-shadow: 0 2px 10px rgba(37, 99, 235, 0.07) !important;
      box-sizing: border-box !important;
      min-width: 0 !important;
    }

    [data-reweb-ai-pinned="1"],
    [data-reweb-ai-banner="1"] {
      grid-column: 1 / -1 !important;
      width: 100% !important;
      max-width: var(--reweb-max-width, 1320px) !important;
      ${n.centered?"margin-inline: auto !important;":""}
      border-radius: 14px !important;
      padding: 18px 22px !important;
      margin-bottom: 16px !important;
    }

    [data-reweb-role="pagination"],
    .reweb-page-divider {
      grid-column: 1 / -1 !important;
    }

    [data-reweb-hidden="ad"],
    [data-reweb-hidden="blocked"] {
      display: none !important;
    }

    .reweb-page-divider {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 8px 0;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 600;
      color: var(--reweb-text-muted, #64748b);
    }
    .reweb-page-divider::before,
    .reweb-page-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--reweb-card-border, #e5e7eb);
    }

    .reweb-ai-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 600;
      color: #1d4ed8;
      background: rgba(37, 99, 235, 0.1);
      border: 1px solid rgba(37, 99, 235, 0.22);
      border-radius: 999px;
      padding: 2px 10px;
      margin-bottom: 8px;
    }

    .reweb-result-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      margin-right: 8px;
      border-radius: 6px;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: 12px;
      font-weight: 700;
      vertical-align: middle;
    }

    .reweb-favicon {
      width: 16px;
      height: 16px;
      border-radius: 3px;
      vertical-align: -3px;
      margin-right: 6px;
      object-fit: contain;
      display: inline-block;
    }

    .reweb-block-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      border: 1px solid var(--reweb-card-border, #e5e7eb);
      background: var(--reweb-card-bg, #ffffff);
      color: var(--reweb-text-muted, #64748b);
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 11px;
      cursor: pointer;
      opacity: 0;
      transition: opacity 150ms ease, color 150ms ease, border-color 150ms ease;
      z-index: 2;
    }
    [data-reweb-card="1"]:hover .reweb-block-btn,
    .reweb-block-btn:focus-visible {
      opacity: 1;
    }
    .reweb-block-btn:hover {
      color: #dc2626;
      border-color: #fca5a5;
    }
  `;fe(tt,o)}function ii(s,e,t){const r=e.getResultsContainer(s),i=new Map;if(!r)return{container:null,items:[],roles:i};const a=[],n=[r,...e.getAdditionalResultsContainers?.(s,r)??[]];for(const l of n){const c=e.getResultItems(l);ni(l,c,i,e,t),a.push(...c)}if(!t.layoutEnabled||t.layoutMode==="original")return s.querySelectorAll("[data-reweb-ai-banner]").forEach(l=>{delete l.dataset.rewebAiBanner}),s.querySelectorAll(".reweb-ai-badge").forEach(l=>l.remove()),{container:r,items:a,roles:i};const o=e.findExternalAiElements?.(s,r)??[];for(const l of o)t.pinAiFullWidth?(l.dataset.rewebAiBanner="1",Dt(l)):(delete l.dataset.rewebAiBanner,l.querySelector(":scope > .reweb-ai-badge")?.remove());return{container:r,items:a,roles:i}}function ni(s,e,t,r,i){for(const o of e)o.classList.contains("reweb-page-divider")||t.set(o,r.classifyItem(o));if(!(i.layoutEnabled&&i.layoutMode!=="original")){delete s.dataset.rewebGrid;for(const o of e)delete o.dataset.rewebCard,delete o.dataset.rewebRole,delete o.dataset.rewebAiPinned;return}s.dataset.rewebGrid="1";const n=[];for(const o of e){const l=t.get(o);if(l){if(l!=="ai"&&o.querySelector(":scope > .reweb-ai-badge")?.remove(),l==="pagination"){o.dataset.rewebRole="pagination",delete o.dataset.rewebCard,delete o.dataset.rewebAiPinned;continue}if(l==="ai"){o.dataset.rewebRole="ai",i.pinAiFullWidth?(o.dataset.rewebAiPinned="1",delete o.dataset.rewebCard,n.push(o)):(delete o.dataset.rewebAiPinned,o.dataset.rewebCard="1",o.querySelector(":scope > .reweb-ai-badge")?.remove());continue}delete o.dataset.rewebAiPinned,l==="organic"||l==="widget"?(o.dataset.rewebCard="1",o.dataset.rewebRole=l):l==="ad"?o.dataset.rewebRole="ad":l==="prediction"&&(o.dataset.rewebRole="prediction")}}if(i.pinAiFullWidth&&n.length>0){let o=s.firstElementChild;for(const l of n)Dt(l),o===l?o=o.nextElementSibling:(s.insertBefore(l,o),te.debug("LayoutEngine","Pinned AI block to top full-width slot"))}}function Dt(s){if(s.querySelector(":scope > .reweb-ai-badge"))return;const e=document.createElement("div");e.className="reweb-ai-badge",e.textContent="AI 智能回答 · 置顶通栏",s.prepend(e)}function rt(s,e){if(!s)return!1;const t=s.trim();return!t.startsWith("http://")&&!t.startsWith("https://")?!1:!e.isOpaqueRedirectUrl(t)}function si(s,e){return new Promise(t=>{if(e?.aborted||typeof GM_xmlhttpRequest!="function"){t(null);return}let r=!1,i;const a=()=>{e?.removeEventListener("abort",o)},n=l=>{r||(r=!0,a(),t(l))},o=()=>{i?.abort?.(),n(null)};e?.addEventListener("abort",o,{once:!0}),i=GM_xmlhttpRequest({method:"GET",url:s,timeout:7e3,onreadystatechange(l){r||(l.readyState??0)>=2&&l.finalUrl&&l.finalUrl!==s&&(n({finalUrl:l.finalUrl,bodyText:""}),queueMicrotask(()=>{i?.abort?.()}))},onload(l){n({finalUrl:l.finalUrl,bodyText:l.responseText??""})},onerror(){n(null)},ontimeout(){n(null)}})})}function ai(s){if(!s)return null;const e=s.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i);if(e?.[1]){const i=e[1].replace(/&amp;/g,"&");if(i.startsWith("http://")||i.startsWith("https://"))return i}const t=s.match(/(?:window\.)?location\.replace\(\s*["'](https?:\/\/[^"']+)["']\s*\)/i);if(t?.[1])return t[1];const r=s.match(/URL=['"](https?:\/\/[^"']+)['"]/i);return r?.[1]?r[1]:null}class oi{cache=new Map;failedUrls=new Set;inFlight=new Map;queue=[];activeCount=0;observer=null;abortController=new AbortController;onResolved;maxConcurrency=8;maxCacheSize=500;requester;constructor(e=si){this.requester=e}resolveBatch(e,t,r,i){if(!r){this.disconnect();return}this.onResolved=i;const a=[];for(const n of t){const o=n.getAttribute("mu"),l=rt(o,e)?e.getPrimaryLink(n):null;if(l&&o&&rt(o,e)){const d=l.href||l.getAttribute("href")||"";l.dataset.rewebRedirectResolved!=="1"&&e.isOpaqueRedirectUrl(d)&&this.applyResolvedUrl(l,o.trim())}const c=n.querySelectorAll("a[href]");for(const d of c){if(d.dataset.rewebRedirectResolved==="1")continue;const p=d.getAttribute("href");if(!p||p.startsWith("#")||p.startsWith("javascript:"))continue;const g=d.getAttribute("data-landurl");if(rt(g,e)){this.applyResolvedUrl(d,g.trim());continue}const k=d.href||p,v=e.decodeSyncRedirect(k);if(v){this.applyResolvedUrl(d,v);continue}if(e.isOpaqueRedirectUrl(k)){if(this.failedUrls.has(k))continue;const w=this.cache.get(k);w?this.applyResolvedUrl(d,w):a.push(d)}}}if(a.length!==0)if(typeof IntersectionObserver=="function"){this.ensureObserver(e);for(const n of a)this.observer?.observe(n)}else this.resolveAll(e,a)}async resolveAll(e,t){return Promise.all(t.map(r=>this.resolveOpaqueAnchor(e,r)))}ensureObserver(e){this.observer||(this.observer=new IntersectionObserver(t=>{for(const r of t){if(!r.isIntersecting)continue;const i=r.target;this.observer?.unobserve(i),this.resolveOpaqueAnchor(e,i)}},{rootMargin:"300px"}))}async resolveOpaqueAnchor(e,t){if(t.dataset.rewebRedirectResolved==="1")return t.href;const r=t.href;if(!e.isOpaqueRedirectUrl(r)||this.failedUrls.has(r))return null;const i=this.cache.get(r);if(i)return this.applyResolvedUrl(t,i),i;const a=this.abortController.signal;let n=this.inFlight.get(r);n||(n=this.enqueueTask(async()=>{if(a.aborted)return null;const l=await this.requester(r,a);if(a.aborted||!l)return null;let c=null;return l.finalUrl&&l.finalUrl!==r&&!e.isOpaqueRedirectUrl(l.finalUrl)?c=l.finalUrl:c=ai(l.bodyText),c&&(c.startsWith("http://")||c.startsWith("https://"))?(this.setCache(r,c),c):null}),this.inFlight.set(r,n),n.finally(()=>{this.inFlight.delete(r)}));const o=await new Promise(l=>{if(a.aborted){l(null);return}const c=()=>l(null);a.addEventListener("abort",c,{once:!0}),n.then(d=>{a.removeEventListener("abort",c),l(d)},()=>{a.removeEventListener("abort",c),l(null)})});return a.aborted?null:(o?(this.applyResolvedUrl(t,o),this.onResolved?.(),te.debug("RedirectResolver",`Resolved ${r} -> ${o}`)):this.failedUrls.add(r),o)}applyResolvedUrl(e,t){e.href=t,e.removeAttribute("onmousedown"),e.removeAttribute("ping"),e.removeAttribute("data-landurl"),e.dataset.rewebRedirectResolved="1"}setCache(e,t){if(this.cache.size>=this.maxCacheSize){const r=this.cache.keys().next().value;r&&this.cache.delete(r)}this.cache.set(e,t)}enqueueTask(e){return new Promise((t,r)=>{const i=()=>{this.activeCount++,e().then(t,r).finally(()=>{this.activeCount--;const a=this.queue.shift();a&&a.run()})};this.activeCount<this.maxConcurrency?i():this.queue.push({run:i,cancel:()=>t(null)})})}disconnect(){this.observer?.disconnect(),this.observer=null,this.abortController.abort(),this.abortController=new AbortController;const e=this.queue.splice(0,this.queue.length);for(const t of e)t.cancel();this.inFlight.clear(),this.failedUrls.clear(),this.onResolved=void 0}}let Tt=null,qt=[];function li(s){const e=s.join("\0");if(e===Tt)return qt;const t=[];for(const r of s){const i=r.trim();if(!i||i.startsWith("#"))continue;if(i.startsWith("/")&&i.lastIndexOf("/")>0){const n=i.lastIndexOf("/"),o=i.slice(1,n),l=i.slice(n+1).replace(/[gy]/g,"");try{const c=new RegExp(o,l||"i");t.push({raw:i,matches:(d,p,g)=>c.test(d)||c.test(g)})}catch{}continue}if(i.startsWith("*.")){const n=i.slice(2).toLowerCase();if(!n)continue;t.push({raw:i,matches:(o,l)=>l===n||l.endsWith(`.${n}`)});continue}if(!/\s/.test(i)&&i.includes(".")&&/^[a-z0-9.-]+$/i.test(i)){const n=i.toLowerCase();t.push({raw:i,matches:(o,l)=>l===n||l.endsWith(`.${n}`)});continue}const a=i.toLowerCase();t.push({raw:i,matches:(n,o,l)=>n.toLowerCase().includes(a)||l.toLowerCase().includes(a)})}return Tt=e,qt=t,t}function ui(s,e,t,r,i){if(!t||r.length===0){for(const o of e)o.dataset.rewebHidden==="blocked"&&delete o.dataset.rewebHidden;return 0}const a=li(r);let n=0;for(const o of e){if(o.dataset.rewebHidden==="ad")continue;const l=i?.get(o)??s.classifyItem(o);if(l!=="organic"&&l!=="widget")continue;const c=Pt(s,o),d=Ft(c),p=o.textContent??"";a.some(k=>k.matches(c,d,p))?(o.dataset.rewebHidden="blocked",n++):o.dataset.rewebHidden==="blocked"&&delete o.dataset.rewebHidden}return n>0&&te.debug("SiteBlocker",`Blocked ${n} result item(s)`),n}const Vt=1,jt="#ffffff",it="#fff8ed",Gt=["baidu","google","bing","sogou","so","duckduckgo"],Me={baidu:"百度",google:"Google",bing:"微软必应",sogou:"搜狗 (含搜狐)",so:"360搜索",duckduckgo:"DuckDuckGo"},zt={baidu:{id:"baidu",label:"百度",removePrediction:{supported:!0},liteStyle:{supported:!0},eyeCareMode:{supported:!0},layoutModes:{supported:!0},pinAiFullWidth:{supported:!0},backgroundImage:{supported:!0},customLess:{supported:!0},redirectResolve:{supported:!0},autoPaging:{supported:!0},rightSidebar:{supported:!0}},google:{id:"google",label:"Google",removePrediction:{supported:!0},liteStyle:{supported:!1,reason:"仅百度支持 Lite 显示样式，Google 页面无需此项"},eyeCareMode:{supported:!0},layoutModes:{supported:!0},pinAiFullWidth:{supported:!0},backgroundImage:{supported:!0},customLess:{supported:!0},redirectResolve:{supported:!0},autoPaging:{supported:!0},rightSidebar:{supported:!0}},bing:{id:"bing",label:"微软必应",removePrediction:{supported:!0},liteStyle:{supported:!1,reason:"仅百度支持 Lite 显示样式，Bing 页面不支持"},eyeCareMode:{supported:!0},layoutModes:{supported:!0},pinAiFullWidth:{supported:!0},backgroundImage:{supported:!0},customLess:{supported:!0},redirectResolve:{supported:!0},autoPaging:{supported:!0},rightSidebar:{supported:!0}},sogou:{id:"sogou",label:"搜狗 (含搜狐)",removePrediction:{supported:!0},liteStyle:{supported:!1,reason:"仅百度支持 Lite 显示样式，搜狗页面不支持"},eyeCareMode:{supported:!0},layoutModes:{supported:!0},pinAiFullWidth:{supported:!0},backgroundImage:{supported:!0},customLess:{supported:!0},redirectResolve:{supported:!0},autoPaging:{supported:!0},rightSidebar:{supported:!0}},so:{id:"so",label:"360搜索",removePrediction:{supported:!0},liteStyle:{supported:!1,reason:"仅百度支持 Lite 显示样式，360搜索不支持"},eyeCareMode:{supported:!0},layoutModes:{supported:!0},pinAiFullWidth:{supported:!0},backgroundImage:{supported:!0},customLess:{supported:!0},redirectResolve:{supported:!0},autoPaging:{supported:!0},rightSidebar:{supported:!0}},duckduckgo:{id:"duckduckgo",label:"DuckDuckGo",removePrediction:{supported:!1,reason:"DuckDuckGo 默认无强干扰热词预测，当前引擎不支持"},liteStyle:{supported:!1,reason:"仅百度支持 Lite 显示样式，DuckDuckGo 不支持"},eyeCareMode:{supported:!0},layoutModes:{supported:!0},pinAiFullWidth:{supported:!0},backgroundImage:{supported:!0},customLess:{supported:!0},redirectResolve:{supported:!0},autoPaging:{supported:!0},rightSidebar:{supported:!0}}};function pe(s){return{removePrediction:s==="baidu",liteStyle:!1,eyeCareMode:!1,layoutEnabled:!0,layoutMode:"double-center",pinAiFullWidth:!0,backgroundEnabled:!1,backgroundUrl:"",backgroundOpacity:.92,backgroundBlur:0,customLessEnabled:!1,customLessCode:""}}function Wt(){return{debugLog:!1,resolveRedirects:!1,removeAds:!0,autoPaging:!0,enableFavicon:!0,showRightSidebar:!1,enableNumbering:!1,removeUnderline:!0,darkMode:!1,pageBackgroundColor:jt,blockerEnabled:!1,blockerRules:[],customLessEnabled:!1,customLessCode:""}}function nt(){return{schemaVersion:Vt,global:Wt(),engines:{baidu:pe("baidu"),google:pe("google"),bing:pe("bing"),sogou:pe("sogou"),so:pe("so"),duckduckgo:pe("duckduckgo")}}}const ue={error:function(s){this._fireEvent("error",s)},warn:function(s){this._fireEvent("warn",s)},info:function(s){this._fireEvent("info",s)},debug:function(s){this._fireEvent("debug",s)},addListener:function(s){this._listeners.push(s)},removeListener:function(s){for(let e=0;e<this._listeners.length;e++)if(this._listeners[e]===s){this._listeners.splice(e,1);return}},_fireEvent:function(s,e){for(let t=0;t<this._listeners.length;t++){const r=this._listeners[t][s];r&&r(e)}},_listeners:[]};class Ht{constructor(e,t){this.fileManagers=t||[],e=e||{};const r=["encodeBase64","mimeLookup","charsetLookup","getSourceMapGenerator"],i=[],a=i.concat(r);for(let n=0;n<a.length;n++){const o=a[n],l=e[o];l?this[o]=l.bind(e):n<i.length&&this.warn(`missing required function in environment - ${o}`)}}getFileManager(e,t,r,i,a){e||ue.warn("getFileManager called with no filename.. Please report this issue. continuing."),t===void 0&&ue.warn("getFileManager called with null directory.. Please report this issue. continuing.");let n=this.fileManagers;r.pluginManager&&(n=[].concat(n).concat(r.pluginManager.getFileManagers()));for(let o=n.length-1;o>=0;o--){const l=n[o];if(l[a?"supportsSync":"supports"](e,t,r,i))return l}return null}addFileManager(e){this.fileManagers.push(e)}clearFileManagers(){this.fileManagers=[]}}const st={aliceblue:"#f0f8ff",antiquewhite:"#faebd7",aqua:"#00ffff",aquamarine:"#7fffd4",azure:"#f0ffff",beige:"#f5f5dc",bisque:"#ffe4c4",black:"#000000",blanchedalmond:"#ffebcd",blue:"#0000ff",blueviolet:"#8a2be2",brown:"#a52a2a",burlywood:"#deb887",cadetblue:"#5f9ea0",chartreuse:"#7fff00",chocolate:"#d2691e",coral:"#ff7f50",cornflowerblue:"#6495ed",cornsilk:"#fff8dc",crimson:"#dc143c",cyan:"#00ffff",darkblue:"#00008b",darkcyan:"#008b8b",darkgoldenrod:"#b8860b",darkgray:"#a9a9a9",darkgrey:"#a9a9a9",darkgreen:"#006400",darkkhaki:"#bdb76b",darkmagenta:"#8b008b",darkolivegreen:"#556b2f",darkorange:"#ff8c00",darkorchid:"#9932cc",darkred:"#8b0000",darksalmon:"#e9967a",darkseagreen:"#8fbc8f",darkslateblue:"#483d8b",darkslategray:"#2f4f4f",darkslategrey:"#2f4f4f",darkturquoise:"#00ced1",darkviolet:"#9400d3",deeppink:"#ff1493",deepskyblue:"#00bfff",dimgray:"#696969",dimgrey:"#696969",dodgerblue:"#1e90ff",firebrick:"#b22222",floralwhite:"#fffaf0",forestgreen:"#228b22",fuchsia:"#ff00ff",gainsboro:"#dcdcdc",ghostwhite:"#f8f8ff",gold:"#ffd700",goldenrod:"#daa520",gray:"#808080",grey:"#808080",green:"#008000",greenyellow:"#adff2f",honeydew:"#f0fff0",hotpink:"#ff69b4",indianred:"#cd5c5c",indigo:"#4b0082",ivory:"#fffff0",khaki:"#f0e68c",lavender:"#e6e6fa",lavenderblush:"#fff0f5",lawngreen:"#7cfc00",lemonchiffon:"#fffacd",lightblue:"#add8e6",lightcoral:"#f08080",lightcyan:"#e0ffff",lightgoldenrodyellow:"#fafad2",lightgray:"#d3d3d3",lightgrey:"#d3d3d3",lightgreen:"#90ee90",lightpink:"#ffb6c1",lightsalmon:"#ffa07a",lightseagreen:"#20b2aa",lightskyblue:"#87cefa",lightslategray:"#778899",lightslategrey:"#778899",lightsteelblue:"#b0c4de",lightyellow:"#ffffe0",lime:"#00ff00",limegreen:"#32cd32",linen:"#faf0e6",magenta:"#ff00ff",maroon:"#800000",mediumaquamarine:"#66cdaa",mediumblue:"#0000cd",mediumorchid:"#ba55d3",mediumpurple:"#9370d8",mediumseagreen:"#3cb371",mediumslateblue:"#7b68ee",mediumspringgreen:"#00fa9a",mediumturquoise:"#48d1cc",mediumvioletred:"#c71585",midnightblue:"#191970",mintcream:"#f5fffa",mistyrose:"#ffe4e1",moccasin:"#ffe4b5",navajowhite:"#ffdead",navy:"#000080",oldlace:"#fdf5e6",olive:"#808000",olivedrab:"#6b8e23",orange:"#ffa500",orangered:"#ff4500",orchid:"#da70d6",palegoldenrod:"#eee8aa",palegreen:"#98fb98",paleturquoise:"#afeeee",palevioletred:"#d87093",papayawhip:"#ffefd5",peachpuff:"#ffdab9",peru:"#cd853f",pink:"#ffc0cb",plum:"#dda0dd",powderblue:"#b0e0e6",purple:"#800080",rebeccapurple:"#663399",red:"#ff0000",rosybrown:"#bc8f8f",royalblue:"#4169e1",saddlebrown:"#8b4513",salmon:"#fa8072",sandybrown:"#f4a460",seagreen:"#2e8b57",seashell:"#fff5ee",sienna:"#a0522d",silver:"#c0c0c0",skyblue:"#87ceeb",slateblue:"#6a5acd",slategray:"#708090",slategrey:"#708090",snow:"#fffafa",springgreen:"#00ff7f",steelblue:"#4682b4",tan:"#d2b48c",teal:"#008080",thistle:"#d8bfd8",tomato:"#ff6347",turquoise:"#40e0d0",violet:"#ee82ee",wheat:"#f5deb3",white:"#ffffff",whitesmoke:"#f5f5f5",yellow:"#ffff00",yellowgreen:"#9acd32"},me={length:{m:1,cm:.01,mm:.001,in:.0254,px:.0254/96,pt:.0254/72,pc:.0254/72*12},duration:{s:1,ms:.001},angle:{rad:1/(2*Math.PI),deg:1/360,grad:1/400,turn:1}},ci={colors:st,unitConversions:me};let O=class At{get type(){return""}constructor(){this.parent=null,this.visibilityBlocks=void 0,this.nodeVisible=void 0,this.rootNode=null,this.parsed=null,this.value=void 0,this._index=void 0,this._fileInfo=void 0}get currentFileInfo(){return this.fileInfo()}get index(){return this.getIndex()}setParent(e,t){function r(i){i&&i instanceof At&&(i.parent=t)}Array.isArray(e)?e.forEach(r):r(e)}getIndex(){return this._index||this.parent&&this.parent.getIndex()||0}fileInfo(){return this._fileInfo||this.parent&&this.parent.fileInfo()||{}}isRulesetLike(){return!1}toCSS(e){const t=[];return this.genCSS(e,{add:function(r,i,a){t.push(r)},isEmpty:function(){return t.length===0}}),t.join("")}genCSS(e,t){t.add(this.value)}accept(e){this.value=e.visit(this.value)}eval(e){return this}_operate(e,t,r,i){switch(t){case"+":return r+i;case"-":return r-i;case"*":return r*i;case"/":return r/i}}fround(e,t){const r=e&&e.numPrecision;return r?Number((t+2e-16).toFixed(r)):t}static compare(e,t){if(e.compare&&!(t.type==="Quoted"||t.type==="Anonymous"))return e.compare(t);if(t.compare)return-t.compare(e);if(e.type!==t.type)return;let r=e.value,i=t.value;if(!Array.isArray(r))return r===i?0:void 0;if(Array.isArray(i)&&r.length===i.length){for(let a=0;a<r.length;a++)if(At.compare(r[a],i[a])!==0)return;return 0}}static numericCompare(e,t){return e<t?-1:e===t?0:e>t?1:void 0}blocksVisibility(){return this.visibilityBlocks===void 0&&(this.visibilityBlocks=0),this.visibilityBlocks!==0}addVisibilityBlock(){this.visibilityBlocks===void 0&&(this.visibilityBlocks=0),this.visibilityBlocks=this.visibilityBlocks+1}removeVisibilityBlock(){this.visibilityBlocks===void 0&&(this.visibilityBlocks=0),this.visibilityBlocks=this.visibilityBlocks-1}ensureVisibility(){this.nodeVisible=!0}ensureInvisibility(){this.nodeVisible=!1}isVisible(){return this.nodeVisible}visibilityInfo(){return{visibilityBlocks:this.visibilityBlocks,nodeVisible:this.nodeVisible}}copyVisibilityInfo(e){e&&(this.visibilityBlocks=e.visibilityBlocks,this.nodeVisible=e.nodeVisible)}};O.prototype.parse=void 0;class j extends O{get type(){return"Color"}constructor(e,t,r){super();const i=this;Array.isArray(e)?this.rgb=e:e.length>=6?(this.rgb=[],e.match(/.{2}/g).map(function(a,n){n<3?i.rgb.push(parseInt(a,16)):i.alpha=parseInt(a,16)/255})):(this.rgb=[],e.split("").map(function(a,n){n<3?i.rgb.push(parseInt(a+a,16)):i.alpha=parseInt(a+a,16)/255})),typeof this.alpha>"u"&&(this.alpha=typeof t=="number"?t:1),typeof r<"u"&&(this.value=r)}luma(){let e=this.rgb[0]/255,t=this.rgb[1]/255,r=this.rgb[2]/255;return e=e<=.03928?e/12.92:Math.pow((e+.055)/1.055,2.4),t=t<=.03928?t/12.92:Math.pow((t+.055)/1.055,2.4),r=r<=.03928?r/12.92:Math.pow((r+.055)/1.055,2.4),.2126*e+.7152*t+.0722*r}genCSS(e,t){t.add(this.toCSS(e))}toCSS(e,t){const r=e&&e.compress&&!t;let i,a,n,o=[];if(a=this.fround(e,this.alpha),this.value)if(this.value.indexOf("rgb")===0)a<1&&(n="rgba");else if(this.value.indexOf("hsl")===0)a<1?n="hsla":n="hsl";else return this.value;else a<1&&(n="rgba");switch(n){case"rgba":o=this.rgb.map(function(l){return Ue(Math.round(l),255)}).concat(Ue(a,1));break;case"hsla":o.push(Ue(a,1));case"hsl":i=this.toHSL(),o=[this.fround(e,i.h),`${this.fround(e,i.s*100)}%`,`${this.fround(e,i.l*100)}%`].concat(o)}if(n)return`${n}(${o.join(`,${r?"":" "}`)})`;if(i=this.toRGB(),r){const l=i.split("");l[1]===l[2]&&l[3]===l[4]&&l[5]===l[6]&&(i=`#${l[1]}${l[3]}${l[5]}`)}return i}operate(e,t,r){const i=new Array(3),a=this.alpha*(1-r.alpha)+r.alpha;for(let n=0;n<3;n++)i[n]=this._operate(e,t,this.rgb[n],r.rgb[n]);return new j(i,a)}toRGB(){return Kt(this.rgb)}toHSL(){const e=this.rgb[0]/255,t=this.rgb[1]/255,r=this.rgb[2]/255,i=this.alpha,a=Math.max(e,t,r),n=Math.min(e,t,r);let o,l;const c=(a+n)/2,d=a-n;if(a===n)o=l=0;else{switch(l=c>.5?d/(2-a-n):d/(a+n),a){case e:o=(t-r)/d+(t<r?6:0);break;case t:o=(r-e)/d+2;break;case r:o=(e-t)/d+4;break}o/=6}return{h:o*360,s:l,l:c,a:i}}toHSV(){const e=this.rgb[0]/255,t=this.rgb[1]/255,r=this.rgb[2]/255,i=this.alpha,a=Math.max(e,t,r),n=Math.min(e,t,r);let o,l;const c=a,d=a-n;if(a===0?l=0:l=d/a,a===n)o=0;else{switch(a){case e:o=(t-r)/d+(t<r?6:0);break;case t:o=(r-e)/d+2;break;case r:o=(e-t)/d+4;break}o/=6}return{h:o*360,s:l,v:c,a:i}}toARGB(){return Kt([this.alpha*255].concat(this.rgb))}compare(e){return e.rgb&&e.rgb[0]===this.rgb[0]&&e.rgb[1]===this.rgb[1]&&e.rgb[2]===this.rgb[2]&&e.alpha===this.alpha?0:void 0}static fromKeyword(e){let t;const r=e.toLowerCase();if(st.hasOwnProperty(r)?t=new j(st[r].slice(1)):r==="transparent"&&(t=new j([0,0,0],0)),t)return t.value=e,t}}function Ue(s,e){return Math.min(Math.max(s,0),e)}function Kt(s){return`#${s.map(function(e){return e=Ue(Math.round(e),255),(e<16?"0":"")+e.toString(16)}).join("")}`}class ce extends O{get type(){return"Paren"}constructor(e){super(),this.value=e,this.noSpacing=void 0}genCSS(e,t){t.add("("),this.value.genCSS(e,t),t.add(")")}eval(e){const t=new ce(this.value.eval(e));return this.noSpacing&&(t.noSpacing=!0),t}}const hi={"":!0," ":!0,"|":!0};class at extends O{get type(){return"Combinator"}constructor(e){super(),e===" "?(this.value=" ",this.emptyOrWhitespace=!0):(this.value=e?e.trim():"",this.emptyOrWhitespace=this.value==="")}genCSS(e,t){const r=e.compress||hi[this.value]?"":" ";t.add(r+this.value+r)}}let re=class _t extends O{get type(){return"Element"}constructor(e,t,r,i,a,n){super(),this.combinator=e instanceof at?e:new at(e),typeof t=="string"?this.value=t.trim():t?this.value=t:this.value="",this.isVariable=r,this._index=i,this._fileInfo=a,this.copyVisibilityInfo(n),this.setParent(this.combinator,this)}accept(e){const t=this.value;this.combinator=e.visit(this.combinator),typeof t=="object"&&(this.value=e.visit(t))}eval(e){return new _t(this.combinator,this.value.eval?this.value.eval(e):this.value,this.isVariable,this.getIndex(),this.fileInfo(),this.visibilityInfo())}clone(){return new _t(this.combinator,this.value,this.isVariable,this.getIndex(),this.fileInfo(),this.visibilityInfo())}genCSS(e,t){t.add(this.toCSS(e),this.fileInfo(),this.getIndex())}toCSS(e){const t=e||{};let r=this.value;const i=t.firstSelector;return r instanceof ce&&(t.firstSelector=!0),r=r.toCSS?r.toCSS(t):r,t.firstSelector=i,r===""&&this.combinator.value.charAt(0)==="&"?"":this.combinator.toCSS(t)+r}};const oe={ALWAYS:0,PARENS_DIVISION:1,PARENS:2},Fe={OFF:0,LOCAL:1,ALL:2};function Jt(s){return Object.prototype.toString.call(s).slice(8,-1)}function Yt(s){return Jt(s)==="Array"}function di(s){if(Jt(s)!=="Object")return!1;const e=Object.getPrototypeOf(s);return!!e&&e.constructor===Object&&e===Object.prototype}function fi(s,e,t,r,i){const a={}.propertyIsEnumerable.call(r,e)?"enumerable":"nonenumerable";a==="enumerable"&&(s[e]=t),i&&a==="nonenumerable"&&Object.defineProperty(s,e,{value:t,enumerable:!1,writable:!0,configurable:!0})}function De(s,e={}){if(Yt(s))return s.map(i=>De(i,e));if(!di(s))return s;const t=Object.getOwnPropertyNames(s),r=Object.getOwnPropertySymbols(s);return[...t,...r].reduce((i,a)=>{if(Yt(e.props)&&!e.props.includes(a))return i;const n=s[a],o=De(n,e);return fi(i,a,o,s,e.nonenumerable),i},{})}function Te(s,e){let t=s+1,r=null,i=-1;for(;--t>=0&&e.charAt(t)!==`
`;)i++;return typeof s=="number"&&(r=(e.slice(0,s).match(/\n/g)||"").length),{line:r,column:i}}function W(s){let e;const t=s.length,r=new Array(t);for(e=0;e<t;e++)r[e]=s[e];return r}function ot(s){const e={};for(const t in s)Object.prototype.hasOwnProperty.call(s,t)&&(e[t]=s[t]);return e}function Zt(s,e){let t=e||{};if(!e._defaults){t={};const r=De(s);t._defaults=r;const i=e?De(e):{};Object.assign(t,r,i)}return t}function Oe(s,e){if(e&&e._defaults)return e;const t=Zt(s,e);if(t.strictMath&&(t.math=oe.PARENS),t.relativeUrls&&(t.rewriteUrls=Fe.ALL),typeof t.math=="string")switch(t.math.toLowerCase()){case"always":t.math=oe.ALWAYS;break;case"parens-division":t.math=oe.PARENS_DIVISION;break;case"strict":case"parens":t.math=oe.PARENS;break;default:t.math=oe.PARENS}if(typeof t.rewriteUrls=="string")switch(t.rewriteUrls.toLowerCase()){case"off":t.rewriteUrls=Fe.OFF;break;case"local":t.rewriteUrls=Fe.LOCAL;break;case"all":t.rewriteUrls=Fe.ALL;break}return t}function pi(s,e){for(const t in e)Object.prototype.hasOwnProperty.call(e,t)&&(s[t]=e[t]);return s}function lt(s,e=[]){for(let t=0,r=s.length;t<r;t++){const i=s[t];Array.isArray(i)?lt(i,e):i!==void 0&&e.push(i)}return e}function ut(s){return s==null}const mi=Object.freeze(Object.defineProperty({__proto__:null,clone:ot,copyArray:W,copyOptions:Oe,defaults:Zt,flattenArray:lt,getLocation:Te,isNullOrUndefined:ut,merge:pi},Symbol.toStringTag,{value:"Module"})),Qt=/(<anonymous>|Function):(\d+):(\d+)/,B=function(s,e,t){Error.call(this);const r=s.filename||t;if(this.message=s.message,this.stack=s.stack,this.type=s.type||"Syntax",e&&r){const a=e.contents[r],n=Te(s.index,a);var i=n.line;const o=n.column,l=s.call&&Te(s.call,a).line,c=a?a.split(`
`):"";if(this.filename=r,this.index=s.index,this.line=typeof i=="number"?i+1:null,this.column=o,!this.line&&this.stack){const d=this.stack.match(Qt),p=new Function("a","throw new Error()");let g=0;try{p()}catch(k){const v=k.stack.match(Qt);g=1-parseInt(v[2])}d&&(d[2]&&(this.line=parseInt(d[2])+g),d[3]&&(this.column=parseInt(d[3])))}this.callLine=l+1,this.callExtract=c[l],this.extract=[c[this.line-2],c[this.line-1],c[this.line]]}};if(typeof Object.create>"u"){const s=function(){};s.prototype=Error.prototype,B.prototype=new s}else B.prototype=Object.create(Error.prototype);B.prototype.constructor=B,B.prototype.toString=function(s){s=s||{};const e=(this.type??"").toLowerCase().includes("warning"),t=e?this.type:`${this.type}Error`,r=e?"yellow":"red";let i="";const a=this.extract||[];let n=[],o=function(l){return l};if(s.stylize){const l=typeof s.stylize;if(l!=="function")throw Error(`options.stylize should be a function, got a ${l}!`);o=s.stylize}if(this.line!==null){if(!e&&typeof a[0]=="string"&&n.push(o(`${this.line-1} ${a[0]}`,"grey")),typeof a[1]=="string"){let l=`${this.line} `;a[1]&&(l+=a[1].slice(0,this.column)+o(o(o(a[1].slice(this.column,this.column+1),"bold")+a[1].slice(this.column+1),"red"),"inverse")),n.push(l)}!e&&typeof a[2]=="string"&&n.push(o(`${this.line+1} ${a[2]}`,"grey")),n=`${n.join(`
`)+o("","reset")}
`}return i+=o(`${t}: ${this.message}`,r),this.filename&&(i+=o(" in ",r)+this.filename),this.line&&(i+=o(` on line ${this.line}, column ${this.column+1}:`,"grey")),i+=`
${n}`,this.callLine&&(i+=`${o("from ",r)+(this.filename||"")}/n`,i+=`${o(this.callLine,"grey")} ${this.callExtract}/n`),i};const gi={visitDeeper:!0};let Xt=!1;function qe(s){return s}function er(s,e){let t,r;for(t in s)switch(r=s[t],typeof r){case"function":r.prototype&&r.prototype.type&&(r.prototype.typeIndex=e++);break;case"object":e=er(r,e);break}return e}class ge{constructor(e){this._implementation=e,this._visitInCache={},this._visitOutCache={},Xt||(er(x,1),Xt=!0)}visit(e){if(!e)return e;const t=e.typeIndex;if(!t)return e.value&&e.value.typeIndex&&this.visit(e.value),e;const r=this._implementation;let i=this._visitInCache[t],a=this._visitOutCache[t];const n=gi;let o;if(n.visitDeeper=!0,i||(o=`visit${e.type}`,i=r[o]||qe,a=r[`${o}Out`]||qe,this._visitInCache[t]=i,this._visitOutCache[t]=a),i!==qe){const l=i.call(r,e,n);e&&r.isReplacing&&(e=l)}if(n.visitDeeper&&e)if(e.length)for(let l=0,c=e.length;l<c;l++)e[l].accept&&e[l].accept(this);else e.accept&&e.accept(this);return a!=qe&&a.call(r,e),e}visitArray(e,t){if(!e)return e;const r=e.length;let i;if(t||!this._implementation.isReplacing){for(i=0;i<r;i++)this.visit(e[i]);return e}const a=[];for(i=0;i<r;i++){const n=this.visit(e[i]);n!==void 0&&(n.splice?n.length&&this.flatten(n,a):a.push(n))}return a}flatten(e,t){t||(t=[]);let r,i,a,n,o,l;for(i=0,r=e.length;i<r;i++)if(a=e[i],a!==void 0){if(!a.splice){t.push(a);continue}for(o=0,n=a.length;o<n;o++)l=a[o],l!==void 0&&(l.splice?l.length&&this.flatten(l,t):t.push(l))}return t}}const U={},tr=function(e,t,r){if(e)for(let i=0;i<r.length;i++)Object.prototype.hasOwnProperty.call(e,r[i])&&(t[r[i]]=e[r[i]])},bi=["paths","rewriteUrls","rootpath","strictImports","insecure","dumpLineNumbers","compress","syncImport","mime","useFileCache","processImports","pluginManager","quiet","quietDeprecations"];U.Parse=function(s){tr(s,this,bi),typeof this.paths=="string"&&(this.paths=[this.paths])};const wi=["paths","compress","math","strictUnits","sourceMap","importMultiple","urlArgs","javascriptEnabled","pluginManager","importantScope","rewriteUrls"];U.Eval=function(s,e){tr(s,this,wi),typeof this.paths=="string"&&(this.paths=[this.paths]),this.frames=e||[],this.importantScope=this.importantScope||[]},U.Eval.prototype.enterCalc=function(){this.calcStack||(this.calcStack=[]),this.calcStack.push(!0),this.inCalc=!0},U.Eval.prototype.exitCalc=function(){this.calcStack.pop(),this.calcStack.length||(this.inCalc=!1)},U.Eval.prototype.inParenthesis=function(){this.parensStack||(this.parensStack=[]),this.parensStack.push(!0)},U.Eval.prototype.outOfParenthesis=function(){this.parensStack.pop()},U.Eval.prototype.inCalc=!1,U.Eval.prototype.mathOn=!0,U.Eval.prototype.isMathOn=function(s){return!this.mathOn||s==="/"&&this.math!==oe.ALWAYS&&(!this.parensStack||!this.parensStack.length)?!1:this.math>oe.PARENS_DIVISION?this.parensStack&&this.parensStack.length:!0},U.Eval.prototype.pathRequiresRewrite=function(s){return(this.rewriteUrls===Fe.LOCAL?ct:rr)(s)},U.Eval.prototype.rewritePath=function(s,e){let t;return e=e||"",t=this.normalizePath(e+s),ct(s)&&rr(e)&&ct(t)===!1&&(t=`./${t}`),t},U.Eval.prototype.normalizePath=function(s){const e=s.split("/").reverse();let t;for(s=[];e.length!==0;)switch(t=e.pop(),t){case".":break;case"..":s.length===0||s[s.length-1]===".."?s.push(t):s.pop();break;default:s.push(t);break}return s.join("/")};function rr(s){return!/^(?:[a-z-]+:|\/|#)/i.test(s)}function ct(s){return s.charAt(0)==="."}class vi{constructor(e){this.imports=[],this.variableImports=[],this._onSequencerEmpty=e,this._currentDepth=0}addImport(e){const t=this,r={callback:e,args:null,isReady:!1};return this.imports.push(r),function(){r.args=Array.prototype.slice.call(arguments,0),r.isReady=!0,t.tryRun()}}addVariableImport(e){this.variableImports.push(e)}tryRun(){this._currentDepth++;try{for(;;){for(;this.imports.length>0;){const t=this.imports[0];if(!t.isReady)return;this.imports=this.imports.slice(1),t.callback.apply(null,t.args)}if(this.variableImports.length===0)break;const e=this.variableImports[0];this.variableImports=this.variableImports.slice(1),e()}}finally{this._currentDepth--}this._currentDepth===0&&this._onSequencerEmpty&&this._onSequencerEmpty()}}const ir=function(s,e){this._visitor=new ge(this),this._importer=s,this._finish=e,this.context=new U.Eval,this.importCount=0,this.onceFileDetectionMap={},this.recursionDetector={},this._sequencer=new vi(this._onSequencerEmpty.bind(this))};ir.prototype={isReplacing:!1,run:function(s){try{this._visitor.visit(s)}catch(e){this.error=e}this.isFinished=!0,this._sequencer.tryRun()},_onSequencerEmpty:function(){this.isFinished&&this._finish(this.error)},visitImport:function(s,e){const t=s.options.inline;if(!s.css||t){const r=new U.Eval(this.context,W(this.context.frames)),i=r.frames[0];this.importCount++,s.isVariableImport()?this._sequencer.addVariableImport(this.processImportNode.bind(this,s,r,i)):this.processImportNode(s,r,i)}e.visitDeeper=!1},processImportNode:function(s,e,t){let r;const i=s.options.inline;try{r=s.evalForImport(e)}catch(a){a.filename||(a.index=s.getIndex(),a.filename=s.fileInfo().filename),s.css=!0,s.error=a}if(r&&(!r.css||i)){r.options.multiple&&(e.importMultiple=!0);const a=r.css===void 0;for(let l=0;l<t.rules.length;l++)if(t.rules[l]===s){t.rules[l]=r;break}const n=this.onImported.bind(this,r,e),o=this._sequencer.addImport(n);this._importer.push(r.getPath(),a,r.fileInfo(),r.options,o)}else this.importCount--,this.isFinished&&this._sequencer.tryRun()},onImported:function(s,e,t,r,i,a){t&&(t.filename||(t.index=s.getIndex(),t.filename=s.fileInfo().filename),this.error=t);const n=this,o=s.options.inline,l=s.options.isPlugin,c=s.options.optional,d=i||a in n.recursionDetector;if(e.importMultiple||(d?s.skip=!0:s.skip=function(){return a in n.onceFileDetectionMap?!0:(n.onceFileDetectionMap[a]=!0,!1)}),!a&&c&&(s.skip=!0),r&&(s.root=r,s.importedFilename=a,!o&&!l&&(e.importMultiple||!d))){n.recursionDetector[a]=!0;const p=this.context;this.context=e;try{this._visitor.visit(r)}catch(g){this.error=g}this.context=p}n.importCount--,n.isFinished&&n._sequencer.tryRun()},visitDeclaration:function(s,e){s.value.type==="DetachedRuleset"?this.context.frames.unshift(s):e.visitDeeper=!1},visitDeclarationOut:function(s){s.value.type==="DetachedRuleset"&&this.context.frames.shift()},visitAtRule:function(s,e){s.value?this.context.frames.unshift(s):s.declarations&&s.declarations.length?s.isRooted?this.context.frames.unshift(s):this.context.frames.unshift(s.declarations[0]):s.rules&&s.rules.length&&this.context.frames.unshift(s)},visitAtRuleOut:function(s){this.context.frames.shift()},visitMixinDefinition:function(s,e){this.context.frames.unshift(s)},visitMixinDefinitionOut:function(s){this.context.frames.shift()},visitRuleset:function(s,e){this.context.frames.unshift(s)},visitRulesetOut:function(s){this.context.frames.shift()},visitMedia:function(s,e){this.context.frames.unshift(s.rules[0])},visitMediaOut:function(s){this.context.frames.shift()}};class yi{constructor(e){this.visible=e}run(e){this.visit(e)}visitArray(e){if(!e)return e;const t=e.length;let r;for(r=0;r<t;r++)this.visit(e[r]);return e}visit(e){return e&&(e.constructor===Array?this.visitArray(e):(!e.blocksVisibility||e.blocksVisibility()||(this.visible?e.ensureVisibility():e.ensureInvisibility(),e.accept(this)),e))}}class xi{constructor(){this._visitor=new ge(this),this.contexts=[],this.allExtendsStack=[[]]}run(e){return e=this._visitor.visit(e),e.allExtends=this.allExtendsStack[0],e}visitDeclaration(e,t){t.visitDeeper=!1}visitMixinDefinition(e,t){t.visitDeeper=!1}visitRuleset(e,t){if(e.root)return;let r,i,a;const n=[];let o;const l=e.rules,c=l?l.length:0;for(r=0;r<c;r++)e.rules[r]instanceof x.Extend&&(n.push(l[r]),e.extendOnEveryPath=!0);const d=e.paths;for(r=0;r<d.length;r++){const p=d[r],g=p[p.length-1],k=g.extendList;for(o=k?W(k).concat(n):n,o&&(o=o.map(function(v){return v.clone()})),i=0;i<o.length;i++)this.foundExtends=!0,a=o[i],a.findSelfSelectors(p),a.ruleset=e,i===0&&(a.firstExtendOnThisSelectorPath=!0),this.allExtendsStack[this.allExtendsStack.length-1].push(a)}this.contexts.push(e.selectors)}visitRulesetOut(e){e.root||(this.contexts.length=this.contexts.length-1)}visitMedia(e,t){e.allExtends=[],this.allExtendsStack.push(e.allExtends)}visitMediaOut(e){this.allExtendsStack.length=this.allExtendsStack.length-1}visitAtRule(e,t){e.allExtends=[],this.allExtendsStack.push(e.allExtends)}visitAtRuleOut(e){this.allExtendsStack.length=this.allExtendsStack.length-1}}class Si{constructor(){this._visitor=new ge(this)}run(e){const t=new xi;if(this.extendIndices={},t.run(e),!t.foundExtends)return e;e.allExtends=e.allExtends.concat(this.doExtendChaining(e.allExtends,e.allExtends)),this.allExtendsStack=[e.allExtends];const r=this._visitor.visit(e);return this.checkExtendsForNonMatched(e.allExtends),r}checkExtendsForNonMatched(e){const t=this.extendIndices;e.filter(function(r){return!r.hasFoundMatches&&r.parent_ids.length==1}).forEach(function(r){let i="_unknown_";try{i=r.selector.toCSS({})}catch{}t[`${r.index} ${i}`]||(t[`${r.index} ${i}`]=!0,ue.warn(`WARNING: extend '${i}' has no matches`))})}doExtendChaining(e,t,r){let i,a,n;const o=[];let l;const c=this;let d,p,g,k;for(r=r||0,i=0;i<e.length;i++)for(a=0;a<t.length;a++)p=e[i],g=t[a],!(p.parent_ids.indexOf(g.object_id)>=0)&&(d=[g.selfSelectors[0]],n=c.findMatch(p,d),n.length&&(p.hasFoundMatches=!0,p.selfSelectors.forEach(function(v){const w=g.visibilityInfo();l=c.extendSelector(n,d,v,p.isVisible()),k=new x.Extend(g.selector,g.option,0,g.fileInfo(),w),k.selfSelectors=l,l[l.length-1].extendList=[k],o.push(k),k.ruleset=g.ruleset,k.parent_ids=k.parent_ids.concat(g.parent_ids,p.parent_ids),g.firstExtendOnThisSelectorPath&&(k.firstExtendOnThisSelectorPath=!0,g.ruleset.paths.push(l))})));if(o.length){if(this.extendChainCount++,r>100){let v="{unable to calculate}",w="{unable to calculate}";try{v=o[0].selfSelectors[0].toCSS(),w=o[0].selector.toCSS()}catch{}throw{message:`extend circular reference detected. One of the circular extends is currently:${v}:extend(${w})`}}return o.concat(c.doExtendChaining(o,t,r+1))}else return o}visitDeclaration(e,t){t.visitDeeper=!1}visitMixinDefinition(e,t){t.visitDeeper=!1}visitSelector(e,t){t.visitDeeper=!1}visitRuleset(e,t){if(e.root)return;let r;const i=this.allExtendsStack[this.allExtendsStack.length-1],a=[],n=e.paths,o=n.length;for(let l=0;l<i.length;l++){const c=i[l];for(let d=0;d<o;d++){const p=n[d];if(e.extendOnEveryPath)continue;const g=p[p.length-1].extendList;if(!(g&&g.length)&&(r=this.findMatch(c,p),r.length)){c.hasFoundMatches=!0;const k=c.selfSelectors,v=c.isVisible();for(let w=0;w<k.length;w++)a.push(this.extendSelector(r,p,k[w],v))}}}e.paths=n.concat(a)}findMatch(e,t){let r,i,a,n,o,l;const c=e.selector.elements,d=[];let p;const g=[];for(r=0;r<t.length;r++)for(i=t[r],a=0;a<i.elements.length;a++)for(n=i.elements[a],(e.allowBefore||r===0&&a===0)&&d.push({pathIndex:r,index:a,matched:0,initialCombinator:n.combinator}),l=0;l<d.length;l++)p=d[l],o=n.combinator.value,o===""&&a===0&&(o=" "),!this.isElementValuesEqual(c[p.matched].value,n.value)||p.matched>0&&c[p.matched].combinator.value!==o?p=null:p.matched++,p&&(p.finished=p.matched===c.length,p.finished&&!e.allowAfter&&(a+1<i.elements.length||r+1<t.length)&&(p=null)),p?p.finished&&(p.length=c.length,p.endPathIndex=r,p.endPathElementIndex=a+1,d.length=0,g.push(p)):(d.splice(l,1),l--);return g}isElementValuesEqual(e,t){if(typeof e=="string"||typeof t=="string")return e===t;if(e instanceof x.Attribute)return e.op!==t.op||e.key!==t.key?!1:!e.value||!t.value?!(e.value||t.value):(e=e.value.value||e.value,t=t.value.value||t.value,e===t);if(e=e.value,t=t.value,e instanceof x.Selector){if(!(t instanceof x.Selector)||e.elements.length!==t.elements.length)return!1;for(let r=0;r<e.elements.length;r++)if(e.elements[r].combinator.value!==t.elements[r].combinator.value&&(r!==0||(e.elements[r].combinator.value||" ")!==(t.elements[r].combinator.value||" "))||!this.isElementValuesEqual(e.elements[r].value,t.elements[r].value))return!1;return!0}return!1}extendSelector(e,t,r,i){let a=0,n=0,o=[],l,c,d,p,g;for(l=0;l<e.length;l++)p=e[l],c=t[p.pathIndex],d=new x.Element(p.initialCombinator,r.elements[0].value,r.elements[0].isVariable,r.elements[0].getIndex(),r.elements[0].fileInfo()),p.pathIndex>a&&n>0&&(o[o.length-1].elements=o[o.length-1].elements.concat(t[a].elements.slice(n)),n=0,a++),g=c.elements.slice(n,p.index).concat([d]).concat(r.elements.slice(1)),a===p.pathIndex&&l>0?o[o.length-1].elements=o[o.length-1].elements.concat(g):(o=o.concat(t.slice(a,p.pathIndex)),o.push(new x.Selector(g))),a=p.endPathIndex,n=p.endPathElementIndex,n>=t[a].elements.length&&(n=0,a++);return a<t.length&&n>0&&(o[o.length-1].elements=o[o.length-1].elements.concat(t[a].elements.slice(n)),a++),o=o.concat(t.slice(a,t.length)),o=o.map(function(k){const v=k.createDerived(k.elements);return i?v.ensureVisibility():v.ensureInvisibility(),v}),o}visitMedia(e,t){let r=e.allExtends.concat(this.allExtendsStack[this.allExtendsStack.length-1]);r=r.concat(this.doExtendChaining(r,e.allExtends)),this.allExtendsStack.push(r)}visitMediaOut(e){const t=this.allExtendsStack.length-1;this.allExtendsStack.length=t}visitAtRule(e,t){let r=e.allExtends.concat(this.allExtendsStack[this.allExtendsStack.length-1]);r=r.concat(this.doExtendChaining(r,e.allExtends)),this.allExtendsStack.push(r)}visitAtRuleOut(e){const t=this.allExtendsStack.length-1;this.allExtendsStack.length=t}}class ki{constructor(){this.contexts=[[]],this._visitor=new ge(this)}run(e){return this._visitor.visit(e)}visitDeclaration(e,t){t.visitDeeper=!1}visitMixinDefinition(e,t){t.visitDeeper=!1}visitRuleset(e,t){const r=this.contexts[this.contexts.length-1],i=[];let a;this.contexts.push(i),e.root||(a=e.selectors,a&&(a=a.filter(function(n){return n.getIsOutput()}),e.selectors=a.length?a:a=null,a&&e.joinSelectors(i,r,a)),a||(e.rules=null),e.paths=i)}visitRulesetOut(e){this.contexts.length=this.contexts.length-1}visitMedia(e,t){const r=this.contexts[this.contexts.length-1];e.rules[0].root=r.length===0||r[0].multiMedia}visitAtRule(e,t){const r=this.contexts[this.contexts.length-1];e.declarations&&e.declarations.length?e.declarations[0].root=r.length===0||r[0].multiMedia:e.rules&&e.rules.length&&(e.rules[0].root=e.isRooted||r.length===0||null)}}function nr(s){return`/* line ${s.debugInfo.lineNumber}, ${s.debugInfo.fileName} */
`}function sr(s){let e=s.debugInfo.fileName;return/^[a-z]+:\/\//i.test(e)||(e=`file://${e}`),`@media -sass-debug-info{filename{font-family:${e.replace(/([.:/\\])/g,function(t){return t=="\\"&&(t="/"),`\\${t}`})}}line{font-family:\\00003${s.debugInfo.lineNumber}}}
`}function ar(s,e,t){let r="";if(s.dumpLineNumbers&&!s.compress&&e.debugInfo)switch(s.dumpLineNumbers){case"comments":r=nr(e);break;case"mediaquery":r=sr(e);break;case"all":r=nr(e)+(t||"")+sr(e);break}return r}class Ve extends O{get type(){return"Comment"}constructor(e,t,r,i){super(),this.value=e,this.isLineComment=t,this._index=r,this._fileInfo=i,this.allowRoot=!0,this.debugInfo=void 0}genCSS(e,t){this.debugInfo&&t.add(ar(e,this),this.fileInfo(),this.getIndex()),t.add(this.value)}isSilent(e){const t=e.compress&&this.value[2]!=="!";return this.isLineComment||t}}class Be extends O{get type(){return"Unit"}constructor(e,t,r){super(),this.numerator=e?W(e).sort():[],this.denominator=t?W(t).sort():[],r?this.backupUnit=r:e&&e.length&&(this.backupUnit=e[0])}clone(){return new Be(W(this.numerator),W(this.denominator),this.backupUnit)}genCSS(e,t){const r=e&&e.strictUnits;this.numerator.length===1?t.add(this.numerator[0]):!r&&this.backupUnit?t.add(this.backupUnit):!r&&this.denominator.length&&t.add(this.denominator[0])}toString(){let e,t=this.numerator.join("*");for(e=0;e<this.denominator.length;e++)t+=`/${this.denominator[e]}`;return t}compare(e){return this.is(e.toString())?0:void 0}is(e){return this.toString().toUpperCase()===e.toUpperCase()}isLength(){return RegExp("^(px|em|ex|ch|rem|in|cm|mm|pc|pt|ex|vw|vh|vmin|vmax)$","gi").test(this.toCSS({}))}isEmpty(){return this.numerator.length===0&&this.denominator.length===0}isSingular(){return this.numerator.length<=1&&this.denominator.length===0}map(e){let t;for(t=0;t<this.numerator.length;t++)this.numerator[t]=e(this.numerator[t],!1);for(t=0;t<this.denominator.length;t++)this.denominator[t]=e(this.denominator[t],!0)}usedUnits(){let e;const t={};let r,i;r=function(a){return e.hasOwnProperty(a)&&!t[i]&&(t[i]=a),a};for(i in me)me.hasOwnProperty(i)&&(e=me[i],this.map(r));return t}cancel(){const e={};let t,r;for(r=0;r<this.numerator.length;r++)t=this.numerator[r],e[t]=(e[t]||0)+1;for(r=0;r<this.denominator.length;r++)t=this.denominator[r],e[t]=(e[t]||0)-1;this.numerator=[],this.denominator=[];for(t in e)if(e.hasOwnProperty(t)){const i=e[t];if(i>0)for(r=0;r<i;r++)this.numerator.push(t);else if(i<0)for(r=0;r<-i;r++)this.denominator.push(t)}this.numerator.sort(),this.denominator.sort()}}class F extends O{get type(){return"Dimension"}constructor(e,t){if(super(),this.value=parseFloat(e),isNaN(this.value))throw new Error("Dimension is not a number.");this.unit=t&&t instanceof Be?t:new Be(t?[t]:void 0),this.setParent(this.unit,this)}accept(e){this.unit=e.visit(this.unit)}eval(e){return this}toColor(){const e=this.value;return new j([e,e,e])}genCSS(e,t){if(e&&e.strictUnits&&!this.unit.isSingular())throw new Error(`Multiple units in dimension. Correct the units or use the unit function. Bad unit: ${this.unit.toString()}`);const r=this.fround(e,this.value);let i=String(r);if(r!==0&&r<1e-6&&r>-1e-6&&(i=r.toFixed(20).replace(/0+$/,"")),e&&e.compress){if(r===0&&this.unit.isLength()){t.add(i);return}r>0&&r<1&&(i=i.slice(1))}t.add(i),this.unit.genCSS(e,t)}operate(e,t,r){let i=this._operate(e,t,this.value,r.value),a=this.unit.clone();if(t==="+"||t==="-"){if(a.numerator.length===0&&a.denominator.length===0)a=r.unit.clone(),this.unit.backupUnit&&(a.backupUnit=this.unit.backupUnit);else if(!(r.unit.numerator.length===0&&a.denominator.length===0)){if(r=r.convertTo(this.unit.usedUnits()),e.strictUnits&&r.unit.toString()!==a.toString())throw new Error(`Incompatible units. Change the units or use the unit function. Bad units: '${a.toString()}' and '${r.unit.toString()}'.`);i=this._operate(e,t,this.value,r.value)}}else t==="*"?(a.numerator=a.numerator.concat(r.unit.numerator).sort(),a.denominator=a.denominator.concat(r.unit.denominator).sort(),a.cancel()):t==="/"&&(a.numerator=a.numerator.concat(r.unit.denominator).sort(),a.denominator=a.denominator.concat(r.unit.numerator).sort(),a.cancel());return new F(i,a)}compare(e){let t,r;if(e instanceof F){if(this.unit.isEmpty()||e.unit.isEmpty())t=this,r=e;else if(t=this.unify(),r=e.unify(),t.unit.compare(r.unit)!==0)return;return O.numericCompare(t.value,r.value)}}unify(){return this.convertTo({length:"px",duration:"s",angle:"rad"})}convertTo(e){let t=this.value;const r=this.unit.clone();let i,a,n,o,l={},c;if(typeof e=="string"){for(i in me)me[i].hasOwnProperty(e)&&(l={},l[i]=e);e=l}c=function(d,p){return n.hasOwnProperty(d)?(p?t=t/(n[d]/n[o]):t=t*(n[d]/n[o]),o):d};for(a in e)e.hasOwnProperty(a)&&(o=e[a],n=me[a],r.map(c));return r.cancel(),new F(t,r)}}class q extends O{get type(){return"Anonymous"}constructor(e,t,r,i,a,n){super(),this.value=e,this._index=t,this._fileInfo=r,this.mapLines=i,this.rulesetLike=typeof a>"u"?!1:a,this._preventReparse=!1,this.allowRoot=!0,this.copyVisibilityInfo(n)}eval(){const e=new q(this.value,this._index,this._fileInfo,this.mapLines,this.rulesetLike,this.visibilityInfo());return e._preventReparse=this._preventReparse,e}compare(e){return e.toCSS&&this.toCSS({})===e.toCSS({})?0:void 0}isRulesetLike(){return this.rulesetLike}genCSS(e,t){this.nodeVisible=!!this.value,this.nodeVisible&&t.add(this.value,this._fileInfo,this._index,this.mapLines)}}class K extends O{get type(){return"Expression"}constructor(e,t){if(super(),this.value=e,this.noSpacing=t,this.parens=void 0,this.parensInOp=void 0,!e)throw new Error("Expression requires an array parameter")}accept(e){this.value=e.visitArray(this.value)}eval(e){const t=this.noSpacing;let r;const i=e.isMathOn(),a=this.parens;let n=!1;a&&e.inParenthesis();const o=this.value;if(o.length>1)r=new K(o.map(function(l){return l.eval?l.eval(e):l}),this.noSpacing);else if(o.length===1){const l=o[0];l.parens&&!l.parensInOp&&!e.inCalc&&(n=!0),r=o[0].eval(e)}else r=this;return a&&e.outOfParenthesis(),this.parens&&this.parensInOp&&!i&&!n&&!(r instanceof F)&&(r=new ce(r)),r.noSpacing=r.noSpacing||t,r}genCSS(e,t){const r=this.value;for(let i=0;i<r.length;i++)r[i].genCSS(e,t),!this.noSpacing&&i+1<r.length&&(!(r[i+1]instanceof q)||r[i+1]instanceof q&&r[i+1].value!==",")&&t.add(" ")}throwAwayComments(){this.value=this.value.filter(function(e){return!(e instanceof Ve)})}}class ie extends O{get type(){return"Value"}constructor(e){if(super(),!e)throw new Error("Value requires an array argument");Array.isArray(e)?this.value=e:this.value=[e]}accept(e){this.value&&(this.value=e.visitArray(this.value))}eval(e){const t=this.value;return t.length===1?t[0].eval(e):new ie(t.map(function(r){return r.eval(e)}))}genCSS(e,t){const r=this.value;let i;for(i=0;i<r.length;i++)r[i].genCSS(e,t),i+1<r.length&&t.add(e&&e.compress?",":", ")}}function or(s){if(!s)return;const e={},t=[];for(let r=0;r<s.length;r++){const i=s[r];if(i.merge){const a=i.name;e[a]?s.splice(r--,1):t.push(e[a]=[]),e[a].push(i)}}t.forEach(r=>{if(r.length>0){const i=r[0];let a=[];const n=[new K(a)];r.forEach(o=>{o.merge==="+"&&a.length>0&&n.push(new K(a=[])),a.push(o.value),i.important=i.important||o.important}),i.value=new ie(n)}})}class Ci{constructor(e){this._visitor=new ge(this),this._context=e}containsSilentNonBlockedChild(e){let t;if(!e)return!1;for(let r=0;r<e.length;r++)if(t=e[r],t.isSilent&&t.isSilent(this._context)&&!t.blocksVisibility())return!0;return!1}keepOnlyVisibleChilds(e){e&&e.rules&&(e.rules=e.rules.filter(t=>t.isVisible()))}isEmpty(e){return e&&e.rules?e.rules.length===0:!0}hasVisibleSelector(e){return e&&e.paths?e.paths.length>0:!1}resolveVisibility(e){if(!e.blocksVisibility())return this.isEmpty(e)?void 0:e;const t=e.rules[0];if(this.keepOnlyVisibleChilds(t),!this.isEmpty(t))return e.ensureVisibility(),e.removeVisibilityBlock(),e}isVisibleRuleset(e){return e.firstRoot?!0:!(this.isEmpty(e)||!e.root&&!this.hasVisibleSelector(e))}}const lr=function(s){this._visitor=new ge(this),this._context=s,this.utils=new Ci(s)};lr.prototype={isReplacing:!0,run:function(s){return this._visitor.visit(s)},visitDeclaration:function(s,e){if(!(s.blocksVisibility()||s.variable))return s},visitMixinDefinition:function(s,e){s.frames=[]},visitExtend:function(s,e){},visitComment:function(s,e){if(!(s.blocksVisibility()||s.isSilent(this._context)))return s},visitMedia:function(s,e){const t=s.rules[0].rules;return s.accept(this._visitor),e.visitDeeper=!1,this.utils.resolveVisibility(s,t)},visitImport:function(s,e){if(!s.blocksVisibility())return s},visitAtRule:function(s,e){return s.rules&&s.rules.length?this.visitAtRuleWithBody(s,e):this.visitAtRuleWithoutBody(s,e)},visitAnonymous:function(s,e){if(!s.blocksVisibility())return s.accept(this._visitor),s},visitAtRuleWithBody:function(s,e){function t(a){const n=a.rules;return n.length===1&&(!n[0].paths||n[0].paths.length===0)}function r(a){const n=a.rules;return t(a)?n[0].rules:n}const i=r(s);return s.accept(this._visitor),e.visitDeeper=!1,this.utils.isEmpty(s)||this._mergeRules(s.rules[0].rules),this.utils.resolveVisibility(s,i)},visitAtRuleWithoutBody:function(s,e){if(!s.blocksVisibility()){if(s.name==="@charset"){if(this.charset){if(s.debugInfo){const t=new x.Comment(`/* ${s.toCSS(this._context).replace(/\n/g,"")} */
`);return t.debugInfo=s.debugInfo,this._visitor.visit(t)}return}this.charset=!0}return s}},checkValidNodes:function(s,e){if(s)for(let t=0;t<s.length;t++){const r=s[t];if(e&&r instanceof x.Declaration&&!r.variable)throw{message:"Properties must be inside selector blocks. They cannot be in the root",index:r.getIndex(),filename:r.fileInfo()&&r.fileInfo().filename};if(r instanceof x.Call)throw{message:`Function '${r.name}' did not return a root node`,index:r.getIndex(),filename:r.fileInfo()&&r.fileInfo().filename};if(r.type&&!r.allowRoot)throw{message:`${r.type} node returned by a function is not valid here`,index:r.getIndex(),filename:r.fileInfo()&&r.fileInfo().filename}}},visitRuleset:function(s,e){let t;const r=[];if(this.checkValidNodes(s.rules,s.firstRoot),s.root)s.accept(this._visitor),e.visitDeeper=!1;else{this._compileRulesetPaths(s);const i=s.rules;let a=i?i.length:0;for(let n=0;n<a;){if(t=i[n],t&&t.rules){r.push(this._visitor.visit(t)),i.splice(n,1),a--;continue}n++}a>0?s.accept(this._visitor):s.rules=null,e.visitDeeper=!1}return s.rules&&(this._mergeRules(s.rules),this._removeDuplicateRules(s.rules)),this.utils.isVisibleRuleset(s)&&(s.ensureVisibility(),r.splice(0,0,s)),r.length===1?r[0]:r},_compileRulesetPaths:function(s){s.paths&&(s.paths=s.paths.filter(e=>{let t;for(e[0].elements[0].combinator.value===" "&&(e[0].elements[0].combinator=new x.Combinator("")),t=0;t<e.length;t++)if(e[t].isVisible()&&e[t].getIsOutput())return!0;return!1}))},_removeDuplicateRules:function(s){if(!s)return;const e={};for(let t=s.length-1;t>=0;t--){let r=s[t];if(r instanceof x.Declaration)if(!Object.prototype.hasOwnProperty.call(e,r.name))e[r.name]=r;else{let i=e[r.name];if(!Array.isArray(i)){const n=i.toCSS(this._context);i=e[r.name]=[n]}const a=r.toCSS(this._context);i.indexOf(a)!==-1?s.splice(t,1):i.push(a)}}},_mergeRules:or};const ke={Visitor:ge,ImportVisitor:ir,MarkVisibleSelectorsVisitor:yi,ExtendVisitor:Si,JoinSelectorVisitor:ki,ToCSSVisitor:lr},Ei=()=>{let s,e;const t=[];let r,i,a,n,o;const l={};function y(C){const _=l.i,$=e,u=l.i-o,h=l.i+n.length-u,f=l.i+=C,m=s;let b,E,S;for(;l.i<h;l.i++){if(b=m.charCodeAt(l.i),l.autoCommentAbsorb&&b===47){if(E=m.charAt(l.i+1),E==="/"){S={index:l.i,isLineComment:!0};let P=m.indexOf(`
`,l.i+2);P<0&&(P=h),l.i=P,S.text=m.slice(S.index,l.i),l.commentStore.push(S);continue}else if(E==="*"){const P=m.indexOf("*/",l.i+2);if(P>=0){S={index:l.i,text:m.slice(l.i,P+2),isLineComment:!1},l.i+=S.text.length-1,l.commentStore.push(S);continue}}break}if(b!==32&&b!==10&&b!==9&&b!==13)break}if(n=n.slice(C+l.i-f+u),o=l.i,!n.length){if(e<a.length-1)return n=a[++e],y(0),!0;l.finished=!0}return _!==l.i||$!==e}return l.save=()=>{o=l.i,t.push({current:n,i:l.i,j:e})},l.restore=C=>{(l.i>r||l.i===r&&C&&!i)&&(r=l.i,i=C);const _=t.pop();n=_.current,o=l.i=_.i,e=_.j},l.forget=()=>{t.pop()},l.isWhitespace=C=>{const _=l.i+(C||0),$=s.charCodeAt(_);return $===32||$===13||$===9||$===10},l.$re=C=>{l.i>o&&(n=n.slice(l.i-o),o=l.i);const _=C.exec(n);return _?(y(_[0].length),typeof _=="string"?_:_.length===1?_[0]:_):null},l.$char=C=>s.charAt(l.i)!==C?null:(y(1),C),l.$peekChar=C=>s.charAt(l.i)!==C?null:C,l.$str=C=>{const _=C.length;for(let $=0;$<_;$++)if(s.charAt(l.i+$)!==C.charAt($))return null;return y(_),C},l.$quoted=C=>{const _=C||l.i,$=s.charAt(_);if($!=="'"&&$!=='"')return;const u=s.length,h=_;for(let f=1;f+h<u;f++)switch(s.charAt(f+h)){case"\\":f++;continue;case"\r":case`
`:break;case $:{const b=s.slice(h,h+f+1);return!C&&C!==0?(y(f+1),b):[$,b]}}return null},l.$parseUntil=(C,_)=>{let $="",u=null,h=!1,f=0,m=0,b=null;const E=[],S=[],P=s.length,A=l.i;let L=l.i,M=l.i,R=!0,T;typeof C=="string"?T=N=>N===C:T=N=>C.test(N);do{let N=s.charAt(M);if(f===0&&T(N))u=s.slice(L,M),u?S.push(u):S.push(" "),u=S,y(M-A),R=!1;else{if(h){N==="*"&&s.charAt(M+1)==="/"&&(M++,f--,h=!1),M++;continue}if(_&&b===null&&N==="@"&&m===0){const H=s.charAt(M+1);H&&/[-\w]/.test(H)&&(b=M)}switch(N){case"\\":M++,N=s.charAt(M),S.push(s.slice(L,M+1)),L=M+1;break;case"/":s.charAt(M+1)==="*"&&(M++,h=!0,f++);break;case"'":case'"':$=l.$quoted(M),$?(S.push(s.slice(L,M),$),M+=$[1].length-1,L=M+1):(y(M-A),u=N,R=!1);break;case"{":E.push("}"),f++;break;case"(":E.push(")"),f++,m++;break;case"[":E.push("]"),f++;break;case"}":case")":case"]":{const H=E.pop();N===H?(f--,N===")"&&m>0&&m--):(y(M-A),u=H,R=!1)}}M++,M>P&&(R=!1)}}while(R);return Array.isArray(u)&&(u.bareVarIndex=b),u||null},l.autoCommentAbsorb=!0,l.commentStore=[],l.finished=!1,l.peek=C=>{if(typeof C=="string"){for(let _=0;_<C.length;_++)if(s.charAt(l.i+_)!==C.charAt(_))return!1;return!0}else return C.test(n)},l.peekChar=C=>s.charAt(l.i)===C,l.currentChar=()=>s.charAt(l.i),l.prevChar=()=>s.charAt(l.i-1),l.getInput=()=>s,l.peekNotNumeric=()=>{const C=s.charCodeAt(l.i);return C>57||C<43||C===47||C===44},l.start=C=>{s=C,l.i=e=o=r=0,a=[C],n=a[0],y(0)},l.end=()=>{let C;const _=l.i>=s.length;return l.i<r&&(C=i,l.i=r),{isFinished:_,furthest:l.i,furthestPossibleErrorMessage:C,furthestReachedEnd:l.i>=s.length-1,furthestChar:s[l.i]}},l};function ht(s){return{_data:{},add:function(e,t){e=e.toLowerCase(),this._data.hasOwnProperty(e),this._data[e]=t},addMultiple:function(e){Object.keys(e).forEach(t=>{this.add(t,e[t])})},get:function(e){return this._data[e]||s&&s.get(e)},getLocalFunctions:function(){return this._data},inherit:function(){return ht(this)},create:function(e){return ht(e)}}}const J=ht(null),Ai={queryInParens:!0},_i={queryInParens:!0},ur=5;class Ri{constructor(){this._counts={}}shouldWarn(e){if(!e)return!0;const t=(this._counts[e]||0)+1;return this._counts[e]=t,t<=ur}summarize(e){for(const t of Object.keys(this._counts)){const r=this._counts[t]-ur;r>0&&e.warn(`${r} repetitive "${t}" deprecation warning(s) omitted.`)}}}const cr="(?:[@$]{0,2})[_a-zA-Z0-9-]*",je=`[\\w-]+${`(?:\\[${cr}\\])*`}`;class hr{constructor(e,t,r,i){this.name=e.toLowerCase(),this.index=r,this.context=t,this.currentFileInfo=i,this.func=t.frames[0].functionRegistry.get(this.name)}isValid(){return!!this.func}call(e){Array.isArray(e)||(e=[e]);const t=this.func.evalArgs;t!==!1&&(e=e.map(i=>i.eval(this.context)));const r=i=>i.type!=="Comment";return e=e.filter(r).map(i=>{if(i.type==="Expression"){const a=i.value.filter(r);return a.length===1?i.parens&&a[0].op==="/"?i:a[0]:new K(a)}return i}),t===!1?this.func(this.context,...e):this.func(...e)}}class Ge extends O{get type(){return"Call"}constructor(e,t,r,i){super(),this.name=e,this.args=t,this.calc=e==="calc",this._index=r,this._fileInfo=i}accept(e){this.args&&(this.args=e.visitArray(this.args))}eval(e){const t=e.mathOn;e.mathOn=!this.calc,(this.calc||e.inCalc)&&e.enterCalc();const r=()=>{(this.calc||e.inCalc)&&e.exitCalc(),e.mathOn=t};let i;const a=new hr(this.name,e,this.getIndex(),this.fileInfo());if(a.isValid())try{i=a.call(this.args),r()}catch(o){throw o.hasOwnProperty("line")&&o.hasOwnProperty("column")?o:{type:o.type||"Runtime",message:`Error evaluating function \`${this.name}\`${o.message?`: ${o.message}`:""}`,index:this.getIndex(),filename:this.fileInfo().filename,line:o.lineNumber,column:o.columnNumber}}if(i!=null)return i instanceof O||(!i||i===!0?i=new q(null):i=new q(i.toString())),i._index=this._index,i._fileInfo=this._fileInfo,i;const n=this.args.map(o=>o.eval(e));return r(),new Ge(this.name,n,this.getIndex(),this.fileInfo())}genCSS(e,t){t.add(`${this.name}(`,this.fileInfo(),this.getIndex());for(let r=0;r<this.args.length;r++)this.args[r].genCSS(e,t),r+1<this.args.length&&t.add(", ");t.add(")")}}class G extends O{get type(){return"Keyword"}constructor(e){super(),this.value=e}genCSS(e,t){if(this.value==="%")throw{type:"Syntax",message:"Invalid % without number"};t.add(this.value)}}G.True=new G("true"),G.False=new G("false");const dr=oe;function Ii(s,e){let t="",r;const i=e.length,a={add:function(n){t+=n},isEmpty:function(){return t===""}};for(r=0;r<i;r++)e[r].eval(s).genCSS(s,a);return t}class z extends O{get type(){return"Declaration"}constructor(e,t,r,i,a,n,o,l){super(),this.name=e,this.value=t instanceof O?t:new ie([t?new q(t):null]),this.important=r?` ${r.trim()}`:"",this.merge=i,this._index=a,this._fileInfo=n,this.inline=o||!1,this.variable=l!==void 0?l:typeof e=="string"&&e.charAt(0)==="@",this.allowRoot=!0,this.setParent(this.value,this)}genCSS(e,t){t.add(this.name+(e.compress?":":": "),this.fileInfo(),this.getIndex());try{this.value.genCSS(e,t)}catch(r){const i=r;throw i.index=this._index,i.filename=this._fileInfo&&this._fileInfo.filename,r}t.add(this.important+(this.inline||e.lastRule&&e.compress?"":";"),this._fileInfo,this._index)}eval(e){let t=!1,r,i=this.name,a,n=this.variable;typeof i!="string"&&(i=i.length===1&&i[0]instanceof G?i[0].value:Ii(e,i),n=!1),i==="font"&&e.math===dr.ALWAYS&&(t=!0,r=e.math,e.math=dr.PARENS_DIVISION);try{if(e.importantScope.push({}),a=this.value.eval(e),!this.variable&&(a.type==="DetachedRuleset"||Array.isArray(a)))throw{message:"Rulesets cannot be evaluated on a property.",index:this.getIndex(),filename:this.fileInfo().filename};let o=this.important;const l=e.importantScope.pop();return!o&&l&&l.important&&(o=l.important),new z(i,a,o,this.merge,this.getIndex(),this.fileInfo(),this.inline,n)}catch(o){const l=o;throw typeof l.index!="number"&&(l.index=this.getIndex(),l.filename=this.fileInfo().filename),o}finally{t&&(e.math=r)}}makeImportant(){return new z(this.name,this.value,"!important",this.merge,this.getIndex(),this.fileInfo(),this.inline)}}const Ce={eval:function(){const s=this.value_,e=this.error_;if(e)throw e;if(!ut(s))return s?G.True:G.False},value:function(s){this.value_=s},error:function(s){this.error_=s},reset:function(){this.value_=this.error_=null}};class V extends O{get type(){return"Ruleset"}constructor(e,t,r,i){super(),this.selectors=e,this.rules=t,this._lookups={},this._variables=null,this._properties=null,this.strictImports=r,this.copyVisibilityInfo(i),this.allowRoot=!0,this.isRuleset=!0,this.root=void 0,this.firstRoot=void 0,this.allowImports=void 0,this.functionRegistry=void 0,this.originalRuleset=void 0,this.debugInfo=void 0,this.paths=void 0,this._rulesets=void 0,this.evalFirst=void 0,this.setParent(this.selectors,this),this.setParent(this.rules,this)}isRulesetLike(){return!0}accept(e){this.paths?this.paths=e.visitArray(this.paths,!0):this.selectors&&(this.selectors=e.visitArray(this.selectors)),this.rules&&this.rules.length&&(this.rules=e.visitArray(this.rules))}eval(e){let t,r,i,a,n,o=!1;if(this.selectors&&(r=this.selectors.length)){for(t=new Array(r),Ce.error({type:"Syntax",message:"it is currently only allowed in parametric mixin guards,"}),a=0;a<r;a++){i=this.selectors[a].eval(e);for(let y=0;y<i.elements.length;y++)if(i.elements[y].isVariable){n=!0;break}t[a]=i,i.evaldCondition&&(o=!0)}if(n){const y=new Array(r);for(a=0;a<r;a++)i=t[a],y[a]=i.toCSS(e);const C=t[0].getIndex(),_=t[0].fileInfo();new be(e,this.parse.importManager,_,C).parseNode(y.join(","),["selectors"],function($,u){u&&(t=lt(u))})}Ce.reset()}else o=!0;let l=this.rules?W(this.rules):null;const c=new V(t,l,this.strictImports,this.visibilityInfo());let d,p;c.originalRuleset=this,c.root=this.root,c.firstRoot=this.firstRoot,c.allowImports=this.allowImports,this.debugInfo&&(c.debugInfo=this.debugInfo),o||(l.length=0);const g=e.frames;let k;for(let y=0,C=g.length;y!==C&&(k=g[y].functionRegistry,!k);++y);c.functionRegistry=(k||J).inherit(),g.unshift(c);let v=e.selectors;v||(e.selectors=v=[]),v.unshift(this.selectors),(c.root||c.allowImports||!c.strictImports)&&c.evalImports(e);const w=c.rules;for(a=0;d=w[a];a++)d.evalFirst&&(w[a]=d.eval(e));const I=e.mediaBlocks&&e.mediaBlocks.length||0;for(a=0;d=w[a];a++)d.type==="MixinCall"?(l=d.eval(e).filter(function(y){return y instanceof z&&y.variable?!c.variable(y.name):!0}),w.splice.apply(w,[a,1].concat(l)),a+=l.length-1,c.resetCache()):d.type==="VariableCall"&&(l=d.eval(e).rules.filter(function(y){return!(y instanceof z&&y.variable)}),w.splice.apply(w,[a,1].concat(l)),a+=l.length-1,c.resetCache());for(a=0;d=w[a];a++)d.evalFirst||(w[a]=d=d.eval?d.eval(e):d);for(a=0;d=w[a];a++)if(d instanceof V&&d.selectors&&d.selectors.length===1&&d.selectors[0]&&d.selectors[0].isJustParentSelector()){w.splice(a--,1);for(let y=0;p=d.rules[y];y++)p instanceof O&&(p.copyVisibilityInfo(d.visibilityInfo()),(!(p instanceof z)||!p.variable)&&w.splice(++a,0,p))}if(g.shift(),v.shift(),e.mediaBlocks)for(a=I;a<e.mediaBlocks.length;a++)e.mediaBlocks[a].bubbleSelectors(t);return c}evalImports(e){const t=this.rules;let r,i;if(t){for(r=0;r<t.length;r++)if(t[r].type==="Import"){if(i=t[r].eval(e),i&&(i.length||i.length===0)){const a=i;t.splice(r,1,...a),r+=a.length-1}else t.splice(r,1,i);this.resetCache()}}}makeImportant(){return new V(this.selectors,this.rules.map(function(t){return t.makeImportant?t.makeImportant():t}),this.strictImports,this.visibilityInfo())}matchArgs(e){return!e||e.length===0}matchCondition(e,t){const r=this.selectors[this.selectors.length-1];return!(!r.evaldCondition||r.condition&&!r.condition.eval(new U.Eval(t,t.frames)))}resetCache(){this._rulesets=null,this._variables=null,this._properties=null,this._lookups={}}variables(){return this._variables||(this._variables=this.rules?this.rules.reduce(function(e,t){if(t instanceof z&&t.variable===!0&&(e[t.name]=t),t.type==="Import"&&t.root&&t.root.variables){const r=t.root.variables();for(const i in r)Object.prototype.hasOwnProperty.call(r,i)&&(e[i]=t.root.variable(i))}return e},{}):{}),this._variables}properties(){return this._properties||(this._properties=this.rules?this.rules.reduce(function(e,t){if(t instanceof z&&t.variable!==!0){const r=t.name.length===1&&t.name[0]instanceof G?t.name[0].value:t.name;e[`$${r}`]?e[`$${r}`].push(t):e[`$${r}`]=[t]}return e},{}):{}),this._properties}variable(e){const t=this.variables()[e];if(t)return this.parseValue(t)}property(e){const t=this.properties()[e];if(t)return this.parseValue(t)}lastDeclaration(){for(let e=this.rules.length;e>0;e--){const t=this.rules[e-1];if(t instanceof z)return this.parseValue(t)}}parseValue(e){const t=this;function r(i){return i.value instanceof q&&!i.value._preventReparse&&!i.parsed&&(typeof i.value.value=="string"?new be(this.parse.context,this.parse.importManager,i.fileInfo(),i.value.getIndex()).parseNode(i.value.value,["value","important"],function(a,n){a&&(i.parsed=!0),n&&(i.value=n[0],i.important=n[1]||"",i.parsed=!0)}):i.parsed=!0),i}if(Array.isArray(e)){const i=[];for(let a=0;a<e.length;a++)i.push(r.call(t,e[a]));return i}else return r.call(t,e)}rulesets(){if(!this.rules)return[];const e=[],t=this.rules;let r,i;for(r=0;i=t[r];r++)i.isRuleset&&e.push(i);return e}prependRule(e){const t=this.rules;t?t.unshift(e):this.rules=[e],this.setParent(e,this)}find(e,t,r){t=t||this;const i=[];let a,n;const o=e.toCSS({});return o in this._lookups?this._lookups[o]:(this.rulesets().forEach(function(l){if(l!==t){for(let c=0;c<l.selectors.length;c++)if(a=e.match(l.selectors[c]),a){if(e.elements.length>a){if(!r||r(l)){n=l.find(new D(e.elements.slice(a)),t,r);for(let d=0;d<n.length;++d)n[d].path.push(l);Array.prototype.push.apply(i,n)}}else i.push({rule:l,path:[]});break}}}),this._lookups[o]=i,i)}genCSS(e,t){let r,i;const a=[];let n=[],o,l,c;e.tabLevel=e.tabLevel||0,this.root||e.tabLevel++;const d=e.compress?"":Array(e.tabLevel+1).join("  "),p=e.compress?"":Array(e.tabLevel).join("  ");let g,k=0,v=0;for(r=0;l=this.rules[r];r++)l instanceof Ve?(v===r&&v++,n.push(l)):l.isCharset&&l.isCharset()?(n.splice(k,0,l),k++,v++):l.type==="Import"?(n.splice(v,0,l),v++):n.push(l);if(n=a.concat(n),!this.root){o=ar(e,this,p),o&&(t.add(o),t.add(p));const w=this.paths,I=w.length;let y;for(g=e.compress?",":`,
${p}`,r=0;r<I;r++)if(c=w[r],!!(y=c.length))for(r>0&&t.add(g),e.firstSelector=!0,c[0].genCSS(e,t),e.firstSelector=!1,i=1;i<y;i++)c[i].genCSS(e,t);t.add((e.compress?"{":` {
`)+d)}for(r=0;l=n[r];r++){r+1===n.length&&(e.lastRule=!0);const w=e.lastRule;l.isRulesetLike()&&(e.lastRule=!1),l.genCSS?l.genCSS(e,t):l.value&&t.add(l.value.toString()),e.lastRule=w,!e.lastRule&&l.isVisible()?t.add(e.compress?"":`
${d}`):e.lastRule=!1}this.root||(t.add(e.compress?"}":`
${p}}`),e.tabLevel--),!t.isEmpty()&&!e.compress&&this.firstRoot&&t.add(`
`)}joinSelectors(e,t,r){for(let i=0;i<r.length;i++)this.joinSelector(e,t,r[i])}joinSelector(e,t,r){function i(v,w){let I,y;if(v.length===0)I=new ce(v[0]);else{const C=new Array(v.length);for(y=0;y<v.length;y++)C[y]=new re(null,v[y],w.isVariable,w._index,w._fileInfo);I=new ce(new D(C))}return I}function a(v,w){let I,y;return I=new re(null,v,w.isVariable,w._index,w._fileInfo),y=new D([I]),y}function n(v,w,I,y){let C,_,$;if(C=[],v.length>0?(C=W(v),_=C.pop(),$=y.createDerived(W(_.elements))):$=y.createDerived([]),w.length>0){let u=I.combinator;const h=w[0].elements[0];u.emptyOrWhitespace&&!h.combinator.emptyOrWhitespace&&(u=h.combinator),$.elements.push(new re(u,h.value,I.isVariable,I._index,I._fileInfo)),$.elements=$.elements.concat(w[0].elements.slice(1))}if($.elements.length!==0&&C.push($),w.length>1){let u=w.slice(1);u=u.map(function(h){return h.createDerived(h.elements,[])}),C=C.concat(u)}return C}function o(v,w,I,y,C){let _;for(_=0;_<v.length;_++){const $=n(v[_],w,I,y);C.push($)}return C}function l(v,w){let I,y;if(v.length!==0){if(w.length===0){w.push([new D(v)]);return}for(I=0;y=w[I];I++)y.length>0?y[y.length-1]=y[y.length-1].createDerived(y[y.length-1].elements.concat(v)):y.push(new D(v))}}function c(v,w,I){let y,C,_,$,u,h,f,m,b=!1,E,S;function P(A){let L;return!(A.value instanceof ce)||(L=A.value.value,!(L instanceof D))?null:L}for($=[],u=[[]],y=0;m=I.elements[y];y++)if(m.value!=="&"){const A=P(m);if(A!==null){l($,u);const L=[];let M;const R=[];if(A.elements.some(N=>N instanceof D)){const N=[];for(const Xe of A.elements)if(Xe instanceof D){const et=[],On=c(et,w,Xe);M=M||On,et.length>0&&et[0].length>0?N.push(et[0][0]):N.push(Xe)}else N.push(Xe);b=b||M;const H=new D(N),Qe=a(i([H],m),m);o(u,[Qe],m,I,R)}else for(M=c(L,w,A),b=b||M,_=0;_<L.length;_++){const N=a(i(L[_],m),m);o(u,[N],m,I,R)}u=R,$=[]}else $.push(m)}else{for(b=!0,h=[],l($,u),C=0;C<u.length;C++)if(f=u[C],w.length===0)f.length>0&&f[0].elements.push(new re(m.combinator,"",m.isVariable,m._index,m._fileInfo)),h.push(f);else for(_=0;_<w.length;_++){const A=n(f,w[_],m,I);h.push(A)}u=h,$=[]}for(l($,u),y=0;y<u.length;y++)E=u[y].length,E>0&&(v.push(u[y]),S=u[y][E-1],u[y][E-1]=S.createDerived(S.elements,I.extendList));return b}function d(v,w){const I=w.createDerived(w.elements,w.extendList,w.evaldCondition);return I.copyVisibilityInfo(v),I}let p,g,k;if(g=[],k=c(g,t,r),!k)if(t.length>0)for(g=[],p=0;p<t.length;p++){const v=t[p].map(d.bind(this,r.visibilityInfo()));v.push(r),g.push(v)}else g=[[r]];for(p=0;p<g.length;p++)e.push(g[p])}}class he extends O{get type(){return"Variable"}constructor(e,t,r){super(),this.name=e,this._index=t,this._fileInfo=r,this.evaluating=void 0}eval(e){let t,r=this.name;if(r.indexOf("@@")===0&&(r=`@${new he(r.slice(1),this.getIndex(),this.fileInfo()).eval(e).value}`),this.evaluating)throw{type:"Name",message:`Recursive variable definition for ${r}`,filename:this.fileInfo().filename,index:this.getIndex()};if(this.evaluating=!0,t=this.find(e.frames,function(i){const a=i.variable(r);if(a){if(a.important){const n=e.importantScope[e.importantScope.length-1];n.important=a.important}return e.inCalc?new Ge("_SELF",[a.value],0,void 0).eval(e):a.value.eval(e)}}),t)return this.evaluating=!1,t;throw{type:"Name",message:`variable ${r} is undefined`,filename:this.fileInfo().filename,index:this.getIndex()}}find(e,t){for(let r=0,i;r<e.length;r++)if(i=t.call(e,e[r]),i)return i;return null}}class fr extends O{get type(){return"Property"}constructor(e,t,r){super(),this.name=e,this._index=t,this._fileInfo=r,this.evaluating=void 0}eval(e){let t;const r=this.name,i=e.pluginManager.less.visitors.ToCSSVisitor.prototype._mergeRules;if(this.evaluating)throw{type:"Name",message:`Recursive property reference for ${r}`,filename:this.fileInfo().filename,index:this.getIndex()};if(this.evaluating=!0,t=this.find(e.frames,function(a){let n;const o=a.property(r);if(o){for(let l=0;l<o.length;l++)n=o[l],o[l]=new z(n.name,n.value,n.important,n.merge,n.index,n.currentFileInfo,n.inline,n.variable);if(i(o),n=o[o.length-1],n.important){const l=e.importantScope[e.importantScope.length-1];l.important=n.important}return n=n.value.eval(e),n}}),t)return this.evaluating=!1,t;throw{type:"Name",message:`Property '${r}' is undefined`,filename:this.currentFileInfo.filename,index:this.index}}find(e,t){for(let r=0,i;r<e.length;r++)if(i=t.call(e,e[r]),i)return i;return null}}class Ee extends O{get type(){return"DetachedRuleset"}constructor(e,t){super(),this.ruleset=e,this.frames=t,this.evalFirst=!0,this.setParent(this.ruleset,this)}accept(e){this.ruleset=e.visit(this.ruleset)}eval(e){const t=this.frames||W(e.frames);return new Ee(this.ruleset,t)}callEval(e){return this.ruleset.eval(this.frames?new U.Eval(e,this.frames.concat(e.frames)):e)}}class pr extends O{get type(){return"VariableCall"}constructor(e,t,r){super(),this.variable=e,this._index=t,this._fileInfo=r,this.allowRoot=!0}eval(e){let t,r=new he(this.variable,this.getIndex(),this.fileInfo()).eval(e);const i=new B({message:`Could not evaluate variable call ${this.variable}`});if(!r.ruleset){if(r.rules)t=r;else if(Array.isArray(r))t=new V(null,r);else if(Array.isArray(r.value))t=new V(null,r.value);else throw i;r=new Ee(t)}const a=r;if(a.ruleset)return a.callEval(e);throw i}}class mr extends O{get type(){return"NamespaceValue"}constructor(e,t,r,i){super(),this.value=e,this.lookups=t,this._index=r,this._fileInfo=i}eval(e){let t,r,i=this.value.eval(e);for(t=0;t<this.lookups.length;t++){r=this.lookups[t],Array.isArray(i)&&(i=new V([new D],i));const a=i;if(r==="")i=a.lastDeclaration();else if(r.charAt(0)==="@"){if(r.charAt(1)==="@"&&(r=`@${new he(r.slice(1)).eval(e).value}`),a.variables&&(i=a.variable(r)),!i)throw{type:"Name",message:`variable ${r} not found`,filename:this.fileInfo().filename,index:this.getIndex()}}else{if(r.substring(0,2)==="$@"?r=`$${new he(r.slice(1)).eval(e).value}`:r=r.charAt(0)==="$"?r:`$${r}`,a.properties&&(i=a.property(r)),!i)throw{type:"Name",message:`property "${r.slice(1)}" not found`,filename:this.fileInfo().filename,index:this.getIndex()};const l=i;i=l[l.length-1]}const n=i;n.value&&(i=n.eval(e).value);const o=i;o.ruleset&&(i=o.ruleset.eval(e))}return i}}const ze=new RegExp(`@\\{(${je})\\}`,"g"),dt=/\$\{([\w-]+)\}/g,Pi=new RegExp(`\\[(${cr})\\]`,"g"),$i=new RegExp(ze.source),Li=new RegExp(dt.source);function Mi(s){return $i.test(s)||Li.test(s)}function ft(s){const e=s.indexOf("[");if(e===-1)return{name:s,lookups:null};const t=[],r=new RegExp(Pi.source,"g");let i;for(;(i=r.exec(s))!==null;)t.push(i[1]);return{name:s.slice(0,e),lookups:t}}function pt(s,e,t){const{name:r,lookups:i}=ft(s);return i?new mr(new pr(`@${r}`,e,t),i,e,t):new he(`@${r}`,e,t)}function gr(s,e,t){return new fr(`$${s}`,e,t)}const Fi=new RegExp(`^((?:[\\w-]+)|(?:@\\{${je}\\})|(?:\\$\\{[\\w-]+\\}))`),be=function s(e,t,r,i){i=i||0;let a;const n=Ei();function o(u,h){throw new B({index:n.i,filename:r.filename,type:h||"Syntax",message:u},t)}const l=new Ri,c=new Set;function d(u,h,f,m){if(!e.quiet&&!(m&&e.quietDeprecations)){if(m){const b=`${m}@${h??n.i}`;if(c.has(b))return;c.add(b)}m&&!l.shouldWarn(m)||ue.warn(new B({index:h??n.i,filename:r.filename,type:f?`${f.toUpperCase()} WARNING`:"WARNING",message:u},t).toString())}}function p(u){d("A bare @variable in an at-rule prelude is deprecated. Use @{variable} interpolation instead.",u,"DEPRECATED","variable-in-at-rule-prelude")}function g(u){return u?u.type==="Variable"||u.type==="VariableCall"||u.type==="NamespaceValue":!1}function k(u,h){/^(?:@@?)?[0-9]/.test(u)&&d("Variable names beginning with a number are deprecated and will be removed in Less 5.x. Rename the variable to start with a valid identifier character.",h,"DEPRECATED","numeric-variable-name")}function v(u,h){u.replace(/^@@?/,"")==="-"&&d("The dash-only variable names @- and @{-} are deprecated and will be removed in Less 5.x. Rename the variable to use a valid identifier.",h,"DEPRECATED","dash-only-variable-name")}function w(u,h){(u===".-"||u==="#-")&&d("The dash-only mixin names .-() and #-() are deprecated and will be removed in Less 5.x. Rename the mixin to use a valid CSS identifier.",h,"DEPRECATED","dash-only-mixin-name")}function I(u,h){(u instanceof x.Variable||u instanceof x.Quoted&&(u.containsVariables()||u.value.match(u.propRegex)))&&d("Dynamic @charset interpolation is deprecated and will be removed in Less 5.x. Use a static quoted encoding declaration instead.",h,"DEPRECATED","dynamic-charset")}function y(u,h){const f=u instanceof Function?u.call(a):n.$re(u);if(f)return f;o(h||(typeof u=="string"?`expected '${u}' got '${n.currentChar()}'`:"unexpected token"))}function C(u,h){if(n.$char(u))return u;o(`expected '${u}' got '${n.currentChar()}'`)}function _(u){const h=r.filename;return{lineNumber:Te(u,n.getInput()).line+1,fileName:h}}function $(u,h,f){let m;const b=[],E=n;try{E.start(u);for(let P=0,A;A=h[P];P++)m=a[A](),b.push(m||null);E.end().isFinished?f(null,b):f(!0,null)}catch(S){throw new B({index:S.index+i,message:S.message},t,r.filename)}}return{parserInput:n,imports:t,fileInfo:r,parseNode:$,parse:function(u,h,f){let m,b=null,E,S,P,A="";if(f&&f.disablePluginRule&&(a.plugin=function(){var R=n.$re(/^@plugin?\s+/);R&&o("@plugin statements are not allowed when disablePluginRule is set to true")}),E=f&&f.globalVars?`${s.serializeVars(f.globalVars)}
`:"",S=f&&f.modifyVars?`
${s.serializeVars(f.modifyVars)}`:"",e.pluginManager){const R=e.pluginManager.getPreProcessors();for(let T=0;T<R.length;T++)u=R[T].process(u,{context:e,imports:t,fileInfo:r})}(E||f&&f.banner)&&(A=(f&&f.banner?f.banner:"")+E,P=t.contentsIgnoredChars,P[r.filename]=P[r.filename]||0,P[r.filename]+=A.length),u=u.replace(/\r\n?/g,`
`),u=A+u.replace(/^\uFEFF/,"")+S,t.contents[r.filename]=u;try{n.start(u),x.Node.prototype.parse=this,m=new x.Ruleset(null,this.parsers.primary()),x.Node.prototype.rootNode=m,m.root=!0,m.firstRoot=!0,m.functionRegistry=J.inherit()}catch(R){return h(new B(R,t,r.filename))}const L=n.end();if(!L.isFinished){let R=L.furthestPossibleErrorMessage;R||(R="Unrecognised input",L.furthestChar==="}"?R+=". Possibly missing opening '{'":L.furthestChar===")"?R+=". Possibly missing opening '('":L.furthestReachedEnd&&(R+=". Possibly missing something")),b=new B({type:"Parse",message:R,index:L.furthest,filename:r.filename},t)}const M=R=>(R=b||R||t.error,R?(R instanceof B||(R=new B(R,t,r.filename)),h(R)):h(null,m));if(e.processImports!==!1)new ke.ImportVisitor(t,M).run(m);else return M()},parsers:a={primary:function(){const u=this.mixin;let h=[],f;for(;;){for(;f=this.comment(),!!f;)h.push(f);if(n.finished||n.peek("}"))break;if(f=this.extendRule(),f){h=h.concat(f);continue}if(f=u.definition()||this.declaration()||u.call(!1,!1)||this.ruleset()||this.variableCall()||this.entities.call()||this.atrule(),f)h.push(f);else{let m=!1;for(;n.$char(";");)m=!0;if(!m)break}}return h},comment:function(){if(n.commentStore.length){const u=n.commentStore.shift();return new x.Comment(u.text,u.isLineComment,u.index+i,r)}},entities:{mixinLookup:function(){return a.mixin.call(!0,!0)},quoted:function(u){let h;const f=n.i;let m=!1;if(n.save(),n.$char("~"))m=!0;else if(u){n.restore();return}if(h=n.$quoted(),!h){n.restore();return}return n.forget(),new x.Quoted(h.charAt(0),h.slice(1,-1),m,f+i,r)},keyword:function(){const u=n.$char("%")||n.$re(/^\[?(?:[\w-]|\\(?:[A-Fa-f0-9]{1,6} ?|[^A-Fa-f0-9]))+\]?/);if(u)return x.Color.fromKeyword(u)||new x.Keyword(u)},call:function(){let u,h,f;const m=n.i;if(!n.peek(/^url\(/i)){if(n.save(),u=n.$re(/^([\w-]+|%|~|progid:[\w.]+)\(/),!u){n.forget();return}if(u=u[1],f=this.customFuncCall(u),f&&(h=f.parse(),h&&f.stop))return n.forget(),h;if(h=this.arguments(h),!n.$char(")")){n.restore("Could not parse call arguments or missing ')'");return}return n.forget(),new x.Call(u,h,m+i,r)}},declarationCall:function(){let u,h;const f=n.i;if(n.save(),u=n.$re(/^[\w]+\(/),!u){n.forget();return}if(u=u.substring(0,u.length-1),/^(and|or|not|only|layer)$/i.test(u)){n.restore();return}let m=this.ruleProperty(),b;if(m&&(b=this.value()),m&&b&&(h=[new x.Declaration(m,b,null,null,n.i+i,r,!0)]),!n.$char(")")){n.restore("Could not parse call arguments or missing ')'");return}return n.forget(),new x.Call(u,h,f+i,r)},customFuncCall:function(u){return{alpha:h(a.ieAlpha,!0),boolean:h(f),if:h(f)}[u.toLowerCase()];function h(m,b){return{parse:m,stop:b}}function f(){return[y(()=>a.condition(!1,!0),"expected condition")]}},arguments:function(u){let h=u||[];const f=[];let m,b;for(n.save();;){if(u)u=!1;else{if(b=a.detachedRuleset()||this.assignment()||a.expression(),!b)break;b.value&&b.value.length==1&&(b=b.value[0]),h.push(b)}n.$char(",")||(n.$char(";")||m)&&(m=!0,b=h.length<1?h[0]:new x.Value(h),f.push(b),h=[])}return n.forget(),m?f:h},literal:function(){return this.dimension()||this.color()||this.quoted()||this.unicodeDescriptor()},assignment:function(){let u,h;if(n.save(),u=n.$re(/^\w+(?=\s?=)/i),!u){n.restore();return}if(!n.$char("=")){n.restore();return}if(h=a.entity(),h)return n.forget(),new x.Assignment(u,h);n.restore()},url:function(){let u;const h=n.i;if(n.autoCommentAbsorb=!1,!n.$str("url(")){n.autoCommentAbsorb=!0;return}return u=this.quoted()||this.variable()||this.property()||n.$re(/^(?:(?:\\[()'"])|[^()'"])+/)||"",typeof u=="string"&&Mi(u)&&(u=new x.Quoted("",u,!0,h+i,r)),n.autoCommentAbsorb=!0,C(")"),new x.URL(u.value!==void 0||u instanceof x.Variable||u instanceof x.Property?u:new x.Anonymous(u,h),h+i,r)},variable:function(){let u,h;const f=n.i;if(n.save(),n.currentChar()==="@"&&(h=n.$re(/^@@?[\w-]+/))){if(k(h,f),v(h,f),u=n.currentChar(),u==="("&&!n.prevChar().match(/^\s/)||u==="["&&!n.prevChar().match(/^\s/)){const m=a.variableCall(h);if(m)return n.forget(),m}return n.forget(),new x.Variable(h,f+i,r)}n.restore()},variableCurly:function(){let u;const h=n.i;if(n.currentChar()!=="@")return;if(n.save(),!(u=n.$re(/^@\{([\w-]+)/))){n.restore();return}const f=u[1],m=a.mixin.ruleLookups();if(!n.$char("}")){n.restore();return}if(n.forget(),k(f,h),v(f,h),!m)return new x.Variable(`@${f}`,h+i,r);const b=new x.VariableCall(`@${f}`,h+i,r);return new x.NamespaceValue(b,m,h+i,r)},property:function(){let u;const h=n.i;if(n.currentChar()==="$"&&(u=n.$re(/^\$[\w-]+/)))return new x.Property(u,h+i,r)},color:function(){let u;if(n.save(),n.currentChar()==="#"&&(u=n.$re(/^#([A-Fa-f0-9]{8}|[A-Fa-f0-9]{6}|[A-Fa-f0-9]{3,4})([\w.#[])?/))&&!u[2])return n.forget(),new x.Color(u[1],void 0,u[0]);n.restore()},colorKeyword:function(){n.save();const u=n.autoCommentAbsorb;n.autoCommentAbsorb=!1;const h=n.$re(/^[_A-Za-z-][_A-Za-z0-9-]+/);if(n.autoCommentAbsorb=u,!h){n.forget();return}n.restore();const f=x.Color.fromKeyword(h);if(f)return n.$str(h),f},dimension:function(){if(n.peekNotNumeric())return;const u=n.$re(/^([+-]?\d*\.?\d+)(%|[a-z_]+)?/i);if(u)return new x.Dimension(u[1],u[2])},unicodeDescriptor:function(){let u;if(u=n.$re(/^U\+[0-9a-fA-F?]+(-[0-9a-fA-F?]+)?/),u)return new x.UnicodeDescriptor(u[0])},javascript:function(){let u;const h=n.i;n.save();const f=n.$char("~");if(!n.$char("`")){n.restore();return}if(u=n.$re(/^[^`]*`/),u)return d("Inline JavaScript evaluation (backtick expressions) is deprecated and will be removed in Less 5.x. Use Less functions or custom plugins instead.",h,"DEPRECATED","js-eval"),n.forget(),new x.JavaScript(u.slice(0,-1),!!f,h+i,r);n.restore("invalid javascript definition")}},variable:function(){let u;if(n.currentChar()==="@"&&(u=n.$re(/^(@[\w-]+)\s*:/)))return k(u[1],n.i-u[0].length),v(u[1],n.i-u[0].length),u[1]},variableCall:function(u){let h;const f=n.i,m=!!u;let b=u;if(n.save(),b||n.currentChar()==="@"&&(b=n.$re(/^(@[\w-]+)(\(\s*\))?/))){if(h=this.mixin.ruleLookups(),!h&&(m&&n.$str("()")!=="()"||b[2]!=="()")){n.restore("Missing '[...]' lookup in variable call");return}m||(k(b[1],f),v(b[1],f),b=b[1]);const E=new x.VariableCall(b,f,r);return!m&&a.end()?(n.forget(),E):(n.forget(),new x.NamespaceValue(E,h,f,r))}n.restore()},extend:function(u){let h,f;const m=n.i;let b,E,S;if(n.$str(u?"&:extend(":":extend(")){do{b=null,h=null;let P=!0;for(;!(b=n.$re(/^(!?all)(?=\s*(\)|,))/))&&(f=this.element(),!!f);)!P&&f.combinator.value&&d("Targeting complex selectors can have unexpected behavior, and this behavior may change in the future.",m),P=!1,h?h.push(f):h=[f];b=b&&b[1],h||o("Missing target selector for :extend()."),S=new x.Extend(new x.Selector(h),b,m+i,r),E?E.push(S):E=[S]}while(n.$char(","));return y(/^\)/),u&&y(/^;/),E}},extendRule:function(){return this.extend(!0)},mixin:{call:function(u,h){const f=n.currentChar();let m=!1,b;const E=n.i;let S,P,A,L,M=!1;if(!(f!=="."&&f!=="#")){if(n.save(),S=this.elements(),S){if(L=n.i,M=n.isWhitespace(-1),n.$char("(")&&(P=this.args(!0).args,C(")"),A=!0,M&&d("Whitespace between a mixin name and parentheses for a mixin call is deprecated",L,"DEPRECATED","mixin-call-whitespace")),h!==!1&&(b=this.ruleLookups()),h===!0&&!b){n.restore();return}if(u&&!b&&!A){n.restore();return}if(!u&&a.important()&&(m=!0),u||a.end()){n.forget();const R=new x.mixin.Call(S,P,E+i,r,!b&&m);for(const T of S)w(T.value,T._index-i);return b?new x.NamespaceValue(R,b):(A||d("Calling a mixin without parentheses is deprecated",L,"DEPRECATED","mixin-call-no-parens"),R)}}n.restore()}},elements:function(){let u,h,f,m,b;const E=/^[#.](?:[\w-]|\\(?:[A-Fa-f0-9]{1,6} ?|[^A-Fa-f0-9]))+/;for(;b=n.i,h=n.$re(E),!!h;)m=new x.Element(f,h,!1,b+i,r),u?u.push(m):u=[m],f=n.$char(">");return u},args:function(u){const h=a.entities,f={args:null,variadic:!1};let m=[];const b=[],E=[];let S,P,A,L,M,R,T,N=!0;for(n.save();;){if(u)R=a.detachedRuleset()||a.expression();else{if(n.commentStore.length=0,n.$str("...")){f.variadic=!0,n.$char(";")&&!S&&(S=!0),(S?b:E).push({variadic:!0});break}R=h.variable()||h.property()||h.literal()||h.keyword()||this.call(!0)}if(!R||!N)break;L=null,R.throwAwayComments&&R.throwAwayComments(),M=R;let H=null;if(u?R.value&&R.value.length==1&&(H=R.value[0]):H=R,H&&(H instanceof x.Variable||H instanceof x.Property))if(n.$char(":")){if(m.length>0&&(S&&o("Cannot mix ; and , as delimiter types"),P=!0),M=a.detachedRuleset()||a.expression(),!M)if(u)o("could not understand value for named argument");else return n.restore(),f.args=[],f;L=A=H.name}else if(n.$str("..."))if(u)T=!0;else{f.variadic=!0,n.$char(";")&&!S&&(S=!0),(S?b:E).push({name:R.name,variadic:!0});break}else u||(A=L=H.name,M=null);if(M&&m.push(M),E.push({name:L,value:M,expand:T}),n.$char(",")){N=!0;continue}N=n.$char(";")===";",(N||S)&&(P&&o("Cannot mix ; and , as delimiter types"),S=!0,m.length>1&&(M=new x.Value(m)),b.push({name:A,value:M,expand:T}),A=null,m=[],P=!1)}return n.forget(),f.args=S?b:E,f},definition:function(){let u,h=[],f,m,b,E=!1;const S=n.i;if(!(n.currentChar()!=="."&&n.currentChar()!=="#"||n.peek(/^[^{]*\}/)))if(n.save(),f=n.$re(/^([#.](?:[\w-]|\\(?:[A-Fa-f0-9]{1,6} ?|[^A-Fa-f0-9]))+)\s*\(/),f){u=f[1];const P=this.args(!1);if(h=P.args,E=P.variadic,!n.$char(")")){n.restore("Missing closing ')'");return}if(n.commentStore.length=0,n.$str("when")&&(b=y(a.conditions,"expected condition")),m=a.block(),m)return n.forget(),w(u,S),new x.mixin.Definition(u,h,m,b,E);n.restore()}else n.restore()},ruleLookups:function(){let u;const h=[];if(n.currentChar()==="["){for(;;){if(n.save(),u=this.lookupValue(),!u&&u!==""){n.restore();break}h.push(u),n.forget()}if(h.length>0)return h}},lookupValue:function(){if(n.save(),!n.$char("[")){n.restore();return}const u=n.$re(/^(?:[@$]{0,2})[_a-zA-Z0-9-]*/);if(!n.$char("]")){n.restore();return}if(u||u==="")return n.forget(),u;n.restore()}},entity:function(){const u=this.entities;return this.comment()||u.literal()||u.variable()||u.url()||u.property()||u.call()||u.keyword()||this.mixin.call(!0)||u.javascript()},end:function(){return n.$char(";")||n.peek("}")},ieAlpha:function(){let u;if(n.$re(/^opacity=/i))return u=n.$re(/^\d+/),u||(u=y(a.entities.variable,"Could not parse alpha"),u=`@{${u.name.slice(1)}}`),C(")"),new x.Quoted("",`alpha(opacity=${u})`)},element:function(){let u,h,f;const m=n.i;if(h=this.combinator(),u=n.$re(/^(?:\d+\.\d+|\d+)%/)||n.$re(/^(?:[.#]?|:*)(?:[\w-]|[^\x00-\x9f]|\\(?:[A-Fa-f0-9]{1,6} ?|[^A-Fa-f0-9]))+/)||n.$char("*")||n.$char("&")||this.attribute()||n.$re(/^\([^&()@]+\)/)||n.$re(/^[.#:](?=@)/)||this.entities.variableCurly(),!u)if(n.save(),n.$char("("))if(f=this.selector(!1)){let b=[];for(;n.$char(",");)b.push(f),b.push(new q(",")),f=this.selector(!1);b.push(f),n.$char(")")?(b.length>1?u=new x.Paren(new D(b)):u=new x.Paren(f),n.forget()):n.restore("Missing closing ')'")}else n.restore("Missing closing ')'");else n.forget();if(u)return new x.Element(h,u,u instanceof x.Variable,m+i,r)},combinator:function(){let u=n.currentChar();if(u==="/"){n.save();const h=n.$re(/^\/[a-z]+\//i);if(h)return n.forget(),new x.Combinator(h);n.restore()}if(u===">"||u==="+"||u==="~"||u==="|"||u==="^"){for(n.i++,u==="^"&&n.currentChar()==="^"&&(u="^^",n.i++);n.isWhitespace();)n.i++;return new x.Combinator(u)}else return n.isWhitespace(-1)?new x.Combinator(" "):new x.Combinator(null)},selector:function(u){const h=n.i;let f,m,b,E,S,P,A;for(u=u!==!1;(u&&(m=this.extend())||u&&(P=n.$str("when"))||(E=this.element()))&&(P?A=y(this.conditions,"expected condition"):A?o("CSS guard can only be used at the end of selector"):m?S?S=S.concat(m):S=m:(S&&o("Extend can only be used at the end of selector"),b=n.currentChar(),Array.isArray(E)&&E.forEach(L=>f.push(L)),f?f.push(E):f=[E],E=null),!(b==="{"||b==="}"||b===";"||b===","||b===")")););if(f)return new x.Selector(f,S,A,h+i,r);S&&o("Extend must be used to extend a selector, it cannot be used on its own")},selectors:function(){let u,h;for(;u=this.selector(),!(!u||(h?h.push(u):h=[u],n.commentStore.length=0,u.condition&&h.length>1&&o("Guards are only currently allowed on a single selector."),!n.$char(",")));)u.condition&&o("Guards are only currently allowed on a single selector."),n.commentStore.length=0;return h},attribute:function(){if(!n.$char("["))return;const u=this.entities;let h,f,m,b;return(h=u.variableCurly())||(h=y(/^(?:[_A-Za-z0-9-*]*\|)?(?:[_A-Za-z0-9-]|\\.)+/)),m=n.$re(/^[|~*$^]?=/),m&&(f=u.quoted()||n.$re(/^[0-9]+%/)||n.$re(/^[\w-]+/)||u.variableCurly(),f&&(b=n.$re(/^[iIsS]/))),C("]"),new x.Attribute(h,m,f,b)},block:function(){let u;if(n.$char("{")&&(u=this.primary())&&n.$char("}"))return u},blockRuleset:function(){let u=this.block();if(u)return new x.Ruleset(null,u)},detachedRuleset:function(){let u,h,f;if(n.save(),n.$re(/^[.#]\(/)&&(u=this.mixin.args(!1),h=u.args,f=u.variadic,!n.$char(")"))){n.restore();return}const m=this.blockRuleset();if(m)return n.forget(),h?new x.mixin.Definition(null,h,m,null,f):new x.DetachedRuleset(m);n.restore()},ruleset:function(){let u,h,f;if(n.save(),e.dumpLineNumbers&&(f=_(n.i)),u=this.selectors(),u&&(h=this.block())){n.forget();const m=new x.Ruleset(u,h,e.strictImports);return e.dumpLineNumbers&&(m.debugInfo=f),m}else n.restore()},declaration:function(){let u,h;const f=n.i;let m;const b=n.currentChar();let E,S,P;if(!(b==="."||b==="#"||b==="&"||b===":"))if(n.save(),u=this.variable()||this.ruleProperty(),u){if(P=typeof u=="string",P&&(h=this.detachedRuleset(),h&&(m=!0)),n.commentStore.length=0,!h){if(S=!P&&u.length>1&&u.pop().value,typeof u[0].value=="string"&&u[0].value.slice(0,2)==="--"?n.$char(";")?h=new q(""):h=this.permissiveValue(/[;}]/):h=this.anonymousValue(),h)return n.forget(),new x.Declaration(u,h,!1,S,f+i,r);h||(h=this.value()),h?E=this.important():P&&(h=this.permissiveValue())}if(h&&(this.end()||m))return n.forget(),new x.Declaration(u,h,E,S,f+i,r);n.restore()}else n.restore()},anonymousValue:function(){const u=n.i,h=n.$re(/^([^.#@$+/'"*`(;{}-]*);/);if(h)return new x.Anonymous(h[1],u+i)},permissiveValue:function(u,h){const f=this.entities;let m,b,E,S;const P=u||";",A=n.i,L=[];function M(){const R=n.currentChar();return typeof P=="string"?R===P:P.test(R)}if(!M()){S=[];do{if(b=this.comment(),b){S.push(b);continue}if(h){if(b=f.variableCurly(),!b){const R=n.i;b=this.entity(),g(b)&&p(R)}}else b=this.entity();b&&S.push(b),n.peek(",")&&(S.push(new x.Anonymous(",",n.i)),n.$char(","))}while(b);if(E=M(),S.length>0){if(S=new x.Expression(S),E)return S;L.push(S),n.prevChar()===" "&&L.push(new x.Anonymous(" ",A))}if(n.save(),S=n.$parseUntil(P,h),S){if(typeof S=="string"&&o(`Expected '${S}'`,"Parse"),S.length===1&&S[0]===" ")return n.forget(),new x.Anonymous("",A);h&&S.bareVarIndex!==null&&S.bareVarIndex!==void 0&&p(S.bareVarIndex);let R;for(m=0;m<S.length;m++)if(R=S[m],Array.isArray(R))L.push(new x.Quoted(R[0],R[1],!0,A,r));else{m===S.length-1&&(R=R.trim());const T=new x.Quoted("'",R,!0,A,r),N=/@([\w-]+)/g,H=/\$([\w-]+)/g,Qe=R.replace(ze,"").replace(dt,"");!h&&N.test(Qe)&&d("@variable in unknown values will not be evaluated as variables in the future. Use @{variable}",A,"DEPRECATED","variable-in-unknown-value"),H.test(Qe)&&d("$property in unknown values will not be evaluated as property references in the future. Use ${property}",A,"DEPRECATED","property-in-unknown-value"),T.variableRegex=new RegExp(`@(${je})|@\\{(${je})\\}`,"g"),T.propRegex=/\$([\w-]+)|\$\{([\w-]+)\}/g,L.push(T)}return n.forget(),new x.Expression(L,!0)}n.restore()}},import:function(){let u,h;const f=n.i,m=n.$re(/^@import\s+/);if(m){const b=(m?this.importOptions():null)||{};if(u=this.entities.quoted()||this.entities.url())return h=this.mediaFeatures({}),n.$char(";")||(n.i=f,o("missing semi-colon or unrecognised media features on import")),h=h&&new x.Value(h),new x.Import(u,h,b,f+i,r);n.i=f,o("malformed import statement")}},importOptions:function(){let u;const h={};let f,m;if(!n.$char("("))return null;do if(u=this.importOption(),u){switch(f=u,m=!0,f){case"css":f="less",m=!1;break;case"once":f="multiple",m=!1;break}if(h[f]=m,!n.$char(","))break}while(u);return C(")"),h},importOption:function(){const u=n.$re(/^(less|css|multiple|once|inline|reference|optional)/);if(u)return u[1]},mediaFeature:function(u){const h=this.entities,f=[];let m,b,E,S=!1;const P=()=>{const A=n.$re(/^(?:--|-?(?:[_a-zA-Z0-9]|[^\0-\x7F]|\\[0-9a-fA-F]{1,6}\s?|\\[^\n\r\f0-9a-fA-F]))(?:[-_a-zA-Z0-9]|[^\0-\x7F]|\\[0-9a-fA-F]{1,6}\s?|\\[^\n\r\f0-9a-fA-F])*/);if(A)return x.Color.fromKeyword(A)||new x.Keyword(A)};n.save();do{if(n.save(),n.$re(/^(?:--|-?(?:[_a-zA-Z0-9]|[^\0-\x7F]|\\[0-9a-fA-F]{1,6}\s?|\\[^\n\r\f0-9a-fA-F]))(?:[-_a-zA-Z0-9]|[^\0-\x7F]|\\[0-9a-fA-F]{1,6}\s?|\\[^\n\r\f0-9a-fA-F])*\s+\(/)&&(S=!0),n.restore(),m=h.declarationCall.bind(this)()||P()||h.keyword()||h.variableCurly(),!m){const A=n.i,L=h.variable();L?(p(A),m=L):m=h.mixinLookup()}if(m)f.push(m),(m.type==="Variable"||m.type==="Keyword"&&/^(and|or|not|only)$/i.test(m.value))&&(S=!0);else if(n.$char("(")){let A=!1;if(b=this.property(),n.save(),!b&&u.queryInParens&&n.$re(/^(?:[^()]|\([^()]*\))*\s*([<>]=|<=|>=|[<>]|=)/)?(n.restore(),b=this.condition(),n.save(),E=this.atomicCondition(null,b.rvalue),E||n.restore()):(n.restore(),n.save(),m=this.value(),m&&n.$char(")")?(A=!0,n.forget()):(n.restore(),m=this.mediaFeature(u))),!A&&n.$char(")")&&(A=!0),A)if(b&&!m){const L=new x.Paren(new x.QueryInParens(b.op,b.lvalue,b.rvalue,E?E.op:null,E?E.rvalue:null,b._index));S||(L.noSpacing=!0),f.push(L),m=b}else if(b&&m)f.push(new x.Paren(new x.Declaration(b,m,null,null,n.i+i,r,!0))),S||(f[f.length-1].noSpacing=!0),S=!1;else if(m){const L=new x.Paren(m);S||(L.noSpacing=!0),f.push(L),S=!1}else o("badly formed media feature definition");else o("Missing closing ')'","Parse")}}while(m);if(n.forget(),f.length>0){const A=new x.Expression(f);return f.length===2&&(f[0].type==="Keyword"||f[0].type==="Variable")&&f[1].type==="Paren"&&f[1].noSpacing&&(A.noSpacing=!0),A}},mediaFeatures:function(u){const h=this.entities,f=[];let m;do if(m=this.mediaFeature(u),m)if(f.push(m),n.$char(","))f[f.length-1].noSpacing||(f[f.length-1].noSpacing=!1);else break;else{if(m=h.variableCurly(),!m){const b=n.i,E=h.variable();E?(p(b),m=E):m=h.mixinLookup()}if(m)if(f.push(m),n.$char(","))f[f.length-1].noSpacing||(f[f.length-1].noSpacing=!1);else break}while(m);return f.length>0?f:null},prepareAndGetNestableAtRule:function(u,h,f,m){const b=this.mediaFeatures(m),E=this.block();E||o("media definitions require block statements after any features"),n.forget();const S=new u(E,b,h+i,r);return e.dumpLineNumbers&&(S.debugInfo=f),S},nestableAtRule:function(){let u;const h=n.i;if(e.dumpLineNumbers&&(u=_(h)),n.save(),n.$peekChar("@")){if(n.$str("@media"))return this.prepareAndGetNestableAtRule(x.Media,h,u,Ai);if(n.$str("@container"))return this.prepareAndGetNestableAtRule(x.Container,h,u,_i)}n.restore()},plugin:function(){let u,h,f;const m=n.i;if(n.$re(/^@plugin\s+/)){if(d("The @plugin directive is deprecated and will be replaced in Less 5.x. Use --plugin CLI option or the programmatic plugin API instead.",m,"DEPRECATED","at-plugin"),h=this.pluginArgs(),h?f={pluginArgs:h,isPlugin:!0}:f={isPlugin:!0},u=this.entities.quoted()||this.entities.url())return n.$char(";")||(n.i=m,o("missing semi-colon on @plugin")),new x.Import(u,null,f,m+i,r);n.i=m,o("malformed @plugin statement")}},pluginArgs:function(){if(n.save(),!n.$char("("))return n.restore(),null;const u=n.$re(/^\s*([^);]+)\)\s*/);return u[1]?(n.forget(),u[1].trim()):(n.restore(),null)},atRuleEntity:function(){const u=this.entities.variableCurly();if(u)return u;const h=n.i,f=this.entity();return g(f)&&p(h),f},atruleUnknown:function(u,h,f){return u=this.permissiveValue(/^[{;]/,!0),f=n.currentChar()==="{",u?u.value||(u=null):!f&&n.currentChar()!==";"&&o("".concat(h," rule is missing block or ending semi-colon")),[u,f]},atruleBlock:function(u,h,f,m){if(u=this.blockRuleset(),n.save(),!u&&!f&&(h=this.atRuleEntity(),u=this.blockRuleset()),!u&&!f){n.restore();var b=[];for(h=this.atRuleEntity();n.$char(",");)b.push(h),h=this.atRuleEntity();h&&b.length>0?(b.push(h),h=b,m=!0):u=this.blockRuleset()}else n.forget();return[u,h,m]},atrule:function(){const u=n.i;let h,f,m,b,E,S,P,A=!0,L=!0,M=!1;if(n.currentChar()==="@"){if(f=this.import()||this.plugin()||this.nestableAtRule(),f)return f;if(n.save(),h=n.$re(/^@[a-z-]+/),!!h){switch(b=h,h.charAt(1)=="-"&&h.indexOf("-",2)>0&&(b=`@${h.slice(h.indexOf("-",2)+1)}`),b){case"@charset":E=!0,A=!1;break;case"@namespace":S=!0,A=!1;break;case"@keyframes":case"@counter-style":E=!0;break;case"@document":case"@supports":P=!0,L=!1;break;case"@starting-style":L=!1;break;case"@layer":L=!1;break;default:P=!0;break}if(n.commentStore.length=0,E)f=this.atRuleEntity(),f||o(`expected ${h} identifier`),b==="@charset"&&I(f,u);else if(S){let R=this.entities.variableCurly();if(!R&&n.peek(/^@@?[\w-]/)){const T=n.i;R=this.entities.variable(),R&&p(T)}f=this.expression(),R&&(f=f?new x.Expression([R,...f.value]):R),f||o(`expected ${h} expression`)}else if(P){const R=this.atruleUnknown(f,h,A);f=R[0],A=R[1]}if(A){let R=this.atruleBlock(m,f,L,M);if(m=R[0],f=R[1],M=R[2],!m&&!P){n.restore(),h=n.$re(/^@[a-z-]+/);const T=this.atruleUnknown(f,h,A);f=T[0],A=T[1],A&&(R=this.atruleBlock(m,f,L,M),m=R[0],f=R[1],M=R[2])}}if(m||M||!A&&f&&n.$char(";"))return n.forget(),new x.AtRule(h,f,m,u+i,r,e.dumpLineNumbers?_(u):null,L);n.restore("at-rule options not recognised")}}},value:function(){let u;const h=[],f=n.i;do if(u=this.expression(),u&&(h.push(u),!n.$char(",")))break;while(u);if(h.length>0)return new x.Value(h,f+i)},important:function(){if(n.currentChar()==="!")return n.$re(/^! *important/)},sub:function(){let u,h;if(n.save(),n.$char("(")){if(u=this.addition(),u&&n.$char(")"))return n.forget(),h=new x.Expression([u]),h.parens=!0,h;n.restore("Expected ')'");return}n.restore()},colorOperand:function(){n.save();const u=n.$re(/^([lchrgbs])(?=\s|[,/*)]|$)/);if(u)return n.forget(),new x.Keyword(u[1]);n.restore()},multiplication:function(){let u,h,f,m,b;if(u=this.operand(),u){for(b=n.isWhitespace(-1);!n.peek(/^\/[*/]/);){if(n.save(),f=n.$char("/")||n.$char("*"),!f){let E=n.i;f=n.$str("./"),f&&d("./ operator is deprecated",E,"DEPRECATED","dot-slash-operator")}if(!f){n.forget();break}if(h=this.operand(),!h){n.restore();break}n.forget(),u.parensInOp=!0,h.parensInOp=!0,m=new x.Operation(f,[m||u,h],b),b=n.isWhitespace(-1)}return m||u}},addition:function(){let u,h,f,m,b;if(u=this.multiplication(),u){for(b=n.isWhitespace(-1);f=n.$re(/^[-+]\s+/)||!b&&(n.$char("+")||n.$char("-")),!(!f||(h=this.multiplication(),!h));)u.parensInOp=!0,h.parensInOp=!0,m=new x.Operation(f,[m||u,h],b),b=n.isWhitespace(-1);return m||u}},conditions:function(){let u,h;const f=n.i;let m;if(u=this.condition(!0),u){for(;!(!n.peek(/^,\s*(not\s*)?\(/)||!n.$char(",")||(h=this.condition(!0),!h));)m=new x.Condition("or",m||u,h,f+i);return m||u}},condition:function(u,h){let f,m,b;function E(){return n.$str("or")}if(f=this.conditionAnd(u,h),!!f){if(m=E(),m)if(b=this.condition(u,h),b)f=new x.Condition(m,f,b);else return;return f}},conditionAnd:function(u,h){let f,m,b;const E=this;function S(){const A=E.negatedCondition(u,h)||E.parenthesisCondition(u,h);return!A&&!u?E.atomicCondition(u):A}function P(){return n.$str("and")}if(f=S(),!!f){if(h&&(f=this.atomicCondition(u,f,h)||f),m=P(),m)if(b=this.conditionAnd(u,h),b)f=new x.Condition(m,f,b);else return;return f}},negatedCondition:function(u,h){if(n.$str("not")){const f=this.parenthesisCondition(u,h);if(f)return f.negate=!f.negate,f;const m=this.entities,b=n.i,E=m.keyword()||m.variable()||m.quoted()||m.mixinLookup();if(E)return new x.Condition("=",E,new x.Keyword("true"),b+i,!0)}},parenthesisCondition:function(u,h){function f(b){let E;if(n.save(),E=b.condition(u,h),!E){n.restore();return}if(!n.$char(")")){n.restore();return}return n.forget(),E}let m;if(n.save(),!n.$str("(")){n.restore();return}if(m=f(this),m)return n.forget(),m;if(m=this.atomicCondition(u),!m){n.restore();return}if(!n.$char(")")){n.restore(`expected ')' got '${n.currentChar()}'`);return}return n.forget(),m},atomicCondition:function(u,h,f){const m=this.entities,b=n.i;let E,S,P,A;const L=(function(){return f&&this.parenthesisCondition(u)||this.addition()||m.keyword()||m.quoted()||m.mixinLookup()}).bind(this);if(h?E=h:E=L(),E)return n.$char(">")?n.$char("=")?A=">=":A=">":n.$char("<")?n.$char("=")?A="<=":A="<":n.$char("=")&&(n.$char(">")?A="=>":n.$char("<")?A="=<":A="="),A?(S=L(),S?P=new x.Condition(A,E,S,b+i,!1):o("expected expression")):h||(P=new x.Condition("=",E,new x.Keyword("true"),b+i,!1)),P},operand:function(){const u=this.entities;let h;n.peek(/^-[@$(]/)&&(h=n.$char("-"));let f=this.sub()||u.dimension()||u.color()||u.variable()||u.property()||u.call()||u.quoted(!0)||u.colorKeyword()||this.colorOperand()||u.mixinLookup();return h&&(f.parensInOp=!0,f=new x.Negative(f)),f},expression:function(){const u=[];let h,f;const m=n.i;do{if(h=this.comment(),h&&!h.isLineComment){u.push(h);continue}h=this.addition()||this.entity(),h instanceof x.Comment&&(h=null),h&&(u.push(h),n.peek(/^\/[/*]/)||(f=n.$char("/"),f&&u.push(new x.Anonymous(f,m+i))))}while(h);if(u.length>0)return new x.Expression(u)},property:function(){const u=n.$re(/^(\*?-?[_a-zA-Z0-9-]+)\s*:/);if(u)return u[1]},ruleProperty:function(){let u=[];const h=[];let f,m;n.save();const b=n.$re(/^([_a-zA-Z0-9-]+)\s*:/);if(b)return u=[new x.Keyword(b[1])],n.forget(),u;function E(S){const P=n.i,A=n.$re(S);if(A)return h.push(P),u.push(A[1])}for(E(/^(\*?)/);E(Fi););if(u.length>1&&E(/^((?:\+_|\+)?)\s*:/)){for(n.forget(),u[0]===""&&(u.shift(),h.shift()),m=0;m<u.length;m++){f=u[m];const S=f.charAt(0);if(S!=="@"&&S!=="$"){u[m]=new x.Keyword(f);continue}const P=f.slice(2,-1);S==="@"?(k(ft(P).name,h[m]),v(ft(P).name,h[m]),u[m]=pt(P,h[m]+i,r)):u[m]=gr(P,h[m]+i,r)}return u}n.restore()}}}};be.serializeVars=s=>{let e="";for(const t in s)if(Object.hasOwnProperty.call(s,t)){const r=s[t];e+=`${(t[0]==="@"?"":"@")+t}: ${r}${String(r).slice(-1)===";"?"":";"}`}return e};class D extends O{get type(){return"Selector"}constructor(e,t,r,i,a,n){super(),this.extendList=t,this.condition=r,this.evaldCondition=!r,this._index=i,this._fileInfo=a,this.elements=this.getElements(e),this.mixinElements_=void 0,this.mediaEmpty=void 0,this.copyVisibilityInfo(n),this.setParent(this.elements,this)}accept(e){this.elements&&(this.elements=e.visitArray(this.elements)),this.extendList&&(this.extendList=e.visitArray(this.extendList)),this.condition&&(this.condition=e.visit(this.condition))}createDerived(e,t,r){e=this.getElements(e);const i=new D(e,t||this.extendList,null,this.getIndex(),this.fileInfo(),this.visibilityInfo());return i.evaldCondition=ut(r)?this.evaldCondition:r,i.mediaEmpty=this.mediaEmpty,i}getElements(e){if(!e)return[new re("","&",!1,this._index,this._fileInfo)];if(typeof e=="string"){const t=this._fileInfo,r=this.parse;new be(r.context,r.importManager,t,this._index).parseNode(e,["selector"],function(i,a){if(i)throw new B({index:i.index,message:i.message},r.imports,t.filename);e=a[0].elements})}return e}createEmptySelectors(){const e=new re("","&",!1,this._index,this._fileInfo),t=[new D([e],null,null,this._index,this._fileInfo)];return t[0].mediaEmpty=!0,t}match(e){const t=this.elements,r=t.length;let i,a;const n=e.mixinElements();if(i=n.length,i===0||r<i)return 0;for(a=0;a<i;a++)if(t[a].value!==n[a])return 0;return i}mixinElements(){if(this.mixinElements_)return this.mixinElements_;let e=this.elements.map(function(t){return t.combinator.value+(t.value.value||t.value)}).join("").match(/[,&#*.\w-]([\w-]|(\\.))*/g);return e?e[0]==="&"&&e.shift():e=[],this.mixinElements_=e}isJustParentSelector(){return!this.mediaEmpty&&this.elements.length===1&&this.elements[0].value==="&"&&(this.elements[0].combinator.value===" "||this.elements[0].combinator.value==="")}eval(e){const t=this.condition&&this.condition.eval(e);let r=this.elements,i=this.extendList;if(r){const a=new Array(r.length);for(let n=0;n<r.length;n++)a[n]=r[n].eval(e);r=a}if(i){const a=new Array(i.length);for(let n=0;n<i.length;n++)a[n]=i[n].eval(e);i=a}return this.createDerived(r,i,t)}genCSS(e,t){let r,i;for((!e||!e.firstSelector)&&this.elements[0].combinator.value===""&&t.add(" ",this.fileInfo(),this.getIndex()),r=0;r<this.elements.length;r++)i=this.elements[r],i.genCSS(e,t)}getIsOutput(){return this.evaldCondition}}const Oi=["and","or"];function br(s){let e;if(s.type==="Keyword"||s.type==="Anonymous")e=s.value;else if(s.type==="Expression"&&Array.isArray(s.value)){const r=s.value.filter(n=>n&&n.value!==void 0);let i=0;const a=r[i]&&String(r[i].value).toLowerCase();(a==="not"||a==="only")&&i++,e=r[i]&&r[i].value}if(typeof e!="string"||e==="")return!1;const t=e.trim().split(/[\s(]/)[0];return t!==""&&Oi.indexOf(t.toLowerCase())<0}const mt={isRulesetLike(){return!0},accept(s){const e=this;e.features&&(e.features=s.visit(e.features)),e.rules&&(e.rules=s.visitArray(e.rules))},evalFunction:function(){const s=this;if(!s.features||!Array.isArray(s.features.value)||s.features.value.length<1)return;const e=s.features.value;let t,r;for(let i=0;i<e.length;++i)t=e[i],(t.type==="Keyword"||t.type==="Variable")&&i+1<e.length&&(t.noSpacing||t.noSpacing==null)&&(r=e[i+1],r.type==="Paren"&&r.noSpacing&&(e[i]=new K([t,r]),e.splice(i+1,1),e[i].noSpacing=!0))},evalTop(s){const e=this;e.evalFunction();let t=e;if(s.mediaBlocks.length>1){const r=new D([],null,null,e.getIndex(),e.fileInfo()).createEmptySelectors();t=new V(r,s.mediaBlocks),t.multiMedia=!0,t.copyVisibilityInfo(e.visibilityInfo()),e.setParent(t,e)}return delete s.mediaBlocks,delete s.mediaPath,t},evalNested(s){const e=this;e.evalFunction();let t,r;const i=s.mediaPath.concat([e]);for(t=0;t<i.length;t++){if(i[t].type!==e.type){const a=s.mediaBlocks.indexOf(e);return a>-1&&s.mediaBlocks.splice(a,1),e}r=i[t].features instanceof ie?i[t].features.value:i[t].features,i[t]=Array.isArray(r)?r:[r]}return e.features=new ie(e.permute(i).map(a=>{a=a.map(o=>o.toCSS?o:new q(o));const n=a.filter(br);for(n.length&&n.length<a.length&&(a=n.concat(a.filter(o=>!br(o)))),t=a.length-1;t>0;t--)a.splice(t,0,new q("and"));return new K(a)})),e.setParent(e.features,e),new V([],[])},permute(s){if(s.length===0)return[];if(s.length===1)return s[0];{const e=[],t=this.permute(s.slice(1));for(let r=0;r<t.length;r++)for(let i=0;i<s[0].length;i++)e.push([s[0][i]].concat(t[r]));return e}},bubbleSelectors(s){const e=this;s&&(e.rules=[new V(W(s),[e.rules[0]])],e.setParent(e.rules,e))}};class Ae extends O{get type(){return"AtRule"}constructor(e,t,r,i,a,n,o,l){super();let c;if(new D([],null,null,i,a).createEmptySelectors(),this.name=e,this.value=t instanceof O?t:t&&new q(t),this.simpleBlock=void 0,this.declarations=void 0,this.rules=void 0,r){if(Array.isArray(r)){const d=this.declarationsBlock(r);let p=!0;r.forEach(g=>{g.type==="Ruleset"&&g.rules&&(p=p&&this.declarationsBlock(g.rules,!0))}),d&&!o?(this.simpleBlock=!0,this.declarations=r):p&&r.length===1&&!o&&!t?(this.simpleBlock=!0,this.declarations=r[0].rules?r[0].rules:r):this.rules=r}else this.declarationsBlock(r.rules)&&!o&&!t?(this.simpleBlock=!0,this.declarations=r.rules):(this.rules=[r],this.rules[0].selectors=new D([],null,null,i,a).createEmptySelectors());if(!this.simpleBlock)for(c=0;c<this.rules.length;c++)this.rules[c].allowImports=!0;this.declarations&&this.setParent(this.declarations,this),this.rules&&this.setParent(this.rules,this)}this._index=i,this._fileInfo=a,this.debugInfo=n,this.isRooted=o||!1,this.copyVisibilityInfo(l),this.allowRoot=!0}declarationsBlock(e,t=!1){return t?e.filter(function(r){return r.type==="Declaration"||r.type==="Comment"}).length===e.length:e.filter(function(r){return(r.type==="Declaration"||r.type==="Comment")&&!r.merge}).length===e.length}keywordList(e){return Array.isArray(e)?e.filter(function(t){return t.type==="Keyword"||t.type==="Comment"}).length===e.length:!1}accept(e){const t=this.value,r=this.rules,i=this.declarations;r?this.rules=e.visitArray(r):i&&(this.declarations=e.visitArray(i)),t&&(this.value=e.visit(t))}isRulesetLike(){return this.rules||!this.isCharset()}isCharset(){return this.name==="@charset"}genCSS(e,t){const r=this.value,i=this.rules||this.declarations;t.add(this.name,this.fileInfo(),this.getIndex()),r&&(t.add(" "),r.genCSS(e,t)),this.simpleBlock?this.outputRuleset(e,t,this.declarations):i?this.outputRuleset(e,t,i):t.add(";")}eval(e){let t,r,i=this.value,a=this.rules||this.declarations;return t=e.mediaPath,r=e.mediaBlocks,e.mediaPath=[],e.mediaBlocks=[],i&&(i=i.eval(e)),a&&(a=this.evalRoot(e,a)),Array.isArray(a)&&a[0].rules&&Array.isArray(a[0].rules)&&a[0].rules.length&&this.declarationsBlock(a[0].rules,!0)&&!this.isRooted&&!i&&(or(a[0].rules),a=a[0].rules,a.forEach(o=>{o.merge=!1})),this.simpleBlock&&a&&(a[0].functionRegistry=e.frames[0].functionRegistry.inherit(),a=a.map(function(n){return n.eval(e)})),e.mediaPath=t,e.mediaBlocks=r,new Ae(this.name,i,a,this.getIndex(),this.fileInfo(),this.debugInfo,this.isRooted,this.visibilityInfo())}evalRoot(e,t){let r=0,i=0,a=!0;this.simpleBlock||(t=[t[0].eval(e)]);let n=[];if(e.frames.length>0)for(let l=0;l<e.frames.length;l++){const c=e.frames[l];c.type==="Ruleset"&&c.rules&&c.rules.length>0&&c&&!c.root&&c.selectors&&c.selectors.length>0&&(n=n.concat(c.selectors)),n.length>0&&(n.every(p=>p.elements&&p.elements.length>0&&p.elements.every(g=>g.value==="&"))?(a=!1,i++):r++)}const o=r>0&&i>0&&!a;return(this.isRooted&&r>0&&i===0&&a||!o)&&(t[0].root=!0),t}variable(e){if(this.rules)return V.prototype.variable.call(this.rules[0],e)}find(){if(this.rules)return V.prototype.find.apply(this.rules[0],arguments)}rulesets(){if(this.rules)return V.prototype.rulesets.apply(this.rules[0])}outputRuleset(e,t,r){const i=r.length;let a;if(e.tabLevel=(e.tabLevel|0)+1,e.compress){for(t.add("{"),a=0;a<i;a++)r[a].genCSS(e,t);t.add("}"),e.tabLevel--;return}const n=`
${Array(e.tabLevel).join("  ")}`,o=`${n}  `;if(!i)t.add(` {${n}}`);else{for(t.add(` {${o}`),r[0].genCSS(e,t),a=1;a<i;a++)t.add(o),r[a].genCSS(e,t);t.add(`${n}}`)}e.tabLevel--}}const{evalFunction:Bi,evalTop:Ni,evalNested:Ui,permute:Di,bubbleSelectors:Ti}=mt;Object.assign(Ae.prototype,{evalFunction:Bi,evalTop:Ni,evalNested:Ui,permute:Di,bubbleSelectors:Ti});const qi=oe;class ne extends O{get type(){return"Operation"}constructor(e,t,r){super(),this.op=e.trim(),this.operands=t,this.isSpaced=r}accept(e){this.operands=e.visitArray(this.operands)}eval(e){let t=this.operands[0].eval(e),r=this.operands[1].eval(e),i;if(e.isMathOn(this.op)){if(i=this.op==="./"?"/":this.op,t instanceof F&&r instanceof j&&(t=t.toColor()),r instanceof F&&t instanceof j&&(r=r.toColor()),!t.operate||!r.operate){if((t instanceof ne||r instanceof ne)&&t.op==="/"&&e.math===qi.PARENS_DIVISION)return new ne(this.op,[t,r],this.isSpaced);throw{type:"Operation",message:"Operation on an invalid type"}}return t instanceof F,t.operate(e,i,r)}else return new ne(this.op,[t,r],this.isSpaced)}genCSS(e,t){this.operands[0].genCSS(e,t),this.isSpaced&&t.add(" "),t.add(this.op),this.isSpaced&&t.add(" "),this.operands[1].genCSS(e,t)}}class gt extends O{get type(){return"Attribute"}constructor(e,t,r,i){super(),this.key=e,this.op=t,this.value=r,this.cif=i}eval(e){return new gt(this.key.eval?this.key.eval(e):this.key,this.op,this.value&&this.value.eval?this.value.eval(e):this.value,this.cif)}genCSS(e,t){t.add(this.toCSS(e))}toCSS(e){let t=this.key.toCSS?this.key.toCSS(e):this.key;return this.op&&(t+=this.op,t+=this.value.toCSS?this.value.toCSS(e):this.value),this.cif&&(t=t+" "+this.cif),`[${t}]`}}class Y extends O{get type(){return"Quoted"}constructor(e,t,r,i,a){super(),this.escaped=r===void 0?!0:r,this.value=t||"",this.quote=e.charAt(0),this._index=i,this._fileInfo=a,this.variableRegex=new RegExp(ze.source,"g"),this.propRegex=new RegExp(dt.source,"g"),this.allowRoot=r}genCSS(e,t){this.escaped||t.add(this.quote,this.fileInfo(),this.getIndex()),t.add(this.value),this.escaped||t.add(this.quote)}containsVariables(){return this.value.match(this.variableRegex)}eval(e){const t=this;let r=this.value;const i=function(l,c,d){const p=pt(c??d,t.getIndex(),t.fileInfo()).eval(e);return p instanceof Y?p.value:p.toCSS(e)},a=function(l,c,d){const p=gr(c??d,t.getIndex(),t.fileInfo()).eval(e);return p instanceof Y?p.value:p.toCSS(e)};function n(l,c,d){let p=l;do l=p.toString(),p=l.replace(c,d);while(l!==p);return p}r=n(r,this.variableRegex,i),r=n(r,this.propRegex,a);const o=new Y(this.quote+r+this.quote,r,this.escaped,this.getIndex(),this.fileInfo());return o.quote=this.quote,o}compare(e){return e.type==="Quoted"&&!this.escaped&&!e.escaped?O.numericCompare(this.value,e.value):e.toCSS&&this.toCSS({})===e.toCSS({})?0:void 0}}function Vi(s){return s.replace(/[()'"\s]/g,function(e){return`\\${e}`})}let le=class $r extends O{get type(){return"Url"}constructor(e,t,r,i){super(),this.value=e,this._index=t,this._fileInfo=r,this.isEvald=i}accept(e){this.value=e.visit(this.value)}genCSS(e,t){t.add("url("),this.value.genCSS(e,t),t.add(")")}eval(e){const t=this.value.eval(e);let r;if(!this.isEvald&&(r=this.fileInfo()&&this.fileInfo().rootpath,typeof r=="string"&&typeof t.value=="string"&&e.pathRequiresRewrite(t.value)?(t.quote||(r=Vi(r)),t.value=e.rewritePath(t.value,r)):t.value=e.normalizePath(t.value),e.urlArgs&&!t.value.match(/^\s*data:/))){const a=(t.value.indexOf("?")===-1?"?":"&")+e.urlArgs;t.value.indexOf("#")!==-1?t.value=t.value.replace("#",`${a}#`):t.value+=a}return new $r(t,this.getIndex(),this.fileInfo(),!0)}};class _e extends Ae{get type(){return"Media"}constructor(e,t,r,i,a){super(),this._index=r,this._fileInfo=i;const n=new D([],null,null,this._index,this._fileInfo).createEmptySelectors();this.features=new ie(t),this.rules=[new V(n,e)],this.rules[0].allowImports=!0,this.copyVisibilityInfo(a),this.allowRoot=!0,this.setParent(n,this),this.setParent(this.features,this),this.setParent(this.rules,this)}genCSS(e,t){t.add("@media ",this._fileInfo,this._index),this.features.genCSS(e,t),this.outputRuleset(e,t,this.rules)}eval(e){e.mediaBlocks||(e.mediaBlocks=[],e.mediaPath=[]);const t=new _e(null,[],this._index,this._fileInfo,this.visibilityInfo());this.debugInfo&&(this.rules[0].debugInfo=this.debugInfo,t.debugInfo=this.debugInfo),t.features=this.features.eval(e),e.mediaPath.push(t),e.mediaBlocks.push(t);const r=e.frames[0].functionRegistry;return r&&(this.rules[0].functionRegistry=r.inherit()),e.frames.unshift(this.rules[0]),t.rules=[this.rules[0].eval(e)],e.frames.shift(),e.mediaPath.pop(),e.mediaPath.length===0?t.evalTop(e):t.evalNested(e)}}Object.assign(_e.prototype,mt);class We extends O{get type(){return"Import"}constructor(e,t,r,i,a,n){if(super(),this.options=r,this._index=i,this._fileInfo=a,this.path=e,this.features=t,this.allowRoot=!0,this.css=void 0,this.layerCss=void 0,this.root=void 0,this.importedFilename=void 0,this.skip=void 0,this.error=void 0,this.options.less!==void 0||this.options.inline)this.css=!this.options.less||this.options.inline;else{const o=this.getPath();o&&/[#.&?]css([?;].*)?$/.test(o)&&(this.css=!0)}this.copyVisibilityInfo(n),this.features&&this.setParent(this.features,this),this.setParent(this.path,this)}accept(e){this.features&&(this.features=e.visit(this.features)),this.path=e.visit(this.path),!this.options.isPlugin&&!this.options.inline&&this.root&&(this.root=e.visit(this.root))}genCSS(e,t){this.css&&this.path._fileInfo.reference===void 0&&(t.add("@import ",this._fileInfo,this._index),this.path.genCSS(e,t),this.features&&(t.add(" "),this.features.genCSS(e,t)),t.add(";"))}getPath(){return this.path instanceof le?this.path.value.value:this.path.value}isVariableImport(){let e=this.path;return e instanceof le&&(e=e.value),e instanceof Y?e.containsVariables():!0}evalForImport(e){let t=this.path;return t instanceof le&&(t=t.value),new We(t.eval(e),this.features,this.options,this._index||0,this._fileInfo,this.visibilityInfo())}evalPath(e){const t=this.path.eval(e),r=this._fileInfo;if(!(t instanceof le)){const i=t.value;r&&i&&e.pathRequiresRewrite(i)?t.value=e.rewritePath(i,r.rootpath):t.value=e.normalizePath(t.value)}return t}eval(e){const t=this.doEval(e);return(this.options.reference||this.blocksVisibility())&&(Array.isArray(t)?t.forEach(function(r){r.addVisibilityBlock()}):t.addVisibilityBlock()),t}doEval(e){let t;const r=this.features&&this.features.eval(e);if(this.options.isPlugin){if(this.root&&this.root.eval)try{this.root.eval(e)}catch(n){const o=n;throw o.message="Plugin error during evaluation",new B(n,this.root.imports,this.root.filename)}const i=e.frames[0],a=i&&i.functionRegistry;return a&&this.root&&this.root.functions&&a.addMultiple(this.root.functions),[]}if(this.skip&&(typeof this.skip=="function"&&(this.skip=this.skip()),this.skip))return[];if(this.features){let i=this.features.value;if(Array.isArray(i)&&i.length>=1){const a=i[0];a.type==="Expression"&&Array.isArray(a.value)&&a.value.length>=2&&(i=a.value,i[0].type==="Keyword"&&i[0].value==="layer"&&i[1].type==="Paren"&&(this.css=!1))}}if(this.options.inline){const i=new q(this.root,0,{filename:this.importedFilename,reference:this.path._fileInfo&&this.path._fileInfo.reference},!0,!0);return this.features?new _e([i],this.features.value):[i]}else if(this.css||this.layerCss){const i=new We(this.evalPath(e),r,this.options,this._index||0);if(this.layerCss&&(i.css=this.layerCss,i.path._fileInfo=this._fileInfo),!i.css&&this.error)throw this.error;return i}else if(this.root){if(this.features){let i=this.features.value;if(Array.isArray(i)&&i.length===1){const a=i[0];if(a.type==="Expression"&&Array.isArray(a.value)&&a.value.length>=2&&(i=a.value,i[0].type==="Keyword"&&i[0].value==="layer"&&i[1].type==="Paren"))return this.layerCss=!0,i[0]=new K(i.slice(0,2)),i.splice(1,1),i[0].noSpacing=!0,this}}return t=new V(null,W(this.root.rules)),t.evalImports(e),this.features?new _e(t.rules,this.features.value):t.rules}else{if(this.features){let i=this.features.value;if(Array.isArray(i)&&i.length>=1&&(i=i[0].value,Array.isArray(i)&&i.length>=2&&i[0].type==="Keyword"&&i[0].value==="layer"&&i[1].type==="Paren"))return this.css=!0,i[0]=new K(i.slice(0,2)),i.splice(1,1),i[0].noSpacing=!0,this}return[]}}}class ji extends O{evaluateJavaScript(e,t){let r;const i=this,a={};if(!t.javascriptEnabled)throw{message:"Inline JavaScript is not enabled. Is it set in your options?",filename:this.fileInfo().filename,index:this.getIndex()};e=e.replace(ze,function(l,c){return i.jsify(pt(c,i.getIndex(),i.fileInfo()).eval(t))});let n;try{n=new Function(`return (${e})`)}catch(l){throw{message:`JavaScript evaluation error: ${l.message} from \`${e}\``,filename:this.fileInfo().filename,index:this.getIndex()}}const o=t.frames[0].variables();for(const l in o)o.hasOwnProperty(l)&&(a[l.slice(1)]={value:o[l].value,toJS:function(){return this.value.eval(t).toCSS(t)}});try{r=n.call(a)}catch(l){throw{message:`JavaScript evaluation error: '${l.name}: ${l.message.replace(/["]/g,"'")}'`,filename:this.fileInfo().filename,index:this.getIndex()}}return r}jsify(e){return Array.isArray(e.value)&&e.value.length>1?`[${e.value.map(function(t){return t.toCSS(void 0)}).join(", ")}]`:e.toCSS(void 0)}}class wr extends ji{get type(){return"JavaScript"}constructor(e,t,r,i){super(),this.escaped=t,this.expression=e,this._index=r,this._fileInfo=i}eval(e){const t=this.evaluateJavaScript(this.expression,e),r=typeof t;return r==="number"&&!isNaN(t)?new F(t):r==="string"?new Y(`"${t}"`,t,this.escaped,this._index):Array.isArray(t)?new q(t.join(", ")):new q(t)}}class bt extends O{get type(){return"Assignment"}constructor(e,t){super(),this.key=e,this.value=t}accept(e){this.value=e.visit(this.value)}eval(e){return this.value.eval?new bt(this.key,this.value.eval(e)):this}genCSS(e,t){t.add(`${this.key}=`),this.value.genCSS?this.value.genCSS(e,t):t.add(this.value)}}class Gi extends O{get type(){return"Condition"}constructor(e,t,r,i,a){super(),this.op=e.trim(),this.lvalue=t,this.rvalue=r,this._index=i,this.negate=a}accept(e){this.lvalue=e.visit(this.lvalue),this.rvalue=e.visit(this.rvalue)}eval(e){const t=this.lvalue.eval(e),r=this.rvalue.eval(e);let i;switch(this.op){case"and":i=!!(t&&r);break;case"or":i=!!(t||r);break;default:switch(O.compare(t,r)){case-1:i=this.op==="<"||this.op==="=<"||this.op==="<=";break;case 0:i=this.op==="="||this.op===">="||this.op==="=<"||this.op==="<=";break;case 1:i=this.op===">"||this.op===">=";break;default:i=!1}}return this.negate?!i:i}}class wt extends O{get type(){return"QueryInParens"}constructor(e,t,r,i,a,n){super(),this.op=e.trim(),this.lvalue=t,this.mvalue=r,this.op2=i?i.trim():null,this.rvalue=a,this._index=n}accept(e){this.lvalue=e.visit(this.lvalue),this.mvalue=e.visit(this.mvalue),this.rvalue&&(this.rvalue=e.visit(this.rvalue))}eval(e){return new wt(this.op,this.lvalue.eval(e),this.mvalue.eval(e),this.op2,this.rvalue?this.rvalue.eval(e):null,this._index||0)}genCSS(e,t){this.lvalue.genCSS(e,t),t.add(" "+this.op+" "),this.mvalue.genCSS(e,t),this.rvalue&&(t.add(" "+this.op2+" "),this.rvalue.genCSS(e,t))}}class He extends Ae{get type(){return"Container"}constructor(e,t,r,i,a){super(),this._index=r,this._fileInfo=i;const n=new D([],null,null,this._index,this._fileInfo).createEmptySelectors();this.features=new ie(t),this.rules=[new V(n,e)],this.rules[0].allowImports=!0,this.copyVisibilityInfo(a),this.allowRoot=!0,this.setParent(n,this),this.setParent(this.features,this),this.setParent(this.rules,this),this._evaluated=void 0}genCSS(e,t){t.add("@container ",this._fileInfo,this._index),this.features.genCSS(e,t),this.outputRuleset(e,t,this.rules)}eval(e){if(this._evaluated)return this;e.mediaBlocks||(e.mediaBlocks=[],e.mediaPath=[]);const t=new He(null,[],this._index,this._fileInfo,this.visibilityInfo());t._evaluated=!0,this.debugInfo&&(this.rules[0].debugInfo=this.debugInfo,t.debugInfo=this.debugInfo),t.features=this.features.eval(e),e.mediaPath.push(t),e.mediaBlocks.push(t);const r=e.frames[0].functionRegistry;return r&&(this.rules[0].functionRegistry=r.inherit()),e.frames.unshift(this.rules[0]),t.rules=[this.rules[0].eval(e)],e.frames.shift(),e.mediaPath.pop(),e.mediaPath.length===0?t.evalTop(e):t.evalNested(e)}}Object.assign(He.prototype,mt);class zi extends O{get type(){return"UnicodeDescriptor"}constructor(e){super(),this.value=e}}class vt extends O{get type(){return"Negative"}constructor(e){super(),this.value=e}genCSS(e,t){t.add("-"),this.value.genCSS(e,t)}eval(e){return e.isMathOn("*")?new ne("*",[new F(-1),this.value],!1).eval(e):new vt(this.value.eval(e))}}class Re extends O{get type(){return"Extend"}constructor(e,t,r,i,a){switch(super(),this.selector=e,this.option=t,this.object_id=Re.next_id++,this.parent_ids=[this.object_id],this._index=r,this._fileInfo=i,this.copyVisibilityInfo(a),this.allowRoot=!0,this.allowBefore=!1,this.allowAfter=!1,t){case"!all":case"all":this.allowBefore=!0,this.allowAfter=!0;break;default:this.allowBefore=!1,this.allowAfter=!1;break}this.setParent(this.selector,this)}accept(e){this.selector=e.visit(this.selector)}eval(e){return new Re(this.selector.eval(e),this.option,this.getIndex(),this.fileInfo(),this.visibilityInfo())}clone(e){return new Re(this.selector,this.option,this.getIndex(),this.fileInfo(),this.visibilityInfo())}findSelfSelectors(e){let t=[],r,i;for(r=0;r<e.length;r++)i=e[r].elements,r>0&&i.length&&i[0].combinator.value===""&&(i[0].combinator.value=" "),t=t.concat(e[r].elements);this.selfSelectors=[new D(t)],this.selfSelectors[0].copyVisibilityInfo(this.visibilityInfo())}}Re.next_id=0;class we extends V{get type(){return"MixinDefinition"}constructor(e,t,r,i,a,n,o){super(null,null),this.name=e||"anonymous mixin",this.selectors=[new D([new re(null,e,!1,this._index,this._fileInfo)])],this.params=t,this.condition=i,this.variadic=a,this.arity=t.length,this.rules=r,this._lookups={};const l=[];this.required=t.reduce(function(c,d){return!d.name||d.name&&!d.value?c+1:(l.push(d.name),c)},0),this.optionalParameters=l,this.frames=n,this.copyVisibilityInfo(o),this.allowRoot=!0,this.evalFirst=!0}accept(e){this.params&&this.params.length&&(this.params=e.visitArray(this.params)),this.rules=e.visitArray(this.rules),this.condition&&(this.condition=e.visit(this.condition))}evalParams(e,t,r,i){const a=new V(null,null);let n,o;const l=W(this.params);let c,d,p,g,k,v,w=0;if(t.frames&&t.frames[0]&&t.frames[0].functionRegistry&&(a.functionRegistry=t.frames[0].functionRegistry.inherit()),t=new U.Eval(t,[a].concat(t.frames)),r){for(r=W(r),w=r.length,c=0;c<w;c++)if(o=r[c],g=o&&o.name){for(k=!1,d=0;d<l.length;d++)if(!i[d]&&g===l[d].name){i[d]=o.value.eval(e),a.prependRule(new z(g,o.value.eval(e))),k=!0;break}if(k){r.splice(c,1),c--;continue}else throw{type:"Runtime",message:`Named argument for ${this.name} ${r[c].name} not found`}}}for(v=0,c=0;c<l.length;c++)if(!i[c]){if(o=r&&r[v],g=l[c].name)if(l[c].variadic){for(n=[],d=v;d<w;d++)n.push(r[d].value.eval(e));a.prependRule(new z(g,new K(n).eval(e)))}else{if(p=o&&o.value,p)Array.isArray(p)?p=new Ee(new V(null,p)):p=p.eval(e);else if(l[c].value)p=l[c].value.eval(t),a.resetCache();else throw{type:"Runtime",message:`wrong number of arguments for ${this.name} (${w} for ${this.arity})`};a.prependRule(new z(g,p)),i[c]=p}if(l[c].variadic&&r)for(d=v;d<w;d++)i[d]=r[d].value.eval(e);v++}return a}makeImportant(){const e=this.rules?this.rules.map(function(r){return r.makeImportant?r.makeImportant(!0):r}):this.rules;return new we(this.name,this.params,e,this.condition,this.variadic,this.frames)}eval(e){return new we(this.name,this.params,this.rules,this.condition,this.variadic,this.frames||W(e.frames))}evalCall(e,t,r){const i=[],a=this.frames?this.frames.concat(e.frames):e.frames,n=this.evalParams(e,new U.Eval(e,a),t,i);let o,l;return n.prependRule(new z("@arguments",new K(i).eval(e))),o=W(this.rules),l=new V(null,o),l.originalRuleset=this,l=l.eval(new U.Eval(e,[this,n].concat(a))),r&&(l=l.makeImportant()),l}matchCondition(e,t){return!(this.condition&&!this.condition.eval(new U.Eval(t,[this.evalParams(t,new U.Eval(t,this.frames?this.frames.concat(t.frames):t.frames),e,[])].concat(this.frames||[]).concat(t.frames))))}matchArgs(e,t){const r=e&&e.length||0,i=new Array(this.params.length),a=[];let n=0;for(let o=0;o<r;o++){const l=e[o];if(!l.name){a.push(l);continue}const c=this.params.findIndex((d,p)=>d.name===l.name&&!i[p]);if(c<0)return!1;i[c]=l}for(let o=0;o<this.params.length;o++)if(!i[o]){if(this.params[o].variadic){n=a.length;continue}if(n<a.length)i[o]=a[n++];else if(!this.params[o].name||!this.params[o].value)return!1}if(n<a.length)return!1;for(let o=0;o<this.arity;o++)if(!this.params[o].name&&!this.params[o].variadic&&i[o].value.eval(t).toCSS({})!=this.params[o].value.eval(t).toCSS({}))return!1;return!0}}class Wi extends O{get type(){return"MixinCall"}constructor(e,t,r,i,a){super(),this.selector=new D(e),this.arguments=t||[],this._index=r,this._fileInfo=i,this.important=a,this.allowRoot=!0,this.setParent(this.selector,this)}accept(e){this.selector&&(this.selector=e.visit(this.selector)),this.arguments.length&&(this.arguments=e.visitArray(this.arguments))}eval(e){let t,r,i;const a=[];let n,o;const l=[];let c=!1,d,p,g,k,v;const w=[];let I;const y=[];let C;const _=-1,$=0,u=1,h=2;let f,m,b;this.selector=this.selector.eval(e);function E(S,P){let A,L,M;for(A=0;A<2;A++){for(y[A]=!0,Ce.value(A),L=0;L<P.length&&y[A];L++)M=P[L],M.matchCondition&&(y[A]=y[A]&&M.matchCondition(null,e));S.matchCondition&&(y[A]=y[A]&&S.matchCondition(a,e))}return y[0]||y[1]?y[0]!=y[1]?y[1]?u:h:$:_}for(d=0;d<this.arguments.length;d++)if(n=this.arguments[d],o=n.value.eval(e),n.expand&&Array.isArray(o.value)){const S=o.value;for(p=0;p<S.length;p++)a.push({value:S[p]})}else o.type==="Expression"&&Array.isArray(o.value)&&o.value.length===0||a.push({name:n.name,value:o});for(b=function(S){return S.matchArgs(null,e)},d=0;d<e.frames.length;d++)if((t=e.frames[d].find(this.selector,null,b)).length>0){for(v=!0,p=0;p<t.length;p++){for(r=t[p].rule,i=t[p].path,k=!1,g=0;g<e.frames.length;g++)if(!(r instanceof we)&&r===(e.frames[g].originalRuleset||e.frames[g])){k=!0;break}k||r.matchArgs(a,e)&&(I={mixin:r,group:E(r,i)},I.group!==_&&w.push(I),c=!0)}for(Ce.reset(),f=[0,0,0],p=0;p<w.length;p++)f[w[p].group]++;if(f[$]>0)C=h;else if(C=u,f[u]+f[h]>1)throw{type:"Runtime",message:`Ambiguous use of \`default()\` found when matching for \`${this.format(a)}\``,index:this.getIndex(),filename:this.fileInfo().filename};for(p=0;p<w.length;p++)if(I=w[p].group,I===$||I===C)try{r=w[p].mixin,r instanceof we||(m=r.originalRuleset||r,r=new we("",[],r.rules,null,!1,null,m.visibilityInfo()),r.originalRuleset=m);const S=r.evalCall(e,a,this.important).rules;this._setVisibilityToReplacement(S),Array.prototype.push.apply(l,S)}catch(S){throw{...S,index:this.getIndex(),filename:this.fileInfo().filename}}if(c)return l}throw v?{type:"Runtime",message:`No matching definition was found for \`${this.format(a)}\``,index:this.getIndex(),filename:this.fileInfo().filename}:{type:"Name",message:`${this.selector.toCSS({}).trim()} is undefined`,index:this.getIndex(),filename:this.fileInfo().filename}}_setVisibilityToReplacement(e){let t,r;if(this.blocksVisibility())for(t=0;t<e.length;t++)r=e[t],r.addVisibilityBlock()}format(e){return`${this.selector.toCSS({}).trim()}(${e?e.map(function(t){let r="";return t.name&&(r+=`${t.name}:`),t.value.toCSS?r+=t.value.toCSS({}):r+="???",r}).join(", "):""})`}}const x={Node:O,Color:j,AtRule:Ae,DetachedRuleset:Ee,Operation:ne,Dimension:F,Unit:Be,Keyword:G,Variable:he,Property:fr,Ruleset:V,Element:re,Attribute:gt,Combinator:at,Selector:D,Quoted:Y,Expression:K,Declaration:z,Call:Ge,URL:le,Import:We,Comment:Ve,Anonymous:q,Value:ie,JavaScript:wr,Assignment:bt,Condition:Gi,Paren:ce,Media:_e,Container:He,QueryInParens:wt,UnicodeDescriptor:zi,Negative:vt,Extend:Re,VariableCall:pr,NamespaceValue:mr,mixin:{Call:Wi,Definition:we}};class Hi{getPath(e){let t=e.lastIndexOf("?");return t>0&&(e=e.slice(0,t)),t=e.lastIndexOf("/"),t<0&&(t=e.lastIndexOf("\\")),t<0?"":e.slice(0,t+1)}tryAppendExtension(e,t){return/(\.[a-z]*$)|([?;].*)$/.test(e)?e:e+t}tryAppendLessExtension(e){return this.tryAppendExtension(e,".less")}supportsSync(){return!1}alwaysMakePathsAbsolute(){return!1}isPathAbsolute(e){return/^(?:[a-z-]+:|\/|\\|#)/i.test(e)}join(e,t){return e?e+t:t}pathDiff(e,t){const r=this.extractUrlParts(e),i=this.extractUrlParts(t);let a,n,o,l,c="";if(r.hostPart!==i.hostPart)return"";for(n=Math.max(i.directories.length,r.directories.length),a=0;a<n&&i.directories[a]===r.directories[a];a++);for(l=i.directories.slice(a),o=r.directories.slice(a),a=0;a<l.length-1;a++)c+="../";for(a=0;a<o.length-1;a++)c+=`${o[a]}/`;return c}extractUrlParts(e,t){const r=/^((?:[a-z-]+:)?\/{2}(?:[^/?#]*\/)|([/\\]))?((?:[^/\\?#]*[/\\])*)([^/\\?#]*)([#?].*)?$/i,i=e.match(r),a={};let n=[];const o=[];let l,c;if(!i)throw new Error(`Could not parse sheet href - '${e}'`);if(t&&(!i[1]||i[2])){if(c=t.match(r),!c)throw new Error(`Could not parse page url - '${t}'`);i[1]=i[1]||c[1]||"",i[2]||(i[3]=c[3]+i[3])}if(i[3])for(n=i[3].replace(/\\/g,"/").split("/"),l=0;l<n.length;l++)n[l]===".."?o.pop():n[l]!=="."&&o.push(n[l]);return a.hostPart=i[1],a.directories=o,a.rawPath=(i[1]||"")+n.join("/"),a.path=(i[1]||"")+o.join("/"),a.filename=i[4],a.fileUrl=a.path+(i[4]||""),a.url=a.fileUrl+(i[5]||""),a}}class Ki{constructor(){this.require=function(){return null}}evalPlugin(e,t,r,i,a){let n,o,l,c,d,p,g;d=t.pluginManager,a&&(typeof a=="string"?p=a:p=a.filename);const k=new this.less.FileManager().extractUrlParts(p).filename;if(p&&(l=d.get(p),l)){if(g=this.trySetOptions(l,p,k,i),g)return g;try{l.use&&l.use.call(this.context,l)}catch(w){return w.message=w.message||"Error during @plugin call",new B(w,r,p)}return l}c={exports:{},pluginManager:d,fileInfo:a},o=J.create();const v=function(w){l=w};try{n=new Function("module","require","registerPlugin","functions","tree","less","fileInfo",e),n(c,this.require(p),v,o,this.less.tree,this.less,a)}catch(w){return new B(w,r,p)}if(l||(l=c.exports),l=this.validatePlugin(l,p,k),l instanceof B)return l;if(l){if(l.imports=r,l.filename=p,(!l.minVersion||this.compareVersion("3.0.0",l.minVersion)<0)&&(g=this.trySetOptions(l,p,k,i),g)||(d.addPlugin(l,a.filename,o),l.functions=o.getLocalFunctions(),g=this.trySetOptions(l,p,k,i),g))return g;try{l.use&&l.use.call(this.context,l)}catch(w){return w.message=w.message||"Error during @plugin call",new B(w,r,p)}}else return new B({message:"Not a valid plugin"},r,p);return l}trySetOptions(e,t,r,i){if(i&&!e.setOptions)return new B({message:`Options have been provided but the plugin ${r} does not support any options.`});try{e.setOptions&&e.setOptions(i)}catch(a){return new B(a)}}validatePlugin(e,t,r){return e?(typeof e=="function"&&(e=new e),e.minVersion&&this.compareVersion(e.minVersion,this.less.version)<0?new B({message:`Plugin ${r} requires version ${this.versionToString(e.minVersion)}`}):e):null}compareVersion(e,t){typeof e=="string"&&(e=e.match(/^(\d+)\.?(\d+)?\.?(\d+)?/),e.shift());for(let r=0;r<e.length;r++)if(e[r]!==t[r])return parseInt(e[r])>parseInt(t[r])?-1:1;return 0}versionToString(e){let t="";for(let r=0;r<e.length;r++)t+=(t?".":"")+e[r];return t}printUsage(e){for(let t=0;t<e.length;t++){const r=e[t];r.printUsage&&r.printUsage()}}}function Ji(s){return s?G.True:G.False}function vr(s,e,t,r){return e.eval(s)?t.eval(s):r?r.eval(s):new q}vr.evalArgs=!1;function yr(s,e){try{return e.eval(s),G.True}catch{return G.False}}yr.evalArgs=!1;const Yi={isdefined:yr,boolean:Ji,if:vr};let Z;function se(s){return Math.min(1,Math.max(0,s))}function de(s,e){const t=Z.hsla(e.h,e.s,e.l,e.a);if(t)return s.value&&/^(rgb|hsl)/.test(s.value)?t.value=s.value:t.value="rgb",t}function Q(s){if(s.toHSL)return s.toHSL();throw new Error("Argument cannot be evaluated to a color")}function yt(s){if(s.toHSV)return s.toHSV();throw new Error("Argument cannot be evaluated to a color")}function X(s){if(s instanceof F)return parseFloat(s.unit.is("%")?s.value/100:s.value);if(typeof s=="number")return s;throw{type:"Argument",message:"color functions take numbers as parameters"}}function Zi(s,e){return s instanceof F&&s.unit.is("%")?parseFloat(s.value*e/100):X(s)}Z={rgb:function(s,e,t){let r=1;if(s instanceof K){const a=s.value;if(s=a[0],e=a[1],t=a[2],t instanceof ne){const n=t;t=n.operands[0],r=n.operands[1]}}const i=Z.rgba(s,e,t,r);if(i)return i.value="rgb",i},rgba:function(s,e,t,r){try{if(s instanceof j)return e?r=X(e):r=s.alpha,new j(s.rgb,r,"rgba");const i=[s,e,t].map(a=>Zi(a,255));return r=X(r),new j(i,r,"rgba")}catch{}},hsl:function(s,e,t){let r=1;if(s instanceof K){const a=s.value;if(s=a[0],e=a[1],t=a[2],t instanceof ne){const n=t;t=n.operands[0],r=n.operands[1]}}const i=Z.hsla(s,e,t,r);if(i)return i.value="hsl",i},hsla:function(s,e,t,r){let i,a;function n(o){return o=o<0?o+1:o>1?o-1:o,o*6<1?i+(a-i)*o*6:o*2<1?a:o*3<2?i+(a-i)*(2/3-o)*6:i}try{if(s instanceof j)return e?r=X(e):r=s.alpha,new j(s.rgb,r,"hsla");s=X(s)%360/360,e=se(X(e)),t=se(X(t)),r=se(X(r)),a=t<=.5?t*(e+1):t+e-t*e,i=t*2-a;const o=[n(s+1/3)*255,n(s)*255,n(s-1/3)*255];return r=X(r),new j(o,r,"hsla")}catch{}},hsv:function(s,e,t){return Z.hsva(s,e,t,1)},hsva:function(s,e,t,r){s=X(s)%360/360*360,e=X(e),t=X(t),r=X(r);let i,a;i=Math.floor(s/60%6),a=s/60-i;const n=[t,t*(1-e),t*(1-a*e),t*(1-(1-a)*e)],o=[[0,3,1],[2,0,1],[1,0,3],[1,2,0],[3,1,0],[0,1,2]];return Z.rgba(n[o[i][0]]*255,n[o[i][1]]*255,n[o[i][2]]*255,r)},hue:function(s){return new F(Q(s).h)},saturation:function(s){return new F(Q(s).s*100,"%")},lightness:function(s){return new F(Q(s).l*100,"%")},hsvhue:function(s){return new F(yt(s).h)},hsvsaturation:function(s){return new F(yt(s).s*100,"%")},hsvvalue:function(s){return new F(yt(s).v*100,"%")},red:function(s){return new F(s.rgb[0])},green:function(s){return new F(s.rgb[1])},blue:function(s){return new F(s.rgb[2])},alpha:function(s){return new F(Q(s).a)},luma:function(s){return new F(s.luma()*s.alpha*100,"%")},luminance:function(s){const e=.2126*s.rgb[0]/255+.7152*s.rgb[1]/255+.0722*s.rgb[2]/255;return new F(e*s.alpha*100,"%")},saturate:function(s,e,t){if(!s.rgb)return null;const r=Q(s);return typeof t<"u"&&t.value==="relative"?r.s+=r.s*e.value/100:r.s+=e.value/100,r.s=se(r.s),de(s,r)},desaturate:function(s,e,t){const r=Q(s);return typeof t<"u"&&t.value==="relative"?r.s-=r.s*e.value/100:r.s-=e.value/100,r.s=se(r.s),de(s,r)},lighten:function(s,e,t){const r=Q(s);return typeof t<"u"&&t.value==="relative"?r.l+=r.l*e.value/100:r.l+=e.value/100,r.l=se(r.l),de(s,r)},darken:function(s,e,t){const r=Q(s);return typeof t<"u"&&t.value==="relative"?r.l-=r.l*e.value/100:r.l-=e.value/100,r.l=se(r.l),de(s,r)},fadein:function(s,e,t){const r=Q(s);return typeof t<"u"&&t.value==="relative"?r.a+=r.a*e.value/100:r.a+=e.value/100,r.a=se(r.a),de(s,r)},fadeout:function(s,e,t){const r=Q(s);return typeof t<"u"&&t.value==="relative"?r.a-=r.a*e.value/100:r.a-=e.value/100,r.a=se(r.a),de(s,r)},fade:function(s,e){const t=Q(s);return t.a=e.value/100,t.a=se(t.a),de(s,t)},spin:function(s,e){const t=Q(s),r=(t.h+e.value)%360;return t.h=r<0?360+r:r,de(s,t)},mix:function(s,e,t){t||(t=new F(50));const r=t.value/100,i=r*2-1,a=Q(s).a-Q(e).a,n=((i*a==-1?i:(i+a)/(1+i*a))+1)/2,o=1-n,l=[s.rgb[0]*n+e.rgb[0]*o,s.rgb[1]*n+e.rgb[1]*o,s.rgb[2]*n+e.rgb[2]*o],c=s.alpha*r+e.alpha*(1-r);return new j(l,c)},greyscale:function(s){return Z.desaturate(s,new F(100))},contrast:function(s,e,t,r){if(!s.rgb)return null;if(typeof t>"u"&&(t=Z.rgba(255,255,255,1)),typeof e>"u"&&(e=Z.rgba(0,0,0,1)),e.luma()>t.luma()){const i=t;t=e,e=i}return typeof r>"u"?r=.43:r=X(r),s.luma()<r?t:e},argb:function(s){return new q(s.toARGB())},color:function(s){if(s instanceof Y&&/^#([A-Fa-f0-9]{8}|[A-Fa-f0-9]{6}|[A-Fa-f0-9]{3,4})$/i.test(s.value)){const e=s.value.slice(1);return new j(e,void 0,`#${e}`)}if(s instanceof j||(s=j.fromKeyword(s.value)))return s.value=void 0,s;throw{type:"Argument",message:"argument must be a color keyword or 3|4|6|8 digit hex e.g. #FFF"}},tint:function(s,e){return Z.mix(Z.rgb(255,255,255),s,e)},shade:function(s,e){return Z.mix(Z.rgb(0,0,0),s,e)}};const Qi=Z;function xt(s,e,t){const r=e.alpha;let i;const a=t.alpha;let n,o,l;const c=[];o=a+r*(1-a);for(let d=0;d<3;d++)i=e.rgb[d]/255,n=t.rgb[d]/255,l=s(i,n),o&&(l=(a*n+r*(i-a*(i+n-l)))/o),c[d]=l*255;return new j(c,o)}const Ie={multiply:function(s,e){return s*e},screen:function(s,e){return s+e-s*e},overlay:function(s,e){return s*=2,s<=1?Ie.multiply(s,e):Ie.screen(s-1,e)},softlight:function(s,e){let t=1,r=s;return e>.5&&(r=1,t=s>.25?Math.sqrt(s):((16*s-12)*s+4)*s),s-(1-2*e)*r*(t-s)},hardlight:function(s,e){return Ie.overlay(e,s)},difference:function(s,e){return Math.abs(s-e)},exclusion:function(s,e){return s+e-2*s*e},average:function(s,e){return(s+e)/2},negation:function(s,e){return 1-Math.abs(s+e-1)}};for(const s in Ie)Ie.hasOwnProperty(s)&&(xt[s]=xt.bind(null,Ie[s]));const Xi=s=>{const e=(t,r)=>new le(r,t.index,t.currentFileInfo).eval(t.context);return{"data-uri":function(t,r){r||(r=t,t=null);let i=t&&t.value,a=r.value;const n=this.currentFileInfo,o=n.rewriteUrls?n.currentDirectory:n.entryPath,l=a.indexOf("#");let c="";l!==-1&&(c=a.slice(l),a=a.slice(0,l));const d=ot(this.context);d.rawBuffer=!0;const p=s.getFileManager(a,o,d,s,!0);if(!p)return e(this,r);let g=!1;if(t)g=/;base64$/.test(i);else{if(i=s.mimeLookup(a),i==="image/svg+xml")g=!1;else{const I=s.charsetLookup(i);g=["US-ASCII","UTF-8"].indexOf(I)<0}g&&(i+=";base64")}const k=p.loadFileSync(a,o,d,s);if(!k.contents)return ue.warn(`Skipped data-uri embedding of ${a} because file not found`),e(this,r||t);let v=k.contents;if(g&&!s.encodeBase64)return e(this,r);v=g?s.encodeBase64(v):encodeURIComponent(v);const w=`data:${i},${v}${c}`;return new le(new Y(`"${w}"`,w,!1,this.index,this.currentFileInfo),this.index,this.currentFileInfo)}}},xr=s=>Array.isArray(s.value)?s.value:Array(s),en={_SELF:function(s){return s},"~":function(...s){return s.length===1?s[0]:new ie(s)},extract:function(s,e){return e=e.value-1,xr(s)[e]},length:function(s){return new F(xr(s).length)},range:function(s,e,t){let r,i,a=1;const n=[];e?(i=e,r=s.value,t&&(a=t.value)):(r=1,i=s);for(let o=r;o<=i.value;o+=a)n.push(new F(o,i.unit));return new K(n)},each:function(s,e){const t=[];let r,i;const a=c=>c instanceof O?c.eval(this.context):c;s.value&&!(s instanceof Y)?Array.isArray(s.value)?i=s.value.map(a):i=[a(s.value)]:s.ruleset?i=a(s.ruleset).rules:s.rules?i=s.rules.map(a):Array.isArray(s)?i=s.map(a):i=[a(s)];let n="@value",o="@key",l="@index";e.params?(n=e.params[0]&&e.params[0].name,o=e.params[1]&&e.params[1].name,l=e.params[2]&&e.params[2].name,e=e.rules):e=e.ruleset;for(let c=0;c<i.length;c++){let d,p;const g=i[c];g instanceof z?(d=typeof g.name=="string"?g.name:g.name[0].value,p=g.value):(d=new F(c+1),p=g),!(g instanceof Ve)&&(r=e.rules.slice(0),n&&r.push(new z(n,p,!1,!1,this.index,this.currentFileInfo)),l&&r.push(new z(l,new F(c+1),!1,!1,this.index,this.currentFileInfo)),o&&r.push(new z(o,d,!1,!1,this.index,this.currentFileInfo)),t.push(new V([new D([new re("","&")])],r,e.strictImports,e.visibilityInfo())))}return new V([new D([new re("","&")])],t,e.strictImports,e.visibilityInfo()).eval(this.context)}},St=(s,e,t,r)=>{if(!(r instanceof F)){if(t&&r&&r.type==="Call")return;throw{type:"Argument",message:"argument must be a number"}}return e===null?e=r.unit:r=r.unify(),new F(s(parseFloat(r.value)),e)},Pe={ceil:[null,!1],floor:[null,!1],sqrt:[null,!0],abs:[null,!0],tan:["",!0],sin:["",!0],cos:["",!0],atan:["rad",!0],asin:["rad",!0],acos:["rad",!0]};for(const s in Pe)if(Pe.hasOwnProperty(s)){const[e,t]=Pe[s];Pe[s]=St.bind(null,Math[s],e,t)}Pe.round=(s,e)=>{const t=typeof e>"u"?0:e.value;return St(r=>r.toFixed(t),null,!1,s)};const Sr=function(s,e){switch(e=Array.prototype.slice.call(e),e.length){case 0:throw{type:"Argument",message:"one or more arguments required"}}let t,r,i,a,n,o,l,c;const d=[],p={};for(t=0;t<e.length;t++){if(i=e[t],!(i instanceof F))if(Array.isArray(e[t].value)){Array.prototype.push.apply(e,Array.prototype.slice.call(e[t].value));continue}else throw{type:"Argument",message:"incompatible types"};if(a=i.unit.toString()===""&&c!==void 0?new F(i.value,c).unify():i.unify(),o=a.unit.toString()===""&&l!==void 0?l:a.unit.toString(),l=o!==""&&l===void 0||o!==""&&d[0].unify().unit.toString()===""?o:l,c=o!==""&&c===void 0?i.unit.toString():c,r=p[""]!==void 0&&o!==""&&o===l?p[""]:p[o],r===void 0){if(l!==void 0&&o!==l)throw{type:"Argument",message:"incompatible types"};p[o]=d.length,d.push(i);continue}n=d[r].unit.toString()===""&&c!==void 0?new F(d[r].value,c).unify():d[r].unify(),(s&&a.value<n.value||!s&&a.value>n.value)&&(d[r]=i)}return d.length==1?d[0]:(e=d.map(g=>g.toCSS(this.context)).join(this.context.compress?",":", "),new q(`${s?"min":"max"}(${e})`))},tn={min:function(...s){try{return Sr.call(this,!0,s)}catch{}},max:function(...s){try{return Sr.call(this,!1,s)}catch{}},convert:function(s,e){return s.convertTo(e.value)},pi:function(){return new F(Math.PI)},mod:function(s,e){return new F(s.value%e.value,s.unit)},pow:function(s,e){if(typeof s=="number"&&typeof e=="number")s=new F(s),e=new F(e);else if(!(s instanceof F)||!(e instanceof F))throw{type:"Argument",message:"arguments must be numbers"};return new F(Math.pow(s.value,e.value),s.unit)},percentage:function(s){return St(t=>t*100,"%",!1,s)}},rn={e:function(s){return new Y('"',s instanceof wr?s.evaluated:s.value,!0)},escape:function(s){const e=encodeURI(s.value).replace(/=/g,"%3D").replace(/:/g,"%3A").replace(/#/g,"%23").replace(/;/g,"%3B").replace(/\(/g,"%28").replace(/\)/g,"%29"),t=new q(e);return t._preventReparse=e.includes("%"),t},replace:function(s,e,t,r){let i=s.value;return t=t.type==="Quoted"?t.value:t.toCSS(),i=i.replace(new RegExp(e.value,r?r.value:""),t),new Y(s.quote||"",i,s.escaped)},"%":function(s){const e=Array.prototype.slice.call(arguments,1);let t=s.value;for(let r=0;r<e.length;r++)t=t.replace(/%[sda]/i,i=>{const a=e[r].type==="Quoted"&&i.match(/s/i)?e[r].value:e[r].toCSS();return i.match(/[A-Z]$/)?encodeURIComponent(a):a});return t=t.replace(/%%/g,"%"),new Y(s.quote||"",t,s.escaped)}},nn=()=>({"svg-gradient":function(s){let e,t,r="linear",i='x="0" y="0" width="1" height="1"';const a={compress:!1};let n;const o=s.toCSS(a);let l,c,d,p,g;function k(){throw{type:"Argument",message:"svg-gradient expects direction, start_color [start_position], [color position,]..., end_color [end_position] or direction, color list"}}switch(arguments.length==2?(arguments[1].value.length<2&&k(),e=arguments[1].value):arguments.length<3?k():e=Array.prototype.slice.call(arguments,1),o){case"to bottom":t='x1="0%" y1="0%" x2="0%" y2="100%"';break;case"to right":t='x1="0%" y1="0%" x2="100%" y2="0%"';break;case"to bottom right":t='x1="0%" y1="0%" x2="100%" y2="100%"';break;case"to top right":t='x1="0%" y1="100%" x2="100%" y2="0%"';break;case"ellipse":case"ellipse at center":r="radial",t='cx="50%" cy="50%" r="75%"',i='x="-50" y="-50" width="101" height="101"';break;default:throw{type:"Argument",message:"svg-gradient direction must be 'to bottom', 'to right', 'to bottom right', 'to top right' or 'ellipse at center'"}}for(n=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><${r}Gradient id="g" ${t}>`,l=0;l<e.length;l+=1)e[l]instanceof K?(c=e[l].value[0],d=e[l].value[1]):(c=e[l],d=void 0),(!(c instanceof j)||!((l===0||l+1===e.length)&&d===void 0)&&!(d instanceof F))&&k(),p=d?d.toCSS(a):l===0?"0%":"100%",g=c.alpha,n+=`<stop offset="${p}" stop-color="${c.toRGB()}"${g<1?` stop-opacity="${g}"`:""}/>`;return n+=`</${r}Gradient><rect ${i} fill="url(#g)" /></svg>`,n=encodeURIComponent(n),n=`data:image/svg+xml,${n}`,new le(new Y(`'${n}'`,n,!1,this.index,this.currentFileInfo),this.index,this.currentFileInfo)}}),$e=(s,e)=>s instanceof e?G.True:G.False,Ke=(s,e)=>{if(e===void 0)throw{type:"Argument",message:"missing the required second argument to isunit."};if(e=typeof e.value=="string"?e.value:e,typeof e!="string")throw{type:"Argument",message:"Second argument to isunit should be a unit or a string."};return s instanceof F&&s.unit.is(e)?G.True:G.False},sn={isruleset:function(s){return $e(s,Ee)},iscolor:function(s){return $e(s,j)},isnumber:function(s){return $e(s,F)},isstring:function(s){return $e(s,Y)},iskeyword:function(s){return $e(s,G)},isurl:function(s){return $e(s,le)},ispixel:function(s){return Ke(s,"px")},ispercentage:function(s){return Ke(s,"%")},isem:function(s){return Ke(s,"em")},isunit:Ke,unit:function(s,e){if(!(s instanceof F))throw{type:"Argument",message:`the first argument to unit must be a number${s instanceof ne?". Have you forgotten parenthesis?":""}`};return e?e instanceof G?e=e.value:e=e.toCSS():e="",new F(s.value,e)},"get-unit":function(s){return new q(s.unit)}},an=function(s){if(s=Array.prototype.slice.call(s),s.length===0)throw{type:"Argument",message:"one or more arguments required"};const t=[new he(s[0].value,this.index,this.currentFileInfo).eval(this.context)].map(r=>r.toCSS(this.context)).join(this.context.compress?",":", ");return new q(`style(${t})`)},on={style:function(...s){try{return an.call(this,s)}catch{}}},ln=s=>{const e={functionRegistry:J,functionCaller:hr};return J.addMultiple(Yi),J.add("default",Ce.eval.bind(Ce)),J.addMultiple(Qi),J.addMultiple(xt),J.addMultiple(Xi(s)),J.addMultiple(en),J.addMultiple(Pe),J.addMultiple(tn),J.addMultiple(rn),J.addMultiple(nn()),J.addMultiple(sn),J.addMultiple(on),e};function kr(s,e){e=e||{};let t,r=e.variables;const i=new U.Eval(e);typeof r=="object"&&!Array.isArray(r)&&(r=Object.keys(r).map(function(c){let d=r[c];return d instanceof x.Value||(d instanceof x.Expression||(d=new x.Expression([d])),d=new x.Value([d])),new x.Declaration(`@${c}`,d,!1,null,0)}),i.frames=[new x.Ruleset(null,r)]);const a=[new ke.JoinSelectorVisitor,new ke.MarkVisibleSelectorsVisitor(!0),new ke.ExtendVisitor,new ke.ToCSSVisitor({compress:!!e.compress})],n=[];let o,l;if(e.pluginManager){l=e.pluginManager.visitor();for(let c=0;c<2;c++)for(l.first();o=l.get();)o.isPreEvalVisitor?(c===0||n.indexOf(o)===-1)&&(n.push(o),o.run(s)):(c===0||a.indexOf(o)===-1)&&(o.isPreVisitor?a.unshift(o):a.push(o))}t=s.eval(i);for(let c=0;c<a.length;c++)a[c].run(t);if(e.pluginManager)for(l.first();o=l.get();)a.indexOf(o)===-1&&n.indexOf(o)===-1&&o.run(t);return t}class un{constructor(e){this.less=e,this.visitors=[],this.preProcessors=[],this.postProcessors=[],this.installedPlugins=[],this.fileManagers=[],this.iterator=-1,this.pluginCache={},this.Loader=new e.PluginLoader(e)}addPlugins(e){if(e)for(let t=0;t<e.length;t++)this.addPlugin(e[t])}addPlugin(e,t,r){this.installedPlugins.push(e),t&&(this.pluginCache[t]=e),e.install&&e.install(this.less,this,r||this.less.functions.functionRegistry)}get(e){return this.pluginCache[e]}addVisitor(e){this.visitors.push(e)}addPreProcessor(e,t){let r;for(r=0;r<this.preProcessors.length&&!(this.preProcessors[r].priority>=t);r++);this.preProcessors.splice(r,0,{preProcessor:e,priority:t})}addPostProcessor(e,t){let r;for(r=0;r<this.postProcessors.length&&!(this.postProcessors[r].priority>=t);r++);this.postProcessors.splice(r,0,{postProcessor:e,priority:t})}addFileManager(e){this.fileManagers.push(e)}getPreProcessors(){const e=[];for(let t=0;t<this.preProcessors.length;t++)e.push(this.preProcessors[t].preProcessor);return e}getPostProcessors(){const e=[];for(let t=0;t<this.postProcessors.length;t++)e.push(this.postProcessors[t].postProcessor);return e}getVisitors(){return this.visitors}visitor(){const e=this;return{first:function(){return e.iterator=-1,e.visitors[e.iterator]},get:function(){return e.iterator+=1,e.visitors[e.iterator]}}}getFileManagers(){return this.fileManagers}}let kt;const Cr=function(s,e){return(e||!kt)&&(kt=new un(s)),kt};function cn(s){class e{constructor(r){this._css=[],this._rootNode=r.rootNode,this._contentsMap=r.contentsMap,this._contentsIgnoredCharsMap=r.contentsIgnoredCharsMap,r.sourceMapFilename&&(this._sourceMapFilename=r.sourceMapFilename.replace(/\\/g,"/")),this._outputFilename=r.outputFilename?r.outputFilename.replace(/\\/g,"/"):r.outputFilename,this.sourceMapURL=r.sourceMapURL,r.sourceMapBasepath&&(this._sourceMapBasepath=r.sourceMapBasepath.replace(/\\/g,"/")),r.sourceMapRootpath?(this._sourceMapRootpath=r.sourceMapRootpath.replace(/\\/g,"/"),this._sourceMapRootpath.charAt(this._sourceMapRootpath.length-1)!=="/"&&(this._sourceMapRootpath+="/")):this._sourceMapRootpath="",this._outputSourceFiles=r.outputSourceFiles,this._sourceMapGeneratorConstructor=s.getSourceMapGenerator(),this._lineNumber=0,this._column=0}removeBasepath(r){return this._sourceMapBasepath&&r.indexOf(this._sourceMapBasepath)===0&&(r=r.substring(this._sourceMapBasepath.length),(r.charAt(0)==="\\"||r.charAt(0)==="/")&&(r=r.substring(1))),r}normalizeFilename(r){return r=r.replace(/\\/g,"/"),r=this.removeBasepath(r),(this._sourceMapRootpath||"")+r}add(r,i,a,n){if(!r)return;let o,l,c,d,p;if(i&&i.filename){let g=this._contentsMap[i.filename];if(this._contentsIgnoredCharsMap[i.filename]&&(a-=this._contentsIgnoredCharsMap[i.filename],a<0&&(a=0),g=g.slice(this._contentsIgnoredCharsMap[i.filename])),g===void 0){this._css.push(r);return}g=g.substring(0,a),l=g.split(`
`),d=l[l.length-1]}if(o=r.split(`
`),c=o[o.length-1],i&&i.filename)if(!n)this._sourceMapGenerator.addMapping({generated:{line:this._lineNumber+1,column:this._column},original:{line:l.length,column:d.length},source:this.normalizeFilename(i.filename)});else for(p=0;p<o.length;p++)this._sourceMapGenerator.addMapping({generated:{line:this._lineNumber+p+1,column:p===0?this._column:0},original:{line:l.length+p,column:p===0?d.length:0},source:this.normalizeFilename(i.filename)});o.length===1?this._column+=c.length:(this._lineNumber+=o.length-1,this._column=c.length),this._css.push(r)}isEmpty(){return this._css.length===0}toCSS(r){if(this._sourceMapGenerator=new this._sourceMapGeneratorConstructor({file:this._outputFilename,sourceRoot:null}),this._outputSourceFiles){for(const i in this._contentsMap)if(this._contentsMap.hasOwnProperty(i)){let a=this._contentsMap[i];this._contentsIgnoredCharsMap[i]&&(a=a.slice(this._contentsIgnoredCharsMap[i])),this._sourceMapGenerator.setSourceContent(this.normalizeFilename(i),a)}}if(this._rootNode.genCSS(r,this),this._css.length>0){let i;const a=JSON.stringify(this._sourceMapGenerator.toJSON());this.sourceMapURL?i=this.sourceMapURL:this._sourceMapFilename&&(i=this._sourceMapFilename),this.sourceMapURL=i,this.sourceMap=a}return this._css.join("")}}return e}function hn(s,e){class t{constructor(i){this.options=i}toCSS(i,a,n){const o=new s({contentsIgnoredCharsMap:n.contentsIgnoredChars,rootNode:i,contentsMap:n.contents,sourceMapFilename:this.options.sourceMapFilename,sourceMapURL:this.options.sourceMapURL,outputFilename:this.options.sourceMapOutputFilename,sourceMapBasepath:this.options.sourceMapBasepath,sourceMapRootpath:this.options.sourceMapRootpath,outputSourceFiles:this.options.outputSourceFiles,sourceMapGenerator:this.options.sourceMapGenerator,sourceMapFileInline:this.options.sourceMapFileInline,disableSourcemapAnnotation:this.options.disableSourcemapAnnotation}),l=o.toCSS(a);return this.sourceMap=o.sourceMap,this.sourceMapURL=o.sourceMapURL,this.options.sourceMapInputFilename&&(this.sourceMapInputFilename=o.normalizeFilename(this.options.sourceMapInputFilename)),this.options.sourceMapBasepath!==void 0&&this.sourceMapURL!==void 0&&(this.sourceMapURL=o.removeBasepath(this.sourceMapURL)),l+this.getCSSAppendage()}getCSSAppendage(){let i=this.sourceMapURL;if(this.options.sourceMapFileInline){if(this.sourceMap===void 0)return"";i=`data:application/json;base64,${e.encodeBase64(this.sourceMap)}`}return this.options.disableSourcemapAnnotation?"":i?`/*# sourceMappingURL=${i} */`:""}getExternalSourceMap(){return this.sourceMap}setExternalSourceMap(i){this.sourceMap=i}isInline(){return this.options.sourceMapFileInline}getSourceMapURL(){return this.sourceMapURL}getOutputFilename(){return this.options.sourceMapOutputFilename}getInputFilename(){return this.sourceMapInputFilename}}return t}function dn(s){class e{constructor(r,i){this.root=r,this.imports=i}toCSS(r){let i;const a={};let n;try{i=kr(this.root,r)}catch(o){throw new B(o,this.imports)}try{const o=!!r.compress;o&&ue.warn("The compress option has been deprecated. We recommend you use a dedicated css minifier, for instance see less-plugin-clean-css.");const l={compress:o,dumpLineNumbers:r.dumpLineNumbers,strictUnits:!!r.strictUnits,numPrecision:8};if(r.sourceMap){r.sourceMap===!0&&(r.sourceMap={});const c=r.sourceMap;if(!c.sourceMapInputFilename&&r.filename&&(c.sourceMapInputFilename=r.filename),c.sourceMapBasepath===void 0&&r.filename){const d=Math.max(r.filename.lastIndexOf("/"),r.filename.lastIndexOf("\\"));d>=0?c.sourceMapBasepath=r.filename.substring(0,d):c.sourceMapBasepath="."}if(c.sourceMapFullFilename&&!c.sourceMapFileInline){if(!c.sourceMapFilename&&!c.sourceMapURL){const d=c.sourceMapFullFilename.split(/[/\\]/).pop();c.sourceMapFilename=d}}else if(!c.sourceMapFilename&&!c.sourceMapURL){if(c.sourceMapOutputFilename)c.sourceMapFilename=c.sourceMapOutputFilename+".map";else if(r.filename){const d=r.filename.split(/[/\\]/).pop().replace(/\.[^/.]+$/,"");c.sourceMapFilename=d+".css.map"}}if(!c.sourceMapOutputFilename)if(r.filename){const d=r.filename.split(/[/\\]/).pop().replace(/\.[^/.]+$/,"");c.sourceMapOutputFilename=d+".css"}else c.sourceMapOutputFilename="output.css";n=new s(c),a.css=n.toCSS(i,l,this.imports)}else a.css=i.toCSS(l)}catch(o){throw new B(o,this.imports)}if(r.pluginManager){const o=r.pluginManager.getPostProcessors();for(let l=0;l<o.length;l++)a.css=o[l].process(a.css,{sourceMap:n,options:r,imports:this.imports})}r.sourceMap&&(a.map=n.getExternalSourceMap()),a.imports=[];for(const o in this.imports.files)Object.prototype.hasOwnProperty.call(this.imports.files,o)&&o!==this.imports.rootFilename&&a.imports.push(o);return a}}return e}function fn(s){class e{constructor(r,i,a){this.less=r,this.rootFilename=a.filename,this.paths=i.paths||[],this.contents={},this.contentsIgnoredChars={},this.mime=i.mime,this.error=null,this.context=i,this.queue=[],this.files={}}push(r,i,a,n,o){const l=this,c=this.context.pluginManager.Loader;this.queue.push(r);const d=function(y,C,_){l.queue.splice(l.queue.indexOf(r),1);const $=_===l.rootFilename;n.optional&&y?(o(null,{rules:[]},!1,null),ue.info(`The file ${_} was skipped because it was not found and the import was marked optional.`)):(!l.files[_]&&!n.inline&&(l.files[_]={root:C,options:n}),y&&!l.error&&(l.error=y),o(y,C,$,_))},p={rewriteUrls:this.context.rewriteUrls,entryPath:a.entryPath,rootpath:a.rootpath,rootFilename:a.rootFilename},g=s.getFileManager(r,a.currentDirectory,this.context,s);if(!g){d({message:`Could not find a file-manager for ${r}`});return}const k=function(y){let C;const _=y.filename,$=y.contents.replace(/^\uFEFF/,"");p.currentDirectory=g.getPath(_),p.rewriteUrls&&(p.rootpath=g.join(l.context.rootpath||"",g.pathDiff(p.currentDirectory,p.entryPath)),!g.isPathAbsolute(p.rootpath)&&g.alwaysMakePathsAbsolute()&&(p.rootpath=g.join(p.entryPath,p.rootpath))),p.filename=_;const u=new U.Parse(l.context);u.processImports=!1,l.contents[_]=$,(a.reference||n.reference)&&(p.reference=!0),n.isPlugin?(C=c.evalPlugin($,u,l,n.pluginArgs,p),C instanceof B?d(C,null,_):d(null,C,_)):n.inline?d(null,$,_):l.files[_]&&!l.files[_].options.multiple&&!n.multiple?d(null,l.files[_].root,_):new be(u,l,p).parse($,function(h,f){d(h,f,_)})};let v,w;const I=ot(this.context);i&&(I.ext=n.isPlugin?".js":".less"),n.isPlugin?(I.mime="application/javascript",I.syncImport?v=c.loadPluginSync(r,a.currentDirectory,I,s,g):w=c.loadPlugin(r,a.currentDirectory,I,s,g)):I.syncImport?v=g.loadFileSync(r,a.currentDirectory,I,s):w=g.loadFile(r,a.currentDirectory,I,s,(y,C)=>{y?d(y):k(C)}),v?v.filename?k(v):d(v):w&&w.then(k,d)}}return e}function pn(s,e,t){const r=function(i,a,n){if(typeof a=="function"?(n=a,a=Oe(this.options,{})):a=Oe(this.options,a||{}),n){let o,l;const c=new Cr(this,!a.reUsePluginManager);if(a.pluginManager=c,o=new U.Parse(a),a.rootFileInfo)l=a.rootFileInfo;else{const p=a.filename||"input",g=p.replace(/[^/\\]*$/,"");l={filename:p,rewriteUrls:o.rewriteUrls,rootpath:o.rootpath||"",currentDirectory:g,entryPath:g,rootFilename:p},l.rootpath&&l.rootpath.slice(-1)!=="/"&&(l.rootpath+="/")}const d=new t(this,o,l);this.importManager=d,a.plugins&&a.plugins.forEach(function(p){let g,k;if(p.fileContent){if(k=p.fileContent.replace(/^\uFEFF/,""),g=c.Loader.evalPlugin(k,o,d,p.options,p.filename),g instanceof B)return n(g)}else c.addPlugin(p)}),new be(o,d,l).parse(i,function(p,g){if(p)return n(p);n(null,g,d,a)},a)}else{const o=this;return new Promise(function(l,c){r.call(o,i,a,function(d,p){d?c(d):l(p)})})}};return r}function mn(s,e){const t=function(r,i,a){if(typeof i=="function"?(a=i,i=Oe(this.options,{})):i=Oe(this.options,i||{}),a)this.parse(r,i,function(n,o,l,c){if(n)return a(n);let d;try{d=new e(o,l).toCSS(c)}catch(p){return a(p)}a(null,d)});else{const n=this;return new Promise(function(o,l){t.call(n,r,i,function(c,d){c?l(c):o(d)})})}};return t}function gn(s){return s&&s.__esModule&&Object.prototype.hasOwnProperty.call(s,"default")?s.default:s}var Ct,Er;function bn(){if(Er)return Ct;Er=1;function s(e){var t=e.match(/^v(\d{1,2})\.(\d{1,2})\.(\d{1,2})(?:-([0-9A-Za-z-.]+))?(?:\+([0-9A-Za-z-.]+))?$/);if(!t)throw new Error("Unable to parse: "+e);var r={major:parseInt(t[1],10),minor:parseInt(t[2],10),patch:parseInt(t[3],10),pre:t[4]||"",build:t[5]||""};return r}return Ct=s,Ct}var wn=bn();const vn=gn(wn);function yn(s,e,t="0.0.0"){let r,i,a,n;s=new Ht(s,e),r=cn(s),i=hn(r,s),a=dn(i),n=fn(s);const o=mn(s,a),l=pn(s,a,n),c=vn(`v${t}`),d={version:[c.major,c.minor,c.patch],data:ci,tree:x,Environment:Ht,AbstractFileManager:Hi,AbstractPluginLoader:Ki,environment:s,visitors:ke,Parser:be,functions:ln(s),contexts:U,SourceMapOutput:r,SourceMapBuilder:i,ParseTree:a,ImportManager:n,render:o,parse:l,LessError:B,transformTree:kr,utils:mi,PluginManager:Cr,logger:ue},p=function(v){return function(...w){return new v(...w)}};let g;const k=Object.create(d);for(const v in d.tree)if(g=d.tree[v],typeof g=="function")k[v.toLowerCase()]=p(g);else{k[v]=Object.create(null);for(const w in g)k[v][w.toLowerCase()]=p(g[w])}return d.parse=d.parse.bind(k),d.render=d.render.bind(k),k}function xn(s){try{const e=new TextEncoder().encode(s);let t="";for(const r of e)t+=String.fromCharCode(r);return btoa(t)}catch{return""}}const ve=yn({encodeBase64:xn,mimeLookup:()=>"text/css",charsetLookup:()=>"utf-8"});class Ar extends ve.AbstractFileManager{supports(){return!0}supportsSync(){return!1}async loadFile(e){throw new Error(`离线模式不支持外部 @import: ${e}`)}}class Sn extends ve.AbstractPluginLoader{async loadPlugin(e){throw new Error(`离线模式不支持 @plugin: ${e}`)}}ve.options={},ve.FileManager=Ar,ve.PluginLoader=Sn,ve.environment.addFileManager(new Ar);async function Et(s){const e=s.trim();if(!e)return{ok:!0,css:""};try{return{ok:!0,css:(await ve.render(e,{javascriptEnabled:!1,compress:!1,filename:"reweb-custom.less"})).css??""}}catch(t){const r=t;return{ok:!1,error:r?.message||"Less 编译失败",line:typeof r?.line=="number"?r.line:void 0}}}const _r="reweb-theme-style",Je="reweb-bg-image-style",Ye="reweb-custom-global-css",Ze="reweb-custom-engine-css",kn={google:"#searchform, #searchform .sfbg, #tsf .RNNXgb, #tsf .gLFyf, #hdtb",bing:"#b_header, #b_header .b_scopebar, #sb_form .b_searchboxForm, #sb_form_q",baidu:"#head, #head .s_form, #s_tab, #head .s_ipt_wr, #head #kw, #chat-input-main, #chat-input-main .chat-input-wrapper, #chat-textarea",sogou:"#sogou_wrap_id .header, .header-box, #querybox_up, #querybox_up .qborder, #querybox_up .qborder2, #upquery",so:"#g-hd-nav, #tabs-wrap, #ai-input-main, #ai-input-wrapper, #ai-input-wrapper .ai-input-container, #ai-textarea",duckduckgo:".header-wrap, #header, #react-duckbar, #search_form, #search_form div:has(#search_form_input), #search_form_input, .header__form, .search__input"};function Cn(s){const e=s.trim();if(!e)return!1;if(e.startsWith("data:image/"))return!0;try{const t=new URL(e);return t.protocol==="https:"||t.protocol==="http:"}catch{return!1}}function En(s){return s.replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/[\r\n]/g,"")}class An{lastGlobalLessSource=null;lastEngineLessKey=null;lastBgImageUrl=null;lessRunId=0;applyTheme(e,t,r){const i=document.documentElement;if(!i)return;const a=r.darkMode,n=!a&&t.eyeCareMode;a?i.setAttribute("data-reweb-theme","dark"):n?i.setAttribute("data-reweb-theme","eyecare"):i.removeAttribute("data-reweb-theme"),i.style.removeProperty("--reweb-card-opacity"),i.style.removeProperty("--reweb-bg-filter"),i.style.removeProperty("--reweb-bg-transform");const o=[];if(a?o.push(`
        :root {
          color-scheme: dark;
          --reweb-page-bg: #121316;
          --reweb-card-bg: #1b1d22;
          --reweb-card-border: #2c313b;
          --reweb-card-shadow: 0 2px 8px rgba(0, 0, 0, 0.36);
          --reweb-card-hover-border: #3d4452;
          --reweb-card-hover-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
          --reweb-ai-bg: linear-gradient(135deg, #1b2232 0%, #1a1f29 100%);
          --reweb-ai-border: #33476b;
          --reweb-text-primary: #e5e7eb;
          --reweb-text-muted: #9ca3af;
          --reweb-link-color: #8ab4f8;
          --reweb-link-visited: #c58af9;
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper {
          background-color: var(--reweb-page-bg) !important;
          color: var(--reweb-text-primary) !important;
        }
        #head, .s_form, #s_tab, #hdtb, #b_header, .header-wrap {
          background-color: #17191e !important;
          color: var(--reweb-text-primary) !important;
          border-color: var(--reweb-card-border) !important;
        }
        input[type="text"], input[type="search"], textarea, .s_ipt, #sb_form_q, #kw {
          background-color: #23262e !important;
          color: var(--reweb-text-primary) !important;
          border-color: #373c48 !important;
        }
        [data-reweb-card="1"],
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          background: var(--reweb-card-bg) !important;
          color: var(--reweb-text-primary) !important;
          border-color: var(--reweb-card-border) !important;
        }
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          background: var(--reweb-ai-bg) !important;
          border-color: var(--reweb-ai-border) !important;
        }
        [data-reweb-card="1"] :where(p, div, span, li, h1, h2, h3, h4, h5, h6, dt, dd, em, strong, b, i, small, cite):not(.reweb-ai-badge):not(.reweb-result-num),
        [data-reweb-role="ai"] :where(p, div, span, li, h1, h2, h3, h4, h5, h6, dt, dd, em, strong, b, i, small, cite):not(.reweb-ai-badge):not(.reweb-result-num),
        [data-reweb-ai-banner="1"] :where(p, div, span, li, h1, h2, h3, h4, h5, h6, dt, dd, em, strong, b, i, small, cite):not(.reweb-ai-badge):not(.reweb-result-num) {
          color: var(--reweb-text-primary) !important;
        }
        [data-reweb-card="1"] a,
        [data-reweb-role="ai"] a,
        [data-reweb-ai-banner="1"] a {
          color: var(--reweb-link-color) !important;
        }
        [data-reweb-card="1"] a:visited {
          color: var(--reweb-link-visited) !important;
        }
        .reweb-ai-badge {
          color: #93c5fd !important;
          background: rgba(59, 130, 246, 0.18) !important;
          border-color: rgba(96, 165, 250, 0.35) !important;
        }
        .reweb-result-num {
          background: rgba(59, 130, 246, 0.2) !important;
          color: #bfdbfe !important;
        }
      `):n?o.push(`
        :root {
          color-scheme: light;
          --reweb-page-bg: ${it};
          --reweb-card-bg: #fbf8ee;
          --reweb-card-border: #e2dac4;
          --reweb-card-shadow: 0 1px 4px rgba(85, 72, 42, 0.08);
          --reweb-card-hover-border: #cbbd99;
          --reweb-card-hover-shadow: 0 4px 14px rgba(85, 72, 42, 0.12);
          --reweb-ai-bg: #ffffff;
          --reweb-ai-border: #d5c7a3;
          --reweb-text-primary: #2d2922;
          --reweb-text-muted: #665d4f;
          --reweb-link-color: #1a56db;
          --reweb-link-visited: #6b21a8;
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper {
          background-color: var(--reweb-page-bg) !important;
          color: var(--reweb-text-primary) !important;
        }
      `):(o.push(`
        :root {
          --reweb-page-bg: ${r.pageBackgroundColor};
          --reweb-card-bg: #ffffff;
          --reweb-card-border: #e5e7eb;
          --reweb-card-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
          --reweb-card-hover-border: #cbd5e1;
          --reweb-card-hover-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
          --reweb-ai-bg: #ffffff;
          --reweb-ai-border: #bfdbfe;
          --reweb-text-primary: #1f2937;
          --reweb-text-muted: #6b7280;
          --reweb-link-color: #1a56db;
          --reweb-link-visited: #6d28d9;
        }
      `),t.layoutEnabled&&t.layoutMode!=="original"&&o.push(`
          html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper {
            background-color: var(--reweb-page-bg) !important;
          }
        `)),(n||!a&&r.pageBackgroundColor.toLowerCase()===it&&t.layoutEnabled&&t.layoutMode!=="original")&&(o.push(`
        :root {
          --reweb-card-bg: var(--reweb-page-bg);
          --reweb-ai-bg: var(--reweb-page-bg);
        }
        ${kn[e.id]} {
          background-color: var(--reweb-page-bg) !important;
        }
      `),e.id==="baidu"?o.push(`
          #chat-input-main .chat-input-wrapper {
            background: var(--reweb-page-bg) padding-box !important;
          }
        `):e.id==="google"&&o.push(`
          :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .iIXkZe {
            background: linear-gradient(transparent, var(--reweb-page-bg) 75%) !important;
          }
          :is([data-reweb-role="ai"], [data-reweb-ai-banner]) .RDmXvc {
            background-color: var(--reweb-page-bg) !important;
          }
        `)),r.removeUnderline&&o.push(`
        #rso a, #b_results a, #content_left a, .results a, ul.result a, #links a,
        [data-reweb-card="1"] a, [data-reweb-card="1"] a * {
          text-decoration: none !important;
        }
      `),zt[e.id].removePrediction.supported&&t.removePrediction){const c=e.getPredictionSelectors();c.length>0&&o.push(`
          ${c.join(`,
`)} {
            display: none !important;
          }
        `)}if(t.backgroundEnabled&&Cn(t.backgroundUrl)){const c=t.backgroundUrl.trim(),d=Math.max(0,Math.min(24,t.backgroundBlur)),p=Math.max(.3,Math.min(1,t.backgroundOpacity));if(this.lastBgImageUrl!==c||!document.getElementById(Je)){const g=En(c);fe(Je,`
            body::before {
              content: '' !important;
              position: fixed !important;
              inset: 0 !important;
              z-index: -1 !important;
              background-image: url("${g}") !important;
              background-size: cover !important;
              background-position: center !important;
              background-repeat: no-repeat !important;
              filter: var(--reweb-bg-filter, none) !important;
              transform: var(--reweb-bg-transform, none) !important;
              pointer-events: none !important;
            }
          `),this.lastBgImageUrl=c}o.push(`
        :root {
          --reweb-bg-filter: ${d>0?`blur(${d}px)`:"none"};
          --reweb-bg-transform: ${d>0?"scale(1.03)":"none"};
          --reweb-card-opacity: ${p};
        }
        html, body, #wrapper_wrapper, #container, #rcnt, #b_content, #main, #wrapper, .site-wrapper, #cnt, #warper {
          background-color: transparent !important;
        }
        [data-reweb-card="1"],
        [data-reweb-role="ai"],
        [data-reweb-ai-banner="1"] {
          opacity: var(--reweb-card-opacity, ${p}) !important;
          backdrop-filter: blur(8px) !important;
        }
      `)}else ee(Je),this.lastBgImageUrl=null;fe(_r,o.join(`
`))}previewBackgroundMetrics(e,t){const r=document.documentElement;if(!r)return;const i=Math.max(.3,Math.min(1,e)),a=Math.max(0,Math.min(24,t));r.style.setProperty("--reweb-card-opacity",String(i)),r.style.setProperty("--reweb-bg-filter",a>0?`blur(${a}px)`:"none"),r.style.setProperty("--reweb-bg-transform",a>0?"scale(1.03)":"none")}async applyCustomLess(e,t,r){const i=typeof e=="string"?e:"baidu",a=typeof e=="string"?t:e,n=typeof e=="string"?r:t,o=++this.lessRunId,l={},c=async()=>{if(!n.customLessEnabled||!n.customLessCode.trim()){ee(Ye),this.lastGlobalLessSource=null;return}const p=!!document.getElementById(Ye);if(this.lastGlobalLessSource===n.customLessCode&&p)return;const g=await Et(n.customLessCode);o===this.lessRunId&&(g.ok?(fe(Ye,g.css),this.lastGlobalLessSource=n.customLessCode):(l.globalError=g.line?`第 ${g.line} 行: ${g.error}`:g.error,te.warn("LessCompiler","Global Less compile error:",l.globalError)))},d=async()=>{if(!a.customLessEnabled||!a.customLessCode.trim()){ee(Ze),this.lastEngineLessKey=null;return}const p=`${i}:${a.customLessCode}`,g=!!document.getElementById(Ze);if(this.lastEngineLessKey===p&&g)return;const k=await Et(a.customLessCode);o===this.lessRunId&&(k.ok?(fe(Ze,k.css),this.lastEngineLessKey=p):(l.engineError=k.line?`第 ${k.line} 行: ${k.error}`:k.error,te.warn("LessCompiler","Engine Less compile error:",l.engineError)))};return await Promise.all([c(),d()]),l}teardown(){this.lessRunId++,this.lastGlobalLessSource=null,this.lastEngineLessKey=null,this.lastBgImageUrl=null,ee(_r),ee(Je),ee(Ye),ee(Ze);const e=document.documentElement;e&&(e.removeAttribute("data-reweb-theme"),e.style.removeProperty("--reweb-card-opacity"),e.style.removeProperty("--reweb-bg-filter"),e.style.removeProperty("--reweb-bg-transform"))}}const Ne="reweb_search_layout_config_v1",_n=["original","single","single-center","double-center","triple","quad"];function Rr(){return typeof GM_getValue=="function"&&typeof GM_setValue=="function"}function Ir(s,e,t,r){return typeof s!="number"||Number.isNaN(s)?r:Math.min(t,Math.max(e,s))}function Rn(s,e){const t=pe(e);if(!s||typeof s!="object")return t;const r=s,i=typeof r.layoutMode=="string"&&_n.includes(r.layoutMode)?r.layoutMode:t.layoutMode;return{removePrediction:typeof r.removePrediction=="boolean"?r.removePrediction:t.removePrediction,liteStyle:typeof r.liteStyle=="boolean"?r.liteStyle:t.liteStyle,eyeCareMode:typeof r.eyeCareMode=="boolean"?r.eyeCareMode:t.eyeCareMode,layoutEnabled:typeof r.layoutEnabled=="boolean"?r.layoutEnabled:t.layoutEnabled,layoutMode:i,pinAiFullWidth:typeof r.pinAiFullWidth=="boolean"?r.pinAiFullWidth:t.pinAiFullWidth,backgroundEnabled:typeof r.backgroundEnabled=="boolean"?r.backgroundEnabled:t.backgroundEnabled,backgroundUrl:typeof r.backgroundUrl=="string"?r.backgroundUrl:t.backgroundUrl,backgroundOpacity:Ir(r.backgroundOpacity,.3,1,t.backgroundOpacity),backgroundBlur:Ir(r.backgroundBlur,0,24,t.backgroundBlur),customLessEnabled:typeof r.customLessEnabled=="boolean"?r.customLessEnabled:t.customLessEnabled,customLessCode:typeof r.customLessCode=="string"?r.customLessCode:t.customLessCode}}function In(s){const e=Wt();if(!s||typeof s!="object")return e;const t=s,r=Array.isArray(t.blockerRules)?t.blockerRules.filter(i=>typeof i=="string").map(i=>i.trim()).filter(Boolean):e.blockerRules;return{debugLog:typeof t.debugLog=="boolean"?t.debugLog:e.debugLog,resolveRedirects:typeof t.resolveRedirects=="boolean"?t.resolveRedirects:e.resolveRedirects,removeAds:typeof t.removeAds=="boolean"?t.removeAds:e.removeAds,autoPaging:typeof t.autoPaging=="boolean"?t.autoPaging:e.autoPaging,enableFavicon:typeof t.enableFavicon=="boolean"?t.enableFavicon:e.enableFavicon,showRightSidebar:typeof t.showRightSidebar=="boolean"?t.showRightSidebar:e.showRightSidebar,enableNumbering:typeof t.enableNumbering=="boolean"?t.enableNumbering:e.enableNumbering,removeUnderline:typeof t.removeUnderline=="boolean"?t.removeUnderline:e.removeUnderline,darkMode:typeof t.darkMode=="boolean"?t.darkMode:e.darkMode,pageBackgroundColor:typeof t.pageBackgroundColor=="string"&&/^#[0-9a-f]{6}$/i.test(t.pageBackgroundColor)?t.pageBackgroundColor.toLowerCase():e.pageBackgroundColor,blockerEnabled:typeof t.blockerEnabled=="boolean"?t.blockerEnabled:e.blockerEnabled,blockerRules:r,customLessEnabled:typeof t.customLessEnabled=="boolean"?t.customLessEnabled:e.customLessEnabled,customLessCode:typeof t.customLessCode=="string"?t.customLessCode:e.customLessCode}}function ye(s){const e=nt();if(!s||typeof s!="object")return e;const t=s,r=t.engines&&typeof t.engines=="object"?t.engines:{},i={};for(const a of Gt)i[a]=Rn(r[a],a);return{schemaVersion:Vt,global:In(t.global),engines:i}}class Pn{current;listeners=new Set;gmListenerId=null;constructor(){this.current=this.loadFromStorage(),this.bindExternalListener()}loadFromStorage(){try{if(Rr()){const t=GM_getValue(Ne,null);return ye(typeof t=="string"?JSON.parse(t):t)}const e=globalThis.localStorage?.getItem(Ne);if(e)return ye(JSON.parse(e))}catch{}return nt()}persist(e){try{const t=JSON.stringify(e);Rr()?GM_setValue(Ne,t):globalThis.localStorage?.setItem(Ne,t)}catch(t){te.error("ConfigStore","Failed to persist config:",t)}}bindExternalListener(){typeof GM_addValueChangeListener=="function"&&(this.gmListenerId=GM_addValueChangeListener(Ne,(e,t,r,i)=>{if(i)try{const a=typeof r=="string"?JSON.parse(r):r;this.current=ye(a),this.notify()}catch{}}))}notify(){const e=this.getSnapshot();for(const t of this.listeners)t(e)}getSnapshot(){return structuredClone(this.current)}getGlobal(){return structuredClone(this.current.global)}getEngine(e){return structuredClone(this.current.engines[e])}updateGlobal(e){const t=ye({...this.current,global:{...this.current.global,...e}});return this.current=t,this.persist(t),this.notify(),this.getSnapshot()}updateEngine(e,t){const r=ye({...this.current,engines:{...this.current.engines,[e]:{...this.current.engines[e],...t}}});return this.current=r,this.persist(r),this.notify(),this.getSnapshot()}reset(){const e=nt();return this.current=e,this.persist(e),this.notify(),this.getSnapshot()}exportJson(){return JSON.stringify(this.current,null,2)}importJson(e){const t=JSON.parse(e);if(!t||typeof t!="object"||Array.isArray(t))throw new Error("配置格式无效：根节点必须是 JSON 对象");const r=t;if(!r.global&&!r.engines)throw new Error("配置格式无效：缺少 global 或 engines 字段");const i=ye(r);return this.current=i,this.persist(i),this.notify(),this.getSnapshot()}subscribe(e){return this.listeners.add(e),()=>{this.listeners.delete(e)}}destroy(){this.listeners.clear(),this.gmListenerId!==null&&typeof GM_removeValueChangeListener=="function"&&(GM_removeValueChangeListener(this.gmListenerId),this.gmListenerId=null)}}function Pr(){return`
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      --rw-bg: #f3f5f8;
      --rw-surface: #ffffff;
      --rw-surface-alt: #f8fafc;
      --rw-border: #e6e9ef;
      --rw-text: #1f2937;
      --rw-muted: #6b7280;
      --rw-primary: #2563eb;
      --rw-switch-on: #18a058;
      --rw-switch-off: #d1d5db;
      --rw-help-bg: #1d4ed8;
      --rw-tip-bg: #eff6ff;
      --rw-tip-border: #bfdbfe;
      --rw-danger: #dc2626;
    }

    :host([data-theme="dark"]) {
      --rw-bg: #121419;
      --rw-surface: #1b1e25;
      --rw-surface-alt: #222630;
      --rw-border: #2e3440;
      --rw-text: #e5e7eb;
      --rw-muted: #9ca3af;
      --rw-primary: #60a5fa;
      --rw-switch-on: #16a34a;
      --rw-switch-off: #4b5563;
      --rw-help-bg: #3b82f6;
      --rw-tip-bg: #1e293b;
      --rw-tip-border: #334155;
      --rw-danger: #f87171;
      color-scheme: dark;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    button:focus-visible,
    input:focus-visible,
    textarea:focus-visible,
    select:focus-visible {
      outline: 2px solid var(--rw-primary);
      outline-offset: 2px;
    }

    /* Floating Trigger Button */
    .rw-trigger {
      position: fixed;
      right: 20px;
      bottom: 24px;
      z-index: 2147483000;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 40px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.14);
      opacity: 0.78;
      transition: opacity 160ms ease, transform 160ms ease, box-shadow 160ms ease;
    }
    .rw-trigger:hover,
    .rw-trigger:focus-visible {
      opacity: 1;
      transform: translateY(-1px);
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.2);
    }
    .rw-trigger svg {
      width: 17px;
      height: 17px;
      flex-shrink: 0;
    }

    /* Modal Dialog */
    dialog.rw-dialog {
      border: 1px solid var(--rw-border);
      border-radius: 14px;
      padding: 0;
      width: min(820px, calc(100vw - 32px));
      max-height: min(86vh, 840px);
      background: var(--rw-bg);
      color: var(--rw-text);
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
      margin: auto;
      overflow: hidden;
    }

    dialog.rw-dialog[open] {
      display: flex;
      flex-direction: column;
    }

    dialog.rw-dialog:modal {
      overscroll-behavior: contain;
    }

    dialog.rw-dialog::backdrop {
      overflow: hidden;
      overscroll-behavior: contain;
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
    }

    .rw-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 22px;
      background: var(--rw-surface);
      border-bottom: 1px solid var(--rw-border);
    }

    .rw-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .rw-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--rw-text);
    }

    .rw-subtitle {
      margin: 0;
      font-size: 12px;
      color: var(--rw-muted);
    }

    .rw-tabs {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .rw-tab-btn {
      position: relative;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface-alt);
      color: var(--rw-muted);
      border-radius: 8px;
      padding: 7px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 140ms ease;
    }

    .rw-tab-btn[aria-selected="true"] {
      background: var(--rw-primary);
      border-color: var(--rw-primary);
      color: #ffffff;
    }

    .rw-tab-btn[aria-selected="true"]::after {
      content: "";
      position: absolute;
      inset: auto 8px 2px;
      border-block-end: 2px solid currentColor;
    }

    .rw-close-btn {
      border: none;
      background: transparent;
      color: var(--rw-muted);
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 18px;
    }
    .rw-close-btn:hover {
      background: var(--rw-surface-alt);
      color: var(--rw-text);
    }

    .rw-body {
      padding: 18px 22px;
      overflow-y: auto;
      overscroll-behavior: contain;
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .rw-engine-switcher {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .rw-engine-pill {
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .rw-engine-pill.active {
      background: var(--rw-primary);
      border-color: var(--rw-primary);
      color: #ffffff;
    }

    .rw-section-heading {
      font-size: 15px;
      font-weight: 600;
      color: var(--rw-text);
      margin: 0 0 6px;
    }

    .rw-section-subtitle {
      font-size: 13px;
      color: var(--rw-muted);
      margin: 0 0 8px;
    }

    .rw-card {
      background: var(--rw-surface);
      border: 1px solid var(--rw-border);
      border-radius: 10px;
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .rw-group-label {
      font-size: 14px;
      font-weight: 600;
      color: var(--rw-text);
      margin: 0 0 4px;
    }

    .rw-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 32px;
      padding-left: 14px;
    }

    .rw-row.no-indent {
      padding-left: 0;
    }


    .rw-row-label-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .rw-row-label {
      font-size: 14px;
      color: var(--rw-text);
      cursor: pointer;
    }


    .rw-help-btn {
      width: 17px;
      height: 17px;
      border-radius: 50%;
      border: none;
      background: var(--rw-help-bg);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      flex-shrink: 0;
    }

    .rw-help-tip {
      margin: 2px 0 4px 14px;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--rw-tip-bg);
      border: 1px solid var(--rw-tip-border);
      font-size: 12px;
      line-height: 1.5;
      color: var(--rw-text);
    }

    .rw-divider {
      height: 1px;
      background: var(--rw-border);
      margin: 2px 0;
    }

    /* Pill Toggle Switch with 开启 / 关闭 labels (matches Figures 1 & 2) */
    .rw-switch {
      position: relative;
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      cursor: pointer;
    }

    .rw-switch input {
      position: absolute;
      opacity: 0;
      width: 1px;
      height: 1px;
      margin: 0;
    }

    .rw-switch-track {
      position: relative;
      width: 58px;
      height: 26px;
      border-radius: 999px;
      background: var(--rw-switch-off);
      transition: background-color 180ms ease;
      display: flex;
      align-items: center;
      padding: 0 7px;
      font-size: 11px;
      font-weight: 700;
      color: #ffffff;
      user-select: none;
    }

    .rw-switch input:checked + .rw-switch-track {
      background: var(--rw-switch-on);
      justify-content: flex-start;
    }

    .rw-switch input:not(:checked) + .rw-switch-track {
      justify-content: flex-end;
    }

    .rw-switch-track::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      transition: transform 180ms ease;
    }

    .rw-switch input:checked + .rw-switch-track::after {
      transform: translateX(32px);
    }

    .rw-switch input:focus-visible + .rw-switch-track {
      outline: 2px solid var(--rw-primary);
      outline-offset: 2px;
    }

    /* Radio group for Display Mode (Figure 1) */
    .rw-radio-group {
      display: flex;
      flex-wrap: wrap;
      gap: 14px 20px;
      padding-left: 14px;
      margin-top: 2px;
    }

    .rw-radio-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--rw-text);
      cursor: pointer;
    }

    .rw-radio-item input[type="radio"] {
      accent-color: var(--rw-primary);
      width: 15px;
      height: 15px;
      margin: 0;
      cursor: pointer;
    }

    .rw-radio-item input[type="radio"]:checked + span {
      color: var(--rw-primary);
      font-weight: 600;
    }

    /* Expandable Sub-panels (Background, Blocker, Less Editor) */
    .rw-subpanel {
      margin-left: 14px;
      padding: 12px 14px;
      background: var(--rw-surface-alt);
      border: 1px solid var(--rw-border);
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .rw-background-colors {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      border: 0;
      padding: 0;
      margin: 0;
    }
    .rw-background-colors legend { margin-bottom: 8px; font-weight: 600; }
    .rw-background-colors .rw-btn[aria-pressed="true"] {
      border-color: var(--rw-primary);
      color: var(--rw-primary);
    }
    .rw-background-colors input { width: 36px; height: 28px; cursor: pointer; }
    .rw-input-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .rw-input {
      flex: 1 1 240px;
      height: 34px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      font-size: 13px;
    }

    .rw-textarea {
      width: 100%;
      min-height: 112px;
      padding: 10px;
      border-radius: 8px;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      resize: vertical;
    }

    .rw-btn {
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      border-radius: 7px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .rw-btn:hover {
      border-color: var(--rw-primary);
      color: var(--rw-primary);
    }
    .rw-btn.primary {
      background: var(--rw-primary);
      border-color: var(--rw-primary);
      color: #ffffff;
    }
    .rw-btn.danger {
      color: var(--rw-danger);
      border-color: var(--rw-danger);
    }

    .rw-status-msg {
      font-size: 12px;
      color: var(--rw-muted);
    }
    .rw-status-msg.error {
      color: var(--rw-danger);
    }
    .rw-status-msg.success {
      color: var(--rw-switch-on);
    }

    .rw-slider-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--rw-text);
    }
    .rw-slider-wrap input[type="range"] {
      accent-color: var(--rw-primary);
      flex: 1;
    }

    .rw-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 22px;
      background: var(--rw-surface);
      border-top: 1px solid var(--rw-border);
    }

    .rw-footer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .rw-version-badge {
      font-size: 13px;
      font-weight: 600;
      color: var(--rw-muted);
    }
  `}class $n{host=null;button=null;mount(e,t){if(this.host?.isConnected){this.setTheme(t);return}this.host=document.createElement("div"),this.host.id="reweb-trigger-host",t&&this.host.setAttribute("data-theme","dark");const r=this.host.attachShadow({mode:"open"}),i=document.createElement("style");i.textContent=Pr(),r.appendChild(i);const a=document.createElement("button");a.type="button",a.className="rw-trigger",a.setAttribute("aria-label","打开 ReWeb 搜索排版设置");const n=Ot("0 0 24 24",["M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z","M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"]),o=document.createElement("span");o.textContent="排版设置",a.append(n,o),a.addEventListener("click",e),r.appendChild(a),this.button=a,(document.body??document.documentElement).appendChild(this.host)}setTheme(e){this.host&&(e?this.host.setAttribute("data-theme","dark"):this.host.removeAttribute("data-theme"))}unmount(){this.host?.remove(),this.host=null,this.button=null}getButton(){return this.button}}const Ln=[{value:"original",label:"原始模式"},{value:"single",label:"单列模式"},{value:"single-center",label:"单列居中"},{value:"double-center",label:"双列居中"},{value:"triple",label:"三列"},{value:"quad",label:"四列"}];class Mn{constructor(e,t){this.store=e,this.callbacks=t,this.editingEngineId=t.getActiveEngineId()}host=null;shadow=null;dialog=null;bodyEl=null;titleEl=null;tabEngineBtn=null;tabGlobalBtn=null;resetBtnEl=null;activeTab="engine";editingEngineId;openTips=new Set;confirmResetPending=!1;footerStatusEl=null;open(e){this.editingEngineId=this.callbacks.getActiveEngineId(),e&&(this.activeTab=e),this.ensureMounted(),this.syncThemeAttribute(),this.renderBody(),this.dialog&&!this.dialog.open&&(typeof this.dialog.showModal=="function"?this.dialog.showModal():this.dialog.setAttribute("open",""))}close(){this.clearResetConfirmation(),this.dialog?.open&&(typeof this.dialog.close=="function"?this.dialog.close():this.dialog.removeAttribute("open"))}clearResetConfirmation(){this.confirmResetPending&&(this.confirmResetPending=!1,this.resetBtnEl&&(this.resetBtnEl.textContent="恢复默认"),this.setFooterStatus("修改即自动保存并实时生效"))}syncThemeAttribute(){this.host&&(this.store.getGlobal().darkMode?this.host.setAttribute("data-theme","dark"):this.host.removeAttribute("data-theme"))}ensureMounted(){if(this.host?.isConnected&&this.dialog)return;this.host=document.createElement("div"),this.host.id="reweb-settings-host",this.shadow=this.host.attachShadow({mode:"open"});const e=document.createElement("style");e.textContent=Pr(),this.shadow.appendChild(e);const t=document.createElement("dialog");if(t.className="rw-dialog",t.setAttribute("closedby","any"),t.setAttribute("aria-labelledby","rw-modal-title"),!("closedBy"in HTMLDialogElement.prototype)){let k=!1;const v=w=>{const I=t.getBoundingClientRect();return w.clientX<I.left||w.clientX>I.right||w.clientY<I.top||w.clientY>I.bottom};t.addEventListener("pointerdown",w=>{k=v(w)}),t.addEventListener("pointerup",w=>{k&&v(w)&&this.close(),k=!1})}t.addEventListener("close",()=>{t.returnValue="",this.clearResetConfirmation()});const r=document.createElement("div");r.className="rw-header";const i=document.createElement("div");i.className="rw-title-wrap";const a=document.createElement("h1");a.className="rw-title",a.id="rw-modal-title",a.textContent="ReWeb 搜索排版设置";const n=document.createElement("p");n.className="rw-subtitle",n.textContent="支持多列卡片排版、AI 置顶通栏、隐藏右侧栏与离线 Less.js",i.append(a,n),this.titleEl=a;const o=document.createElement("div");o.className="rw-tabs",o.setAttribute("role","tablist"),o.setAttribute("aria-label","设置分类"),o.setAttribute("focusgroup","tablist nomemory");const l=document.createElement("button");l.type="button",l.id="rw-tab-engine",l.className="rw-tab-btn",l.setAttribute("role","tab"),l.textContent="引擎配置项",l.addEventListener("click",()=>{this.activeTab="engine",this.renderBody()});const c=document.createElement("button");c.type="button",c.id="rw-tab-global",c.className="rw-tab-btn",c.setAttribute("role","tab"),c.textContent="全局配置项",c.addEventListener("click",()=>{this.activeTab="global",this.renderBody()}),o.addEventListener("keydown",k=>{let v=null;if(k.key==="ArrowRight"||k.key==="ArrowLeft"?v=this.activeTab==="engine"?"global":"engine":k.key==="Home"?v="engine":k.key==="End"&&(v="global"),!v)return;k.preventDefault(),this.activeTab=v,this.renderBody(),(v==="engine"?l:c).focus()}),this.tabEngineBtn=l,this.tabGlobalBtn=c,o.append(l,c);const d=document.createElement("button");d.type="button",d.className="rw-close-btn",d.setAttribute("aria-label","关闭设置面板"),d.textContent="✕",d.addEventListener("click",()=>this.close()),r.append(i,o,d);const p=document.createElement("div");p.className="rw-body",p.setAttribute("role","tabpanel"),this.bodyEl=p;const g=this.buildFooter();t.append(r,p,g),this.shadow.appendChild(t),this.dialog=t,(document.body??document.documentElement).appendChild(this.host)}buildFooter(){const e=document.createElement("div");e.className="rw-footer";const t=document.createElement("span");t.className="rw-status-msg",t.textContent="修改即自动保存并实时生效",this.footerStatusEl=t;const r=document.createElement("div");r.className="rw-footer-actions";const i=document.createElement("button");i.type="button",i.className="rw-btn",i.textContent="导出配置",i.addEventListener("click",()=>{const c=this.store.exportJson(),d=new Blob([c],{type:"application/json"}),p=URL.createObjectURL(d),g=document.createElement("a");g.href=p,g.download="reweb-search-config.json",g.click(),URL.revokeObjectURL(p),this.setFooterStatus("已导出配置 JSON 文件","success")});const a=document.createElement("input");a.type="file",a.accept=".json,application/json",a.style.display="none",a.addEventListener("change",async()=>{const c=a.files?.[0];if(c)try{const d=await c.text();this.store.importJson(d),this.renderBody(),this.setFooterStatus("配置导入成功","success")}catch(d){this.setFooterStatus(d.message||"导入失败","error")}finally{a.value=""}});const n=document.createElement("button");n.type="button",n.className="rw-btn",n.textContent="导入配置",n.addEventListener("click",()=>a.click());const o=document.createElement("button");o.type="button",o.className="rw-btn danger",o.textContent="恢复默认",this.resetBtnEl=o,o.addEventListener("click",()=>{if(!this.confirmResetPending){this.confirmResetPending=!0,o.textContent="再次点击确认重置",this.setFooterStatus("请再次点击以确认恢复全部默认设置","error");return}this.confirmResetPending=!1,o.textContent="恢复默认",this.store.reset(),this.renderBody(),this.setFooterStatus("已恢复全部默认配置","success")});const l=document.createElement("button");return l.type="button",l.className="rw-btn primary",l.textContent="完成",l.addEventListener("click",()=>this.close()),r.append(i,a,n,o,l),e.append(t,r),e}setFooterStatus(e,t="normal"){this.footerStatusEl&&(this.footerStatusEl.textContent=e,this.footerStatusEl.className=`rw-status-msg ${t==="normal"?"":t}`.trim())}renderBody(){if(!this.bodyEl||!this.tabEngineBtn||!this.tabGlobalBtn)return;const e=this.activeTab==="engine";this.tabEngineBtn.setAttribute("aria-selected",String(e)),this.tabEngineBtn.tabIndex=e?0:-1,this.tabEngineBtn.toggleAttribute("focusgroupstart",e),this.tabGlobalBtn.setAttribute("aria-selected",String(!e)),this.tabGlobalBtn.tabIndex=e?-1:0,this.tabGlobalBtn.toggleAttribute("focusgroupstart",!e),this.bodyEl.setAttribute("aria-labelledby",e?"rw-tab-engine":"rw-tab-global"),this.bodyEl.replaceChildren(),e?(this.titleEl&&(this.titleEl.textContent=`${Me[this.editingEngineId]}配置项`),this.renderEngineTab(this.bodyEl)):(this.titleEl&&(this.titleEl.textContent="全局配置项（适用于所有搜索引擎）"),this.renderGlobalTab(this.bodyEl))}renderEngineTab(e){const t=this.editingEngineId,r=this.store.getEngine(t),i=zt[t],a=document.createElement("div");a.className="rw-engine-switcher";for(const c of Gt){const d=document.createElement("button");d.type="button",d.className=`rw-engine-pill ${c===t?"active":""}`.trim(),d.textContent=c===this.callbacks.getActiveEngineId()?`${Me[c]} (当前)`:Me[c],d.addEventListener("click",()=>{this.editingEngineId=c,this.renderBody()}),a.appendChild(d)}e.appendChild(a);const n=document.createElement("div");n.className="rw-card";const o=document.createElement("h2");o.className="rw-group-label",o.textContent="显示设置项：",n.appendChild(o),n.appendChild(this.createToggleRow({id:`eng-${t}-pred`,label:"移除搜索预测",checked:r.removePrediction,supported:i.removePrediction.supported,helpText:"隐藏搜索引擎输入框下拉热词推荐、大家还在搜与相关预测建议区域。",onChange:c=>this.store.updateEngine(t,{removePrediction:c})})),n.appendChild(this.createToggleRow({id:`eng-${t}-lite`,label:"百度 Lite 显示样式",checked:r.liteStyle,supported:i.liteStyle.supported,helpText:"精简百度页面顶部统计栏、反馈浮标与页脚冗余元素，保留核心搜索结果。",onChange:c=>this.store.updateEngine(t,{liteStyle:c})})),(i.removePrediction.supported||i.liteStyle.supported)&&n.appendChild(this.createDivider()),n.appendChild(this.createToggleRow({id:`eng-${t}-eyecare`,label:`${Me[t]}护眼模式`,checked:r.eyeCareMode,supported:i.eyeCareMode.supported,helpText:"启用温和低蓝光米黄纸质背景与护眼卡片配色（若开启全局暗黑模式则以暗黑模式优先）。",onChange:c=>this.store.updateEngine(t,{eyeCareMode:c})})),n.appendChild(this.createDivider()),n.appendChild(this.createToggleRow({id:`eng-${t}-layout-enabled`,label:"显示模式优化",checked:r.layoutEnabled,supported:i.layoutModes.supported,helpText:"将搜索引擎结果从左侧窄栏重排为图三样式的居中多列圆角卡片布局。",onChange:c=>{this.store.updateEngine(t,{layoutEnabled:c}),this.renderBody()}}));const l=document.createElement("div");l.className="rw-radio-group",l.setAttribute("role","radiogroup"),l.setAttribute("aria-label","显示模式选择");for(const c of Ln){const d=document.createElement("label");d.className="rw-radio-item";const p=document.createElement("input");p.type="radio",p.name=`layout-mode-${t}`,p.value=c.value,p.checked=r.layoutMode===c.value,p.disabled=!r.layoutEnabled,p.addEventListener("change",()=>{p.checked&&this.store.updateEngine(t,{layoutMode:c.value})});const g=document.createElement("span");g.textContent=c.label,d.append(p,g),l.appendChild(d)}n.appendChild(l),n.appendChild(this.createToggleRow({id:`eng-${t}-pin-ai`,label:"AI 回答独立置顶并占满所有列",checked:r.pinAiFullWidth,supported:i.pinAiFullWidth.supported,helpText:"自动识别当前引擎的 AI 概览 / 智能回答卡片并置于结果最顶端，多列模式下横跨全部列宽。",onChange:c=>this.store.updateEngine(t,{pinAiFullWidth:c})})),n.appendChild(this.createToggleRow({id:`eng-${t}-bg-enabled`,label:"背景图选项：",checked:r.backgroundEnabled,supported:i.backgroundImage.supported,noIndent:!0,onChange:c=>{this.store.updateEngine(t,{backgroundEnabled:c}),this.renderBody()}})),i.backgroundImage.supported&&r.backgroundEnabled&&n.appendChild(this.createBackgroundSubpanel(t,r.backgroundUrl,r.backgroundOpacity,r.backgroundBlur)),n.appendChild(this.createDivider()),n.appendChild(this.createToggleRow({id:`eng-${t}-less-enabled`,label:"自定义样式表-支持Less.js：",checked:r.customLessEnabled,supported:i.customLess.supported,noIndent:!0,helpText:"仅作用于当前搜索引擎，使用内置离线 Less 编译器实时生成样式。",onChange:c=>{this.store.updateEngine(t,{customLessEnabled:c}),this.renderBody()}})),i.customLess.supported&&r.customLessEnabled&&n.appendChild(this.createLessEditorSubpanel({id:`eng-less-code-${t}`,initialCode:r.customLessCode,placeholder:`// 编写仅针对 ${Me[t]} 的 Less / CSS 规则
@card-radius: 14px;
[data-reweb-card="1"] {
  border-radius: @card-radius !important;
}`,onApply:c=>{this.store.updateEngine(t,{customLessCode:c})}})),e.appendChild(n)}renderGlobalTab(e){const t=this.store.getGlobal(),r=document.createElement("div");r.className="rw-card";const i=document.createElement("fieldset");i.className="rw-background-colors";const a=document.createElement("legend");a.textContent="浅色页面背景";const n=document.createElement("input");n.type="color",n.id="rw-page-color",n.value=t.pageBackgroundColor;const o=document.createElement("label");o.htmlFor=n.id,o.textContent="自定义",i.append(a);const l=w=>{this.store.updateGlobal({pageBackgroundColor:w}),n.value=w;for(const I of i.querySelectorAll("button"))I.setAttribute("aria-pressed",String(I.value===w))};for(const[w,I]of[["纯白",jt],["护眼暖白",it]]){const y=document.createElement("button");y.type="button",y.className="rw-btn",y.textContent=w,y.value=I,y.setAttribute("aria-pressed",String(I===n.value)),y.addEventListener("click",()=>l(I)),i.append(y)}n.addEventListener("change",()=>l(n.value)),i.append(o,n),r.append(i,this.createDivider());const c=document.createElement("h2");c.className="rw-group-label",c.textContent="调试项：",r.appendChild(c);const d=document.createElement("div");d.className="rw-row";const p=document.createElement("span");p.className="rw-row-label",p.textContent="脚本版本号";const g=document.createElement("span");g.className="rw-version-badge";const k="1.0.0";g.textContent=`V ${k}`,d.append(p,g),r.appendChild(d),r.appendChild(this.createToggleRow({id:"global-debug-log",label:"开启调试日志输出",checked:t.debugLog,supported:!0,onChange:w=>this.store.updateGlobal({debugLog:w})}));const v=document.createElement("h2");v.className="rw-group-label",v.textContent="全局项：",r.appendChild(v),r.appendChild(this.createToggleRow({id:"global-redirect",label:"✈ 附加0.是否处理重定向问题-按需开启",checked:t.resolveRedirects,supported:!0,helpText:"自动解码 Google/Bing/DDG 跳转参数，并通过后台并发请求还原百度、搜狗等加密跳转链接为直达目标 URL。",onChange:w=>this.store.updateGlobal({resolveRedirects:w})})),r.appendChild(this.createToggleRow({id:"global-ads",label:"🚫 附加1-去广告功能",checked:t.removeAds,supported:!0,helpText:"识别并隐藏搜索结果流中的推广卡片与右侧广告位。",onChange:w=>this.store.updateGlobal({removeAds:w})})),r.appendChild(this.createToggleRow({id:"global-autopage",label:"滚动到底部自动翻页",checked:t.autoPaging,supported:!0,helpText:"页面滚动接近底部时自动安全解析并追加下一页搜索结果，并保持多列卡片连续排版。",onChange:w=>this.store.updateGlobal({autoPaging:w})})),r.appendChild(this.createToggleRow({id:"global-favicon",label:"🐶 附加3-启用Favicon",checked:t.enableFavicon,supported:!0,helpText:"为缺少原生站点图标的搜索结果自动补全网站 Favicon（加载失败时自动展示矢量地球兜底图标）。",onChange:w=>this.store.updateGlobal({enableFavicon:w})})),r.appendChild(this.createToggleRow({id:"global-sidebar",label:"📄 附加4-显示右侧栏",checked:t.showRightSidebar,supported:!0,helpText:"控制右侧知识图谱、相关搜索推荐栏的显示或隐藏；关闭可彻底消除右侧干扰与留白，让多列结果居中铺满。",onChange:w=>this.store.updateGlobal({showRightSidebar:w})})),r.appendChild(this.createToggleRow({id:"global-numbering",label:"🔞 附加5-编号功能-建议关闭",checked:t.enableNumbering,supported:!0,helpText:"在每条自然搜索结果标题前显示连续序号徽章 (1, 2, 3...)。",onChange:w=>this.store.updateGlobal({enableNumbering:w})})),r.appendChild(this.createToggleRow({id:"global-underline",label:"📉 附加6-移除文字下划线-建议开启",checked:t.removeUnderline,supported:!0,helpText:"移除搜索结果标题链接的默认或悬停下划线，使卡片阅读更清爽。",onChange:w=>this.store.updateGlobal({removeUnderline:w})})),r.appendChild(this.createToggleRow({id:"global-dark",label:"⬛ 附加7-暗黑主题色-【暗黑模式开启】",checked:t.darkMode,supported:!0,helpText:"为全部 6 个搜索引擎与设置面板开启高对比度深色护眼主题。",onChange:w=>{this.store.updateGlobal({darkMode:w}),this.syncThemeAttribute()}})),r.appendChild(this.createDivider()),r.appendChild(this.createToggleRow({id:"global-blocker",label:"拦截功能-按需开启",checked:t.blockerEnabled,supported:!0,noIndent:!0,helpText:"自定义域名/通配符/关键词/正则屏蔽规则，隐藏不想看到的内容农场或站点结果；开启后结果卡片右上角还会显示快捷屏蔽按钮。",onChange:w=>{this.store.updateGlobal({blockerEnabled:w}),this.renderBody()}})),t.blockerEnabled&&r.appendChild(this.createBlockerSubpanel(t.blockerRules)),r.appendChild(this.createDivider()),r.appendChild(this.createToggleRow({id:"global-less",label:"自定义样式表-支持Less.js：",checked:t.customLessEnabled,supported:!0,noIndent:!0,helpText:"作用于所有支持的搜索引擎，完全基于内置离线 Less 编译器。",onChange:w=>{this.store.updateGlobal({customLessEnabled:w}),this.renderBody()}})),t.customLessEnabled&&r.appendChild(this.createLessEditorSubpanel({id:"global-less-code",initialCode:t.customLessCode,placeholder:`// 全局 Less / CSS 规则，作用于所有支持的搜索引擎
@border-hover: #3b82f6;
[data-reweb-card="1"]:hover {
  border-color: @border-hover !important;
}`,onApply:w=>{this.store.updateGlobal({customLessCode:w})}})),e.appendChild(r)}createToggleRow(e){if(!e.supported)return document.createDocumentFragment();const t=document.createElement("div"),r=document.createElement("div");r.className=`rw-row ${e.noIndent?"no-indent":""}`.trim();const i=document.createElement("div");i.className="rw-row-label-wrap";const a=document.createElement("label");a.className="rw-row-label",a.setAttribute("for",e.id),a.textContent=e.label,i.appendChild(a);const n=e.helpText;let o=null;if(n){const p=document.createElement("button");p.type="button",p.className="rw-help-btn",p.textContent="?",p.setAttribute("aria-label",`${e.label} 帮助说明`),p.setAttribute("aria-expanded",String(this.openTips.has(e.id))),o=document.createElement("div"),o.className="rw-help-tip",o.textContent=n,o.hidden=!this.openTips.has(e.id),p.addEventListener("click",()=>{const g=!this.openTips.has(e.id);g?this.openTips.add(e.id):this.openTips.delete(e.id),p.setAttribute("aria-expanded",String(g)),o&&(o.hidden=!g)}),i.appendChild(p)}const l=document.createElement("label");l.className="rw-switch";const c=document.createElement("input");c.type="checkbox",c.id=e.id,c.checked=e.checked;const d=document.createElement("span");return d.className="rw-switch-track",d.setAttribute("aria-hidden","true"),d.textContent=e.checked?"开启":"关闭",c.addEventListener("change",()=>{d.textContent=c.checked?"开启":"关闭",e.onChange(c.checked)}),l.append(c,d),r.append(i,l),t.appendChild(r),o&&t.appendChild(o),t}createBackgroundSubpanel(e,t,r,i){const a=document.createElement("div");a.className="rw-subpanel";const n=document.createElement("label");n.className="rw-status-msg",n.setAttribute("for",`bg-url-${e}`),n.textContent="背景图链接 (支持 https:// 或本地上传图片)";const o=document.createElement("div");o.className="rw-input-row";const l=document.createElement("input");l.type="url",l.id=`bg-url-${e}`,l.className="rw-input",l.placeholder="https://example.com/wallpaper.jpg",l.value=t;const c=document.createElement("button");c.type="button",c.className="rw-btn primary",c.textContent="应用",c.addEventListener("click",()=>{this.store.updateEngine(e,{backgroundUrl:l.value.trim()}),this.setFooterStatus("背景图已更新","success")});const d=document.createElement("input");d.type="file",d.accept="image/*",d.style.display="none",d.addEventListener("change",()=>{const u=d.files?.[0];if(!u)return;if(u.size>3*1024*1024){this.setFooterStatus("图片超过 3MB，请压缩后再上传或使用外链 URL","error");return}const h=new FileReader;h.onload=()=>{typeof h.result=="string"&&(l.value=h.result,this.store.updateEngine(e,{backgroundUrl:h.result}),this.setFooterStatus("本地背景图已应用","success"))},h.readAsDataURL(u)});const p=document.createElement("button");p.type="button",p.className="rw-btn",p.textContent="选择本地图片",p.addEventListener("click",()=>d.click());const g=document.createElement("button");g.type="button",g.className="rw-btn",g.textContent="清除",g.addEventListener("click",()=>{l.value="",this.store.updateEngine(e,{backgroundUrl:""})}),o.append(l,c,d,p,g);let k=r,v=i;const w=document.createElement("label");w.className="rw-slider-wrap";const I=document.createElement("span");I.textContent=`卡片不透明度 (${Math.round(r*100)}%)`;const y=document.createElement("input");y.type="range",y.min="0.3",y.max="1",y.step="0.02",y.value=String(r),y.addEventListener("input",()=>{k=Number(y.value),I.textContent=`卡片不透明度 (${Math.round(k*100)}%)`,this.callbacks.onPreviewBackground?e===this.callbacks.getActiveEngineId()&&this.callbacks.onPreviewBackground(k,v):this.store.updateEngine(e,{backgroundOpacity:k})}),y.addEventListener("change",()=>{k=Number(y.value),this.store.updateEngine(e,{backgroundOpacity:k})}),w.append(I,y);const C=document.createElement("label");C.className="rw-slider-wrap";const _=document.createElement("span");_.textContent=`背景模糊 (${i}px)`;const $=document.createElement("input");return $.type="range",$.min="0",$.max="20",$.step="1",$.value=String(i),$.addEventListener("input",()=>{v=Number($.value),_.textContent=`背景模糊 (${v}px)`,this.callbacks.onPreviewBackground?e===this.callbacks.getActiveEngineId()&&this.callbacks.onPreviewBackground(k,v):this.store.updateEngine(e,{backgroundBlur:v})}),$.addEventListener("change",()=>{v=Number($.value),this.store.updateEngine(e,{backgroundBlur:v})}),C.append(_,$),a.append(n,o,w,C),a}createBlockerSubpanel(e){const t=document.createElement("div");t.className="rw-subpanel";const r=document.createElement("label");r.className="rw-status-msg",r.setAttribute("for","rw-blocker-rules"),r.textContent=`每行一条规则（支持域名如 csdn.net、通配符 *.example.com、关键词或 /正则/）· 当前页已拦截 ${this.callbacks.getBlockedCount()} 条`;const i=document.createElement("textarea");i.id="rw-blocker-rules",i.className="rw-textarea",i.placeholder=`csdn.net
*.contentfarm.org
/ads\\.example/`,i.value=e.join(`
`);const a=document.createElement("div");a.className="rw-input-row";const n=document.createElement("button");return n.type="button",n.className="rw-btn primary",n.textContent="保存屏蔽规则",n.addEventListener("click",()=>{const o=i.value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);this.store.updateGlobal({blockerRules:o}),this.setFooterStatus(`已保存 ${o.length} 条屏蔽规则`,"success"),this.renderBody()}),a.appendChild(n),t.append(r,i,a),t}createLessEditorSubpanel(e){const t=document.createElement("div");t.className="rw-subpanel";const r=document.createElement("label");r.className="rw-status-msg",r.setAttribute("for",e.id),r.textContent="Less / CSS 源码（完全离线编译，禁用 JS 求值）";const i=document.createElement("textarea");i.id=e.id,i.className="rw-textarea",i.placeholder=e.placeholder,i.value=e.initialCode;const a=document.createElement("span");a.className="rw-status-msg",a.textContent=e.initialCode.trim()?"就绪":"留空则不注入自定义样式";const n=document.createElement("div");n.className="rw-input-row";const o=document.createElement("button");return o.type="button",o.className="rw-btn primary",o.textContent="编译并应用",o.addEventListener("click",async()=>{const l=i.value,c=await Et(l);c.ok?(a.className="rw-status-msg success",a.textContent=l.trim()?`编译成功（输出 ${c.css.length} 字符 CSS）`:"已清空自定义样式",e.onApply(l)):(a.className="rw-status-msg error",a.textContent=c.line?`编译错误 (第 ${c.line} 行): ${c.error}`:`编译错误: ${c.error}`)}),n.append(o,a),t.append(r,i,n),t}createDivider(){const e=document.createElement("div");return e.className="rw-divider",e}}class Fn{store=new Pn;themeManager=new An;redirectResolver=new oi;autoPager=new Hr;trigger=new $n;panel;activeAdapter=null;lastHref="";blockedCount=0;observer=null;rafPending=!1;menuRegistered=!1;constructor(){this.panel=new Mn(this.store,{getActiveEngineId:()=>this.activeAdapter?.id??"baidu",getBlockedCount:()=>this.blockedCount,onPreviewBackground:(e,t)=>{this.themeManager.previewBackgroundMetrics(e,t)}}),this.store.subscribe(()=>{this.refreshAll()})}init(){this.lastHref=window.location.href,this.activeAdapter=Mt(this.lastHref),this.activeAdapter&&this.applyEarlyStyles();const e=()=>{this.syncForCurrentUrl(),this.installNavigationHooks(),this.registerMenuCommand()};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",e,{once:!0}):e()}applyEarlyStyles(){if(!this.activeAdapter)return;const e=this.store.getGlobal(),t=this.store.getEngine(this.activeAdapter.id);te.setEnabled(e.debugLog),Nt(this.activeAdapter,e.removeAds),this.themeManager.applyTheme(this.activeAdapter,t,e),Ut(this.activeAdapter,t,e),this.themeManager.applyCustomLess(this.activeAdapter.id,t,e)}teardownActiveEffects(){ee("reweb-adblocker-style"),ee("reweb-layout-style"),this.themeManager.teardown(),this.redirectResolver.disconnect(),this.autoPager.reset(),this.trigger.unmount(),this.panel.close(),this.blockedCount=0}syncForCurrentUrl(){const e=window.location.href,t=Mt(e);if(e!==this.lastHref&&(this.lastHref=e,this.autoPager.reset(),this.redirectResolver.disconnect()),this.activeAdapter=t,!this.activeAdapter){this.observer?.disconnect(),this.observer=null,this.teardownActiveEffects();return}this.trigger.mount(()=>this.panel.open(),this.store.getGlobal().darkMode),this.refreshAll(),this.startDomObserver()}refreshAll(){if(!this.activeAdapter)return;const e=this.store.getGlobal(),t=this.store.getEngine(this.activeAdapter.id);te.setEnabled(e.debugLog),this.trigger.setTheme(e.darkMode),this.panel.syncThemeAttribute(),Nt(this.activeAdapter,e.removeAds),this.themeManager.applyTheme(this.activeAdapter,t,e),Ut(this.activeAdapter,t,e),this.themeManager.applyCustomLess(this.activeAdapter.id,t,e);const{container:r,items:i,roles:a}=ii(document,this.activeAdapter,t);qr(this.activeAdapter,i,e.removeAds,a),this.redirectResolver.resolveBatch(this.activeAdapter,i,e.resolveRedirects,()=>this.scheduleRefresh()),this.blockedCount=ui(this.activeAdapter,i,e.blockerEnabled,e.blockerRules,a),Yr(this.activeAdapter,i,{enableFavicon:e.enableFavicon,enableNumbering:e.enableNumbering,blockerEnabled:e.blockerEnabled,roles:a,onBlockDomain:n=>{const o=this.store.getGlobal().blockerRules;o.includes(n)||this.store.updateGlobal({blockerRules:[...o,n]})}}),this.autoPager.sync(document,this.activeAdapter,r,e.autoPaging,()=>{this.scheduleRefresh()})}scheduleRefresh(){this.rafPending||(this.rafPending=!0,requestAnimationFrame(()=>{this.rafPending=!1,this.refreshAll()}))}startDomObserver(){this.observer&&this.observer.disconnect();const e=document.body??document.documentElement;this.observer=new MutationObserver(t=>{if(window.location.href!==this.lastHref){this.syncForCurrentUrl();return}t.some(i=>{const a=i.target;return!a||i.addedNodes.length===0||a.closest?.("#reweb-settings-host, #reweb-trigger-host")||a.tagName==="STYLE"?!1:Array.from(i.addedNodes).some(n=>!(!(n instanceof HTMLElement)||n.id==="reweb-settings-host"||n.id==="reweb-trigger-host"||n.tagName==="STYLE"&&n.id.startsWith("reweb-")||n.classList.contains("reweb-favicon")||n.classList.contains("reweb-result-num")||n.classList.contains("reweb-block-btn")||n.classList.contains("reweb-ai-badge")||n.classList.contains("reweb-autopager-sentinel")))})&&this.scheduleRefresh()}),this.observer.observe(e,{childList:!0,subtree:!0})}installNavigationHooks(){const e=()=>{window.location.href!==this.lastHref&&this.syncForCurrentUrl()},t=r=>{const i=history[r];history[r]=function(...a){const n=i.apply(this,a);return queueMicrotask(e),n}};t("pushState"),t("replaceState"),window.addEventListener("popstate",e),window.addEventListener("hashchange",e)}registerMenuCommand(){this.menuRegistered||typeof GM_registerMenuCommand!="function"||(this.menuRegistered=!0,GM_registerMenuCommand("⚙️ 打开 ReWeb 搜索排版设置",()=>{this.panel.open()}))}}new Fn().init()})();
