import { describe, expect, it, vi } from 'vitest';
import { BaiduAdapter } from '../src/engines/baidu';
import { BingAdapter } from '../src/engines/bing';
import { DuckDuckGoAdapter } from '../src/engines/duckduckgo';
import { GoogleAdapter } from '../src/engines/google';
import { detectEngineByUrl } from '../src/engines/registry';
import { SoAdapter } from '../src/engines/so';
import { SogouAdapter } from '../src/engines/sogou';
import { tagAdItems } from '../src/features/adBlocker';
import { applyLayoutCss, applyLayoutDom } from '../src/features/layoutEngine';
import { createDefaultEngineConfig, createDefaultGlobalConfig } from '../src/storage/defaults';

describe('Engine adapters & AI full-width pinning', () => {
  it.each([
    new BaiduAdapter(), new BingAdapter(), new DuckDuckGoAdapter(),
    new GoogleAdapter(), new SoAdapter(), new SogouAdapter(),
  ])('contains AI overlay paint without clipping ordinary results on $id', (adapter) => {
    document.body.innerHTML = '<div data-reweb-role="ai"></div><div data-reweb-ai-banner="1"></div><div data-reweb-role="organic"></div>';
    const cfg = createDefaultEngineConfig(adapter.id);
    applyLayoutCss(adapter, cfg, createDefaultGlobalConfig());
    const [answer, banner, organic] = Array.from(document.body.children);
    expect(getComputedStyle(answer).overflowX).toBe('clip');
    expect(getComputedStyle(banner).overflowX).toBe('clip');
    expect(getComputedStyle(organic).overflowX).not.toBe('clip');
    applyLayoutCss(adapter, { ...cfg, layoutMode: 'original' }, createDefaultGlobalConfig());
    expect(getComputedStyle(answer).overflowX).not.toBe('clip');
  });

  it.each([
    new BaiduAdapter(), new BingAdapter(), new DuckDuckGoAdapter(),
    new GoogleAdapter(), new SoAdapter(), new SogouAdapter(),
  ])('enables header alignment only in centered layouts for $id', (adapter) => {
    const cfg = createDefaultEngineConfig(adapter.id);
    const global = createDefaultGlobalConfig();
    const headerWidth = () => getComputedStyle(document.documentElement).getPropertyValue('--reweb-header-width');
    for (const layoutMode of ['single-center', 'double-center', 'triple', 'quad'] as const) {
      applyLayoutCss(adapter, { ...cfg, layoutMode }, global);
      expect(headerWidth()).toContain('min(');
    }
    for (const mode of [{ layoutMode: 'single' }, { layoutMode: 'original' }, { layoutEnabled: false }] as const) {
      applyLayoutCss(adapter, { ...cfg, ...mode }, global);
      expect(headerWidth()).toBe('');
    }
  });

  it('detects all 6 supported search engines accurately while ignoring homepages', () => {
    expect(detectEngineByUrl('https://www.google.com/search?q=TAM')?.id).toBe('google');
    expect(detectEngineByUrl('https://www.google.com/search?q=TAM&udm=2')).toBeNull();
    expect(detectEngineByUrl('https://www.google.com/search?q=TAM&udm=50')).toBeNull();
    expect(detectEngineByUrl('https://cn.bing.com/search?q=TAM')?.id).toBe('bing');
    expect(detectEngineByUrl('https://www.baidu.com/s?wd=TAM')?.id).toBe('baidu');
    expect(detectEngineByUrl('https://www.baidu.com/')).toBeNull();
    expect(detectEngineByUrl('https://www.sogou.com/web?query=TAM')?.id).toBe('sogou');
    expect(detectEngineByUrl('https://www.sogou.com/sohu?query=TAM')?.id).toBe('sogou');
    expect(detectEngineByUrl('https://www.so.com/s?q=TAM')?.id).toBe('so');
    expect(detectEngineByUrl('https://duckduckgo.com/?q=TAM')?.id).toBe('duckduckgo');
  });

  it('pins Baidu AI card to the very top and hides Baidu ads', () => {
    document.body.innerHTML = `
      <div id="container">
        <div id="content_left">
          <div class="result c-container"><h3 class="c-title"><a href="https://example.com/1">Result 1</a></h3></div>
          <div class="c-container" data-tuiguang="1"><span class="ec-tuiguang">广告</span><a href="https://ad.example">Ad</a></div>
          <div class="result-op c-container" tpl="wenda_generate"><h3>AI智能回答</h3><p>Summary...</p></div>
          <div class="result c-container"><h3 class="c-title"><a href="https://example.com/2">Result 2</a></h3></div>
        </div>
        <div id="content_right">Sidebar</div>
      </div>
    `;

    const baidu = new BaiduAdapter();
    const cfg = createDefaultEngineConfig('baidu');
    const { container, items } = applyLayoutDom(document, baidu, cfg);
    const hiddenAds = tagAdItems(baidu, items, true);

    expect(hiddenAds).toBe(1);
    expect(container?.dataset.rewebGrid).toBe('1');
    expect(container?.firstElementChild?.getAttribute('tpl')).toBe('wenda_generate');
    expect((container?.firstElementChild as HTMLElement)?.dataset.rewebRole).toBe('ai');
  });

  it('tags Google external AI overview banner above #rso and classifies PAA widget', () => {
    document.body.innerHTML = `
      <div id="rcnt">
        <div id="center_col">
          <div id="m-x-content"><div data-attrid="ai_overview"><h2>AI 概览</h2><p>Answer</p></div></div>
          <div id="rso">
            <div class="MjjYud"><a href="https://en.wikipedia.org/wiki/TAM"><h3>Wikipedia</h3></a></div>
            <div class="MjjYud ULSxyf"><div class="related-question-pair">相关问题</div></div>
          </div>
        </div>
        <div id="rhs">Right Sidebar</div>
      </div>
    `;

    const google = new GoogleAdapter();
    const cfg = createDefaultEngineConfig('google');
    const { container, items } = applyLayoutDom(document, google, cfg);

    expect(container?.dataset.rewebGrid).toBe('1');
    expect(items.length).toBe(2);
    expect(items[0].dataset.rewebRole).toBe('organic');
    expect(items[1].dataset.rewebRole).toBe('widget');
    expect(
      document.querySelector<HTMLElement>('#m-x-content > div')?.dataset.rewebAiBanner
    ).toBe('1');
  });

  it('limits the Google collapse fade to the narrow button beside citations', () => {
    document.body.innerHTML = '<article data-reweb-role="ai"><div class="iIXkZe"></div><button class="RDmXvc"></button></article>';
    applyLayoutCss(new GoogleAdapter(), createDefaultEngineConfig('google'), createDefaultGlobalConfig());
    const fade = document.querySelector('.iIXkZe')!;
    expect(getComputedStyle(fade).maxWidth).toBe('652px');
    document.querySelector('button')!.classList.add('BgrTif');
    expect(getComputedStyle(fade).maxWidth).not.toBe('652px');
  });

  it('spans an external Google overview above its sibling results column', () => {
    document.body.innerHTML = `
      <main id="main"><div id="rcnt"><div style="display: contents">
        <div class="M8OgIe"><h2>AI 概览</h2></div>
        <div id="center_col"><div id="rso"><div>Result</div></div></div>
      </div></div></main>`;
    const adapter = new GoogleAdapter();
    const cfg = createDefaultEngineConfig('google');
    applyLayoutCss(adapter, cfg, createDefaultGlobalConfig());
    applyLayoutDom(document, adapter, cfg);
    expect(document.querySelector('.M8OgIe')?.getAttribute('data-reweb-ai-banner')).toBe('1');
    expect(getComputedStyle(document.getElementById('rcnt')!).display).toBe('grid');
  });

  it('places Google filter and entity headers above results through a flattened wrapper', () => {
    document.body.innerHTML = `<div id="rcnt"><div style="display:contents">
      <header>Filters</header><section>Entity</section><div id="center_col"></div>
    </div></div>`;
    applyLayoutCss(new GoogleAdapter(), createDefaultEngineConfig('google'), createDefaultGlobalConfig());
    for (const selector of ['header', 'section']) {
      expect(getComputedStyle(document.querySelector(selector)!).gridColumn).toBe('1 / -1');
    }
    expect(getComputedStyle(document.getElementById('center_col')!).gridColumn).toBe('1');
  });

  it('pins an internal Google overview after other headings and clears a stale badge', () => {
    document.body.innerHTML = `
      <div id="rso"><div>Result</div><div class="ULSxyf">
        <h2>AI 模式对话</h2><h2>AI 概览</h2>
      </div></div>`;
    const adapter = new GoogleAdapter();
    const cfg = createDefaultEngineConfig('google');
    const overview = document.querySelector<HTMLElement>('.ULSxyf')!;
    applyLayoutDom(document, adapter, cfg);
    expect(document.querySelector('#rso')?.firstElementChild).toBe(overview);
    expect(overview.dataset.rewebAiPinned).toBe('1');
    overview.querySelector('h2:last-child')!.textContent = 'Related questions';
    applyLayoutDom(document, adapter, cfg);
    expect(overview.dataset.rewebRole).toBe('widget');
    expect(overview.querySelector('.reweb-ai-badge')).toBeNull();
  });

  it('hides Google grid placeholders until they receive result content', () => {
    document.body.innerHTML = `
      <div id="rso"><div></div><div class="hlcw0c">
        <div id="slot"><span></span><script>void 0</script></div>
        <div><img alt="Image result"></div>
      </div></div>`;
    const adapter = new GoogleAdapter();
    const cfg = createDefaultEngineConfig('google');
    applyLayoutCss(adapter, cfg, createDefaultGlobalConfig());
    expect(applyLayoutDom(document, adapter, cfg).items).toHaveLength(1);
    const placeholders = document.querySelectorAll('[data-reweb-placeholder]');
    expect(placeholders).toHaveLength(2);
    for (const slot of placeholders) expect(getComputedStyle(slot).display).toBe('none');
    document.getElementById('slot')!.append('New result');
    expect(applyLayoutDom(document, adapter, cfg).items).toHaveLength(2);
    expect(document.querySelector('#slot')?.hasAttribute('data-reweb-placeholder')).toBe(false);
  });

  it('classifies Bing Copilot, Sogou, 360, and DuckDuckGo items properly', () => {
    const bing = new BingAdapter();
    document.body.innerHTML = `
      <ol id="b_results">
        <li class="b_algo"><h2><a href="https://a.com">A</a></h2></li>
        <li class="b_ad">Ad</li>
        <li class="b_ans b_mop"><div id="b_copilot_search">Copilot</div></li>
        <li class="b_pag"><a class="sb_pagN" href="/search?q=x&first=11">Next</a></li>
      </ol>
    `;
    const bCfg = createDefaultEngineConfig('bing');
    const bRes = applyLayoutDom(document, bing, bCfg);
    expect(bRes.container?.firstElementChild?.querySelector('#b_copilot_search')).not.toBeNull();
    expect(bing.getNextPageUrl(document)).toContain('first=11');

    const sogou = new SogouAdapter();
    document.body.innerHTML = `
      <div class="results">
        <div class="vrwrap"><a href="https://sogou.test/1"><h3>Result</h3></a></div>
        <div class="vrwrap" id="sogou_vr_ai_1"><h3>AI回答</h3></div>
      </div>
    `;
    const sRes = applyLayoutDom(document, sogou, createDefaultEngineConfig('sogou'));
    expect((sRes.container?.firstElementChild as HTMLElement)?.dataset.rewebRole).toBe('ai');

    const so = new SoAdapter();
    document.body.innerHTML = `
      <ul class="result">
        <li class="res-list"><a href="https://so.test/1"><h3>Result</h3></a></li>
        <li class="res-list" data-ai="1">AI</li>
      </ul>
    `;
    const soRes = applyLayoutDom(document, so, createDefaultEngineConfig('so'));
    expect((soRes.container?.firstElementChild as HTMLElement)?.dataset.rewebRole).toBe('ai');

    const ddg = new DuckDuckGoAdapter();
    document.body.innerHTML = `
      <ol class="react-results--main">
        <li data-layout="organic"><article data-testid="result"><a href="https://ddg.test">Title</a></article></li>
        <li data-layout="ad"><span data-testid="ad">Ad</span></li>
        <li><div data-testid="duck-assist">DuckAssist</div></li>
      </ol>
    `;
    const ddgRes = applyLayoutDom(document, ddg, createDefaultEngineConfig('duckduckgo'));
    expect((ddgRes.container?.firstElementChild as HTMLElement)?.dataset.rewebRole).toBe('ai');
  });

  it.each([
    [new SoAdapter(), '<ul class="result">', '<div id="mohe-ai_qa_ads_online">Answer</div>'],
    [new SoAdapter(), '<ul class="result">', '<div class="g-mohe" id="mohe-ai_address_agent">Places</div>'],
    [new SoAdapter(), '<ul class="result">', '<div class="g-mohe" id="mohe-ai_travel_transport_agent">Travel</div>'],
    [new DuckDuckGoAdapter(), '<ol class="react-results--main">', '<div data-testid="duckassist-answer-content">Answer</div>'],
  ] as const)('pins the current AI answer module for %o', (adapter, list, answer) => {
    document.body.innerHTML = list + '<li>Result</li><li>' + answer + '</li>';
    const { container } = applyLayoutDom(document, adapter, createDefaultEngineConfig(adapter.id));
    expect(container?.firstElementChild?.getAttribute('data-reweb-ai-pinned')).toBe('1');
    expect(container?.lastElementChild?.hasAttribute('data-reweb-ai-pinned')).toBe(false);
  });

  it('centers the Baidu result column independently of native wrapper siblings', () => {
    const adapter = new BaiduAdapter();
    const cfg = createDefaultEngineConfig('baidu');
    document.body.innerHTML = '<div id="container" class="sam_newgrid"><div id="content_left"></div><div></div></div>';
    const global = createDefaultGlobalConfig();
    applyLayoutCss(adapter, cfg, { ...global, showRightSidebar: false });
    expect(getComputedStyle(document.getElementById('container')!).display).toBe('grid');
    applyLayoutCss(adapter, cfg, { ...global, showRightSidebar: true });
    expect(getComputedStyle(document.getElementById('container')!).display).toBe('grid');
  });

  it('lays out each native Sogou results page and restores each on disable', () => {
    const page = '<div class="js-page-results"><div class="results"><div class="vrwrap">Result</div></div></div>';
    document.body.innerHTML = '<div id="main"><div class="search-info">Results</div>' + page.repeat(2) + '</div>';
    const adapter = new SogouAdapter();
    const cfg = createDefaultEngineConfig('sogou');
    const { items, roles } = applyLayoutDom(document, adapter, cfg);
    expect(items.map((item) => roles.get(item))).toEqual(['organic', 'organic']);
    expect(document.querySelectorAll('.results[data-reweb-grid]')).toHaveLength(2);
    applyLayoutDom(document, adapter, { ...cfg, layoutEnabled: false });
    expect(document.querySelector('[data-reweb-grid], [data-reweb-card]')).toBeNull();
  });

  it('pins 2+ AI blocks idempotently without moving DOM nodes on repeat passes and respects pinAiFullWidth=false', () => {
    document.body.innerHTML = `
      <div id="container">
        <div id="content_left">
          <div class="result c-container" id="org1"><a href="https://example.com/1"><h3>Org 1</h3></a></div>
          <div class="result-op c-container" id="ai1" tpl="wenda_generate"><h3>AI智能回答</h3></div>
          <div class="result-op c-container" id="ai2" data-module="ai"><h3>AI 回答 2</h3></div>
        </div>
      </div>
    `;
    const baidu = new BaiduAdapter();
    const cfg = createDefaultEngineConfig('baidu');
    const left = document.getElementById('content_left')!;

    applyLayoutDom(document, baidu, cfg);
    expect(Array.from(left.children).map((el) => el.id)).toEqual(['ai1', 'ai2', 'org1']);
    expect(document.getElementById('ai1')?.dataset.rewebAiPinned).toBe('1');
    expect(document.getElementById('ai2')?.dataset.rewebAiPinned).toBe('1');

    const insertSpy = vi.spyOn(left, 'insertBefore');
    applyLayoutDom(document, baidu, cfg);
    expect(insertSpy).not.toHaveBeenCalled();

    // Disabling pinAiFullWidth removes pinned attribute & badge while keeping card styling
    applyLayoutDom(document, baidu, { ...cfg, pinAiFullWidth: false });
    expect(document.getElementById('ai1')?.dataset.rewebAiPinned).toBeUndefined();
    expect(document.getElementById('ai1')?.dataset.rewebCard).toBe('1');
    expect(document.getElementById('ai1')?.querySelector('.reweb-ai-badge')).toBeNull();
  });

  it('applies Baidu liteStyle in original layout mode and flattens single-child Google .hlcw0c', () => {
    document.head.innerHTML = '';
    const baidu = new BaiduAdapter();
    const baiduCfg = {
      ...createDefaultEngineConfig('baidu'),
      layoutMode: 'original' as const,
      liteStyle: true,
    };
    applyLayoutCss(baidu, baiduCfg, createDefaultGlobalConfig());
    const layoutStyle = document.getElementById('reweb-layout-style');
    expect(layoutStyle?.textContent).toContain('.head_nums_cont_outer');

    document.body.innerHTML = `
      <div id="rso">
        <div class="hlcw0c"><div class="MjjYud"><a href="https://single.example"><h3>Single</h3></a></div></div>
      </div>
    `;
    const google = new GoogleAdapter();
    const { items } = applyLayoutDom(document, google, createDefaultEngineConfig('google'));
    expect(items.length).toBe(1);
    expect(items[0].classList.contains('MjjYud')).toBe(true);
    expect(items[0].dataset.rewebCard).toBe('1');
    expect(document.querySelector<HTMLElement>('.hlcw0c')?.dataset.rewebCard).toBeUndefined();
  });
});
