export const DOCS_ANALYTICS_APP_ID = 'sunshade-docs';
export const PRODUCTION_HUB_API_URL = 'https://hub.sunshade.icu';
export const STAGING_HUB_API_URL = 'https://hub-stag.sunshade.icu';

const HUB_ALLOWLISTED_DOCS_HOSTS = new Set(['docs.sunshade.icu', 'docs-stag.sunshade.icu']);

export interface DocsTelemetryConfig {
  endpoint: string;
  enabled: boolean;
}

/**
 * Resolves the Hub cookieless telemetry endpoint based on explicit env override
 * or the active browser hostname, routing staging and preview origins to hub-stag.
 */
export function resolveDocsTelemetryEndpoint(): string {
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_HUB_API_URL?.trim() : undefined;
  if (configured) {
    return `${configured.replace(/\/+$/, '')}/api/telemetry`;
  }

  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  if (host === 'docs.sunshade.icu' || host === 'sunshade-docs.pages.dev') {
    return `${PRODUCTION_HUB_API_URL}/api/telemetry`;
  }

  const isStaging =
    host.includes('-stag') ||
    host.includes('staging') ||
    host.endsWith('.pages.dev') ||
    host === 'localhost' ||
    host === '127.0.0.1';

  return isStaging
    ? `${STAGING_HUB_API_URL}/api/telemetry`
    : `${PRODUCTION_HUB_API_URL}/api/telemetry`;
}

/**
 * Resolves both the Hub telemetry endpoint and whether client telemetry should
 * transmit from the current origin. Only origins allowlisted by Hub CORS
 * (docs.sunshade.icu, docs-stag.sunshade.icu) or explicit NEXT_PUBLIC_HUB_API_URL
 * overrides emit requests so *.pages.dev previews and localhost do not trigger
 * blocked cross-origin preflights.
 */
export function resolveDocsTelemetryConfig(): DocsTelemetryConfig {
  const endpoint = resolveDocsTelemetryEndpoint();
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_HUB_API_URL?.trim() : undefined;
  if (configured) {
    return { endpoint, enabled: true };
  }

  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  return {
    endpoint,
    enabled: HUB_ALLOWLISTED_DOCS_HOSTS.has(host),
  };
}
