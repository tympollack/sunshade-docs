#!/usr/bin/env node
/**
 * Weekly GitHub Release Tag Digest Synchronizer (TASK-OPS-DOCS-RELEASE-DIGEST)
 *
 * Queries paginated GitHub Releases across configured ecosystem repos (repos.json),
 * persists cumulative release history in its own digest-owned store
 * (`content/docs/changelog/releases-history.json`, leaving `docs-releases.json`
 * strictly owned by `scripts/compile-docs.mjs`), and renders a chronological
 * plain-Markdown changelog (`content/docs/changelog/index.md` — never executable MDX).
 *
 * Flags:
 *   --mock      Use deterministic fixture release payloads (no network calls)
 *   --dry-run   Compute changes and report without writing files
 *   --json      Print structured JSON summary
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')),
  '..'
);

const MAX_RELEASE_PAGES = 5;

export const MOCK_RELEASES = [
  {
    id: 1001,
    slug: 'sunshade-tracker',
    repo: 'tympollack/sunshade-tracker',
    tag: 'v1.4.0',
    released_at: '2027-01-01T18:00:00Z',
    body: 'Added weekly ecosystem health sweep, canopy namespace scanner, and rolling-wave sprint pull CLI.',
  },
  {
    id: 1002,
    slug: 'sunshade-packages',
    repo: 'tympollack/sunshade-packages',
    tag: '@digitalcanopy/ui@0.7.2',
    released_at: '2026-12-28T15:30:00Z',
    body: 'Improved mobile tap target defaults and shared accessibility audit checks.',
  },
  {
    id: 1003,
    slug: 'sunshade-packages',
    repo: 'tympollack/sunshade-packages',
    tag: '@digitalcanopy/health@0.2.1',
    released_at: '2026-12-28T16:00:00Z',
    body: 'Included build metadata commitSha in health probe payload.',
  },
];

/**
 * Normalize and escape HTML/JSX angle brackets and braces so plain-markdown
 * release prose renders safely without breaking Fumadocs or injecting markup.
 * @param {string} raw
 */
export function sanitizeMarkdownProse(raw) {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'))
    .replace(/[{}]/g, (ch) => (ch === '{' ? '&#123;' : '&#125;'))
    .trim();
}

/**
 * Backwards-compatible alias.
 */
export const sanitizeMdxProse = sanitizeMarkdownProse;

/**
 * Fetch paginated published GitHub Releases for a single repo.
 * @param {{ slug: string, repo: string }} entry
 * @param {{ token?: string, fetchImpl?: typeof fetch, maxPages?: number }} options
 */
export async function fetchRepoReleases(entry, options = {}) {
  const fetchFn = options.fetchImpl || globalThis.fetch;
  const maxPages = options.maxPages ?? MAX_RELEASE_PAGES;
  /** @type {Record<string, string>} */
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'sunshade-docs-release-digest',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const collected = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchFn(
      `https://api.github.com/repos/${entry.repo}/releases?per_page=100&page=${page}`,
      { headers }
    );
    if (res.status === 404 || !res.ok) break;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) break;

    for (const rel of data) {
      if (rel?.draft || !rel?.tag_name) continue;
      collected.push({
        id: typeof rel.id === 'number' ? rel.id : null,
        slug: entry.slug,
        repo: entry.repo,
        tag: String(rel.tag_name),
        released_at: rel.published_at ? String(rel.published_at) : null,
        body: rel.body ? String(rel.body) : '',
      });
    }

    if (data.length < 100) break;
  }

  return collected;
}

/**
 * Merge newly fetched releases into the cumulative digest history keyed by
 * `${slug}@${tag}` so multiple releases per repo and prior entries are retained.
 * @param {Array<any>} existingHistory
 * @param {Array<any>} fetchedReleases
 */
export function mergeReleasesIntoHistory(existingHistory, fetchedReleases) {
  const map = new Map();
  for (const item of existingHistory) {
    if (!item || !item.slug || !item.tag) continue;
    map.set(`${item.slug}@${item.tag}`, item);
  }

  const addedOrUpdated = [];
  for (const rel of fetchedReleases) {
    if (!rel || !rel.slug || !rel.tag || rel.tag === 'v0.0.0-unreleased') continue;
    const key = `${rel.slug}@${rel.tag}`;
    const prev = map.get(key);
    const next = {
      id: rel.id ?? prev?.id ?? null,
      slug: rel.slug,
      repo: rel.repo || prev?.repo || null,
      tag: rel.tag,
      released_at: rel.released_at || prev?.released_at || null,
      body: rel.body !== undefined ? rel.body : (prev?.body || ''),
    };
    const isDifferent =
      !prev ||
      prev.released_at !== next.released_at ||
      (prev.body || '') !== (next.body || '');
    if (isDifferent) {
      addedOrUpdated.push(next);
    }
    map.set(key, next);
  }

  const history = [...map.values()].sort((a, b) => {
    const timeA = a.released_at ? Date.parse(a.released_at) : 0;
    const timeB = b.released_at ? Date.parse(b.released_at) : 0;
    if (timeA !== timeB) return timeB - timeA;
    if (a.slug !== b.slug) return a.slug.localeCompare(b.slug);
    return b.tag.localeCompare(a.tag);
  });

  return { history, addedOrUpdated };
}

/**
 * Render chronological plain-Markdown changelog page (`.md`, never executable `.mdx`).
 * @param {Array<{ slug: string, tag: string, released_at: string | null, body?: string }>} entries
 */
export function renderChangelogMarkdown(entries) {
  const published = entries
    .filter((e) => e.tag && e.tag !== 'v0.0.0-unreleased')
    .sort((a, b) => {
      const timeA = a.released_at ? Date.parse(a.released_at) : 0;
      const timeB = b.released_at ? Date.parse(b.released_at) : 0;
      if (timeA !== timeB) return timeB - timeA;
      if (a.slug !== b.slug) return a.slug.localeCompare(b.slug);
      return b.tag.localeCompare(a.tag);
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
    const dateLabel = rel.released_at ? rel.released_at.slice(0, 10) : 'Undated';
    lines.push(`## ${rel.slug} — \`${rel.tag}\` (${dateLabel})`);
    lines.push('');
    const cleanBody = sanitizeMarkdownProse(rel.body || '');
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
 * Seed initial digest history from existing `docs-releases.json` ONLY when
 * `releases-history.json` does not exist yet (never writes to `docs-releases.json`).
 */
function loadInitialHistory(rootDir, historyPath) {
  if (fs.existsSync(historyPath)) {
    const parsed = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  }
  const lockfilePath = path.join(rootDir, 'docs-releases.json');
  if (!fs.existsSync(lockfilePath)) return [];
  const lockfile = JSON.parse(fs.readFileSync(lockfilePath, 'utf8'));
  const seeded = [];
  for (const [slug, meta] of Object.entries(lockfile)) {
    if (slug === '$comment' || !meta || typeof meta !== 'object') continue;
    const tag = /** @type {any} */ (meta).tag;
    if (tag && tag !== 'v0.0.0-unreleased') {
      seeded.push({
        id: null,
        slug,
        repo: null,
        tag,
        released_at: /** @type {any} */ (meta).released_at || null,
        body: '',
      });
    }
  }
  return seeded;
}

/**
 * Synchronize digest-owned `releases-history.json` and plain-Markdown `index.md`.
 * Leaves `docs-releases.json` untouched so `scripts/compile-docs.mjs` remains its
 * sole writer. Sets `hasChanges` based on actual file content diffs.
 */
export async function syncReleases(options = {}) {
  const rootDir = options.rootDir || DEFAULT_ROOT;
  const reposPath = path.join(rootDir, 'repos.json');
  const changelogDir = path.join(rootDir, 'content', 'docs', 'changelog');
  const historyPath = path.join(changelogDir, 'releases-history.json');
  const changelogPath = path.join(changelogDir, 'index.md');

  const registry = fs.existsSync(reposPath)
    ? JSON.parse(fs.readFileSync(reposPath, 'utf8'))
    : { repos: [] };

  const existingHistory = loadInitialHistory(rootDir, historyPath);

  let discovered = [];
  if (options.mock) {
    discovered = options.mockReleases || MOCK_RELEASES;
  } else {
    const repos = Array.isArray(registry.repos) ? registry.repos : [];
    const perRepo = await Promise.all(
      repos.map((entry) =>
        fetchRepoReleases(entry, { token: options.token, fetchImpl: options.fetchImpl })
      )
    );
    discovered = perRepo.flat();
  }

  const { history, addedOrUpdated } = mergeReleasesIntoHistory(existingHistory, discovered);
  const nextHistoryText = JSON.stringify(history, null, 2) + '\n';
  const nextMarkdown = renderChangelogMarkdown(history);

  const prevHistoryText = fs.existsSync(historyPath)
    ? fs.readFileSync(historyPath, 'utf8')
    : '';
  const prevMarkdown = fs.existsSync(changelogPath)
    ? fs.readFileSync(changelogPath, 'utf8')
    : '';

  const historyChanged = nextHistoryText !== prevHistoryText;
  const changelogChanged = nextMarkdown !== prevMarkdown;
  const hasChanges = historyChanged || changelogChanged;

  if (!options.dryRun && hasChanges) {
    fs.mkdirSync(changelogDir, { recursive: true });
    fs.writeFileSync(historyPath, nextHistoryText, 'utf8');
    fs.writeFileSync(changelogPath, nextMarkdown, 'utf8');
  }

  return {
    changedCount: addedOrUpdated.length,
    historyChanged,
    changelogChanged,
    hasChanges,
    historyPath,
    changelogPath,
    totalReleases: history.length,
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
      `[sync-releases] ${dryRun ? 'Dry-run: ' : ''}hasChanges=${result.hasChanges} (${result.changedCount} new/updated, ${result.totalReleases} total).`
    );
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
