/**
 * Production Logger & Error Telemetry
 * Provides environment-aware logging that suppresses verbose console noise in production
 * while capturing structured operational events and errors.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

class AppLogger {
  private isDev: boolean;

  constructor() {
    this.isDev = import.meta.env.DEV;
  }

  public debug(...args: unknown[]): void {
    if (this.isDev) {
      console.debug('[DEBUG]', ...args);
    }
  }

  public info(...args: unknown[]): void {
    if (this.isDev) {
      console.info('[INFO]', ...args);
    }
  }

  public warn(...args: unknown[]): void {
    console.warn('[WARN]', ...args);
  }

  public error(message: string, error?: unknown, metadata?: Record<string, unknown>): void {
    console.error('[ERROR]', message, error, metadata || '');
    // Hook point for external telemetry (e.g. Sentry) when configured:
    // if (window.Sentry) { window.Sentry.captureException(error, { extra: { message, ...metadata } }); }
  }

  public track(event: string, properties?: Record<string, unknown>): void {
    if (this.isDev) {
      console.log(`[ANALYTICS] ${event}:`, properties || {});
    }
  }
}

export const logger = new AppLogger();
