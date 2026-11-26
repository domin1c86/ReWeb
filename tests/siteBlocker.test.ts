import { describe, expect, it } from 'vitest';
import { BaiduAdapter } from '../src/engines/baidu';
import { BingAdapter } from '../src/engines/bing';
import { GoogleAdapter } from '../src/engines/google';
import { applyFaviconAndNumbering } from '../src/features/faviconEnhancer';
import { applySiteBlocker, compileBlockRules } from '../src/features/siteBlocker';

describe('SiteBlocker', () => {
  it('supports exact domains, wildcards, keywords, and stateful-flag-safe regex rules', () => {
    const rules = compileBlockRules([
      '# comment line',
      'csdn.net',
      '*.spamfarm.org',
      '内容农场',
      '/^https:\\/\\/bad\\.example\\/[0-9]+/gi',
    ]);

    expect(rules.some((r) => r.matches('https://blog.csdn.net/foo', 'blog.csdn.net', ''))).toBe(
      true
    );
    expect(rules.some((r) => r.matches('https://notcsdn.net/foo', 'notcsdn.net', ''))).toBe(
      false
    );
    expect(rules.some((r) => r.matches('https://a.spamfarm.org/', 'a.spamfarm.org', ''))).toBe(
      true
    );
    expect(rules.some((r) => r.matches('https://ok.com/', 'ok.com', '某内容农场聚合'))).toBe(true);
    // Repeated tests with /gi regex must not alternate false due to lastIndex
    expect(rules.some((r) => r.matches('https://bad.example/999', 'bad.example', ''))).toBe(true);
    expect(rules.some((r) => r.matches('https://bad.example/888', 'bad.example', ''))).toBe(true);
  });

  it('marks matching organic cards as blocked and unmarks when disabled', () => {
    document.body.innerHTML = `
      <div id="rso">
        <div class="g"><a href="https://blog.csdn.net/post/1"><h3>CSDN Post</h3></a></div>
        <div class="g"><a href="https://developer.mozilla.org/docs"><h3>MDN Docs</h3></a></div>
      </div>
    `;
    const google = new GoogleAdapter();
    const items = Array.from(document.querySelectorAll<HTMLElement>('#rso > .g'));

    const count = applySiteBlocker(google, items, true, ['csdn.net']);
    expect(count).toBe(1);
    expect(items[0].dataset.rewebHidden).toBe('blocked');
    expect(items[1].dataset.rewebHidden).toBeUndefined();

    applySiteBlocker(google, items, false, ['csdn.net']);
    expect(items[0].dataset.rewebHidden).toBeUndefined();
  });

  it('resolves effective target domain from Bing /ck/a and Baidu mu for blocking and favicons without leaking engine domain', () => {
    const bing = new BingAdapter();
    const b64 = Buffer.from('https://blog.csdn.net/article/1', 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    document.body.innerHTML = `
      <ol id="b_results">
        <li class="b_algo"><h2><a href="https://www.bing.com/ck/a?!&&u=a1${b64}">CSDN</a></h2></li>
        <li class="b_algo"><h2><a href="https://docs.python.org/3/">Python</a></h2></li>
      </ol>
    `;
    const bingItems = Array.from(document.querySelectorAll<HTMLElement>('#b_results > li'));
    expect(applySiteBlocker(bing, bingItems, true, ['csdn.net'])).toBe(1);
    expect(bingItems[0].dataset.rewebHidden).toBe('blocked');

    const baidu = new BaiduAdapter();
    document.body.innerHTML = `
      <div id="content_left">
        <div class="result c-container" mu="https://rust-lang.org/learn">
          <h3 class="c-title"><a href="https://www.baidu.com/link?url=opaque1">Rust</a></h3>
        </div>
        <div class="result c-container">
          <h3 class="c-title"><a href="https://www.baidu.com/link?url=opaque2">Unresolved</a></h3>
        </div>
      </div>
    `;
    const baiduItems = Array.from(document.querySelectorAll<HTMLElement>('#content_left > div'));
    applyFaviconAndNumbering(baidu, baiduItems, {
      enableFavicon: true,
      enableNumbering: false,
      blockerEnabled: true,
      onBlockDomain: () => {},
    });

    const rustFav = baiduItems[0].querySelector<HTMLImageElement>('.reweb-favicon');
    expect(rustFav?.src).toBe('https://rust-lang.org/favicon.ico');
    expect(baiduItems[0].querySelector('.reweb-block-btn')?.textContent).toContain('rust-lang.org');

    // Unresolved opaque Baidu link must NOT stamp www.baidu.com favicon or block button
    expect(baiduItems[1].querySelector('.reweb-favicon')).toBeNull();
    expect(baiduItems[1].querySelector('.reweb-block-btn')).toBeNull();
  });
});
