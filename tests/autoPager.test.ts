import { describe, expect, it, vi } from 'vitest';
import { GoogleAdapter } from '../src/engines/google';
import { AutoPager, sanitizeDocumentFragment } from '../src/features/autoPager';

describe('AutoPager & HTML sanitization', () => {
  it('strips scripts, iframes, event handlers, and javascript: links when parsing HTML', () => {
    const dirtyHtml = `
      <html><body>
        <div id="rso">
          <div class="MjjYud">
            <script>window.__xss = 1;</script>
            <iframe src="https://evil.test"></iframe>
            <a href="javascript:alert(1)" onclick="steal()">Bad</a>
            <a href="https://safe.example/page2" onmouseover="bad()"><h3>Safe Result</h3></a>
          </div>
        </div>
      </body></html>
    `;

    const cleanDoc = sanitizeDocumentFragment(dirtyHtml, 'https://www.google.com/search?q=test&start=10');
    expect(cleanDoc.querySelector('script')).toBeNull();
    expect(cleanDoc.querySelector('iframe')).toBeNull();
    const links = cleanDoc.querySelectorAll('a');
    expect(links[0].hasAttribute('href')).toBe(false);
    expect(links[0].hasAttribute('onclick')).toBe(false);
    expect(links[1].getAttribute('href')).toBe('https://safe.example/page2');
    expect(links[1].hasAttribute('onmouseover')).toBe(false);
  });

  it('appends sanitized next-page items with divider and stops on duplicate URL', async () => {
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

    const fetcher = vi.fn(async () => `
      <html><body>
        <div id="rso">
          <div class="MjjYud"><a href="https://p2.example"><h3>Page 2 Item</h3></a><script>alert(1)</script></div>
        </div>
      </body></html>
    `);

    const google = new GoogleAdapter();
    const pager = new AutoPager(fetcher);
    const rso = document.querySelector<HTMLElement>('#rso')!;
    const onAppended = vi.fn();

    const added = await pager.loadNextPage(document, google, rso, onAppended);
    expect(added).toBe(1);
    expect(onAppended).toHaveBeenCalledTimes(1);
    expect(rso.querySelector('.reweb-page-divider')?.textContent).toContain('第 2 页');
    expect(rso.querySelector('script')).toBeNull();
    expect(rso.textContent).toContain('Page 2 Item');

    // No further page URL -> returns 0 cleanly
    const secondTry = await pager.loadNextPage(document, google, rso, onAppended);
    expect(secondTry).toBe(0);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
