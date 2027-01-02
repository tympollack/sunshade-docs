#!/usr/bin/env node
/**
 * Weekly GitHub Release Tag Digest Synchronizer (TASK-OPS-DOCS-RELEASE-DIGEST)
 *
 * Queries GitHub Releases API across configured ecosystem repos (repos.json),
 * deterministically updates docs-releases.json, and maintains a chronological
 * plain-language MDX changelog at content/docs/changelog/index.mdx.
 *
 * Flags:
 *   --mock      Use deterministic fixture release payloads (no network calls)
 *   --dry-run   Compute changes and report without writing files
 *   --json      Print structured JSON summary
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

export const MOCK_RELEASES = [
  {
    slug: 'sunshade-tracker',
    repo: 'tympollack/sunshade-tracker',
    tag: 'v1.4.0',
    sha: '1111111111111111111111111111111111111111',
    released_at: '2027-01-01T18:00:00Z',
    body: 'Added weekly ecosystem health sweep, canopy namespace scanner, and rolling-wave sprint pull CLI.',
  },
  {
    slug: 'sunshade-packages',
    repo: 'tympollack/sunshade-packages',
    tag: '@digitalcanopy/ui@0.7.2',
    sha: '2222222222222222222222222222222222222222',
    released_at: '2026-12-28T15:30:00Z',
    body: 'Improved mobile tap target defaults and shared accessibility audit checks.',
  },
];

/**
 * Strip JSX-unsafe characters and normalize release note prose for MDX.
 * @param {string} raw
 */
export function sanitizeMdxProse(raw) {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'))
    .replace(/[{}]/g, (ch) => (ch === '{' ? '&#123;' : '&#125;'))
    .trim();
}

/**
 * Deterministically sort an object's keys alphabetically while preserving optional $comment first.
 * @param {Record<string, unknown>} obj
 */
export function sortLockfile(obj) {
  /** @type {Record<string, unknown>} */
  const sorted = {};
  if (Object.prototype.hasOwnProperty.call(obj, '$comment')) {
    sorted.$comment = obj.$comment;
  }
  const keys = Object.keys(obj)
    .filter((k) => k !== '$comment')
    .sort((a, b) => a.localeCompare(b));
  for (const key of keys) {
    sorted[key] = obj[key];
  }
  return sorted;
}

/**
 * Fetch latest published GitHub Release for a single repo.
 * @param {{ slug: string, repo: string }} entry
 * @param {{ token?: string, fetchImpl?: typeof fetch }} options
 */
export async function fetchLatestRelease(entry, options = {}) {
  const fetchFn = options.fetchImpl || globalThis.fetch;
  /** @type {Record<string, string>} */
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'sunshade-docs-release-digest',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetchFn(`https://api.github.com/repos/${entry.repo}/releases/latest`, {
    headers,
  });
  if (res.status === 404 || !res.ok) return null;
  const data = await res.json();
  if (!data?.tag_name) return null;

  return {
    slug: entry.slug,
    repo: entry.repo,
    tag: String(data.tag_name),
    sha: data.target_commitish ? String(data.target_commitish) : null,
    released_at: data.published_at ? String(data.published_at) : null,
    body: data.body ? String(data.body) : '',
  };
}

/**
 * Apply discovered release entries to the lockfile object deterministically.
 * @param {Record<string, any>} existingLockfile
 * @param {Array<{ slug: string, repo?: string, tag: string, sha: string | null, released_at: string | null, body?: string }>} releases
 */
export function mergeReleasesIntoLockfile(existingLockfile, releases) {
  const nextLockfile = { ...existingLockfile };
  const changed = [];

  for (const rel of releases) {
    const prev = existingLockfile[rel.slug];
    const hasChanged =
      !prev ||
      prev.tag !== rel.tag ||
      (rel.released_at && prev.released_at !== rel.released_at);

    if (hasChanged) {
      changed.push(rel);
      nextLockfile[rel.slug] = {
        tag: rel.tag,
        sha: rel.sha || prev?.sha || null,
        released_at: rel.released_at || prev?.released_at || null,
      };
    }
  }

  return {
    lockfile: sortLockfile(nextLockfile),
    changed,
  };
}

/**
 * Render chronological plain-language MDX changelog page.
 * @param {Array<{ slug: string, repo?: string, tag: string, released_at: string | null, body?: string }>} entries
 */
export function renderChangelogMdx(entries) {
  const published = entries
    .filter((e) => e.tag && e.tag !== 'v0.0.0-unreleased')
    .sort((a, b) => {
      const timeA = a.released_at ? Date.parse(a.released_at) : 0;
      const timeB = b.released_at ? Date.parse(b.released_at) : 0;
      if (timeA !== timeB) return timeB - timeA;
      return a.slug.localeCompare(b.slug);
    });

  const lines = [
    '---',
    'title: "Ecosystem Release Changelog"',
    'description: "Chronological digest of published GitHub Releases across SunShade repositories."',
    '---',
    '',
    'This changelog is updated automatically from published GitHub Release tags.',
    '',
  ];

  if (published.length === 0) {
    lines.push('No published releases have been recorded yet.');
    lines.push('');
    return lines.join('\n');
  }

  for (const rel of published) {
    const dateLabel = rel.released_at
      ? rel.released_at.slice(0, 10)
      : 'Undated';
    lines.push(`## ${rel.slug} — \`${rel.tag}\` (${dateLabel})`);
    lines.push('');
    const cleanBody = sanitizeMdxProse(rel.body || '');
    if (cleanBody) {
      lines.push(cleanBody);
    } else {
      lines.push(`Published release \`${rel.tag}\` for \`${rel.slug}\`.`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Synchronize docs-releases.json and content/docs/changelog/index.mdx.
 * @param {{
 *   rootDir?: string,
 *   mock?: boolean,
 *   dryRun?: boolean,
 *   token?: string,
 *   fetchImpl?: typeof fetch,
 *   mockReleases?: typeof MOCK_RELEASES
 * }} [options]
 */
export async function syncReleases(options = {}) {
  const rootDir = options.rootDir || DEFAULT_ROOT;
  const reposPath = path.join(rootDir, 'repos.json');
  const lockfilePath = path.join(rootDir, 'docs-releases.json');
  const changelogPath = path.join(rootDir, 'content', 'docs', 'changelog', 'index.mdx');

  const registry = fs.existsSync(reposPath)
    ? JSON.parse(fs.readFileSync(reposPath, 'utf8'))
    : { repos: [] };
  const existingLockfile = fs.existsSync(lockfilePath)
    ? JSON.parse(fs.readFileSync(lockfilePath, 'utf8'))
    : {};

  let discovered = [];
  if (options.mock) {
    discovered = options.mockReleases || MOCK_RELEASES;
  } else {
    const repos = Array.isArray(registry.repos) ? registry.repos : [];
    const results = await Promise.all(
      repos.map((entry) => fetchLatestRelease(entry, { token: options.token, fetchImpl: options.fetchImpl }))
    );
    discovered = results.filter(Boolean);
  }

  const { lockfile, changed } = mergeReleasesIntoLockfile(existingLockfile, discovered);

  // Merge existing published tags with newly discovered release bodies for changelog rendering.
  const bodyBySlugTag = new Map(
    discovered.map((r) => [`${r.slug}@${r.tag}`, r.body || ''])
  );
  const changelogEntries = Object.entries(lockfile)
    .filter(([k, v]) => k !== '$comment' && v && typeof v === 'object')
    .map(([slug, v]) => ({
      slug,
      tag: v.tag,
      released_at: v.released_at || null,
      body: bodyBySlugTag.get(`${slug}@${v.tag}`) || '',
    }));

  const mdx = renderChangelogMdx(changelogEntries);

  if (!options.dryRun) {
    fs.writeFileSync(lockfilePath, JSON.stringify(lockfile, null, 2) + '\n', 'utf8');
    fs.mkdirSync(path.dirname(changelogPath), { recursive: true });
    fs.writeFileSync(changelogPath, mdx, 'utf8');
  }

  return {
    changedCount: changed.length,
    changed: changed.map((c) => ({ slug: c.slug, tag: c.tag, released_at: c.released_at })),
    lockfilePath,
    changelogPath,
    hasChanges: changed.length > 0,
  };
}

export async function main(argv = process.argv.slice(2)) {
  const mock = argv.includes('--mock');
  const dryRun = argv.includes('--dry-run');
  const json = argv.includes('--json');
  const token = process.env.GH_SUBMODULE_TOKEN || process.env.GITHUB_TOKEN || '';

  const result = await syncReleases({ mock, dryRun, token });

  const ghOutput = process.env.GITHUB_OUTPUT;
  if (ghOutput) {
    fs.appendFileSync(ghOutput, `has_changes=${result.hasChanges}\n`);
    fs.appendFileSync(ghOutput, `changed_count=${result.changedCount}\n`);
  }

  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(
      `[sync-releases] ${dryRun ? 'Dry-run: ' : ''}${result.changedCount} updated release(s) detected.`
    );
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
