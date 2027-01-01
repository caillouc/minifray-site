#!/usr/bin/env node
/* Screenshots of the site, its no-WebGL pictures and its link-preview image, in headless Brave (or any
 * Chromium), served from public/ by a tiny local server.
 *
 *   node tools/shoot.js                       # everything below (a minute or two)
 *   node tools/shoot.js --only phone,desktop  # only these kinds: phone desktop heroes fallback og
 *   node tools/shoot.js --url "/?reduced=1" --size 390x844 --dpr 3 --wait 3 --out screenshots/_work/x.png
 *                                             # one ad-hoc shot of any page under public/ (--full: whole page)
 *   … --nogl                                  # a browser without WebGL (shows the still pictures)
 *
 * Writes:
 *   screenshots/phone.jpg, phone-full.jpg      390 px wide (iPhone size): first screen, whole page
 *   screenshots/desktop.jpg, desktop-full.jpg  1440x900: first screen, whole page
 *   screenshots/heroes.jpg                     the eight heroes' cards side by side (phone size)
 *   public/assets/img/heroes/<id>.webp         each hero on its diorama  } shown instead of the live
 *   public/assets/img/minis.webp               the twelve minis, a strip }  drawing without WebGL
 *   public/og.jpg                              1200x630 link preview, a screenshot of tools/og.html
 *
 * Needs playwright-core: it uses the copy installed in the game repo
 * (../mini-clash/design/roster/vox/bake/node_modules), or MF_PLAYWRIGHT=/path/to/playwright-core.
 * Browser: --browser PATH, or MF_BROWSER, default /Applications/Brave Browser.app/... WebGL runs on
 * SwiftShader (software rendering): slow but the same picture. The page animates in real time, so
 * two runs differ by a frame or two. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');

const ROOT = path.resolve(__dirname, '..'), PUB = path.join(ROOT, 'public'), SHOTS = path.join(ROOT, 'screenshots');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const PW = process.env.MF_PLAYWRIGHT || path.resolve(ROOT, '../mini-clash/design/roster/vox/bake/node_modules/playwright-core');
const BROWSER = opt('browser') || process.env.MF_BROWSER || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
let chromium;
try { ({ chromium } = require(PW)); } catch (e) { console.error('playwright-core not found at ' + PW + ' (set MF_PLAYWRIGHT)'); process.exit(1); }

const ONLY = (opt('only') || 'phone,desktop,heroes,fallback,og').split(',');
const PHONE = { width: 390, height: 844, dpr: 3, mobile: true }, DESK = { width: 1440, height: 900, dpr: 1, mobile: false };
const WAIT = 2600;   // ms after the page is ready: SwiftShader needs a few frames for every view

// ---------------------------------------------------------------- tiny static server: public/, and /_og.html
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = p === '/_og.html' ? path.join(__dirname, 'og.html') : path.join(PUB, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!(f.startsWith(PUB) || f === path.join(__dirname, 'og.html')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end('not found'); return; }
      const hd = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' };
      if (process.env.MF_CSP) hd['content-security-policy'] = process.env.MF_CSP;   // to try the deploy's Content-Security-Policy
      rsp.writeHead(200, hd);
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res({ srv, base: 'http://127.0.0.1:' + srv.address().port }));
  });
}

async function open(browser, base, url, vp, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr, isMobile: vp.mobile, hasTouch: vp.mobile, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) logs.push(r.status() + ' ' + r.url().replace(base, '')); });
  await page.goto(base + url + (url.includes('?') ? '&' : '?') + 'shot=1' + (o.query || ''), { waitUntil: 'load' });
  await page.waitForFunction(() => window.MF_READY === true, null, { timeout: 60000 }).catch(() => logs.push('timeout: MF_READY never set'));
  return { ctx, page, logs };
}
// every live view on screen has drawn at least once (a canvas keeps 300x150 until its first frame;
// the kit skips views off screen)
const drawn = page => page.waitForFunction(() => Array.prototype.every.call(document.querySelectorAll('.dio canvas, .mini-view canvas, .og canvas'), c => {
  const r = c.getBoundingClientRect();
  return r.bottom < 0 || r.top > innerHeight || c.width !== 300 || c.height !== 150;
}), null, { timeout: 60000 }).catch(() => {});
const jpg = (page, file, extra) => page.screenshot(Object.assign({ path: file, type: 'jpeg', quality: 86 }, extra));
const dataUrlTo = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };

// whole page: the window as tall as the page (the kit only draws what is on screen), first screen kept at its size
async function full(browser, base, vp, file, report, name) {
  const { ctx, page, logs } = await open(browser, base, '/', vp, { query: '&vh=' + vp.height });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: vp.width, height: h });
  await page.waitForTimeout(400); await drawn(page); await page.waitForTimeout(WAIT);
  await jpg(page, file);
  if (logs.length) report.push(name + ': ' + logs.join(' | '));
  await ctx.close();
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const { srv, base } = await serve();
  const glArgs = args.includes('--nogl') ? ['--disable-webgl', '--disable-3d-apis'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ executablePath: BROWSER, args: glArgs });
  const report = [];
  const done = what => console.log(what + ' done');
  try {
    if (opt('url') != null) {   // ad-hoc
      const [w, h] = (opt('size') || '390x844').split('x').map(Number), dpr = +(opt('dpr') || 2);
      const vp = { width: w, height: h, dpr, mobile: w < 800 };
      const { ctx, page, logs } = await open(browser, base, opt('url'), vp, { reduced: args.includes('--reduced') });
      if (args.includes('--full')) { await page.setViewportSize({ width: w, height: await page.evaluate(() => document.documentElement.scrollHeight) }); }
      await drawn(page); await page.waitForTimeout(+(opt('wait') || 2.6) * 1000);
      const out = path.resolve(opt('out') || path.join(SHOTS, '_work', 'shot.png'));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await page.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: out.endsWith('.jpg') ? 88 : undefined });
      console.log('wrote ' + path.relative(ROOT, out)); if (logs.length) console.log(logs.join('\n'));
      await ctx.close();
      return;
    }
    if (ONLY.includes('phone')) {
      const { ctx, page, logs } = await open(browser, base, '/', PHONE);
      await drawn(page); await page.waitForTimeout(WAIT);
      await jpg(page, path.join(SHOTS, 'phone.jpg'));
      if (logs.length) report.push('phone: ' + logs.join(' | '));
      await ctx.close();
      await full(browser, base, { width: 390, height: 844, dpr: 2, mobile: true }, path.join(SHOTS, 'phone-full.jpg'), report, 'phone-full');
      done('phone');
    }
    if (ONLY.includes('desktop')) {
      const { ctx, page, logs } = await open(browser, base, '/', DESK);
      await drawn(page); await page.waitForTimeout(WAIT);
      await jpg(page, path.join(SHOTS, 'desktop.jpg'));
      if (logs.length) report.push('desktop: ' + logs.join(' | '));
      await ctx.close();
      await full(browser, base, DESK, path.join(SHOTS, 'desktop-full.jpg'), report, 'desktop-full');
      done('desktop');
    }
    if (ONLY.includes('heroes') || ONLY.includes('fallback')) {
      // each hero in turn, at phone size (2x): its card for heroes.jpg, its canvas for the still picture
      const { ctx, page, logs } = await open(browser, base, '/', { width: 390, height: 844, dpr: 2, mobile: true });
      const ids = await page.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.dot'), (d, i) => i));
      const cards = [], heroes = ['ursa', 'sabre', 'talon', 'pipa', 'bastion', 'rascal', 'tilda', 'bramble_knight'];
      for (const i of ids) {
        await page.evaluate(k => window.MF_SHOW(k), i);
        await drawn(page); await page.waitForTimeout(1500);
        if (ONLY.includes('heroes')) cards.push((await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 390, height: 844 } })).toString('base64'));
        if (ONLY.includes('fallback')) {
          const url = await page.evaluate(() => window.MF_HERO_CANVAS() && window.MF_HERO_CANVAS().toDataURL('image/webp', .8));
          if (url) dataUrlTo(path.join(PUB, 'assets/img/heroes', heroes[i] + '.webp'), url); else report.push('hero ' + i + ': no canvas');
        }
      }
      if (cards.length) {
        const strip = await page.evaluate(async fr => {
          const ims = await Promise.all(fr.map(async b => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); return im; }));
          const W = 390, H = 844, gap = 16, c = document.createElement('canvas'); c.width = W * ims.length + gap * (ims.length + 1); c.height = H + gap * 2;
          const g = c.getContext('2d'); g.fillStyle = '#0F1115'; g.fillRect(0, 0, c.width, c.height);
          ims.forEach((im, i) => g.drawImage(im, gap + i * (W + gap), gap, W, H));
          return c.toDataURL('image/jpeg', .86);
        }, cards);
        dataUrlTo(path.join(SHOTS, 'heroes.jpg'), strip);
      }
      if (logs.length) report.push('heroes: ' + logs.join(' | '));
      await ctx.close();
      done('heroes');
    }
    if (ONLY.includes('fallback')) {
      // the twelve minis facing the camera, one 240 px square each, side by side (the page shows one cell per card)
      const { ctx, page, logs } = await open(browser, base, '/', { width: 1200, height: 900, dpr: 2, mobile: false }, { query: '&vh=900' });
      await page.setViewportSize({ width: 1200, height: await page.evaluate(() => document.documentElement.scrollHeight) });
      await page.waitForTimeout(400); await drawn(page); await page.waitForTimeout(WAIT);
      const url = await page.evaluate(() => {
        const cvs = document.querySelectorAll('.mini-view canvas'), S = 240, c = document.createElement('canvas');
        c.width = S * cvs.length; c.height = S;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        cvs.forEach((cv, i) => g.drawImage(cv, i * S, 0, S, S));
        return c.toDataURL('image/webp', .82);
      });
      dataUrlTo(path.join(PUB, 'assets/img/minis.webp'), url);
      if (logs.length) report.push('fallback: ' + logs.join(' | '));
      await ctx.close();
      done('fallback');
    }
    if (ONLY.includes('og')) {
      const { ctx, page, logs } = await open(browser, base, '/_og.html', { width: 1200, height: 630, dpr: 1, mobile: false });
      await drawn(page); await page.waitForTimeout(WAIT);
      await jpg(page, path.join(PUB, 'og.jpg'), { quality: 88 });
      if (logs.length) report.push('og: ' + logs.join(' | '));
      await ctx.close();
      done('og');
    }
  } finally {
    await browser.close(); srv.close();
    if (report.length) console.log('\nconsole messages:\n' + report.join('\n'));
  }
})().catch(e => { console.error(e); process.exit(1); });
