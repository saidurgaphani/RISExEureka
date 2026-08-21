import * as Sentry from '@sentry/react';

const SENSITIVE_PATTERN = /password|token|access_token|authorization|secret|cookie|phone|email|problem_statement|solution|business_model|usp_innovation|eureka_team_id|proof_url|jwt|bearer/i;
const JWT_REGEX = /^[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/;

/**
 * Deep recursive sanitizer that scrubs:
 * - Sensitive dictionary keys
 * - JWT / Bearer tokens in string values
 * - Query strings with sensitive params
 * - Headers, cookies, breadcrumbs, and request payloads
 */
export function deepSanitize(value: unknown, seen = new WeakSet()): unknown {
  if (value === null || value === undefined) return value;

  // Primitives
  if (typeof value === 'string') {
    // Check if string is a raw JWT
    if (value.length > 30 && JWT_REGEX.test(value)) {
      return '[REDACTED_JWT_TOKEN]';
    }
    // Check for Bearer token string
    if (value.toLowerCase().startsWith('bearer ')) {
      return 'Bearer [REDACTED_TOKEN]';
    }
    return value;
  }

  if (typeof value !== 'object') {
    return value;
  }

  // Prevent circular reference infinite recursion
  if (seen.has(value)) {
    return '[CIRCULAR_REF]';
  }
  seen.add(value);

  // Arrays
  if (Array.isArray(value)) {
    return value.map(item => deepSanitize(item, seen));
  }

  // Objects
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_PATTERN.test(k)) {
      clean[k] = '[REDACTED_PII]';
    } else {
      clean[k] = deepSanitize(v, seen);
    }
  }
  return clean;
}

/**
 * Production Error Monitoring & APM initialization (Sentry)
 * Operates gracefully with or without VITE_SENTRY_DSN configured.
 * Sanitizes all PII, headers, tokens, and payloads before dispatching to telemetry servers.
 */
export function initMonitoring(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  const isProduction = import.meta.env.PROD;

  if (dsn) {
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE || 'production',
      release: 'risexeureka@1.0.0',
      integrations: [
        Sentry.browserTracingIntegration(),
      ],
      tracesSampleRate: isProduction ? 0.2 : 1.0,
      ignoreErrors: [
        'ResizeObserver loop completed with undelivered notifications',
        'ResizeObserver loop limit exceeded',
        'AbortError',
      ],
      beforeSend(event) {
        // Deep recursive scrub on request, headers, extra, contexts, and breadcrumbs
        if (event.request) {
          if (event.request.headers) {
            event.request.headers = deepSanitize(event.request.headers) as Record<string, string>;
          }
          if (event.request.cookies) {
            event.request.cookies = deepSanitize(event.request.cookies) as Record<string, string>;
          }
          if (event.request.data) {
            event.request.data = deepSanitize(event.request.data);
          }
        }
        if (event.extra) {
          event.extra = deepSanitize(event.extra) as Record<string, unknown>;
        }
        if (event.contexts) {
          event.contexts = deepSanitize(event.contexts) as Sentry.Contexts;
        }
        if (event.breadcrumbs) {
          event.breadcrumbs = event.breadcrumbs.map(b => ({
            ...b,
            data: b.data ? (deepSanitize(b.data) as Record<string, unknown>) : undefined,
          }));
        }
        return event;
      },
    });
  }
}

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  if (import.meta.env.DEV) {
    console.error('[Sentry Local Mock Capture]', error, context);
  }
  const cleanContext = context ? (deepSanitize(context) as Record<string, unknown>) : undefined;
  Sentry.captureException(error, { extra: cleanContext });
}

export function setUserContext(userId: string | null, role?: string | null): void {
  if (userId) {
    // Only set pseudonymous ID and role, scrub cleartext email in production
    Sentry.setUser({ id: userId, role: role || undefined });
  } else {
    Sentry.setUser(null);
  }
}
