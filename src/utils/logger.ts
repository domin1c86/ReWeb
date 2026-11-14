class Logger {
  private enabled = false;

  public setEnabled(value: boolean): void {
    this.enabled = value;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public debug(scope: string, message: string, ...args: unknown[]): void {
    if (!this.enabled) return;
    console.debug(`[ReWeb][${scope}] ${message}`, ...args);
  }

  public info(scope: string, message: string, ...args: unknown[]): void {
    if (!this.enabled) return;
    console.info(`[ReWeb][${scope}] ${message}`, ...args);
  }

  public warn(scope: string, message: string, ...args: unknown[]): void {
    if (!this.enabled) return;
    console.warn(`[ReWeb][${scope}] ${message}`, ...args);
  }

  public error(scope: string, message: string, ...args: unknown[]): void {
    console.error(`[ReWeb][${scope}] ${message}`, ...args);
  }
}

export const logger = new Logger();
