import { describe, expect, it } from 'vitest';
import { GoogleAdapter } from '../src/engines/google';
import { applySiteBlocker, compileBlockRules } from '../src/features/siteBlocker';

describe('SiteBlocker', () => {
  it('supports exact domains, wildcards, keywords, and regex rules', () => {
    const rules = compileBlockRules([
      '# comment line',
      'csdn.net',
      '*.spamfarm.org',
      '内容农场',
      '/^https:\\/\\/bad\\.example\\/[0-9]+/',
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
    expect(
      rules.some((r) => r.matches('https://bad.example/999', 'bad.example', ''))
    ).toBe(true);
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
});
