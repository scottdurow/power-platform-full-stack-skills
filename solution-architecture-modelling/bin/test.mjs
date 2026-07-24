#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const node = process.execPath;

function run(label, file, args, opts = {}) {
  const res = spawnSync(node, [file, ...args], { stdio: 'inherit', cwd: root, ...opts });
  const status = res.status ?? 1;
  if (status !== 0) {
    console.error(`\n${label} failed (exit ${status}).`);
    process.exit(status);
  }
}

// 1. Build dist/ (consumed by direct-import tests) and the bundled CLI.
run('TypeScript build', path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'), ['-p', path.join(root, 'tsconfig.json')]);
run('CLI bundle', path.join(root, 'bin', 'build-bundle.mjs'), []);
run('Studio bundle', path.join(root, 'bin', 'build-studio.mjs'), []);

// 2. Regenerate the tenant-repairs pack so the browser DOM tests read fresh output.
run('Generate tenant-repairs pack', path.join(root, 'bin', 'solution-architecture.mjs'), [
  'generate',
  path.join(root, 'examples', 'tenant-repairs', 'model'),
  '--out',
  path.join(root, 'examples', 'tenant-repairs', 'generated'),
]);

// 3. Unit + integration suite (node:test). Expand the glob in JS so it is OS-independent.
const testDir = path.join(root, 'tests');
const testFiles = fs
  .readdirSync(testDir)
  .filter((name) => name.endsWith('.test.mjs'))
  .sort()
  .map((name) => path.join(testDir, name));
if (testFiles.length === 0) {
  console.error('No tests/*.test.mjs files found.');
  process.exit(1);
}
const suite = spawnSync(node, ['--test', ...testFiles], { stdio: 'inherit', cwd: root });
if ((suite.status ?? 1) !== 0) process.exit(suite.status ?? 1);


// 4. Final CLI smoke check.
run('CLI validate smoke', path.join(root, 'bin', 'solution-architecture.mjs'), [
  'validate',
  path.join(root, 'examples', 'tenant-repairs', 'model'),
]);