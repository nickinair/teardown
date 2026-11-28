#!/usr/bin/env node
// Builds the Chinese H5 site: the three live pages plus the gallery, into teardown-out/site/.
//   node site/build.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DIST, OUT} from '../paths.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGES = {'v8-live': 'v8.html', 'cessna-live': 'cessna.html', 'strandbeest-live': 'strandbeest.html', 'keyboard-live': 'keyboard.html', 'calculator-live': 'calculator.html'};
execFileSync(process.execPath, [path.join(HERE, '../sims/build.mjs'), ...Object.keys(PAGES)], {stdio: 'inherit'});
const SITE = path.join(OUT, 'site');
fs.mkdirSync(SITE, {recursive: true});
for (const [name, file] of Object.entries(PAGES)) {
  const html = fs.readFileSync(path.join(DIST, `${name}.html`), 'utf8').replace('<html lang="en">', '<html lang="zh-CN">');
  fs.writeFileSync(path.join(SITE, file), html);
}
for (const f of ['index.html', 'v8.jpg', 'cessna.jpg', 'strandbeest.jpg', 'keyboard.jpg', 'calculator.jpg']) fs.copyFileSync(path.join(HERE, f), path.join(SITE, f));
console.log(`→ ${SITE}`);
