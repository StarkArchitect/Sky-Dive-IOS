// Builds the block's demo into dist/ (index.html at the top) with the files it loads and their licences:
// `npm install`, then `npm run build`.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'dist');
execSync(`node "${path.join(here, 'node_modules/vite/bin/vite.js')}" build --config vite.config.mjs`, { cwd: here, stdio: 'inherit' });

// Keep every visible version label in sync with package.json at build time.
const appVersion = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8')).version;
const builtIndex = path.join(dist, 'index.html');
let builtHtml = fs.readFileSync(builtIndex, 'utf8');
if (!builtHtml.includes('__APP_VERSION__')) throw new Error('App version placeholder missing from index.html');
builtHtml = builtHtml.replaceAll('__APP_VERSION__', appVersion);
fs.writeFileSync(builtIndex, builtHtml);

// Give each release its own cache name. This changes the worker bytes, installs the new
// precache for PWA users, and lets the activate handler retire the previous release cache.
const builtWorker = path.join(dist, 'sw.js');
let builtWorkerSource = fs.readFileSync(builtWorker, 'utf8');
if (!builtWorkerSource.includes('__APP_VERSION__')) throw new Error('Service-worker version placeholder missing');
builtWorkerSource = builtWorkerSource.replaceAll('__APP_VERSION__', appVersion);
fs.writeFileSync(builtWorker, builtWorkerSource);

const put = (from, to) => fs.cpSync(path.join(here, from), path.join(dist, to), { recursive: true });
put('LICENSE', 'LICENSE.txt');
// which recordings are there for the page to ask for (none, in a copy of this repo: see MISSING_ASSETS.md)
const audio = path.join(dist, 'audio');
fs.mkdirSync(audio, { recursive: true });
fs.writeFileSync(path.join(audio, 'manifest.json'), `${JSON.stringify(fs.readdirSync(audio).filter((f) => f.endsWith('.ogg')).map((f) => f.slice(0, -4)).sort())}\n`);
put('LICENCE-NOTES.md', 'LICENCE-NOTES.md');
// the destruction engine's own licence and the notices of what it is built on
put('vendor/three-avbd/LICENSE', 'LICENSE-three-avbd.txt');
put('vendor/three-avbd/THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md');


const workerPath = path.join(dist, 'sw.js');
const workerPlaceholder = 'const PRECACHE_ASSETS = [];';
if (!fs.existsSync(workerPath)) throw new Error('The service worker was not copied into dist/');
const precache = [];
const collectPrecache = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) collectPrecache(absolute);
    else if (absolute !== workerPath) {
      precache.push('./' + path.relative(dist, absolute).split(path.sep).join('/'));
    }
  }
};
collectPrecache(dist);
let worker = fs.readFileSync(workerPath, 'utf8');
if (!worker.includes(workerPlaceholder)) throw new Error('Service worker precache placeholder missing');
worker = worker.replace(workerPlaceholder, `const PRECACHE_ASSETS = ${JSON.stringify(precache)};`);
fs.writeFileSync(workerPath, worker);
console.log(`offline precache: ${precache.length} files`);

let bytes = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else bytes += fs.statSync(p).size;
  }
};
walk(dist);
console.log(`dist: ${(bytes / 1048576).toFixed(1)} MB`);
