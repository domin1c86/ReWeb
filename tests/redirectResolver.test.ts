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

  it('synchronously extracts Baidu mu attribute and data-landurl without network requests', () => {
    const baidu = new BaiduAdapter();
    const requester = vi.fn(async () => null);
    const resolver = new RedirectResolver(requester);

    const card = document.createElement('div');
    card.setAttribute('mu', 'https://zhuanlan.zhihu.com/p/123');
    const mainLink = document.createElement('a');
    mainLink.href = 'https://www.baidu.com/link?url=opaque1';
    mainLink.innerHTML = '<h3>Main Title</h3>';
    const subLink = document.createElement('a');
    subLink.href = 'https://www.baidu.com/link?url=opaque2';
    subLink.setAttribute('data-landurl', 'https://docs.example.org/guide');
    card.append(mainLink, subLink);

    resolver.resolveBatch(baidu, [card], true);
    expect(mainLink.href).toBe('https://zhuanlan.zhihu.com/p/123');
    expect(subLink.href).toBe('https://docs.example.org/guide');
    expect(requester).not.toHaveBeenCalled();
  });

  it('resolves batches in parallel up to concurrency limit and cancels queued tasks on disconnect', async () => {
    const baidu = new BaiduAdapter();
    let inFlight = 0;
    let peakConcurrency = 0;
    const deferredResolvers: Array<() => void> = [];

    const requester = vi.fn(
      (url: string) =>
        new Promise<{ finalUrl: string; bodyText: string } | null>((resolve) => {
          inFlight++;
          peakConcurrency = Math.max(peakConcurrency, inFlight);
          deferredResolvers.push(() => {
            inFlight--;
            resolve({ finalUrl: `https://resolved.example/${encodeURIComponent(url)}`, bodyText: '' });
          });
        })
    );

    const resolver = new RedirectResolver(requester);
    const anchors = Array.from({ length: 10 }, (_, idx) => {
      const a = document.createElement('a');
      a.href = `https://www.baidu.com/link?url=token_${idx}`;
      return a;
    });

    const allPromise = resolver.resolveAll(baidu, anchors);
    await new Promise((r) => setTimeout(r, 0));
    expect(peakConcurrency).toBe(8);
    expect(deferredResolvers.length).toBe(8);

    // Resolve batches until all 10 finish
    while (deferredResolvers.length > 0) {
      const batch = deferredResolvers.splice(0, deferredResolvers.length);
      for (const done of batch) done();
      await new Promise((r) => setTimeout(r, 0));
    }

    const results = await allPromise;
    expect(results.every((r) => typeof r === 'string' && r.startsWith('https://resolved.example/'))).toBe(true);

    // Verify disconnect cancels in-flight & queued tasks cleanly without hanging
    const slowAnchors = Array.from({ length: 10 }, (_, idx) => {
      const a = document.createElement('a');
      a.href = `https://www.baidu.com/link?url=slow_${idx}`;
      return a;
    });
    const slowPromise = resolver.resolveAll(baidu, slowAnchors);
    await new Promise((r) => setTimeout(r, 0));
    resolver.disconnect();
    const cancelledResults = await slowPromise;
    expect(cancelledResults.every((r) => r === null)).toBe(true);
  });

  it('aborts GM_xmlhttpRequest early on readyState 2 when finalUrl redirects', async () => {
    const baidu = new BaiduAdapter();
    const abortSpy = vi.fn();
    const g = globalThis as unknown as { GM_xmlhttpRequest?: unknown };
    const prevGm = g.GM_xmlhttpRequest;

    g.GM_xmlhttpRequest = (details: {
      onreadystatechange?: (r: { status: number; statusText: string; responseText: string; finalUrl?: string; readyState?: number }) => void;
    }) => {
      queueMicrotask(() => {
        details.onreadystatechange?.({
          status: 200,
          statusText: 'OK',
          responseText: '',
          finalUrl: 'https://final.example/article',
          readyState: 2,
        });
      });
      return { abort: abortSpy };
    };

    try {
      const resolver = new RedirectResolver();
      const anchor = document.createElement('a');
      anchor.href = 'https://www.baidu.com/link?url=fast1';
      const resolved = await resolver.resolveOpaqueAnchor(baidu, anchor);
      expect(resolved).toBe('https://final.example/article');
      await Promise.resolve();
      expect(abortSpy).toHaveBeenCalledTimes(1);
    } finally {
      g.GM_xmlhttpRequest = prevGm;
    }
  });
});
