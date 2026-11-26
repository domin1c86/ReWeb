import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectEngineByHostname } from '../src/engines/registry';
import { GoogleAdapter } from '../src/engines/google';
import { AutoPager, sanitizeDocumentFragment } from '../src/features/autoPager';

describe('scroll pagination', () => {
  afterEach(() => vi.unstubAllGlobals());

  function observeBottom() {
    let intersect!: () => void;
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = () => callback([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    });
    return () => intersect();
  }

  it.each([
    ['www.google.com', '<div id="rso">@</div>', '<a id="pnnext" href="?page=2">Next</a>'],
    ['www.bing.com', '<ol id="b_results">@</ol>', '<a class="sb_pagN" href="?page=2">Next</a>'],
    ['www.baidu.com', '<div id="content_left">@</div>', '<div id="page"><a href="?page=2">下一页</a></div>'],
    ['www.sogou.com', '<div class="results">@</div>', '<a id="sogou_next" href="?page=2">下一页</a>'],
    ['www.so.com', '<ul class="result">@</ul>', '<a id="snext" href="?page=2">下一页</a>'],
    ['html.duckduckgo.com', '<div id="links">@</div>', '<div class="nav-link"><form method="post" action="/html/"><input name="s" value="2"></form></div>'],
  ])('appends successive pages on intersection for %s, including late pagination', async (host, shell, link) => {
    const bottom = observeBottom();
    const adapter = detectEngineByHostname(host)!;
    const itemClass = host === 'www.bing.com' ? 'b_algo' : 'result';
    const results = (n: number) => shell.replace('@', `<li class="${itemClass}"><a href="/item"><h3>Result ${n}</h3></a></li>`);
    document.body.innerHTML = results(1);
    const container = adapter.getResultsContainer(document)!;
    const fetcher = vi.fn(async (_url: string, _signal?: AbortSignal, _body?: URLSearchParams) =>
      fetcher.mock.calls.length === 1 ? results(2) + link.replaceAll('2', '3') : results(3));
    const pager = new AutoPager(fetcher);
    const sync = () => pager.sync(document, adapter, container, true, sync);
    sync();
    document.body.insertAdjacentHTML('beforeend', link);
    sync();
    bottom();
    bottom();
    await vi.waitFor(() => expect(container.textContent).toContain('Result 2'));
    bottom();
    await vi.waitFor(() => expect(container.textContent).toContain('Result 3'));
    sync();
    bottom();
    expect(fetcher).toHaveBeenCalledTimes(2);
    if (host === 'html.duckduckgo.com') {
      expect(fetcher.mock.calls.map((call) => call[2]?.get('s'))).toEqual(['2', '3']);
    }
    expect(container.querySelectorAll('.reweb-page-divider')).toHaveLength(2);
    pager.reset();
  });

  it('continues after the last Sogou result group and imports every group in order', async () => {
    const bottom = observeBottom();
    const adapter = detectEngineByHostname('www.sogou.com')!;
    const groups = (a: string, b: string) => `<main id="main"><div class="js-page-results">
      <div class="results"><div class="rb">${a}</div></div>
      <div class="results"><div class="rb">${b}</div></div></div></main>`;
    document.body.innerHTML = groups('A', 'B') + '<a id="sogou_next" href="?page=2">下一页</a>';
    const pager = new AutoPager(async () => groups('C', 'D'));
    pager.sync(document, adapter, adapter.getResultsContainer(document), true, vi.fn());
    bottom();
    await vi.waitFor(() => expect(document.querySelectorAll('.results')[1].textContent).toBe('B第 2 页CD'));
    pager.reset();
  });

  it('uses the native DuckDuckGo button and stops observing when disabled', () => {
    const bottom = observeBottom();
    document.body.innerHTML = '<ol class="react-results--main"></ol><button id="more-results">More</button>';
    const button = document.querySelector('button')!;
    const click = vi.spyOn(button, 'click');
    const adapter = detectEngineByHostname('duckduckgo.com')!;
    const pager = new AutoPager();
    const container = adapter.getResultsContainer(document);
    pager.sync(document, adapter, container, true, vi.fn());
    bottom();
    expect(click).toHaveBeenCalledTimes(1);
    pager.sync(document, adapter, container, false, vi.fn());
    bottom();
    expect(click).toHaveBeenCalledTimes(1);
  });
});

describe('AutoPager & HTML sanitization', () => {
  it('strips scripts, iframes, event handlers, and javascript: links when parsing HTML', () => {
    const dirtyHtml = `
      <html><body>
        <div id="rso">
          <div class="MjjYud">
            <script>window.__xss = 1;</script>
            <iframe src="https://evil.test"></iframe>
            <template><img src="x" onerror="alert(1)"></template>
            <a href="javascript:alert(1)" onclick="steal()">Bad</a>
            <a href="java&#x09;script:alert(2)" formaction="vbscript:msgbox(1)">Bad Tabbed</a>
            <iframe srcdoc="<script>evil()</script>"></iframe>
            <a href="https://safe.example/page2" onmouseover="bad()"><h3>Safe Result</h3></a>
          </div>
        </div>
      </body></html>
    `;

    const cleanDoc = sanitizeDocumentFragment(dirtyHtml, 'https://www.google.com/search?q=test&start=10');
    expect(cleanDoc.querySelector('script')).toBeNull();
    expect(cleanDoc.querySelector('iframe')).toBeNull();
    expect(cleanDoc.querySelector('template')).toBeNull();
    const links = cleanDoc.querySelectorAll('a');
    expect(links[0].hasAttribute('href')).toBe(false);
    expect(links[0].hasAttribute('onclick')).toBe(false);
    expect(links[1].hasAttribute('href')).toBe(false);
    expect(links[1].hasAttribute('formaction')).toBe(false);
    expect(links[2].getAttribute('href')).toBe('https://safe.example/page2');
    expect(links[2].hasAttribute('onmouseover')).toBe(false);
  });

  it('appends sanitized next-page items with divider, places sentinel inside container, and retries after error', async () => {
    document.body.innerHTML = `
      <div id="rcnt">
        <div id="center_col">
          <div id="rso">
            <div class="MjjYud"><a href="https://p1.example"><h3>Page 1</h3></a></div>
          </div>
          <a id="pnnext" href="https://www.google.com/search?q=test&start=10">Next</a>
        </div>
      </div>
    `;

    let callCount = 0;
    const fetcher = vi.fn(async () => {
      callCount++;
      if (callCount === 1) return null; // Transient failure on first try
      return `
        <html><body>
          <div id="rso">
            <div class="MjjYud"><a href="https://p2.example"><h3>Page 2 Item</h3></a><script>alert(1)</script></div>
          </div>
        </body></html>
      `;
    });

    const google = new GoogleAdapter();
    const pager = new AutoPager(fetcher);
    const rso = document.querySelector<HTMLElement>('#rso')!;
    const onAppended = vi.fn();

    // sync places sentinel inside container (not as a flex sibling outside)
    pager.sync(document, google, rso, true, onAppended);
    const sentinel = rso.querySelector('.reweb-autopager-sentinel');
    expect(sentinel).not.toBeNull();
    expect(sentinel?.parentElement).toBe(rso);

    // Transient error returns 0 without blacklisting URL permanently
    const failedTry = await pager.loadNextPage(document, google, rso, onAppended);
    expect(failedTry).toBe(0);

    const added = await pager.loadNextPage(document, google, rso, onAppended);
    expect(added).toBe(1);
    expect(onAppended).toHaveBeenCalledTimes(1);
    expect(rso.querySelector('.reweb-page-divider')?.textContent).toContain('第 2 页');
    expect(rso.querySelector('script')).toBeNull();
    expect(rso.textContent).toContain('Page 2 Item');
    expect(rso.lastElementChild).toBe(sentinel);

    // No further page URL -> returns 0 cleanly
    const secondTry = await pager.loadNextPage(document, google, rso, onAppended);
    expect(secondTry).toBe(0);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('aborts and ignores stale in-flight page response after reset()', async () => {
    document.body.innerHTML = `
      <div id="rso"><div class="MjjYud"><a href="https://p1.example"><h3>Page 1</h3></a></div></div>
      <a id="pnnext" href="https://www.google.com/search?q=old&start=10">Next</a>
    `;

    let resolveFetch!: (val: string | null) => void;
    let receivedSignal: AbortSignal | undefined;
    const fetcher = vi.fn(
      (_url: string, signal?: AbortSignal) =>
        new Promise<string | null>((resolve) => {
          receivedSignal = signal;
          resolveFetch = resolve;
        })
    );

    const google = new GoogleAdapter();
    const pager = new AutoPager(fetcher);
    const rso = document.querySelector<HTMLElement>('#rso')!;
    const onAppended = vi.fn();

    const loadPromise = pager.loadNextPage(document, google, rso, onAppended);
    expect(receivedSignal?.aborted).toBe(false);

    pager.reset();
    expect(receivedSignal?.aborted).toBe(true);

    resolveFetch('<div id="rso"><div class="MjjYud"><a href="https://stale.example"><h3>Stale</h3></a></div></div>');
    const added = await loadPromise;

    expect(added).toBe(0);
    expect(onAppended).not.toHaveBeenCalled();
    expect(rso.textContent).not.toContain('Stale');
  });
});
