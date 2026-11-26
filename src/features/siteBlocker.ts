import { type EngineAdapter, type ResultItemRole, resolveEffectiveTargetUrl } from '../engines/base';
import { getHostname } from '../utils/dom';
import { logger } from '../utils/logger';

export interface CompiledRule {
  raw: string;
  matches: (url: string, hostname: string, textContent: string) => boolean;
}

let cachedRulesKey: string | null = null;
let cachedCompiledRules: CompiledRule[] = [];

export function compileBlockRules(rules: string[]): CompiledRule[] {
  const key = rules.join('\u0000');
  if (key === cachedRulesKey) {
    return cachedCompiledRules;
  }

  const compiled: CompiledRule[] = [];
  for (const rawRule of rules) {
    const rule = rawRule.trim();
    if (!rule || rule.startsWith('#')) continue;

    // Regex syntax: /pattern/flags (strip stateful g/y flags so .test() never skips alternating matches)
    if (rule.startsWith('/') && rule.lastIndexOf('/') > 0) {
      const lastSlash = rule.lastIndexOf('/');
      const pattern = rule.slice(1, lastSlash);
      const flags = rule.slice(lastSlash + 1).replace(/[gy]/g, '');
      try {
        const regex = new RegExp(pattern, flags || 'i');
        compiled.push({
          raw: rule,
          matches: (url, _host, text) => regex.test(url) || regex.test(text),
        });
      } catch {
        // Ignore invalid user regex without breaking other rules
      }
      continue;
    }

    // Wildcard domain: *.example.com
    if (rule.startsWith('*.')) {
      const baseDomain = rule.slice(2).toLowerCase();
      if (!baseDomain) continue;
      compiled.push({
        raw: rule,
        matches: (_url, host) =>
          host === baseDomain || host.endsWith(`.${baseDomain}`),
      });
      continue;
    }

    // Domain-like token (no spaces, contains dot)
    if (!/\s/.test(rule) && rule.includes('.') && /^[a-z0-9.-]+$/i.test(rule)) {
      const domain = rule.toLowerCase();
      compiled.push({
        raw: rule,
        matches: (_url, host) => host === domain || host.endsWith(`.${domain}`),
      });
      continue;
    }

    // Plain keyword match
    const keyword = rule.toLowerCase();
    compiled.push({
      raw: rule,
      matches: (url, _host, text) =>
        url.toLowerCase().includes(keyword) || text.toLowerCase().includes(keyword),
    });
  }

  cachedRulesKey = key;
  cachedCompiledRules = compiled;
  return compiled;
}

export function applySiteBlocker(
  adapter: EngineAdapter,
  items: HTMLElement[],
  enabled: boolean,
  rules: string[],
  roles?: ReadonlyMap<HTMLElement, ResultItemRole>
): number {
  if (!enabled || rules.length === 0) {
    for (const el of items) {
      if (el.dataset.rewebHidden === 'blocked') {
        delete el.dataset.rewebHidden;
      }
    }
    return 0;
  }

  const compiled = compileBlockRules(rules);
  let blockedCount = 0;

  for (const el of items) {
    if (el.dataset.rewebHidden === 'ad') continue;
    const role = roles?.get(el) ?? adapter.classifyItem(el);
    if (role !== 'organic' && role !== 'widget') continue;

    const targetUrl = resolveEffectiveTargetUrl(adapter, el);
    const hostname = getHostname(targetUrl);
    const text = el.textContent ?? '';

    const hit = compiled.some((rule) => rule.matches(targetUrl, hostname, text));
    if (hit) {
      el.dataset.rewebHidden = 'blocked';
      blockedCount++;
    } else if (el.dataset.rewebHidden === 'blocked') {
      delete el.dataset.rewebHidden;
    }
  }

  if (blockedCount > 0) {
    logger.debug('SiteBlocker', `Blocked ${blockedCount} result item(s)`);
  }
  return blockedCount;
}
