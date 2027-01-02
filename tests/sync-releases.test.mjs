import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  mergeReleasesIntoLockfile,
  renderChangelogMdx,
  sanitizeMdxProse,
  syncReleases,
} from '../scripts/sync-releases.mjs';

test('sanitizeMdxProse escapes JSX angle brackets and braces', () => {
  assert.equal(
    sanitizeMdxProse('Fixed <Component /> with {value}'),
    'Fixed &lt;Component /&gt; with &#123;value&#125;'
  );
});

test('mergeReleasesIntoLockfile updates deterministically and preserves $comment first', () => {
  const existing = {
    $comment: 'Release lockfile',
    'zeta-repo': { tag: 'v1.0.0', sha: 'aaa', released_at: '2026-12-01T00:00:00Z' },
    'alpha-repo': { tag: 'v0.0.0-unreleased', sha: 'bbb', released_at: null },
  };
  const { lockfile, changed } = mergeReleasesIntoLockfile(existing, [
    {
      slug: 'alpha-repo',
      tag: 'v1.1.0',
      sha: 'ccc',
      released_at: '2027-01-01T00:00:00Z',
    },
    {
      slug: 'zeta-repo',
      tag: 'v1.0.0',
      sha: 'aaa',
      released_at: '2026-12-01T00:00:00Z',
    },
  ]);

  assert.deepEqual(Object.keys(lockfile), ['$comment', 'alpha-repo', 'zeta-repo']);
  assert.equal(changed.length, 1);
  assert.equal(changed[0].slug, 'alpha-repo');
});

test('syncReleases supports --mock mode without mutating in dryRun and writes valid MDX', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-sync-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'repos.json'),
      JSON.stringify({ repos: [{ slug: 'sunshade-tracker', repo: 'tympollack/sunshade-tracker' }] })
    );
    fs.writeFileSync(
      path.join(tmpDir, 'docs-releases.json'),
      JSON.stringify({ $comment: 'test', 'sunshade-tracker': { tag: 'v0.0.0-unreleased', sha: '0', released_at: null } })
    );

    const dry = await syncReleases({ rootDir: tmpDir, mock: true, dryRun: true });
    assert.equal(dry.hasChanges, true);
    assert.equal(fs.existsSync(path.join(tmpDir, 'content/docs/changelog/index.mdx')), false);

    const applied = await syncReleases({ rootDir: tmpDir, mock: true, dryRun: false });
    assert.equal(applied.changedCount, 2);

    const mdx = fs.readFileSync(path.join(tmpDir, 'content/docs/changelog/index.mdx'), 'utf8');
    assert.ok(mdx.includes('title: "Ecosystem Release Changelog"'));
    assert.ok(mdx.includes('v1.4.0'));
    assert.ok(mdx.includes('@digitalcanopy/ui@0.7.2'));

    const emptyMdx = renderChangelogMdx([{ slug: 'a', tag: 'v0.0.0-unreleased', released_at: null }]);
    assert.ok(emptyMdx.includes('No published releases'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
