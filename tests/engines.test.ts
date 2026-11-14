import { describe, expect, it } from 'vitest';
import { BaiduAdapter } from '../src/engines/baidu';
import { BingAdapter } from '../src/engines/bing';
import { DuckDuckGoAdapter } from '../src/engines/duckduckgo';
import { GoogleAdapter } from '../src/engines/google';
import { detectEngineByUrl } from '../src/engines/registry';
import { SoAdapter } from '../src/engines/so';
import { SogouAdapter } from '../src/engines/sogou';
import { tagAdItems } from '../src/features/adBlocker';
import { applyLayoutDom } from '../src/features/layoutEngine';
import { createDefaultEngineConfig } from '../src/storage/defaults';

describe('Engine adapters & AI full-width pinning', () => {
  it('detects all 6 supported search engines accurately while ignoring homepages', () => {
    expect(detectEngineByUrl('https://www.google.com/search?q=TAM')?.id).toBe('google');
    expect(detectEngineByUrl('https://www.google.com/search?q=TAM&udm=2')).toBeNull();
    expect(detectEngineByUrl('https://cn.bing.com/search?q=TAM')?.id).toBe('bing');
    expect(detectEngineByUrl('https://www.baidu.com/s?wd=TAM')?.id).toBe('baidu');
    expect(detectEngineByUrl('https://www.baidu.com/')).toBeNull();
    expect(detectEngineByUrl('https://www.sogou.com/web?query=TAM')?.id).toBe('sogou');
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
});
