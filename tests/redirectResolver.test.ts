import { describe, expect, it, vi } from 'vitest';
import { BaiduAdapter } from '../src/engines/baidu';
import { BingAdapter } from '../src/engines/bing';
import { DuckDuckGoAdapter } from '../src/engines/duckduckgo';
import { GoogleAdapter } from '../src/engines/google';
import { SoAdapter } from '../src/engines/so';
import { RedirectResolver, extractTargetFromRedirectHtml } from '../src/features/redirectResolver';

describe('RedirectResolver', () => {
  it('synchronously decodes Google /url?q= redirects', () => {
    const google = new GoogleAdapter();
    expect(
      google.decodeSyncRedirect('https://www.google.com/url?q=https%3A%2F%2Fen.wikipedia.org%2Fwiki%2FTAM&sa=U')
    ).toBe('https://en.wikipedia.org/wiki/TAM');
  });

  it('synchronously decodes Bing /ck/a Base64URL u=a1... redirects', () => {
    const bing = new BingAdapter();
    const target = 'https://example.com/path?a=1&b=2';
    const b64 = Buffer.from(target, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const ckUrl = `https://www.bing.com/ck/a?!&&p=123&u=a1${b64}&ntb=1`;
    expect(bing.decodeSyncRedirect(ckUrl)).toBe(target);
  });

  it('synchronously decodes DuckDuckGo /l/?uddg= and 360 /link?url= redirects', () => {
    const ddg = new DuckDuckGoAdapter();
    const so = new SoAdapter();
    expect(ddg.decodeSyncRedirect('https://duckduckgo.com/l/?uddg=https%3A%2F%2Fdocs.rs%2F')).toBe(
      'https://docs.rs/'
    );
    expect(so.decodeSyncRedirect('https://www.so.com/link?url=https%3A%2F%2Fgithub.com%2F')).toBe(
      'https://github.com/'
    );
  });

  it('extracts target URLs from meta refresh and JS window.location.replace', () => {
    expect(
      extractTargetFromRedirectHtml(
        '<html><head><meta http-equiv="refresh" content="0;url=https://target.example.org/a?x=1&amp;y=2"></head></html>'
      )
    ).toBe('https://target.example.org/a?x=1&y=2');

    expect(
      extractTargetFromRedirectHtml(
        '<script>window.location.replace("https://real-site.cn/article/42");</script>'
      )
    ).toBe('https://real-site.cn/article/42');
  });

  it('resolves opaque Baidu links via requester and deduplicates via cache', async () => {
    const baidu = new BaiduAdapter();
    const requester = vi.fn(async () => ({
      finalUrl: 'https://developer.mozilla.org/en-US/',
      bodyText: '',
    }));

    const resolver = new RedirectResolver(requester);
    const a1 = document.createElement('a');
    a1.href = 'https://www.baidu.com/link?url=abc123';
    a1.setAttribute('onmousedown', 'track()');

    const a2 = document.createElement('a');
    a2.href = 'https://www.baidu.com/link?url=abc123';

    const first = await resolver.resolveOpaqueAnchor(baidu, a1);
    const second = await resolver.resolveOpaqueAnchor(baidu, a2);

    expect(first).toBe('https://developer.mozilla.org/en-US/');
    expect(second).toBe('https://developer.mozilla.org/en-US/');
    expect(a1.href).toBe('https://developer.mozilla.org/en-US/');
    expect(a1.hasAttribute('onmousedown')).toBe(false);
    expect(a2.href).toBe('https://developer.mozilla.org/en-US/');
    expect(requester).toHaveBeenCalledTimes(1);
  });
});
