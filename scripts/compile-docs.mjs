#!/usr/bin/env node
/**
 * SunShade Docs Compiler (release-pegged, pull-and-compile).
 *
 * Centralized documentation engine for docs.sunshade.icu. Product repositories
 * require zero documentation plumbing: this script discovers GitHub Releases or
 * SemVer tags, shallow-clones the exact tagged tree, extracts narrative markdown
 * and code-first reference documentation, generates navigation metadata, writes
 * tag-to-tag "What's New" digests, and refreshes the Living Binder index.
 *
 * Flags:
 *   --check       Fast release discovery only. Exit 0 after writing has_changes
 *                 to $GITHUB_OUTPUT (or stdout) without cloning anything.
 *   --force       Compile even if every release matches docs-releases.json.
 *   --if-missing  Skip the entire compile when compiled output already exists
 *                 for every repo (local-dev convenience for prebuild).
 *
 * Design notes:
 * - Emitted files use the `.md` extension so fumadocs-mdx processes them with
 *   the plain-markdown formatter (`format: "md"`), meaning raw upstream prose
 *   can never crash MDX compilation with unescaped JSX characters.
 * - Clones are `--depth 1` single-branch/tag checkouts: extraction only needs
 *   the tagged tree. Changelogs come from the GitHub Compare API, so no deep
 *   history is required and shallow-clone staleness bugs are impossible.
 * - Output directories are wiped before regeneration so upstream deletions
 *   never linger as zombie pages.
 */
import { execFileSync, execSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const CACHE_DIR = join(ROOT_DIR, '.cache', 'repos');
const APPS_OUT_DIR = join(ROOT_DIR, 'content', 'docs', 'apps');
const WHATS_NEW_DIR = join(ROOT_DIR, 'content', 'docs', 'whats-new');
const REGISTRY_PATH = join(ROOT_DIR, 'repos.json');
const LOCKFILE_PATH = join(ROOT_DIR, 'docs-releases.json');
const LLMS_TXT_PATH = join(ROOT_DIR, 'public', 'llms.txt');
const MANIFEST_PATH = join(ROOT_DIR, '.cache', 'compile-manifest.json');

const FLAGS = {
  check: process.argv.includes('--check'),
  force: process.argv.includes('--force'),
  ifMissing: process.argv.includes('--if-missing'),
};

const UNRELEASED_TAG = 'v0.0.0-unreleased';
const SEMVER_TAG_RE = /^v?\d+\.\d+\.\d+/i;
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

// =============================================================================
// Small utilities
// =============================================================================

function log(msg) {
  console.log(`[compile-docs] ${msg}`);
}

function warn(msg) {
  console.warn(`[compile-docs] Warning: ${msg}`);
}

function posixPath(p) {
  return p.replace(/\\/g, '/');
}

function formatName(str) {
  return str
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function yamlEscape(str) {
  return String(str).replace(/["\\]/g, '\\$&');
}

function runGit(args, cwd, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (err) {
    if (allowFail) return null;
    throw err;
  }
}

/**
 * Strip credential material out of any string before it is printed or thrown.
 */
function sanitizeSecrets(text, token) {
  if (!token) return text;
  return String(text).split(token).join('***');
}

// =============================================================================
// Markdown Sanitization
// =============================================================================

// Fenced-code languages that Shiki (via fumadocs rehype-code) can highlight.
// Anything outside this set is downgraded to `text` so upstream prose can never
// break the static build. Checked lazily against the installed shiki bundle
// when node_modules is available; this list is the offline fallback.
const FALLBACK_KNOWN_FENCE_LANGS = new Set([
  '', 'text', 'plaintext', 'txt', 'bash', 'sh', 'shell', 'shellscript', 'zsh', 'fish',
  'powershell', 'ps1', 'bat', 'cmd', 'console', 'json', 'jsonc', 'json5', 'yaml', 'yml',
  'toml', 'ini', 'xml', 'html', 'css', 'scss', 'less', 'js', 'jsx', 'ts', 'tsx',
  'javascript', 'typescript', 'mts', 'cts', 'mjs', 'cjs', 'vue', 'svelte', 'astro',
  'python', 'py', 'ruby', 'rb', 'go', 'rust', 'rs', 'java', 'kotlin', 'kt', 'swift',
  'c', 'h', 'cpp', 'c++', 'cc', 'cxx', 'hpp', 'cs', 'csharp', 'php', 'dart', 'lua',
  'sql', 'prisma', 'graphql', 'gql', 'docker', 'dockerfile', 'makefile', 'make', 'cmake',
  'markdown', 'md', 'mdx', 'diff', 'patch', 'regex', 'regexp', 'latex', 'tex', 'r',
  'scala', 'clojure', 'elixir', 'erlang', 'haskell', 'hs', 'perl', 'nginx', 'apache',
  'terraform', 'hcl', 'proto', 'protobuf', 'wasm', 'wat', 'zig', 'csv', 'tsv', 'log',
  'dotenv', 'properties', 'csv', 'handlebars', 'hbs', 'jinja', 'liquid', 'twig',
]);

// Renames that preserve useful highlighting before falling back to plain text.
const FENCE_LANG_RENAMES = {
  env: 'bash',
  shell: 'bash',
  'c++': 'cpp',
};

let shikiLangsPromise = null;
async function knownFenceLangs() {
  if (!shikiLangsPromise) {
    shikiLangsPromise = (async () => {
      try {
        const shiki = await import('shiki');
        return new Set([...Object.keys(shiki.bundledLanguages), ...FALLBACK_KNOWN_FENCE_LANGS]);
      } catch {
        return FALLBACK_KNOWN_FENCE_LANGS;
      }
    })();
  }
  return shikiLangsPromise;
}

/**
 * Rewrite fenced-code info strings whose language Shiki cannot highlight so
 * extracted upstream markdown never crashes the MDX build. The first token of
 * the info string is the language; everything after it (titles, line numbers)
 * is preserved.
 */
async function sanitizeFenceLangs(markdown) {
  const known = await knownFenceLangs();
  return markdown.replace(/^(`{3,})([^\s`{]*)([^\n]*)$/gm, (match, ticks, lang, rest) => {
    if (!lang) return match;
    const lower = lang.toLowerCase();
    if (known.has(lower)) return match;
    const renamed = FENCE_LANG_RENAMES[lower];
    if (renamed) return `${ticks}${renamed}${rest}`;
    return `${ticks}text${rest}`;
  });
}

// =============================================================================
// Auth & GitHub API
// =============================================================================

function resolveToken() {
  if (process.env.GH_SUBMODULE_TOKEN) return process.env.GH_SUBMODULE_TOKEN;
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    const token = execSync('gh auth token', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (token) return token;
  } catch {
    // gh CLI not available or not authenticated; fall through to anonymous access.
  }
  return null;
}

async function githubApi(path, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'sunshade-docs-compiler',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (res.status === 404) return { ok: false, status: 404, data: null };
  if (!res.ok) {
    return { ok: false, status: res.status, data: null };
  }
  return { ok: true, status: res.status, data: await res.json() };
}

// =============================================================================
// Stage 1: Release discovery
// =============================================================================

async function discoverRelease(entry, token) {
  const { repo } = entry;

  const repoInfo = await githubApi(`/repos/${repo}`, token);
  if (!repoInfo.ok) {
    return { skip: true, reason: `repo inaccessible (HTTP ${repoInfo.status})` };
  }
  const defaultBranch = repoInfo.data.default_branch || 'main';

  // 1. Prefer the latest published GitHub Release.
  const release = await githubApi(`/repos/${repo}/releases/latest`, token);
  if (release.ok && release.data?.tag_name) {
    return {
      skip: false,
      tag: release.data.tag_name,
      ref: release.data.tag_name,
      releaseBody: release.data.body || '',
      releasedAt: release.data.published_at || null,
      defaultBranch,
    };
  }

  // 2. Otherwise look for the newest SemVer tag.
  const tags = await githubApi(`/repos/${repo}/tags?per_page=10`, token);
  if (tags.ok && Array.isArray(tags.data)) {
    const semverTag = tags.data.find((t) => SEMVER_TAG_RE.test(t.name));
    if (semverTag) {
      return {
        skip: false,
        tag: semverTag.name,
        ref: semverTag.name,
        releaseBody: '',
        releasedAt: null,
        defaultBranch,
      };
    }
  }

  // 3. Otherwise track the default branch HEAD as unreleased.
  const branchInfo = await githubApi(`/repos/${repo}/branches/${defaultBranch}`, token);
  if (branchInfo.ok && branchInfo.data?.commit?.sha) {
    return {
      skip: false,
      tag: UNRELEASED_TAG,
      ref: defaultBranch,
      sha: branchInfo.data.commit.sha,
      releaseBody: '',
      releasedAt: null,
      committedAt: branchInfo.data.commit?.commit?.committer?.date || null,
      defaultBranch,
    };
  }

  return { skip: true, reason: 'no release, tag, or branch HEAD resolvable' };
}

async function resolveRefMeta(repo, ref, token) {
  const out = await githubApi(`/repos/${repo}/commits/${encodeURIComponent(ref)}`, token);
  if (!out.ok) return { sha: null, committedAt: null };
  return {
    sha: out.data?.sha || null,
    committedAt: out.data?.commit?.committer?.date || null,
  };
}

// =============================================================================
// Stage 2: Exact tag checkout
// =============================================================================

function cloneRepoTree(entry, discovery, token) {
  const cachePath = join(CACHE_DIR, entry.slug);
  const stampPath = join(cachePath, '.compile-ref');

  // Resolve the SHA once so cache reuse is keyed on content, not ref names.
  const stamp = `${discovery.ref}@${discovery.sha || 'unknown'}`;
  if (existsSync(stampPath) && readFileSync(stampPath, 'utf8') === stamp && readdirSync(cachePath).length > 2) {
    return { cachePath, reused: true };
  }

  rmSync(cachePath, { recursive: true, force: true });
  mkdirSync(cachePath, { recursive: true });

  const authUrl = token
    ? `https://x-access-token:${token}@github.com/${entry.repo}.git`
    : `https://github.com/${entry.repo}.git`;

  try {
    execFileSync(
      'git',
      [
        'clone',
        '--depth',
        '1',
        '--single-branch',
        '--branch',
        discovery.ref,
        authUrl,
        cachePath,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    );
  } catch (err) {
    const cleanMsg = sanitizeSecrets(err.message || 'clone failed', token);
    throw new Error(`git clone of ${entry.repo}@${discovery.ref} failed: ${cleanMsg}`);
  }

  // Remove the .git directory: the cache is a plain tree, never a working repo.
  // This prevents accidental credential leakage through stored remote URLs.
  rmSync(join(cachePath, '.git'), { recursive: true, force: true });
  writeFileSync(stampPath, stamp, 'utf8');
  return { cachePath, reused: false };
}

// =============================================================================
// Frontmatter helpers
// =============================================================================

function parseFrontmatter(content) {
  const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { has: false, yaml: '', title: '', description: '', extraKeys: '' };
  const yaml = match[1];
  const titleMatch = yaml.match(/^\s*title\s*:\s*["']?([^"'\r\n]+?)["']?\s*$/m);
  const descMatch = yaml.match(/^\s*description\s*:\s*["']?([^"'\r\n]+?)["']?\s*$/m);
  // Preserve any non-title/description keys so we do not destroy data on re-emit.
  const extraKeys = yaml
    .split(/\r?\n/)
    .filter((line) => line.trim() && !/^\s*(title|description)\s*:/.test(line))
    .join('\n');
  return {
    has: true,
    yaml,
    title: titleMatch ? titleMatch[1].trim() : '',
    description: descMatch ? descMatch[1].trim() : '',
    extraKeys,
  };
}

function stripFrontmatter(content) {
  return content.replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*\r?\n?/, '');
}

function firstHeading(content) {
  const m = content.match(/^#\s+(.+)$/m);
  return m ? m[1].trim().replace(/["\\]/g, '') : '';
}

function buildFrontmatter({ title, description, version }) {
  const lines = ['---', `title: "${yamlEscape(title)}"`];
  if (description) lines.push(`description: "${yamlEscape(description)}"`);
  if (version) lines.push(`version: "${yamlEscape(version)}"`);
  lines.push('---', '');
  return lines.join('\n') + '\n';
}

// =============================================================================
// Stage 3a: Narrative markdown extraction
// =============================================================================

function collectNarrativeFiles(cachePath) {
  const results = [];
  const rootFiles = ['README.md', 'ARCHITECTURE.md', 'AGENTS.md', 'CONTRIBUTING.md'];
  for (const name of rootFiles) {
    const p = join(cachePath, name);
    if (existsSync(p)) results.push({ upstreamPath: name, absPath: p, kind: 'root' });
  }

  const docsDir = join(cachePath, 'docs');
  if (existsSync(docsDir)) {
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.mdx?$/i.test(entry.name)) {
          results.push({
            upstreamPath: posixPath(relative(cachePath, full)),
            absPath: full,
            kind: 'docs',
          });
        }
      }
    };
    walk(docsDir);
  }
  return results;
}

/**
 * Decide the output filename (always `.md`) for an upstream narrative file.
 * Returns a path relative to the app's output directory.
 */
function narrativeOutputRelPath(file, hasDocsIndex) {
  const base = basename(file.upstreamPath);
  if (file.kind === 'root') {
    if (base === 'README.md') return hasDocsIndex ? 'readme.md' : 'index.md';
    return base.toLowerCase().replace(/\.md$/i, '.md');
  }
  // Upstream docs/** files keep their relative shape underneath docs/.
  const rel = file.upstreamPath.replace(/^docs\//i, '');
  return posixPath(rel).replace(/\.mdx?$/i, '.md');
}

async function extractNarrative(cachePath, entry, discovery, outDir, docmap) {
  const files = collectNarrativeFiles(cachePath);
  const emitted = [];
  let indexDescription = '';

  const hasDocsIndex = files.some(
    (f) => f.kind === 'docs' && /^docs\/index\.mdx?$/i.test(f.upstreamPath)
  );

  for (const file of files) {
    const raw = readFileSync(file.absPath, 'utf8');
    const fm = parseFrontmatter(raw);
    const body = stripFrontmatter(raw);

    const relOut = narrativeOutputRelPath(file, hasDocsIndex);
    const isPrimaryIndex = relOut === 'index.md';

    const fallbackTitle =
      fm.title ||
      firstHeading(body) ||
      (isPrimaryIndex ? entry.label : formatName(basename(relOut, '.md')));
    const description = fm.description || (isPrimaryIndex ? `Documentation for ${entry.label}.` : '');

    if (isPrimaryIndex && description) {
      indexDescription = description;
    }

    let out = buildFrontmatter({
      title: fallbackTitle,
      description,
      version: discovery.tag,
    });

    if (isPrimaryIndex) {
      const shortSha = (discovery.sha || '').slice(0, 7) || 'unknown';
      out += `> **Documented Release:** \`${discovery.tag}\` (\`${shortSha}\`)\n\n`;
    }
    out += (await sanitizeFenceLangs(body)).replace(/^\s+/, '');

    const dest = join(outDir, relOut);
    mkdirSync(join(dest, '..'), { recursive: true });
    writeFileSync(dest, out, 'utf8');
    emitted.push(relOut);
    docmap[posixPath(`apps/${entry.slug}/${relOut}`)] = {
      sourceRepo: entry.repo,
      upstreamPath: file.upstreamPath,
      tag: discovery.tag,
      sha: discovery.sha || null,
      releasedAt: discovery.releasedAt || discovery.committedAt || null,
    };
  }

  return { emitted, indexDescription };
}

// =============================================================================
// Stage 3b: Code-first reference extraction
// =============================================================================

function walkFiles(dir, predicate) {
  const results = [];
  if (!existsSync(dir)) return results;
  const walk = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(d, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
        walk(full);
      } else if (entry.isFile() && predicate(entry.name)) {
        results.push(full);
      }
    }
  };
  walk(dir);
  return results;
}

function extractLeadingJsdoc(content) {
  const m = content.match(/^\s*\/\*\*([\s\S]*?)\*\//);
  if (!m) return '';
  return m[1]
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').trim())
    .filter(Boolean)
    .filter((line) => !/^(File|Work Item|Workitem)\s*:/i.test(line))
    .join(' ')
    .trim();
}

function extractApiReference(cachePath) {
  const roots = [join(cachePath, 'app', 'api'), join(cachePath, 'src', 'app', 'api')];
  const routeFiles = [];
  for (const root of roots) {
    for (const f of walkFiles(root, (name) => /^route\.(ts|tsx|js|mjs)$/.test(name))) {
      routeFiles.push({ absPath: f, apiRoot: root });
    }
  }
  // Generic src/routes scanning (non-Next API layouts).
  for (const f of walkFiles(join(cachePath, 'src', 'routes'), (name) => /\.(ts|js)$/.test(name))) {
    routeFiles.push({ absPath: f, apiRoot: join(cachePath, 'src', 'routes'), stripPrefix: '/src/routes' });
  }

  if (routeFiles.length === 0) return null;

  const rows = [];
  const details = [];
  for (const { absPath, apiRoot } of routeFiles) {
    const content = readFileSync(absPath, 'utf8');
    const methods = new Set();
    const fnRe = new RegExp(`^export\\s+(?:async\\s+)?function\\s+(${HTTP_METHODS.join('|')})\\b`, 'gm');
    const constRe = new RegExp(`^export\\s+const\\s+(${HTTP_METHODS.join('|')})\\b`, 'gm');
    let m;
    while ((m = fnRe.exec(content))) methods.add(m[1]);
    while ((m = constRe.exec(content))) methods.add(m[1]);
    if (methods.size === 0) continue;

    const rel = posixPath(relative(apiRoot, absPath));
    const routePath = '/api/' + rel.replace(/\/route\.(ts|tsx|js|mjs)$/, '').replace(/\\/g, '/');
    const jsdoc = extractLeadingJsdoc(content);
    const summary = jsdoc.split(/(?<=[.!?])\s/)[0] || '';
    const sortedMethods = [...methods].sort();

    rows.push(`| \`${routePath}\` | ${sortedMethods.join(', ')} | ${summary.replace(/\|/g, '\\|')} |`);
    if (jsdoc) {
      details.push(`### \`${routePath}\`\n\n${jsdoc}\n`);
    }
  }

  if (rows.length === 0) return null;

  return {
    table: rows.join('\n'),
    details: details.join('\n'),
    count: rows.length,
  };
}

function extractEnvironment(cachePath) {
  const envPath = join(cachePath, '.env.example');
  if (!existsSync(envPath)) return null;

  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  const rows = [];
  let pendingComments = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) {
      pendingComments.push(trimmed.replace(/^#\s?/, ''));
      continue;
    }
    const varMatch = trimmed.match(/^([A-Z][A-Z0-9_]+)\s*=/);
    if (varMatch) {
      const description = pendingComments.join(' ').trim();
      rows.push(`| \`${varMatch[1]}\` | ${description.replace(/\|/g, '\\|') || '—'} |`);
    }
    if (trimmed !== '') pendingComments = [];
  }

  if (rows.length === 0) return null;
  return { table: rows.join('\n'), count: rows.length };
}

function extractSchemaReference(cachePath) {
  const migrationsDir = join(cachePath, 'supabase', 'migrations');
  if (!existsSync(migrationsDir)) return null;
  const sqlFiles = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  if (sqlFiles.length === 0) return null;

  const schemas = new Map(); // schema -> { tables: Map(name -> {comment, rls}) }
  const ensureSchema = (name) => {
    if (!schemas.has(name)) schemas.set(name, { tables: new Map() });
    return schemas.get(name);
  };

  for (const file of sqlFiles) {
    const sql = readFileSync(join(migrationsDir, file), 'utf8');

    for (const m of sql.matchAll(/CREATE\s+SCHEMA\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)/gi)) {
      ensureSchema(m[1].toLowerCase());
    }
    for (const m of sql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:(\w+)\.)?(\w+)\s*\(/gi)) {
      const schema = (m[1] || 'public').toLowerCase();
      ensureSchema(schema).tables.set(m[2], { comment: '', rls: false });
    }
    for (const m of sql.matchAll(/COMMENT\s+ON\s+TABLE\s+(?:(\w+)\.)?(\w+)\s+IS\s+'([^']*)'/gi)) {
      const schema = (m[1] || 'public').toLowerCase();
      const entry = ensureSchema(schema).tables.get(m[2]);
      if (entry) entry.comment = m[3];
    }
    for (const m of sql.matchAll(/ALTER\s+TABLE\s+(?:(\w+)\.)?(\w+)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi)) {
      const schema = (m[1] || 'public').toLowerCase();
      const entry = ensureSchema(schema).tables.get(m[2]);
      if (entry) entry.rls = true;
    }
  }

  if (schemas.size === 0) return null;

  const sections = [];
  let tableCount = 0;
  for (const [schema, data] of [...schemas.entries()].sort()) {
    if (data.tables.size === 0) continue;
    const rows = [];
    for (const [table, meta] of [...data.tables.entries()].sort()) {
      tableCount += 1;
      rows.push(
        `| \`${table}\` | ${meta.rls ? 'Yes' : 'No'} | ${(meta.comment || '—').replace(/\|/g, '\\|')} |`
      );
    }
    sections.push(
      `### Schema \`${schema}\`\n\n| Table | RLS Enabled | Description |\n| --- | --- | --- |\n${rows.join('\n')}`
    );
  }

  if (sections.length === 0) return null;
  return { body: sections.join('\n\n'), count: tableCount, migrationCount: sqlFiles.length };
}

function extractPackagesReference(cachePath) {
  const packagesDir = join(cachePath, 'packages');
  if (!existsSync(packagesDir)) return null;

  const rows = [];
  for (const entry of readdirSync(packagesDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue;
    const pkgPath = join(packagesDir, entry.name, 'package.json');
    if (!existsSync(pkgPath)) continue;
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
      const entrypoints = [];
      if (pkg.main) entrypoints.push(`\`${pkg.main}\``);
      if (pkg.exports) {
        for (const key of Object.keys(pkg.exports)) {
          if (key !== '.') entrypoints.push(`\`${key}\``);
        }
      }
      rows.push(
        `| \`${pkg.name || entry.name}\` | ${pkg.version || '—'} | ${(pkg.description || '—').replace(/\|/g, '\\|')} | ${entrypoints.join(', ') || '—'} |`
      );
    } catch {
      // Malformed package.json; skip.
    }
  }

  if (rows.length === 0) return null;
  return { table: rows.join('\n'), count: rows.length };
}

function writeReferencePage(outDir, slug, filename, { title, description, body }) {
  const content =
    buildFrontmatter({ title, description }) +
    body +
    '\n';
  writeFileSync(join(outDir, filename), content, 'utf8');
}

function extractReferenceDocs(cachePath, entry, discovery, outDir, docmap) {
  const emitted = [];
  const tag = discovery.tag;

  const api = extractApiReference(cachePath);
  if (api) {
    writeReferencePage(outDir, entry.slug, 'api-reference.md', {
      title: 'API Reference',
      description: `HTTP endpoints exported by ${entry.label}, extracted from route handler source at ${tag}.`,
      body:
        `This reference is generated automatically from route handler source code. Do not hand-edit.\n\n` +
        `| Route | Methods | Summary |\n| --- | --- | --- |\n${api.table}\n` +
        (api.details ? `\n## Route details\n\n${api.details}` : ''),
    });
    emitted.push('api-reference.md');
  }

  const env = extractEnvironment(cachePath);
  if (env) {
    writeReferencePage(outDir, entry.slug, 'environment.md', {
      title: 'Environment Variables',
      description: `Runtime configuration variables for ${entry.label}, extracted from .env.example at ${tag}.`,
      body:
        `This reference is generated automatically from \`.env.example\`. Do not hand-edit.\n\n` +
        `| Variable | Description |\n| --- | --- |\n${env.table}\n`,
    });
    emitted.push('environment.md');
  }

  const schema = extractSchemaReference(cachePath);
  if (schema) {
    writeReferencePage(outDir, entry.slug, 'schema-reference.md', {
      title: 'Schema Reference',
      description: `Database schema inventory for ${entry.label}, extracted from migrations at ${tag}.`,
      body:
        `This reference is generated automatically from ${schema.migrationCount} migration file(s). Do not hand-edit.\n\n` +
        schema.body +
        '\n',
    });
    emitted.push('schema-reference.md');
  }

  const packages = extractPackagesReference(cachePath);
  if (packages) {
    writeReferencePage(outDir, entry.slug, 'packages-reference.md', {
      title: 'Packages Reference',
      description: `Workspace packages published by ${entry.label}, extracted at ${tag}.`,
      body:
        `This reference is generated automatically from workspace \`package.json\` files. Do not hand-edit.\n\n` +
        `| Package | Version | Description | Entrypoints |\n| --- | --- | --- | --- |\n${packages.table}\n`,
    });
    emitted.push('packages-reference.md');
  }

  for (const rel of emitted) {
    docmap[posixPath(`apps/${entry.slug}/${rel}`)] = {
      sourceRepo: entry.repo,
      upstreamPath: `(generated at ${tag})`,
      tag,
      sha: discovery.sha || null,
      releasedAt: discovery.releasedAt || discovery.committedAt || null,
    };
  }

  return emitted;
}

// =============================================================================
// Stage 3c: Navigation metadata
// =============================================================================

function writeAppMeta(outDir, emittedFiles, label) {
  // Order: index first, then narrative pages, then generated references, deterministic.
  const slugs = emittedFiles
    .map((f) => f.replace(/\.md$/, ''))
    .filter((s) => s !== 'index' && !s.includes('/'));
  const pages = ['index', ...slugs.sort()];
  const nested = emittedFiles.filter((f) => f.includes('/')).map((f) => f.replace(/\.md$/, '')).sort();
  pages.push(...nested);
  writeFileSync(
    join(outDir, 'meta.json'),
    JSON.stringify({ title: label, pages: uniqueDefined(pages) }, null, 2) + '\n',
    'utf8'
  );
}

function uniqueDefined(arr) {
  return [...new Set(arr.filter(Boolean))];
}

// =============================================================================
// Stage 4: What's New digests
// =============================================================================

async function collectReleaseNotes(entry, prevLock, discovery, token) {
  // Prefer the published release body when available.
  if (discovery.releaseBody && discovery.releaseBody.trim()) {
    return { source: 'release', text: discovery.releaseBody.trim() };
  }

  // Otherwise diff tag-to-tag through the compare API.
  const prevTag = prevLock?.tag;
  if (prevTag && prevTag !== UNRELEASED_TAG && prevTag !== discovery.tag) {
    const cmp = await githubApi(
      `/repos/${entry.repo}/compare/${encodeURIComponent(prevTag)}...${encodeURIComponent(discovery.ref)}`,
      token
    );
    if (cmp.ok && Array.isArray(cmp.data?.commits)) {
      const lines = cmp.data.commits
        .filter((c) => !/^merge\s/i.test(c.commit?.message?.split('\n')[0] || ''))
        .map((c) => `- ${(c.commit?.message || '').split('\n')[0]}`)
        .slice(0, 60);
      if (lines.length) return { source: 'commits', text: lines.join('\n') };
    }
  }
  return null;
}

async function summarizeWithGemini(promptText, apiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function writeWhatsNewDigest(changes, dateslug) {
  if (changes.length === 0) return null;

  mkdirSync(WHATS_NEW_DIR, { recursive: true });

  const geminiKey = process.env.GEMINI_API_KEY || '';
  let body = '';

  if (geminiKey) {
    const prompt =
      'You are writing for the SunShade Systems documentation portal "What\'s New" digest. ' +
      'Rewrite the following release notes in plain language: direct, active, single-breath sentences, ' +
      'free of jargon, grouped by application with version numbers as level-3 headings. ' +
      'Output clean Markdown only, no preamble.\n\n' +
      changes
        .map((c) => `## ${c.label} ${c.prevTag || '(first documented release)'} -> ${c.tag}\n${c.notes}`)
        .join('\n\n')
        .slice(0, 20000);
    body = (await summarizeWithGemini(prompt, geminiKey)) || '';
    if (!body) warn('Gemini summarization failed or unavailable; falling back to deterministic digest.');
  }

  if (!body) {
    const sections = changes.map((c) => {
      const transition = c.prevTag && c.prevTag !== UNRELEASED_TAG ? `${c.prevTag} → ${c.tag}` : `${c.tag}`;
      // Release bodies are already markdown; emit them verbatim. Commit
      // lists are plain text and get normalized into bullets.
      const notes =
        c.source === 'release'
          ? c.notes.trim()
          : c.notes
              .split('\n')
              .filter((l) => l.trim())
              .map((l) => (l.startsWith('-') ? l : `- ${l.replace(/^[-*]\s*/, '')}`))
              .slice(0, 25)
              .join('\n');
      return `### ${c.label} — ${transition}\n\n${notes}\n`;
    });
    body = sections.join('\n');
  }

  const content =
    buildFrontmatter({
      title: `What's New — ${dateslug}`,
      description: `Release digest for ${changes.map((c) => c.label).join(', ')}.`,
    }) +
    body +
    '\n';

  const outPath = join(WHATS_NEW_DIR, `${dateslug}.md`);
  writeFileSync(outPath, content, 'utf8');

  // Refresh the whats-new meta.json so digests are navigable, newest first.
  const digests = readdirSync(WHATS_NEW_DIR)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.md$/.test(f))
    .sort()
    .reverse()
    .map((f) => f.replace(/\.md$/, ''));
  writeFileSync(
    join(WHATS_NEW_DIR, 'meta.json'),
    JSON.stringify({ title: "What's New", pages: digests }, null, 2) + '\n',
    'utf8'
  );

  return outPath;
}

// =============================================================================
// Stage 5: llms.txt + binder manifest
// =============================================================================

function regenerateLlmsTxt(compiledApps) {
  const lines = [
    '# SunShade Systems Documentation Catalog',
    '',
    '> Root documentation librarian catalog for SunShade Systems (docs.sunshade.icu).',
    '> Designed for AI coding agents and automated context bundlers.',
    '> Every application bundle concatenates `shared-architecture` automatically, so agents',
    '> receive SSO and database boundary rules without ingesting unrelated apps.',
    '',
    '## Shared Architecture',
    '',
    '- [Shared Architecture](https://docs.sunshade.icu/shared-architecture/llms-full.txt): Core platform principles, SunShade Hub SSO, and database boundary invariants.',
    '',
    '## Registered Applications',
    '',
  ];

  const sorted = [...compiledApps].sort((a, b) => a.label.localeCompare(b.label));
  for (const app of sorted) {
    const versionNote = app.tag !== UNRELEASED_TAG ? ` (${app.tag})` : '';
    lines.push(
      `- [${app.label}${versionNote}](https://docs.sunshade.icu/${app.slug}/llms-full.txt): ${app.description}`
    );
  }

  lines.push(
    '',
    '## Instructions for AI Agents',
    '',
    '- Prefer the per-application `llms-full.txt` bundles over crawling HTML pages.',
    '- Treat `schema-reference` pages as read-only inventories. Database migrations belong exclusively in `sunshade-db-platform`.',
    '- Documentation is release-pegged: content reflects the tagged release stamped at the top of each index page.'
  );

  writeFileSync(LLMS_TXT_PATH, lines.join('\n') + '\n', 'utf8');
}

function writeAppsMeta(compiledApps) {
  // Grouping order: wave ascending, then label. Only include apps that compiled.
  const sorted = [...compiledApps].sort((a, b) => a.wave - b.wave || a.label.localeCompare(b.label));
  writeFileSync(
    join(APPS_OUT_DIR, 'meta.json'),
    JSON.stringify({ title: 'Applications', pages: sorted.map((a) => a.slug) }, null, 2) + '\n',
    'utf8'
  );
}

// =============================================================================
// Lockfile
// =============================================================================

function readLockfile() {
  if (!existsSync(LOCKFILE_PATH)) return {};
  try {
    const raw = JSON.parse(readFileSync(LOCKFILE_PATH, 'utf8'));
    const { $comment, ...entries } = raw;
    return entries;
  } catch {
    return {};
  }
}

function writeLockfile(state) {
  const out = {
    $comment:
      'Release lockfile. Records the last compiled release per repo so each run can diff tag-to-tag. Managed automatically by scripts/compile-docs.mjs - do not hand-edit.',
  };
  for (const slug of Object.keys(state).sort()) {
    out[slug] = state[slug];
  }
  writeFileSync(LOCKFILE_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
}

// =============================================================================
// Main
// =============================================================================

async function main() {
  const registry = JSON.parse(readFileSync(REGISTRY_PATH, 'utf8'));
  const entries = registry.repos;
  const lockfile = readLockfile();
  const token = resolveToken();

  if (!token) {
    warn('No GitHub token found (GH_SUBMODULE_TOKEN, GITHUB_TOKEN, or gh CLI). Anonymous API access is rate-limited to 60 requests/hour and cannot read private repos.');
  }

  // --if-missing: skip when output already exists for every registry entry.
  if (FLAGS.ifMissing) {
    const allPresent = entries.every((e) => {
      const dir = join(APPS_OUT_DIR, e.slug);
      return existsSync(dir) && readdirSync(dir).some((f) => /\.mdx?$/.test(f));
    });
    if (allPresent) {
      log('[--if-missing] Compiled output already present for every registry entry. Skipping.');
      return;
    }
    log('[--if-missing] Compiled output missing or incomplete. Running full compile.');
  }

  // Stage 1: release discovery for all repos.
  log(`Discovering releases for ${entries.length} registered repos...`);
  const discoveries = new Map();
  for (const entry of entries) {
    const d = await discoverRelease(entry, token);
    if (d.skip) {
      log(`[SKIP] ${entry.slug}: ${d.reason}`);
      continue;
    }
    // Resolve the exact SHA for tag refs so caching and badges are content-keyed.
    if (!d.sha) {
      const meta = await resolveRefMeta(entry.repo, d.ref, token);
      d.sha = meta.sha;
      if (!d.committedAt) d.committedAt = meta.committedAt;
    }
    discoveries.set(entry.slug, d);
    log(`[FOUND] ${entry.slug}: ${d.tag} @ ${(d.sha || '???????').slice(0, 7)}`);
  }

  // --check: compare against lockfile and exit without cloning.
  if (FLAGS.check) {
    let hasChanges = FLAGS.force;
    for (const entry of entries) {
      const d = discoveries.get(entry.slug);
      if (!d) continue;
      const prev = lockfile[entry.slug];
      if (!prev || prev.tag !== d.tag || prev.sha !== d.sha) {
        hasChanges = true;
        break;
      }
    }
    const value = hasChanges ? 'true' : 'false';
    if (process.env.GITHUB_OUTPUT) {
      writeFileSync(process.env.GITHUB_OUTPUT, `has_changes=${value}\n`, { flag: 'a' });
    }
    log(`[--check] has_changes=${value}`);
    return;
  }

  // Stage 2 + 3: clone and extract.
  const compiledApps = [];
  const docmap = {};
  const newLockfile = { ...lockfile };
  const changes = [];

  for (const entry of entries) {
    const discovery = discoveries.get(entry.slug);
    if (!discovery) continue;

    let cachePath;
    try {
      const cloneResult = cloneRepoTree(entry, discovery, token);
      cachePath = cloneResult.cachePath;
      if (cloneResult.reused) {
        log(`[CACHE] ${entry.slug}: reusing existing checkout.`);
      }
    } catch (err) {
      warn(`[SKIP] ${entry.slug}: ${err.message}`);
      continue;
    }

    // Clean-before-write: upstream deletions must not linger.
    const outDir = join(APPS_OUT_DIR, entry.slug);
    rmSync(outDir, { recursive: true, force: true });
    mkdirSync(outDir, { recursive: true });

    const narrative = await extractNarrative(cachePath, entry, discovery, outDir, docmap);
    const reference = extractReferenceDocs(cachePath, entry, discovery, outDir, docmap);
    const emitted = [...new Set([...narrative.emitted, ...reference])];

    if (emitted.length === 0) {
      log(`[EMPTY] ${entry.slug}: no narrative or reference content extracted.`);
      rmSync(outDir, { recursive: true, force: true });
      continue;
    }

    writeAppMeta(outDir, emitted, entry.label);
    compiledApps.push({
      ...entry,
      tag: discovery.tag,
      sha: discovery.sha,
      description:
        narrative.indexDescription ||
        `Release-pegged documentation compiled from ${entry.repo} at ${discovery.tag}.`,
    });
    log(`[OK] ${entry.slug}: ${emitted.length} page(s) emitted (${discovery.tag}).`);

    // Changelog detection. Only real SemVer tag transitions produce notes:
    // unreleased repos are rolling snapshots, not releases, and their commits
    // are already visible in git history. Covers both first-real-release and
    // tag-to-tag upgrades.
    const prevLock = lockfile[entry.slug];
    const tagChanged = !prevLock || prevLock.tag !== discovery.tag;
    if (discovery.tag !== UNRELEASED_TAG && tagChanged) {
      const notes = await collectReleaseNotes(entry, prevLock, discovery, token);
      changes.push({
        label: entry.label,
        slug: entry.slug,
        tag: discovery.tag,
        prevTag: prevLock?.tag || null,
        source: notes?.source || 'none',
        notes: notes?.text || '_No release notes available._',
      });
    }

    newLockfile[entry.slug] = {
      tag: discovery.tag,
      sha: discovery.sha || null,
      released_at: discovery.releasedAt || null,
    };
  }

  if (compiledApps.length === 0) {
    warn('No applications compiled. meta.json and llms.txt left untouched.');
    return;
  }

  // Stage 3c: navigation metadata + catalog.
  writeAppsMeta(compiledApps);
  regenerateLlmsTxt(compiledApps);
  log(`Regenerated llms.txt and apps meta.json for ${compiledApps.length} application(s).`);

  // Stage 4: what's new digest.
  const today = new Date().toISOString().slice(0, 10);
  if (changes.length > 0) {
    const digestPath = await writeWhatsNewDigest(changes, today);
    if (digestPath) log(`Wrote what's-new digest: ${posixPath(relative(ROOT_DIR, digestPath))}`);
  } else {
    log('No release transitions detected; skipping whats-new digest.');
  }

  writeLockfile(newLockfile);

  // Compile manifest consumed by the binder indexer (scripts/lib/docs-utils.mjs).
  mkdirSync(join(MANIFEST_PATH, '..'), { recursive: true });
  writeFileSync(
    MANIFEST_PATH,
    JSON.stringify(
      {
        version: 1,
        generatedAt: new Date().toISOString(),
        documents: docmap,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );

  log(`Compile complete. ${compiledApps.length}/${entries.length} repos documented.`);
}

main().catch((err) => {
  console.error(`[compile-docs] Fatal error: ${err.message}`);
  process.exit(1);
});
