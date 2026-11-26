export function getPanelStyles(): string {
  return `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      --rw-bg: #f3f5f8;
      --rw-surface: #ffffff;
      --rw-surface-alt: #f8fafc;
      --rw-border: #e6e9ef;
      --rw-text: #1f2937;
      --rw-muted: #6b7280;
      --rw-primary: #2563eb;
      --rw-switch-on: #18a058;
      --rw-switch-off: #d1d5db;
      --rw-help-bg: #1d4ed8;
      --rw-tip-bg: #eff6ff;
      --rw-tip-border: #bfdbfe;
      --rw-danger: #dc2626;
      --rw-disabled-bg: #f3f4f6;
    }

    :host([data-theme="dark"]) {
      --rw-bg: #121419;
      --rw-surface: #1b1e25;
      --rw-surface-alt: #222630;
      --rw-border: #2e3440;
      --rw-text: #e5e7eb;
      --rw-muted: #9ca3af;
      --rw-primary: #60a5fa;
      --rw-switch-on: #16a34a;
      --rw-switch-off: #4b5563;
      --rw-help-bg: #3b82f6;
      --rw-tip-bg: #1e293b;
      --rw-tip-border: #334155;
      --rw-danger: #f87171;
      --rw-disabled-bg: #16181d;
      color-scheme: dark;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    button:focus-visible,
    input:focus-visible,
    textarea:focus-visible,
    select:focus-visible {
      outline: 2px solid var(--rw-primary);
      outline-offset: 2px;
    }

    /* Floating Trigger Button */
    .rw-trigger {
      position: fixed;
      right: 20px;
      bottom: 24px;
      z-index: 2147483000;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 40px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.14);
      opacity: 0.78;
      transition: opacity 160ms ease, transform 160ms ease, box-shadow 160ms ease;
    }
    .rw-trigger:hover,
    .rw-trigger:focus-visible {
      opacity: 1;
      transform: translateY(-1px);
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.2);
    }
    .rw-trigger svg {
      width: 17px;
      height: 17px;
      flex-shrink: 0;
    }

    /* Modal Dialog */
    dialog.rw-dialog {
      border: 1px solid var(--rw-border);
      border-radius: 14px;
      padding: 0;
      width: min(820px, calc(100vw - 32px));
      max-height: min(86vh, 840px);
      background: var(--rw-bg);
      color: var(--rw-text);
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
      margin: auto;
      overflow: hidden;
    }

    dialog.rw-dialog[open] {
      display: flex;
      flex-direction: column;
    }

    dialog.rw-dialog:modal {
      overscroll-behavior: contain;
    }

    dialog.rw-dialog::backdrop {
      overflow: hidden;
      overscroll-behavior: contain;
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
    }

    .rw-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 22px;
      background: var(--rw-surface);
      border-bottom: 1px solid var(--rw-border);
    }

    .rw-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .rw-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--rw-text);
    }

    .rw-subtitle {
      margin: 0;
      font-size: 12px;
      color: var(--rw-muted);
    }

    .rw-tabs {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .rw-tab-btn {
      position: relative;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface-alt);
      color: var(--rw-muted);
      border-radius: 8px;
      padding: 7px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 140ms ease;
    }

    .rw-tab-btn[aria-selected="true"] {
      background: var(--rw-primary);
      border-color: var(--rw-primary);
      color: #ffffff;
    }

    .rw-tab-btn[aria-selected="true"]::after {
      content: "";
      position: absolute;
      inset: auto 8px 2px;
      border-block-end: 2px solid currentColor;
    }

    .rw-close-btn {
      border: none;
      background: transparent;
      color: var(--rw-muted);
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 18px;
    }
    .rw-close-btn:hover {
      background: var(--rw-surface-alt);
      color: var(--rw-text);
    }

    .rw-body {
      padding: 18px 22px;
      overflow-y: auto;
      overscroll-behavior: contain;
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .rw-engine-switcher {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .rw-engine-pill {
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .rw-engine-pill.active {
      background: var(--rw-primary);
      border-color: var(--rw-primary);
      color: #ffffff;
    }

    .rw-section-heading {
      font-size: 15px;
      font-weight: 600;
      color: var(--rw-text);
      margin: 0 0 6px;
    }

    .rw-section-subtitle {
      font-size: 13px;
      color: var(--rw-muted);
      margin: 0 0 8px;
    }

    .rw-card {
      background: var(--rw-surface);
      border: 1px solid var(--rw-border);
      border-radius: 10px;
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .rw-group-label {
      font-size: 14px;
      font-weight: 600;
      color: var(--rw-text);
      margin: 0 0 4px;
    }

    .rw-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 32px;
      padding-left: 14px;
    }

    .rw-row.no-indent {
      padding-left: 0;
    }

    .rw-row.disabled {
      opacity: 0.62;
    }

    .rw-row-label-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .rw-row-label {
      font-size: 14px;
      color: var(--rw-text);
      cursor: pointer;
    }

    .rw-unsupported-tag {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--rw-disabled-bg);
      color: var(--rw-muted);
      border: 1px solid var(--rw-border);
    }

    .rw-help-btn {
      width: 17px;
      height: 17px;
      border-radius: 50%;
      border: none;
      background: var(--rw-help-bg);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      flex-shrink: 0;
    }

    .rw-help-tip {
      margin: 2px 0 4px 14px;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--rw-tip-bg);
      border: 1px solid var(--rw-tip-border);
      font-size: 12px;
      line-height: 1.5;
      color: var(--rw-text);
    }

    .rw-divider {
      height: 1px;
      background: var(--rw-border);
      margin: 2px 0;
    }

    /* Pill Toggle Switch with 开启 / 关闭 labels (matches Figures 1 & 2) */
    .rw-switch {
      position: relative;
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      cursor: pointer;
    }
    .rw-switch.is-disabled {
      cursor: not-allowed;
    }

    .rw-switch input {
      position: absolute;
      opacity: 0;
      width: 1px;
      height: 1px;
      margin: 0;
    }

    .rw-switch-track {
      position: relative;
      width: 58px;
      height: 26px;
      border-radius: 999px;
      background: var(--rw-switch-off);
      transition: background-color 180ms ease;
      display: flex;
      align-items: center;
      padding: 0 7px;
      font-size: 11px;
      font-weight: 700;
      color: #ffffff;
      user-select: none;
    }

    .rw-switch input:checked + .rw-switch-track {
      background: var(--rw-switch-on);
      justify-content: flex-start;
    }

    .rw-switch input:not(:checked) + .rw-switch-track {
      justify-content: flex-end;
    }

    .rw-switch-track::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      transition: transform 180ms ease;
    }

    .rw-switch input:checked + .rw-switch-track::after {
      transform: translateX(32px);
    }

    .rw-switch input:focus-visible + .rw-switch-track {
      outline: 2px solid var(--rw-primary);
      outline-offset: 2px;
    }

    /* Radio group for Display Mode (Figure 1) */
    .rw-radio-group {
      display: flex;
      flex-wrap: wrap;
      gap: 14px 20px;
      padding-left: 14px;
      margin-top: 2px;
    }

    .rw-radio-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--rw-text);
      cursor: pointer;
    }

    .rw-radio-item input[type="radio"] {
      accent-color: var(--rw-primary);
      width: 15px;
      height: 15px;
      margin: 0;
      cursor: pointer;
    }

    .rw-radio-item input[type="radio"]:checked + span {
      color: var(--rw-primary);
      font-weight: 600;
    }

    /* Expandable Sub-panels (Background, Blocker, Less Editor) */
    .rw-subpanel {
      margin-left: 14px;
      padding: 12px 14px;
      background: var(--rw-surface-alt);
      border: 1px solid var(--rw-border);
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .rw-background-colors {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      border: 0;
      padding: 0;
      margin: 0;
    }
    .rw-background-colors legend { margin-bottom: 8px; font-weight: 600; }
    .rw-background-colors .rw-btn[aria-pressed="true"] {
      border-color: var(--rw-primary);
      color: var(--rw-primary);
    }
    .rw-background-colors input { width: 36px; height: 28px; cursor: pointer; }
    .rw-input-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .rw-input {
      flex: 1 1 240px;
      height: 34px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      font-size: 13px;
    }

    .rw-textarea {
      width: 100%;
      min-height: 112px;
      padding: 10px;
      border-radius: 8px;
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      resize: vertical;
    }

    .rw-btn {
      border: 1px solid var(--rw-border);
      background: var(--rw-surface);
      color: var(--rw-text);
      border-radius: 7px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .rw-btn:hover {
      border-color: var(--rw-primary);
      color: var(--rw-primary);
    }
    .rw-btn.primary {
      background: var(--rw-primary);
      border-color: var(--rw-primary);
      color: #ffffff;
    }
    .rw-btn.danger {
      color: var(--rw-danger);
      border-color: var(--rw-danger);
    }

    .rw-status-msg {
      font-size: 12px;
      color: var(--rw-muted);
    }
    .rw-status-msg.error {
      color: var(--rw-danger);
    }
    .rw-status-msg.success {
      color: var(--rw-switch-on);
    }

    .rw-slider-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--rw-text);
    }
    .rw-slider-wrap input[type="range"] {
      accent-color: var(--rw-primary);
      flex: 1;
    }

    .rw-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 22px;
      background: var(--rw-surface);
      border-top: 1px solid var(--rw-border);
    }

    .rw-footer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .rw-version-badge {
      font-size: 13px;
      font-weight: 600;
      color: var(--rw-muted);
    }
  `;
}
