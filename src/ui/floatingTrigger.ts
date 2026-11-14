import { createSvgIcon } from '../utils/dom';
import { getPanelStyles } from './panelStyles';

export class FloatingTrigger {
  private host: HTMLElement | null = null;
  private button: HTMLButtonElement | null = null;

  public mount(onOpen: () => void, darkMode: boolean): void {
    if (this.host?.isConnected) {
      this.setTheme(darkMode);
      return;
    }

    this.host = document.createElement('div');
    this.host.id = 'reweb-trigger-host';
    if (darkMode) {
      this.host.setAttribute('data-theme', 'dark');
    }

    const shadow = this.host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = getPanelStyles();
    shadow.appendChild(style);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rw-trigger';
    btn.setAttribute('aria-label', '打开 ReWeb 搜索排版设置');

    const icon = createSvgIcon('0 0 24 24', [
      'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z',
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    ]);

    const label = document.createElement('span');
    label.textContent = '排版设置';

    btn.append(icon, label);
    btn.addEventListener('click', onOpen);
    shadow.appendChild(btn);

    this.button = btn;
    (document.body ?? document.documentElement).appendChild(this.host);
  }

  public setTheme(darkMode: boolean): void {
    if (!this.host) return;
    if (darkMode) {
      this.host.setAttribute('data-theme', 'dark');
    } else {
      this.host.removeAttribute('data-theme');
    }
  }

  public unmount(): void {
    this.host?.remove();
    this.host = null;
    this.button = null;
  }

  public getButton(): HTMLButtonElement | null {
    return this.button;
  }
}
