'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = process.cwd();
const files = [
  'clair-sync.js',
  'horizon-projects.js',
  'sw.js',
  'scripts/build.js',
  'scripts/lint.js',
  'tests/horizon-projects.test.js',
];

for (const relativePath of files) {
  const absolutePath = path.join(root, relativePath);
  assert.equal(fs.existsSync(absolutePath), true, `${relativePath} doit exister`);
  const result = spawnSync(process.execPath, ['--check', absolutePath], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || `${relativePath} contient une erreur de syntaxe`);
  const source = fs.readFileSync(absolutePath, 'utf8');
  assert.equal(/[ \t]+$/m.test(source), false, `${relativePath} contient des espaces de fin de ligne`);
}

console.log(`${files.length} fichiers JavaScript vérifiés.`);
