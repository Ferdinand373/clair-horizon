'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

for (const relativePath of [
  'index.html',
  'manifest.json',
  'sw.js',
  'horizon-projects.js',
  'clair-sync.js',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/apple-touch-icon.png',
]) {
  assert.equal(fs.existsSync(path.join(root, relativePath)), true, `${relativePath} manque au déploiement`);
}

const index = read('index.html');
const projectsTag = '<script src="./horizon-projects.js"></script>';
const syncTag = '<script src="./clair-sync.js"></script>';
assert.equal(index.split(projectsTag).length - 1, 1, 'Le producteur Horizon doit être chargé une seule fois');
assert.equal(index.split(syncTag).length - 1, 1, 'Clair Sync doit être chargé une seule fois');
assert.equal(index.indexOf(projectsTag) < index.indexOf(syncTag), true, 'Le producteur doit précéder Clair Sync');
assert.match(index, /const STORAGE_KEY = "clair_horizon_v1_8";/);
assert.match(index, /https:\/\/calendar\.google\.com\/calendar\/render/);

const worker = read('sw.js');
assert.match(worker, /clair-horizon-v1-9-projects-1-0/);
assert.match(worker, /"\.\/horizon-projects\.js"/);
assert.match(worker, /"\.\/clair-sync\.js"/);
assert.match(worker, /src="\.\/horizon-projects\.js"/);
assert.match(worker, /src="\.\/clair-sync\.js"/);

const sync = read('clair-sync.js');
const producer = read('horizon-projects.js');
assert.match(sync, /const DATA_KEY='clair-horizon\.state';/);
assert.match(sync, /const PROJECTS_DATA_KEY='projects';/);
assert.match(sync, /\.eq\('data_key',DATA_KEY\)/);
assert.match(sync, /await pushProjectsRemote\(chosen\);/);
assert.match(producer, /client\.auth\.getUser\(\)/);
assert.match(producer, /\.eq\('data_key', DATA_KEY\)/);
assert.match(producer, /onConflict: 'user_id,app_id,data_key'/);

const manifest = JSON.parse(read('manifest.json'));
assert.equal(manifest.name, 'Clair Horizon');
assert.equal(manifest.start_url, './');

console.log('Build statique Clair Horizon validé.');
