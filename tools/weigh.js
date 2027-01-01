#!/usr/bin/env node
/* Page weight of the home page: every file public/index.html loads (scripts, styles, icons, images),
 * raw and gzip-compressed (about what Caddy's `encode zstd gzip` sends; zstd is a little smaller).
 * The battle video is only downloaded once it is on screen, and the still pictures only without WebGL
 * (or JavaScript), so they are listed apart.
 *
 *   node tools/weigh.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const PUB = path.resolve(__dirname, '..', 'public');
const kb = b => (b / 1024).toFixed(1).padStart(7);
const page = path.join(PUB, 'index.html'), html = fs.readFileSync(page, 'utf8');

// what the browser fetches on load: <script src>, <link rel=stylesheet|icon href>, <img src> outside <noscript>
const body = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
const refs = new Set();
for (const m of body.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) refs.add(m[1]);
for (const m of body.matchAll(/<link[^>]*rel="(?:stylesheet|icon)"[^>]*href="([^"]+)"/g)) refs.add(m[1]);
for (const m of body.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) refs.add(m[1]);
for (const m of body.matchAll(/<video[^>]*\sposter="([^"]+)"/g)) refs.add(m[1]);
const rows = [['index.html', fs.readFileSync(page)]];
for (const r of refs) {
  if (/^(https?:)?\/\//.test(r)) { console.log('external reference: ' + r); continue; }
  const f = path.join(PUB, r.split('?')[0]);
  if (!fs.existsSync(f)) { console.log('missing: ' + r); continue; }
  rows.push([r, fs.readFileSync(f)]);
}
let raw = 0, gz = 0;
console.log('    raw KB  gzip KB');
for (const [name, buf] of rows) {
  const z = /\.(png|jpe?g|webp)$/.test(name) ? buf.length : zlib.gzipSync(buf, { level: 9 }).length;
  raw += buf.length; gz += z;
  console.log(kb(buf.length) + kb(z) + '  ' + name);
}
console.log(kb(raw) + kb(gz) + '  total (' + rows.length + ' files)');

console.log('\nonly once the video is on screen:');
for (const m of body.matchAll(/<source[^>]*\ssrc="([^"]+)"/g)) {
  const f = path.join(PUB, m[1]);
  console.log(fs.existsSync(f) ? kb(fs.statSync(f).size) + '           ' + m[1] : 'missing: ' + m[1]);
}

console.log('\nonly without WebGL or JavaScript:');
const still = [path.join(PUB, 'assets/img/minis.webp')].concat(
  fs.existsSync(path.join(PUB, 'assets/img/heroes')) ? fs.readdirSync(path.join(PUB, 'assets/img/heroes')).sort().map(f => path.join(PUB, 'assets/img/heroes', f)) : []);
for (const f of still) console.log(fs.existsSync(f) ? kb(fs.statSync(f).size) + '           ' + path.relative(PUB, f) : 'missing: ' + path.relative(PUB, f));
console.log('(one hero picture at a time, as the heroes take turns)');
