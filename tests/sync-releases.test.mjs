import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  fetchRepoReleases,
  mergeReleasesIntoHistory,
  renderChangelogMarkdown,
  sanitizeMarkdownProse,
  syncReleases,
} from '../scripts/sync-releases.mjs';

test('sanitizeMarkdownProse escapes angle brackets and braces', () => {
  assert.equal(
    sanitizeMarkdownProse('Fixed <Component /> with {value}'),
    'Fixed &lt;Component /&gt; with &#123;value&#125;'
  );
});

test('mergeReleasesIntoHistory retains multiple releases from the same repo across runs', () => {
  const existing = [
    { id: 1, slug: 'sunshade-packages', tag: '@digitalcanopy/ui@0.6.0', released_at: '2026-12-20T00:00:00Z', body: 'Initial.' },
  ];
  const { history, addedOrUpdated } = mergeReleasesIntoHistory(existing, [
    { id: 2, slug: 'sunshade-packages', tag: '@digitalcanopy/cadence@0.2.0', released_at: '2026-12-28T10:00:00Z', body: 'Cadence release.' },
    { id: 3, slug: 'sunshade-packages', tag: '@digitalcanopy/dramacast@0.2.0', released_at: '2026-12-28T12:00:00Z', body: 'Dramacast release.' },
  ]);

  assert.equal(history.length, 3);
  assert.equal(addedOrUpdated.length, 2);
  assert.ok(history.some((r) => r.tag === '@digitalcanopy/ui@0.6.0'));
  assert.ok(history.some((r) => r.tag === '@digitalcanopy/cadence@0.2.0'));
  assert.ok(history.some((r) => r.tag === '@digitalcanopy/dramacast@0.2.0'));
});

test('fetchRepoReleases paginates and skips drafts', async () => {
  const page1 = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    tag_name: `v1.0.${i}`,
    published_at: '2026-12-01T00:00:00Z',
    draft: i === 0,
    body: `note ${i}`,
  }));
  const page2 = [
    { id: 101, tag_name: 'v2.0.0', published_at: '2026-12-10T00:00:00Z', draft: false, body: 'major' },
  ];
  const fetchMock = async (url) => {
    const data = String(url).endsWith('&page=1') ? page1 : page2;
    return new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const releases = await fetchRepoReleases({ slug: 'demo', repo: 'org/demo' }, { fetchImpl: fetchMock });
  assert.equal(releases.length, 100);
  assert.ok(releases.some((r) => r.tag === 'v2.0.0'));
});

test('syncReleases keeps docs-releases.json untouched, emits plain .md, and detects stale changelog', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-sync-'));
  try {
    const lockfilePath = path.join(tmpDir, 'docs-releases.json');
    const originalLockfile = JSON.stringify({
      $comment: 'compiler-owned',
      'sunshade-tracker': { tag: 'v0.0.0-unreleased', sha: '0', released_at: null },
    }, null, 2);
    fs.writeFileSync(path.join(tmpDir, 'repos.json'), JSON.stringify({ repos: [] }));
    fs.writeFileSync(lockfilePath, originalLockfile);

    const dry = await syncReleases({ rootDir: tmpDir, mock: true, dryRun: true });
    assert.equal(dry.hasChanges, true);
    assert.equal(fs.existsSync(path.join(tmpDir, 'content/docs/changelog/index.md')), false);

    const applied = await syncReleases({ rootDir: tmpDir, mock: true, dryRun: false });
    assert.equal(applied.hasChanges, true);
    assert.equal(applied.changedCount, 3);
    assert.equal(fs.readFileSync(lockfilePath, 'utf8'), originalLockfile);

    const md = fs.readFileSync(path.join(tmpDir, 'content/docs/changelog/index.md'), 'utf8');
    assert.ok(md.includes('v1.4.0'));
    assert.ok(md.includes('@digitalcanopy/ui@0.7.2'));
    assert.ok(md.includes('@digitalcanopy/health@0.2.1'));

    // Re-running with matching files reports no change.
    const clean = await syncReleases({ rootDir: tmpDir, mock: true, dryRun: false });
    assert.equal(clean.hasChanges, false);

    // Corrupt/stale changelog triggers hasChanges even when history JSON matches.
    fs.writeFileSync(path.join(tmpDir, 'content/docs/changelog/index.md'), '# stale\n');
    const stale = await syncReleases({ rootDir: tmpDir, mock: true, dryRun: true });
    assert.equal(stale.hasChanges, true);
    assert.equal(stale.changelogChanged, true);
    assert.equal(stale.historyChanged, false);

    const emptyMd = renderChangelogMarkdown([{ slug: 'a', tag: 'v0.0.0-unreleased', released_at: null }]);
    assert.ok(emptyMd.includes('No published releases'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
