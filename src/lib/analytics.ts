export const DOCS_ANALYTICS_APP_ID = 'sunshade-docs';
export const PRODUCTION_HUB_API_URL = 'https://hub.sunshade.icu';
export const STAGING_HUB_API_URL = 'https://hub-stag.sunshade.icu';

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
