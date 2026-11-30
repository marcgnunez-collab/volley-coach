/**
 * One-time, guarded migration of Volley Coach's GitHub source layout.
 *
 * This tool is intentionally restricted to a NEW review branch. It refuses to
 * modify main, refuses an unexpected GitHub snapshot, and never modifies a
 * deployed Pages artifact. Run it only from the prepared GitHub Actions job.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const EXPECTED_SNAPSHOT = '7feb60815c108d19a0f23dce4ed9f5213729000f72991aa5cbf26e3a7f3be9c7';
const EXPECTED_REMOVALS = 285;
const REVIEW_BRANCH = 'migracion/vite-fuente-v20736';
const SOURCE_ARCHIVE = 'Volley_Coach_V20.7.36_FUENTE_COMPLETA.zip';
const PREPARATION_WORKFLOW = '.github/workflows/preparar-fuente-vite.yml';
const PUBLISHED_ARCHIVE = 'Volley_Coach_V20.7.35_PUBLICACION_VITE.zip';
const DEPLOY_WORKFLOW = '.github/workflows/deploy-vite.yml';
const NEW_UPLOADS = new Set([SOURCE_ARCHIVE, PREPARATION_WORKFLOW]);
const PRESERVE = new Set([SOURCE_ARCHIVE, PREPARATION_WORKFLOW, PUBLISHED_ARCHIVE, DEPLOY_WORKFLOW]);

function filesInside(root, ignoreBuild = false) {
  const found = [];
  function visit(relative = '') {
    for (const entry of readdirSync(path.join(root, relative), { withFileTypes: true })) {
      if (entry.name === '.git' || (ignoreBuild && ['node_modules', 'dist', 'dist-domain'].includes(entry.name))) continue;
      const rel = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(rel);
      else if (entry.isFile()) found.push(rel);
      else throw Error(`Refusing unsupported path type: ${rel}`);
    }
  }
  visit();
  return found.sort();
}

function fingerprint(root, filenames) {
  const hash = createHash('sha256');
  for (const rel of [...filenames].sort()) {
    if (rel.startsWith('/') || rel.includes('../')) throw Error(`Unsafe path: ${rel}`);
    const fileHash = createHash('sha256').update(readFileSync(path.join(root, rel))).digest('hex');
    hash.update(rel);
    hash.update('\0');
    hash.update(fileHash);
    hash.update('\n');
  }
  return hash.digest('hex');
}

function git(repo, ...args) {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
}

function trackedFiles(repo) {
  return git(repo, 'ls-files', '-z').split('\0').filter(Boolean).sort();
}

const mode = process.argv[2];
if (mode === '--snapshot') {
  const root = path.resolve(process.argv[3] || '.');
  const snapshotFiles = filesInside(root).filter(rel => !NEW_UPLOADS.has(rel));
  console.log(JSON.stringify({ files: snapshotFiles.length, sha256: fingerprint(root, snapshotFiles) }));
} else if (mode === '--apply') {
  const repo = path.resolve(process.argv[3] || '');
  const source = path.resolve(process.argv[4] || '');
  if (!process.argv[3] || !process.argv[4]) throw Error('Expected: --apply REPO SOURCE');
  if (process.env.GITHUB_REF !== 'refs/heads/main') throw Error('Only manual runs initiated from main are accepted');
  if (git(repo, 'branch', '--show-current') !== REVIEW_BRANCH) throw Error(`Must be on the review branch ${REVIEW_BRANCH}`);

  const tracked = trackedFiles(repo);
  for (const rel of NEW_UPLOADS) if (!tracked.includes(rel)) throw Error(`Missing GitHub input: ${rel}`);
  const baseline = tracked.filter(rel => !NEW_UPLOADS.has(rel));
  const actualHash = fingerprint(repo, baseline);
  if (actualHash !== EXPECTED_SNAPSHOT) {
    throw Error('GitHub main has changed since the audited ZIP. STOP: download a fresh repository ZIP before migrating.');
  }

  const sourceFiles = filesInside(source, true);
  const desired = new Set(sourceFiles);
  const removal = tracked.filter(rel => !desired.has(rel) && !PRESERVE.has(rel));
  if (removal.length !== EXPECTED_REMOVALS) throw Error(`Unexpected cleanup scope: ${removal.length}, expected ${EXPECTED_REMOVALS}`);

  for (const rel of tracked) {
    if (!desired.has(rel)) continue;
    const a = readFileSync(path.join(repo, rel));
    const b = readFileSync(path.join(source, rel));
    if (!a.equals(b)) throw Error(`Unexpected code difference in shared source file: ${rel}`);
  }

  // All checks have passed. Only the disposable review branch is changed.
  console.log(`Verified snapshot. Removing ${removal.length} obsolete/flattened files from REVIEW BRANCH ONLY.`);
  for (let i = 0; i < removal.length; i += 60) {
    execFileSync('git', ['rm', '--', ...removal.slice(i, i + 60)], { cwd: repo, stdio: 'inherit' });
  }
  for (const rel of sourceFiles) {
    const target = path.join(repo, rel);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(source, rel), target);
  }
  console.log(`Source restoration completed: ${sourceFiles.length} canonical files. No push or main changes performed by this script.`);
} else {
  throw Error('Usage: prepare-source-migration-v36.mjs --snapshot DIR | --apply REPO SOURCE');
}
