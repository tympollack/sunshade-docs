import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createAnalyticsClient } from '@digitalcanopy/analytics';
import { AnalyticsProvider } from '@digitalcanopy/analytics/react';
import {
  DOCS_ANALYTICS_APP_ID,
  resolveDocsTelemetryConfig,
  resolveDocsTelemetryEndpoint,
} from '../src/lib/analytics.ts';

const originalWindow = globalThis.window;
const originalFetch = globalThis.fetch;

afterEach(() => {
  delete process.env.NEXT_PUBLIC_HUB_API_URL;
  if (originalWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
  globalThis.fetch = originalFetch;
});

describe('Docs cookieless telemetry endpoint and origin gating', () => {
  it('defaults to production Hub endpoint with transmission disabled during SSR when env override is unset', () => {
    delete process.env.NEXT_PUBLIC_HUB_API_URL;
    delete globalThis.window;
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub.sunshade.icu/api/telemetry');
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub.sunshade.icu/api/telemetry',
      enabled: false,
    });
  });

  it('enables telemetry on Hub-allowlisted docs domains and disables un-allowlisted Pages/localhost origins', () => {
    delete process.env.NEXT_PUBLIC_HUB_API_URL;

    globalThis.window = { location: { hostname: 'docs.sunshade.icu' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub.sunshade.icu/api/telemetry',
      enabled: true,
    });

    globalThis.window = { location: { hostname: 'docs-stag.sunshade.icu' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub-stag.sunshade.icu/api/telemetry',
      enabled: true,
    });

    globalThis.window = { location: { hostname: 'sunshade-docs.pages.dev' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub.sunshade.icu/api/telemetry',
      enabled: false,
    });

    globalThis.window = { location: { hostname: 'staging.sunshade-docs.pages.dev' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub-stag.sunshade.icu/api/telemetry',
      enabled: false,
    });

    globalThis.window = { location: { hostname: 'pr-12.sunshade-docs.pages.dev' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub-stag.sunshade.icu/api/telemetry',
      enabled: false,
    });

    globalThis.window = { location: { hostname: 'localhost' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub-stag.sunshade.icu/api/telemetry',
      enabled: false,
    });

    globalThis.window = { location: { hostname: '127.0.0.1' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub-stag.sunshade.icu/api/telemetry',
      enabled: false,
    });
  });

  it('respects explicit NEXT_PUBLIC_HUB_API_URL override and enables telemetry', () => {
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub-stag.sunshade.icu///';
    globalThis.window = { location: { hostname: 'localhost' } };
    assert.deepEqual(resolveDocsTelemetryConfig(), {
      endpoint: 'https://hub-stag.sunshade.icu/api/telemetry',
      enabled: true,
    });
  });
});

describe('Docs cookieless analytics client and SSR provider', () => {
  it('renders children cleanly under SSR inside AnalyticsProvider', () => {
    const config = resolveDocsTelemetryConfig();
    const html = renderToStaticMarkup(
      React.createElement(
        AnalyticsProvider,
        {
          appId: DOCS_ANALYTICS_APP_ID,
          endpoint: config.endpoint,
          enabled: config.enabled,
          batchSize: 5,
          flushIntervalMs: 2500,
        },
        React.createElement('div', null, 'SunShade Docs Shell')
      )
    );

    assert.ok(html.includes('SunShade Docs Shell'));
  });

  it('posts cookieless pageviews with credentials omitted and blocks PII payloads', async () => {
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ accepted: 1 }), { status: 202 });
    };

    const client = createAnalyticsClient({
      appId: DOCS_ANALYTICS_APP_ID,
      endpoint: 'https://hub.sunshade.icu/api/telemetry',
      batchSize: 1,
      offlineQueue: false,
    });

    assert.equal(client.track('doc_search', { email: 'user@example.com' }), false);
    assert.equal(client.track('doc_search', { session_id: 'secret' }), false);
    assert.equal(client.pageview('/docs/shared-architecture/auth-sso?token=abc#hash'), true);

    await client.teardown();

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://hub.sunshade.icu/api/telemetry');
    assert.equal(calls[0].init.credentials, 'omit');
    const body = JSON.parse(calls[0].init.body);
    assert.equal(body.events.length, 1);
    assert.equal(body.events[0].name, 'pageview');
    assert.equal(body.events[0].appId, 'sunshade-docs');
    assert.equal(body.events[0].path, '/docs/shared-architecture/auth-sso');
  });

  it('does not dispatch fetch calls when telemetry is disabled on un-allowlisted origins', async () => {
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ accepted: 1 }), { status: 202 });
    };

    globalThis.window = { location: { hostname: 'sunshade-docs.pages.dev' } };
    const config = resolveDocsTelemetryConfig();
    const client = createAnalyticsClient({
      appId: DOCS_ANALYTICS_APP_ID,
      endpoint: config.endpoint,
      enabled: config.enabled,
      batchSize: 1,
      offlineQueue: false,
    });

    assert.equal(client.enabled, false);
    assert.equal(client.pageview('/docs'), false);
    await client.teardown();
    assert.equal(calls.length, 0);
  });
});
