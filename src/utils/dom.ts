export function upsertStyleElement(id: string, css: string, parent?: ParentNode): HTMLStyleElement {
  const targetParent = parent ?? document.head ?? document.documentElement;
  let style = document.getElementById(id) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = id;
    targetParent?.appendChild(style);
  } else if (!parent && document.head && style.parentNode !== document.head) {
    document.head.appendChild(style);
  }
  if (style.textContent !== css) {
    style.textContent = css;
  }
  return style;
}

export function removeElementById(id: string): void {
  document.getElementById(id)?.remove();
}

export function rafBatch<T>(items: T[], handler: (item: T, index: number) => void, batchSize = 24): Promise<void> {
  return new Promise((resolve) => {
    let index = 0;
    function step(): void {
      const end = Math.min(index + batchSize, items.length);
      for (; index < end; index++) {
        handler(items[index], index);
      }
      if (index < items.length) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    }
    if (items.length === 0) {
      resolve();
      return;
    }
    requestAnimationFrame(step);
  });
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getHostname(raw: string): string {
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function createSvgIcon(
  viewBox: string,
  paths: string[],
  ariaLabel?: string
): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (ariaLabel) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', ariaLabel);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  for (const d of paths) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}
