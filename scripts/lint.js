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
  'tests/culture-state.test.js',
  'scripts/verify-culture.cjs',
];

for (const relativePath of files) {
  const absolutePath = path.join(root, relativePath);
  assert.equal(fs.existsSync(absolutePath), true, `${relativePath} doit exister`);
  const result = spawnSync(process.execPath, ['--check', absolutePath], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || `${relativePath} contient une erreur de syntaxe`);
  const source = fs.readFileSync(absolutePath, 'utf8');
  assert.equal(/[ \t]+$/m.test(source), false, `${relativePath} contient des espaces de fin de ligne`);
}

const { Script } = require('node:vm');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(match[1]);

console.log(`${files.length} fichiers JavaScript vérifiés.`);
