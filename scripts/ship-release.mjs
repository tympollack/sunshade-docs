#!/usr/bin/env node
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const bump = (process.argv[2] || 'patch').toLowerCase();
if (!['patch', 'minor', 'major'].includes(bump)) {
  console.error('Usage: ship-release <patch|minor|major>');
  process.exit(1);
}

const run = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const runLive = (cmd) => execSync(cmd, { stdio: 'inherit' });

// 1. Guardrails: clean tree and on main
const branch = run('git branch --show-current');
if (branch !== 'main') {
  console.error(`Error: Releases must be cut from 'main' (currently on '${branch}').`);
  process.exit(1);
}
if (run('git status --porcelain')) {
  console.error('Error: Working tree has uncommitted changes. Commit or stash first.');
  process.exit(1);
}

runLive('git pull --ff-only origin main');

function incrementSemver(current, type) {
  const clean = current.replace(/^v/, '');
  const [maj, min, pat] = clean.split('.').map((n) => parseInt(n, 10) || 0);
  if (type === 'major') return `${maj + 1}.0.0`;
  if (type === 'minor') return `${maj}.${min + 1}.0`;
  return `${maj}.${min}.${pat + 1}`;
}

let newTag = '';

// 2. Bump version based on repo stack
if (fs.existsSync('package.json')) {
  newTag = run(`npm version ${bump} -m "chore(release): %s"`);
} else {
  let latestTag = 'v0.0.0';
  try {
    latestTag = run('git describe --tags --abbrev=0 --match "v*"');
  } catch {
    latestTag = 'v0.0.0';
  }
  const nextVer = incrementSemver(latestTag, bump);
  newTag = `v${nextVer}`;

  if (fs.existsSync('pubspec.yaml')) {
    const pubspec = fs.readFileSync('pubspec.yaml', 'utf8');
    const updated = pubspec.replace(/^version:\s*[^\r\n]+/m, `version: ${nextVer}`);
    if (updated !== pubspec) {
      fs.writeFileSync('pubspec.yaml', updated, 'utf8');
      runLive('git add pubspec.yaml');
      runLive(`git commit -m "chore(release): ${newTag}"`);
    }
  }
  runLive(`git tag -a ${newTag} -m "Release ${newTag}"`);
}

// 3. Push commit + tag and create GitHub Release with auto-generated PR notes
console.log(`\nPushing ${newTag} to origin...`);
runLive('git push --follow-tags origin main');
runLive(`gh release create ${newTag} --title "${newTag}" --generate-notes`);

// 4. Notify sunshade-docs to compile the newly published release
const repoName = run('gh repo view --json name -q .name');
console.log(`Triggering sunshade-docs rebuild for ${repoName}@${newTag}...`);
runLive(
  `gh api repos/tympollack/sunshade-docs/dispatches -f event_type=release-published -f client_payload[repo]=${repoName} -f client_payload[tag]=${newTag}`
);

console.log(`\nShipped ${repoName} ${newTag} and queued docs.sunshade.icu update.`);
