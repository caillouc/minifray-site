/* Minifray site: the heroes carousel, the minis grid, the Discord buttons.
   The characters are drawn live by the game's voxel kit (assets/vox/vox.js, VOX.view): each hero on
   its diorama (an "environment" view), each mini on a turntable. Without WebGL, still pictures
   instead (assets/img/heroes/<id>.webp and assets/img/minis.webp, made by tools/shoot.js).
   Reduced motion: no turning, no automatic attacks, no automatic hero change.
   Hooks for tools/shoot.js (with ?shot=1): MF_READY, MF_SHOW(i), MF_PLAY(action), MF_HERO_CANVAS(). */
(function () {
  'use strict';
  var HEROES = [
    { id: 'ursa', env: 'ember_camp', name: 'Ursa the Chieftain', el: 'fire', line: 'Flaming axe, and a whirlwind of fire for a Super.' },
    { id: 'sabre', env: 'frost_ledge', name: 'Sabre the Blademaster', el: 'frost', line: 'Twin frost blades and a spinning ring of ice.' },
    { id: 'talon', env: 'storm_hill', name: 'Talon the Ranger', el: 'storm', line: 'Lightning arrows, and a hawk that dives on cue.' },
    { id: 'pipa', env: 'bog_pond', name: 'Pipa the Bogsage', el: 'nature', line: 'A frog on a staff that spits slime and leaps.' },
    { id: 'bastion', env: 'rampart_ruin', name: 'Bastion the Ironhorn', el: 'stone', line: 'Tower shield, amber visor, a slam that shakes the ground.' },
    { id: 'rascal', env: 'moonlit_alley', name: 'Rascal the Trickster', el: 'shadow', line: 'Vanishes in smoke, strikes in a burst of coins.' },
    { id: 'tilda', env: 'tinker_shop', name: 'Tilda the Tinker', el: 'storm', line: 'Deploys a clockwork turret that zaps away.' },
    { id: 'bramble_knight', env: 'knight_glade', name: 'Bramble the Forest Knight', el: 'nature', line: 'Leaf plume, glowing eyes, thorny vines on the Super.' }
  ];
  var EL = { fire: 'Fire', frost: 'Frost', storm: 'Storm', nature: 'Nature', stone: 'Stone', shadow: 'Shadow' };
  // seconds: the next hero comes in (.26 s fade out, then in); its Super, its attack, the next hero
  var IN = .24, SUPER = .9, ATTACK = 3.7, NEXT = 6.6;

  var html = document.documentElement, Q = location.search;
  var SHOT = /[?&]shot=1/.test(Q);
  var REDUCED = /[?&]reduced=1/.test(Q) || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var GL = !!(window.VOX && !window.VOX.nogl);
  html.classList.add('js');
  if (SHOT) html.classList.add('is-shot');
  if (REDUCED) html.classList.add('is-reduced');
  if (!GL) html.classList.add('no-gl');
  var vh = /[?&]vh=(\d+)/.exec(Q); // full-page screenshots: a fixed first-screen height
  if (vh) html.style.setProperty('--svh', vh[1] + 'px');

  function css(el, name) { return getComputedStyle(el).getPropertyValue(name).trim(); }
  function later(fn, ms) { return setTimeout(fn, ms); }
  var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1); };

  /* ---------------------------------------------------------------- Discord buttons (config.js) */
  function discord() {
    var url = (window.MINIFRAY_CONFIG || {}).DISCORD_URL;
    if (!url) return;
    var links = document.querySelectorAll('a[data-discord]');
    for (var i = 0; i < links.length; i++) { links[i].href = url; links[i].rel = 'noopener'; }
  }

  /* ---------------------------------------------------------------- sections fade in on scroll */
  function reveal() {
    var els = document.querySelectorAll('.reveal');
    if (SHOT || REDUCED || !('IntersectionObserver' in window)) { for (var i = 0; i < els.length; i++) els[i].classList.add('in'); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    for (var j = 0; j < els.length; j++) io.observe(els[j]);
  }

  /* ---------------------------------------------------------------- heroes on their dioramas */
  function heroes() {
    var top = document.getElementById('top'), dio = document.getElementById('dio');
    var who = document.querySelector('.who'), nameEl = document.getElementById('whoName');
    var elEl = document.getElementById('whoEl'), textEl = document.getElementById('whoText');
    var dots = HEROES.map(function (h, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', 'Show ' + h.name);
      b.addEventListener('click', function () { if (k !== cur) show(k); });
      document.getElementById('dots').appendChild(b); return b;
    });
    var cur = -1, live = null, timers = [], onScreen = true;

    function clear() { timers.forEach(clearTimeout); timers = []; }
    function at(s, fn) { timers.push(later(fn, s * 1000)); }

    function show(i, instant) {
      var h = HEROES[i];
      instant = instant || SHOT || REDUCED || cur < 0;
      clear();
      top.setAttribute('data-el', h.el);
      nameEl.textContent = h.name; elEl.textContent = EL[h.el]; textEl.textContent = h.line;
      if (!instant) { who.classList.remove('swap'); void who.offsetWidth; who.classList.add('swap'); }
      dots.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      cur = i;
      if (!GL) { dio.style.backgroundImage = 'url(assets/img/heroes/' + h.id + '.webp)'; return; }

      // the leaving diorama fades out; the new one is built now (its first frame meshes it) and fades in
      var old = live;
      if (old) {
        if (instant) { old.view.destroy(); old.layer.remove(); }
        else { old.layer.classList.add('out'); later(function () { old.view.destroy(); old.layer.remove(); }, 300); }
      }
      var layer = document.createElement('div'); layer.className = 'layer';
      dio.appendChild(layer);
      var view = VOX.view(layer, h.id, { env: h.env, bg: css(dio, '--tint'), turn: !REDUCED && !SHOT });
      live = { layer: layer, view: view, i: i };
      if (instant) layer.classList.add('in'); else at(IN, function () { layer.classList.add('in'); });

      if (!REDUCED && !SHOT) {
        at(SUPER, function () { view.play('super'); });
        at(ATTACK, function () { view.play('attack'); });
        at(NEXT, function () { if (onScreen && !document.hidden) show((cur + 1) % HEROES.length); else waitNext(); });
        // warm up the next hero (figure and diorama meshes) while this one shows off
        var n = HEROES[(i + 1) % HEROES.length];
        at(1.6, function () { idle(function () { try { VOX.sampler(n.id); VOX.exportEnv(n.env); } catch (e) { /* drawn later anyway */ } }); });
      }
    }
    // off screen or in a background tab: change hero once it is back
    function waitNext() { at(1, function () { if (onScreen && !document.hidden) show((cur + 1) % HEROES.length); else waitNext(); }); }
    function go(d) { show((cur + d + HEROES.length) % HEROES.length); }

    document.querySelector('.prev').addEventListener('click', function () { go(-1); });
    document.querySelector('.next').addEventListener('click', function () { go(1); });
    // swipe on the diorama (vertical scrolling stays native: touch-action pan-y)
    var x0 = null, y0 = 0;
    dio.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    dio.addEventListener('pointerup', function (e) {
      if (x0 == null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
    });
    dio.addEventListener('pointercancel', function () { x0 = null; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }).observe(dio);

    show(0, true);
    window.MF_SHOW = function (i) { show(i, true); };
    window.MF_PLAY = function (a) { if (live) live.view.play(a); };
    window.MF_HERO_CANVAS = function () { return live && live.view.canvas; };
    window.MF_HEROES = HEROES.map(function (h) { return h.id; });
  }

  /* ---------------------------------------------------------------- the minis, one per card */
  function minis() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.mini'));
    var bg = GL ? css(document.documentElement, '--surface') : null;
    var fine = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
    cards.forEach(function (li, k) {
      var box = li.querySelector('.mini-view'), btn = li.querySelector('button'), view = null, last = -9;
      if (GL) {
        // turntables out of step, so the grid does not turn as one; standing still: a three-quarter view
        view = VOX.view(box, li.getAttribute('data-id'), { bg: bg, turn: !REDUCED && !SHOT, facing: REDUCED || SHOT ? .45 + ((k % 3) - 1) * .22 : k * 1.7 });
        li.__view = view;
      }
      function attack() {
        var now = Date.now() / 1000;
        if (view && now - last > 1.1) { last = now; view.play('attack'); }
      }
      btn.addEventListener('click', function () {
        var open = !li.classList.contains('is-open');
        cards.forEach(function (c) { c.classList.remove('is-open'); });
        if (open) { li.classList.add('is-open'); attack(); }
      });
      if (fine && !REDUCED) btn.addEventListener('mouseenter', attack);
    });
  }

  function init() {
    discord(); reveal();
    try { heroes(); minis(); } catch (e) { console.error('[site]', e); }
    window.MF_READY = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
