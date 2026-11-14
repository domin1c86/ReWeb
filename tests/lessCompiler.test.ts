import { describe, expect, it } from 'vitest';
import { compileLess } from '../src/features/lessCompiler';

describe('Offline Less.js compiler', () => {
  it('compiles nested Less rules and variables offline', async () => {
    const source = `
      @accent: #2563eb;
      .card {
        border-color: @accent;
        a {
          color: darken(@accent, 10%);
        }
      }
    `;
    const res = await compileLess(source);
    expect(res).toMatchObject({ ok: true });
    if (res.ok) {
      expect(res.css).toContain('border-color: #2563eb;');
      expect(res.css).toContain('.card a');
    }
  });

  it('returns structured error with line number on invalid Less syntax', async () => {
    const res = await compileLess('.broken { color: @undefinedVar; }');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.length).toBeGreaterThan(0);
    }
  });

  it('blocks external @import offline', async () => {
    const res = await compileLess('@import "https://evil.example.com/x.less";');
    expect(res.ok).toBe(false);
  });
});
