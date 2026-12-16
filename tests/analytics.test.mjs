import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createAnalyticsClient } from '@digitalcanopy/analytics';
import { AnalyticsProvider } from '@digitalcanopy/analytics/react';
import {
  DOCS_ANALYTICS_APP_ID,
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

describe('Docs cookieless telemetry endpoint resolution', () => {
  it('defaults to production Hub telemetry during SSR when env override is unset', () => {
    delete process.env.NEXT_PUBLIC_HUB_API_URL;
    delete globalThis.window;
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub.sunshade.icu/api/telemetry');
  });

  it('distinguishes production docs, staging docs, and Pages preview hostnames', () => {
    delete process.env.NEXT_PUBLIC_HUB_API_URL;

    globalThis.window = { location: { hostname: 'docs.sunshade.icu' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub.sunshade.icu/api/telemetry');

    globalThis.window = { location: { hostname: 'sunshade-docs.pages.dev' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub.sunshade.icu/api/telemetry');

    globalThis.window = { location: { hostname: 'docs-stag.sunshade.icu' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub-stag.sunshade.icu/api/telemetry');

    globalThis.window = { location: { hostname: 'staging.sunshade-docs.pages.dev' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub-stag.sunshade.icu/api/telemetry');

    globalThis.window = { location: { hostname: 'pr-12.sunshade-docs.pages.dev' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub-stag.sunshade.icu/api/telemetry');

    globalThis.window = { location: { hostname: 'localhost' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub-stag.sunshade.icu/api/telemetry');

    globalThis.window = { location: { hostname: '127.0.0.1' } };
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub-stag.sunshade.icu/api/telemetry');
  });

  it('respects explicit NEXT_PUBLIC_HUB_API_URL override and trims trailing slashes', () => {
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub-stag.sunshade.icu///';
    assert.equal(resolveDocsTelemetryEndpoint(), 'https://hub-stag.sunshade.icu/api/telemetry');
  });
});

describe('Docs cookieless analytics client and SSR provider', () => {
  it('renders children cleanly under SSR inside AnalyticsProvider', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        AnalyticsProvider,
        {
          appId: DOCS_ANALYTICS_APP_ID,
          endpoint: resolveDocsTelemetryEndpoint(),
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
});
