"use strict";
/* النواة: ثوابت، أدوات، صوت، إدخال (لوحة مفاتيح + عصا سحب + أزرار + يد تحكم) */
const $ = id => document.getElementById(id);
const C = $('c'), g = C.getContext('2d');
const PW = 358, PH = 270, VH = 172, W = PW * 2, H = 540, GROUND = 430, LANE_OFF = 34, GP = GROUND / 2, LOP = LANE_OFF / 2;
C.width = PW * 2; C.height = VH * 2; g.imageSmoothingEnabled = false;
let OY = PH - VH, oyS = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

/* تكبير بدقة صحيحة قدر الإمكان */
function fit() {
  let s = Math.min(innerWidth / PW, innerHeight / VH);
  if (s >= 2) s = Math.floor(s * 4) / 4;
  $('stage').style.width = Math.floor(PW * s) + 'px';
  $('stage').style.height = Math.floor(VH * s) + 'px';
  document.documentElement.style.setProperty('--u', s + 'px');
}
addEventListener('resize', fit); fit();

/* ====================== الصوت ====================== */
let AC = null, muted = false, musicCfg = null, mstep = 0, gameState = 'title';
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); musicLoop(); } catch (e) { AC = null; }
}
function sfx(f, d = .1, type = 'square', v = .04, slide = 0, delay = 0) {
  if (!AC || muted) return;
  try {
    const o = AC.createOscillator(), gn = AC.createGain(), n = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, n);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), n + d);
    gn.gain.setValueAtTime(v, n); gn.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(gn); gn.connect(AC.destination); o.start(n); o.stop(n + d + .02);
  } catch (e) {}
}
function jingle(notes, step = .09, type = 'triangle', v = .05) { notes.forEach((f, i) => sfx(f, .16, type, v, 0, i * step)); }
/* ===== الموسيقى: مُسلسِل بطبقات (لحن + باص + أربيج + طبول) ===== */
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], phryg: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], hminor: [0, 2, 3, 5, 7, 8, 11] };
const SONGS = {
  title:     { bpm: 84,  root: 220, sc: 'major',  prog: [0, 5, 7, 5],  ct: 'MMMM', mel: '0---2---4---7---9---7---4---2---', lw: 'triangle', bw: 'sine',     bass: 'x-------x-------', arp: 'x-x-x-x-x-x-x-x-', k: 'x-------x-------', s: '----------------', h: '----------------', echo: 1 },
  forest:    { bpm: 118, root: 196, sc: 'major',  prog: [0, 9, 5, 7],  ct: 'MmMM', mel: '0-24-45-7-97-54-2-45-57-9-a9-754', lw: 'square',   bw: 'triangle', bass: 'x-x-x-x-x-x-x-x-', arp: 'x-xxx-xxx-xxx-xx', k: 'x---x---x---x---', s: '----x-------x---', h: 'x-x-x-x-x-x-x-x-' },
  cave:      { bpm: 86,  root: 165, sc: 'minor',  prog: [0, 0, 8, 7],  ct: 'mmMM', mel: '0---3---2---0----5--3---2-------', lw: 'triangle', bw: 'sine',     bass: 'x-------x---x---', arp: 'x---x---x---x---', k: 'x-------x-------', s: '--------x-------', h: '--x---x---x---x-', echo: 1 },
  swamp:     { bpm: 98,  root: 175, sc: 'phryg',  prog: [0, 1, 0, 10], ct: 'mMmM', mel: '0-1-0-3-1-0---1-3-5-3-1-0-1-3---', lw: 'square',   bw: 'sawtooth', bass: 'x--x--x-x--x--x-', arp: 'x-x-x-x-x-x-x-x-', k: 'x-----x-x-------', s: '----x-------x---', h: '--x---x---x---x-' },
  frost:     { bpm: 104, root: 220, sc: 'lydian', prog: [0, 7, 9, 5],  ct: 'MMmM', mel: '4-7-9-7-4-2-4---2-4-7-9-b-9-7---', lw: 'triangle', bw: 'sine',     bass: 'x-------x-------', arp: 'xxxxxxxxxxxxxxxx', k: 'x-------x---x---', s: '--------x-------', h: 'x-x-x-x-x-x-x-x-', echo: 1, hi: 12 },
  water:     { bpm: 90,  root: 196, sc: 'lydian', prog: [0, 5, 7, 4],  ct: 'MMMm', mel: '0---4---7-9-7---4---2---0---4---', lw: 'sine',     bw: 'sine',     bass: 'x-------x-------', arp: 'x-x-x-x-x-x-x-x-', k: 'x-------x-------', s: '----------------', h: '--x---x---x---x-', echo: 1 },
  castle:    { bpm: 108, root: 147, sc: 'hminor', prog: [0, 8, 5, 7],  ct: 'mMmM', mel: '0--03-5-7--75-3-8--87-5-3-5-7---', lw: 'sawtooth', bw: 'sawtooth', bass: 'x-x-x-x-x-x-x-x-', arp: 'x-x-x-x-x-x-x-x-', k: 'x---x---x---x---', s: '----x-------x---', h: 'x-x-x-x-x-x-x-x-' },
  bossMud:   { bpm: 132, root: 147, sc: 'minor',  prog: [0, 0, 10, 8], ct: 'mmMM', mel: '0-0-3-0-5-0-3-0-7-7-5-3-5-3-2---', lw: 'sawtooth', bw: 'sawtooth', bass: 'xxx-xxx-xxx-xxx-', arp: 'x-x-x-x-x-x-x-x-', k: 'x--xx--xx--xx-x-', s: '----x-------x---', h: 'x-x-x-x-x-x-x-xx', boss: 1 },
  bossBat:   { bpm: 150, root: 165, sc: 'phryg',  prog: [0, 1, 0, 1],  ct: 'mMmM', mel: '0101-3-1-0101-5-35353-7-5-3-1-0-', lw: 'square',   bw: 'square',   bass: 'x-xxx-xxx-xxx-xx', arp: 'xxxxxxxxxxxxxxxx', k: 'x---x---x---x---', s: '----x-------x--x', h: 'xxxxxxxxxxxxxxxx', boss: 1 },
  bossIce:   { bpm: 128, root: 185, sc: 'minor',  prog: [0, 8, 10, 7], ct: 'mMMM', mel: '0-3-5-7-5-3-0---7-8-7-5-3-5-3---', lw: 'triangle', bw: 'sawtooth', bass: 'x-x-x-x-x-x-x-x-', arp: 'xxxxxxxxxxxxxxxx', k: 'x---x---x--xx---', s: '----x-------x---', h: 'x-x-x-x-x-x-x-x-', echo: 1, hi: 12, boss: 1 },
  bossFinal: { bpm: 140, root: 131, sc: 'hminor', prog: [0, 8, 7, 5],  ct: 'mMMm', mel: '0-0-7-0-8-0-7-5-3-3-5-3-7-5-3-2-', lw: 'sawtooth', bw: 'sawtooth', bass: 'xxx-xxx-xxx-xxxx', arp: 'x-x-x-x-x-x-x-x-', k: 'x--xx--xx--xx-xx', s: '----x-------x-x-', h: 'x-x-x-x-x-x-x-xx', boss: 1 }
};
let MB = null, NB = null; const mus = { song: null, step: 0, next: 0 };
function musTone(f, t0, d, wave, v) {
  const o = AC.createOscillator(), gn = AC.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t0);
  gn.gain.setValueAtTime(.0001, t0); gn.gain.linearRampToValueAtTime(v, t0 + .008); gn.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.connect(gn); gn.connect(MB); o.start(t0); o.stop(t0 + d + .03);
}
function musNoise(t0, d, v, hp, lp) {
  if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * .4, AC.sampleRate); const dd = NB.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), gn = AC.createGain(), f = AC.createBiquadFilter(); s.buffer = NB; f.type = hp ? 'highpass' : 'bandpass'; f.frequency.value = hp || lp || 1800;
  gn.gain.setValueAtTime(v, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + d); s.connect(f); f.connect(gn); gn.connect(MB); s.start(t0); s.stop(t0 + d + .02);
}
function musKick(t0, v) { const o = AC.createOscillator(), gn = AC.createGain(); o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + .13); gn.gain.setValueAtTime(v, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + .16); o.connect(gn); gn.connect(MB); o.start(t0); o.stop(t0 + .18); }
function musStep(S, st, t0) {
  const sx = 15 / S.bpm, bar = Math.floor(st / 16) % S.prog.length, sd = st % 16, cr = S.prog[bar], minor = S.ct[bar] === 'm', hz = n => S.root * Math.pow(2, n / 12), sc = SCALES[S.sc];
  const B = S.boss ? 1.15 : 1;
  if (S.bass[sd] === 'x') musTone(hz(cr - 12), t0, sx * 1.7, S.bw, .1 * B);
  if (S.arp[sd] === 'x') { const ch = [0, minor ? 3 : 4, 7, 12], k = (st >> 0) % 4; musTone(hz(cr + ch[k] + (S.hi || 0)), t0, sx * .9, S.boss ? 'square' : 'triangle', .028); }
  const m = S.mel[st % 32];
  if (m && m !== '-') { const dg = parseInt(m, 36) + (Math.floor(st / 64) % 2 ? 2 : 0), n = sc[dg % 7] + 12 * Math.floor(dg / 7) + 12 + (S.hi || 0); const f = hz(n); musTone(f, t0, sx * 2.6, S.lw, .06); if (S.echo) musTone(f, t0 + sx * 3, sx * 2.6, S.lw, .02); }
  if (S.k[sd] === 'x') musKick(t0, .2 * B);
  if (S.s[sd] === 'x') { musNoise(t0, .11, .14 * B, 0, 1900); musTone(190, t0, .08, 'triangle', .05); }
  if (S.h[sd] === 'x') musNoise(t0, .035, .05, 7500);
}
function musicSched() {
  if (!AC || muted || AC.state !== 'running') return;
  let name = null; if (gameState === 'title') name = 'title'; else if (['play', 'dialog', 'pause', 'shop'].includes(gameState) && musicCfg && musicCfg.song) name = musicCfg.song;
  const S = name && SONGS[name]; if (!S) { mus.song = null; return; }
  if (mus.song !== name) { mus.song = name; mus.step = 0; mus.next = AC.currentTime + .06; }
  while (mus.next < AC.currentTime + .25) { musStep(S, mus.step, mus.next); mus.next += 15 / S.bpm; mus.step++; }
}
addEventListener('pointerdown', () => initAudio());
function musicLoop() { MB = AC.createGain(); MB.gain.value = .5; MB.connect(AC.destination); setInterval(musicSched, 50); }

/* ====================== الإدخال ====================== */
const keys = {}, Q = {}; let pq = {}, axisX = null;
function kd(k) { if (!keys[k]) Q[k] = true; keys[k] = true; }
function ku(k) { keys[k] = false; }
const press = k => !!pq[k];
const KMAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', Space: 'J', KeyZ: 'J', KeyX: 'A', KeyJ: 'A', KeyE: 'A', Enter: 'A', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', KeyC: 'F', Digit1: 'ST', KeyB: 'SH', KeyK: 'F', KeyF: 'F', KeyQ: 'Q', KeyV: 'Q', Escape: 'P', KeyP: 'P' };
const CMAP = { arrowleft: 'L', a: 'L', arrowright: 'R', d: 'R', ' ': 'J', z: 'J', x: 'A', j: 'A', e: 'A', enter: 'A', arrowup: 'U', w: 'U', arrowdown: 'D', s: 'D', c: 'F', '1': 'ST', b: 'SH', k: 'F', f: 'F', q: 'Q', v: 'Q', escape: 'P', p: 'P' };
const keyOf = e => KMAP[e.code] || CMAP[(e.key || '').toLowerCase()];
addEventListener('keydown', e => {
  if (e.code === 'KeyM') { if (!e.repeat) { muted = !muted; toast(muted ? 'الصوت: مغلق' : 'الصوت: مفتوح', 1200); } return; }
  if (e.code === 'KeyT') { if (!e.repeat) toggleTouch(); return; }
  const k = keyOf(e); if (!k) return;
  e.preventDefault(); initAudio(); if (!e.repeat) kd(k);
});
addEventListener('keyup', e => { const k = keyOf(e); if (k) { e.preventDefault(); ku(k); } });
function releaseAll() { for (const k in keys) keys[k] = false; axisX = null; }
addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) { releaseAll(); if (typeof pauseGame === 'function') pauseGame(); } });
addEventListener('pointerdown', () => { try { window.focus(); $('wrap').focus({ preventScroll: true }); } catch (e) {} initAudio(); });

let touchOn = true;
function toggleTouch(v) { touchOn = v === undefined ? !touchOn : v; $('touch').style.display = touchOn ? 'block' : 'none'; $('joyZone').style.display = touchOn ? 'block' : 'none'; try { localStorage.setItem('rua_touch', touchOn ? '1' : '0'); } catch (e) {} }
try { const s = localStorage.getItem('rua_touch'); if (s !== null) touchOn = s === '1'; } catch (e) {}
toggleTouch(touchOn);


/* الأزرار */
document.querySelectorAll('#touch .b').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); initAudio(); kd(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
  const off = e => { e.preventDefault(); ku(k); b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
});

/* عصا السحب العائمة: تظهر حيث تلمس، اسحب يمينًا/يسارًا للمشي، واسحب لأعلى/لأسفل لتبديل المسار */
(() => {
  const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  let pid = null, ox = 0, oy = 0, latch = 0;
  const R = () => Math.max(34, Math.min(innerWidth, innerHeight) * .1) * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bs')) || 1);
  const set = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
  zone.addEventListener('pointerdown', e => {
    if (pid !== null) return; e.preventDefault(); initAudio(); pid = e.pointerId; ox = e.clientX; oy = e.clientY; latch = 0;
    try { zone.setPointerCapture(pid); } catch (x) {}
    base.style.display = knob.style.display = 'block'; set(base, ox, oy); set(knob, ox, oy); zone.classList.add('active');
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return; e.preventDefault();
    const r = R(); let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    // السحب الطويل يحرّك القاعدة فلا تضيع العصا
    if (d > r * 1.6) { const k = (d - r * 1.6) / d; ox += dx * k; oy += dy * k; set(base, ox, oy); dx = e.clientX - ox; dy = e.clientY - oy; }
    const m = Math.min(1, Math.hypot(dx, dy) / r), ang = Math.atan2(dy, dx);
    set(knob, ox + Math.cos(ang) * m * r, oy + Math.sin(ang) * m * r);
    const ax = clamp(dx / r, -1, 1); axisX = Math.abs(ax) < .2 ? 0 : Math.sign(ax) * Math.min(1, (Math.abs(ax) - .2) / .45);
    const ny = dy / r;
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; axisX = null; base.style.display = knob.style.display = 'none'; zone.classList.remove('active'); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
})();

/* يد التحكم */
const gpPrev = {};
function pollGamepad() {
  let gp = null; try { gp = (navigator.getGamepads && navigator.getGamepads()[0]) || null; } catch (e) {}
  if (!gp) return;
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), set = (k, v) => { if (v && !gpPrev[k]) kd(k); if (!v && gpPrev[k]) ku(k); gpPrev[k] = v; };
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  if (Math.abs(ax) > .3 || b(14) || b(15)) axisX = b(14) ? -1 : b(15) ? 1 : ax; else if (gpPrev.ax) axisX = null;
  gpPrev.ax = Math.abs(ax) > .3 || b(14) || b(15);
  set('J', b(0)); set('A', b(2)); set('F', b(1)); set('Q', b(3)); set('P', b(9)); set('U', ay < -.6 || b(12)); set('D', ay > .6 || b(13));
}
