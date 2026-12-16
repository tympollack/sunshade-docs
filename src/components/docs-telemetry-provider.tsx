'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnalyticsProvider, useAnalytics } from '@digitalcanopy/analytics/react';
import {
  DOCS_ANALYTICS_APP_ID,
  resolveDocsTelemetryConfig,
  type DocsTelemetryConfig,
} from '@/lib/analytics';

function DocsRoutePageview() {
  const pathname = usePathname() || '/';
  const analytics = useAnalytics();

  useEffect(() => {
    analytics.pageview(pathname);
  }, [analytics, pathname]);

  return null;
}

/**
 * Wraps the documentation portal in the cookieless AnalyticsProvider and
 * emits route-change pageviews to Hub /api/telemetry on allowlisted origins.
 */
export function DocsTelemetryProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<DocsTelemetryConfig>(() => resolveDocsTelemetryConfig());

  useEffect(() => {
    setConfig(resolveDocsTelemetryConfig());
  }, []);

  return (
    <AnalyticsProvider
      appId={DOCS_ANALYTICS_APP_ID}
      endpoint={config.endpoint}
      enabled={config.enabled}
      batchSize={5}
      flushIntervalMs={2500}
    >
      <DocsRoutePageview />
      {children}
    </AnalyticsProvider>
  );
}
