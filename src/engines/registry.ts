import type { EngineAdapter } from './base';
import { BaiduAdapter } from './baidu';
import { BingAdapter } from './bing';
import { DuckDuckGoAdapter } from './duckduckgo';
import { GoogleAdapter } from './google';
import { SoAdapter } from './so';
import { SogouAdapter } from './sogou';

const ADAPTERS: EngineAdapter[] = [
  new BaiduAdapter(),
  new GoogleAdapter(),
  new BingAdapter(),
  new SogouAdapter(),
  new SoAdapter(),
  new DuckDuckGoAdapter(),
];

export function detectEngineByUrl(rawUrl: string): EngineAdapter | null {
  try {
    const parsed = new URL(rawUrl);
    return ADAPTERS.find((adapter) => adapter.isSearchPage(parsed)) ?? null;
  } catch {
    return null;
  }
}

export function detectEngineByHostname(hostname: string): EngineAdapter | null {
  const host = hostname.toLowerCase();
  if (host === 'www.baidu.com') return ADAPTERS[0];
  if (/(^|\.)google\./i.test(host)) return ADAPTERS[1];
  if (/(^|\.)bing\.com$/i.test(host)) return ADAPTERS[2];
  if (host === 'www.sogou.com') return ADAPTERS[3];
  if (host === 'www.so.com') return ADAPTERS[4];
  if (host === 'duckduckgo.com' || host === 'html.duckduckgo.com') return ADAPTERS[5];
  return null;
}

export function getAllAdapters(): EngineAdapter[] {
  return [...ADAPTERS];
}
