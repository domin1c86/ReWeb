declare const __APP_VERSION__: string;

interface GmXmlHttpRequestDetails {
  method?: 'GET' | 'HEAD' | 'POST';
  url: string;
  data?: string;
  headers?: Record<string, string>;
  timeout?: number;
  onload?: (response: GmXmlHttpResponse) => void;
  onreadystatechange?: (response: GmXmlHttpResponse) => void;
  onerror?: (error: unknown) => void;
  ontimeout?: () => void;
}

interface GmXmlHttpResponse {
  status: number;
  statusText: string;
  responseText: string;
  finalUrl?: string;
  responseHeaders?: string;
  readyState?: number;
}

declare function GM_getValue<T>(key: string, defaultValue?: T): T;
declare function GM_setValue<T>(key: string, value: T): void;
declare function GM_deleteValue(key: string): void;
declare function GM_addValueChangeListener<T>(
  key: string,
  callback: (name: string, oldValue: T, newValue: T, remote: boolean) => void
): number | string;
declare function GM_removeValueChangeListener(listenerId: number | string): void;
declare function GM_registerMenuCommand(
  caption: string,
  onClick: () => void,
  accessKey?: string
): number | string;
declare function GM_xmlhttpRequest(details: GmXmlHttpRequestDetails): { abort?: () => void } | void;
declare function GM_addStyle(css: string): HTMLStyleElement;
