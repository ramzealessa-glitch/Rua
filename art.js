"use strict";
/* ====================== الرسوم: Sprites وبلاطات وثيمات (كلها مولّدة بالكود) ====================== */
const K = {
  o: '#2a1b3d', h: '#1fb5c9', H: '#137e91', L: '#7fe8f2', r: '#e0443c', R: '#a02a30', s: '#eaae7c', S: '#c98a5a',
  t: '#f08a2c', T: '#b85a1a', y: '#ffc83d', b: '#6a4326', B: '#4a2c18', g: '#62c04a', G: '#3b8a3a', gg: '#86dc5c', gd: '#2d6e34',
  m: '#2fbf8f', M: '#1b8a68', n: '#7b5538', N: '#a47850', k: '#f2a0b0', x: '#8b88a6', X: '#585470'
};
let TINT = 'rgba(60,30,120,.40)';
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function R(x, a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
function ell(x, cx, cy, rx, ry, col) {
  x.fillStyle = col;
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
    const dx = (px + .5 - cx) / rx, dy = (py + .5 - cy) / ry; if (dx * dx + dy * dy <= 1) x.fillRect(px, py, 1, 1);
  }
}
function grid(x, rows, ox, oy, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(ox + i, oy + j, 1, 1); } } }); }
let OL = true;
function outline(c, col) {
  if (!OL) return c;
  col = col || K.o; const w = c.width, h = c.height, [o, ox] = mk(w + 2, h + 2);
  ox.drawImage(c, 1, 1);
  const d = c.getContext('2d').getImageData(0, 0, w, h).data;
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
  ox.fillStyle = col;
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (!A(x, y) && (A(x + 1, y) || A(x - 1, y) || A(x, y + 1) || A(x, y - 1))) ox.fillRect(x + 1, y + 1, 1, 1);
  return o;
}
function recolor(c, col) { const [o, ox] = mk(c.width, c.height); ox.drawImage(c, 0, 0); ox.globalCompositeOperation = 'source-atop'; ox.fillStyle = col; ox.fillRect(0, 0, c.width, c.height); return o; }
let HD = false;
function spr(c, ax, noTint) { if (HD) { const a0 = ax === undefined ? Math.floor(c.width / 2) : ax, hs = hiFrom(c, a0 - 1, softRules()); hs.lh = c.height; return hs; } return { a: c, b: noTint ? c : recolor(c, TINT), w: c.width, h: c.height, ax: ax === undefined ? Math.floor(c.width / 2) : ax }; }
function flipC(c) { const [o, ox] = mk(c.width, c.height); ox.translate(c.width, 0); ox.scale(-1, 1); ox.drawImage(c, 0, 0); return o; }


/* ====================== خط معالجة الدقة العالية (٢×): Scale2x + إضاءة + حدود انتقائية ====================== */
function scale2x(c) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h), s32 = new Uint32Array(src.data.buffer);
  const [o, ox] = mk(w * 2, h * 2), dst = ox.createImageData(w * 2, h * 2), d32 = new Uint32Array(dst.data.buffer);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : s32[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
    let p1 = P, p2 = P, p3 = P, p4 = P;
    if (C === A && C !== D && A !== B) p1 = A; if (A === B && A !== C && B !== D) p2 = B; if (D === C && D !== B && C !== A) p3 = C; if (B === D && B !== A && D !== C) p4 = D;
    const i = (y * 2) * w * 2 + x * 2; d32[i] = p1; d32[i + 1] = p2; d32[i + w * 2] = p3; d32[i + w * 2 + 1] = p4;
  }
  ox.putImageData(dst, 0, 0); return o;
}
function shadePass(c) {
  const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, A = (px, py) => (px < 0 || py < 0 || px >= w || py >= h) ? 0 : d[(py * w + px) * 4 + 3];
  const out = new Uint8ClampedArray(d);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = (py * w + px) * 4; if (!d[i + 3]) continue; let k = 0;
    const up = A(px, py - 1), up2 = A(px, py - 2), lf = A(px - 1, py), dn = A(px, py + 1), rt = A(px + 1, py);
    if (!up || !up2) k += 26; else if (!lf) k += 10; if (!dn) k -= 30; else if (!rt) k -= 14;
    k -= (py / h) * 10 - 4;
    out[i] = clamp(d[i] + k, 0, 255); out[i + 1] = clamp(d[i + 1] + k * .95, 0, 255); out[i + 2] = clamp(d[i + 2] + k * .9 + (k < 0 ? 4 : 0), 0, 255);
  }
  im.data.set(out); x.putImageData(im, 0, 0); return c;
}
function outlineSel(c, pad) {
  const w = c.width, h = c.height, [o, ox] = mk(w + pad * 2, h + pad * 2); ox.drawImage(c, pad, pad);
  const d = c.getContext('2d').getImageData(0, 0, w, h).data, px = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || !d[(y * w + x) * 4 + 3]) ? null : (y * w + x) * 4;
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (px(x, y) !== null) continue; const ns = [px(x + 1, y), px(x - 1, y), px(x, y + 1), px(x, y - 1)].filter(v => v !== null); if (!ns.length) continue;
    let r = 0, g2 = 0, b = 0; ns.forEach(i => { r += d[i]; g2 += d[i + 1]; b += d[i + 2]; }); r /= ns.length; g2 /= ns.length; b /= ns.length;
    ox.fillStyle = 'rgb(' + Math.round(r * .30 + 14) + ',' + Math.round(g2 * .24 + 8) + ',' + Math.round(b * .36 + 26) + ')'; ox.fillRect(x + pad, y + pad, 1, 1);
  }
  return o;
}
function makeHi(a, ax) { const s = { a, w: a.width, h: a.height, ax, hi: true, _t: null, _b: null }; Object.defineProperty(s, 'b', { get() { if (this._t !== TINT) { this._b = recolor(this.a, TINT); this._t = TINT; } return this._b; } }); return s; }
function trimBottom(c) { const w = c.width, d = c.getContext('2d').getImageData(0, 0, w, c.height).data; let b = c.height - 1; while (b > 0) { let any = false; for (let x = 0; x < w; x++) if (d[(b * w + x) * 4 + 3]) { any = true; break; } if (any) break; b--; } if (b === c.height - 1) return c; const [o, ox] = mk(w, b + 1); ox.drawImage(c, 0, 0); return o; }
/* إعادة تلوين انتقائية: كل قاعدة [لون أصلي أو '*', دالة(x, y, rgb, get) → rgb جديد أو null] */
function retex(c, rules) {
  const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d);
  const get = (px, py) => (px < 0 || py < 0 || px >= w || py >= h) ? null : [src[(py * w + px) * 4], src[(py * w + px) * 4 + 1], src[(py * w + px) * 4 + 2], src[(py * w + px) * 4 + 3]];
  const hx = rules.map(([col, fn]) => [col === '*' ? '*' : hex(col), fn]);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = (py * w + px) * 4; if (!src[i + 3]) continue; const rgb = [src[i], src[i + 1], src[i + 2]];
    for (const [col, fn] of hx) { if (col !== '*' && (col[0] !== rgb[0] || col[1] !== rgb[1] || col[2] !== rgb[2])) continue; const n = fn(px, py, rgb, get); if (n) { d[i] = clamp(n[0], 0, 255); d[i + 1] = clamp(n[1], 0, 255); d[i + 2] = clamp(n[2], 0, 255); break; } }
  }
  x.putImageData(im, 0, 0); return c;
}
const lit = (rgb, k) => [rgb[0] + k, rgb[1] + k * .95, rgb[2] + k * .9];
function hiFrom(c, axRaw, rules, acc) { let s2 = scale2x(c); if (rules) retex(s2, rules); if (acc) acc(s2.getContext('2d')); return makeHi(trimBottom(outlineSel(shadePass(s2), 2)), axRaw * 2 + 2); }
function hiBuild(fn, rules, acc) { OL = false; const hd0 = HD; HD = false; let s; try { s = fn(); } finally { OL = true; HD = hd0; } return hiFrom(s.a, s.ax - 1, rules, acc); }
/* قواعد التفاصيل لكل شخصية */
const sparkle = (col) => (x, y, rgb, get) => { const l = get(x - 1, y), u = get(x, y - 1), l2 = get(x - 2, y), u2 = get(x, y - 2); const isC = p => p && p[0] === rgb[0] && p[1] === rgb[1] && p[2] === rgb[2]; if ((!isC(l) || !isC(l2)) && (!isC(u) || !isC(u2)) && (!isC(l) && !isC(u) || (isC(l) && !isC(l2) && !isC(u)) || (isC(u) && !isC(u2) && !isC(l)))) return [255, 255, 255]; return null; };
function ruaRules() {
  return [[K.h, (x, y, c) => { const v = (x * 2 + (y >> 1)) % 9; return v === 0 ? lit(c, 46) : v === 4 ? lit(c, -26) : null; }],
    [K.t, (x, y, c) => { if (x % 12 === 0) return lit(c, -22); return ((x >> 1) + (y >> 1)) % 2 ? lit(c, -7) : null; }],
    [K.s, (x, y, c) => hash(x * 7.3 + y * 13.1) > .988 ? lit(c, -30) : null]];
}
function ruaAccent(by) { return x => { const hy = by * 2, hx = 32; x.fillStyle = '#2a1a2e'; x.fillRect(hx + 18, hy + 11, 6, 1); x.fillRect(hx + 23, hy + 10, 2, 1); x.fillStyle = '#6a3a1a'; x.fillRect(hx + 20, hy + 13, 4, 3); x.fillStyle = '#2a1a2e'; x.fillRect(hx + 21, hy + 13, 3, 3); x.fillStyle = '#fff'; x.fillRect(hx + 20, hy + 12, 2, 2); x.fillStyle = '#f59a8a'; x.fillRect(hx + 22, hy + 17, 3, 2); };}
function maraRules() {
  return [[K.n, (x, y, c) => { const v = hash(x * 1.7 + (y >> 1) * 9.1); return v > .84 ? lit(c, 22) : v < .09 ? lit(c, -22) : null; }],
    [K.N, (x, y, c) => (x + y * 2) % 7 === 0 ? lit(c, 16) : null],
    [K.r, (x, y, c) => y % 4 === 0 ? lit(c, -34) : (x % 5 === 0 ? lit(c, 24) : null)]];
}
function lollyRules() {
  return [['#ff6fb0', (x, y, c) => { const a = (x % 7 === 0 && (y % 14) < 9), b = (x % 7 === 3 && (y % 11) < 5); return a ? [255, 176, 214] : b ? [226, 92, 158] : null; }],
    ['#ffd24a', (x, y, c) => { if (y % 7 === 0) return [224, 160, 32]; return (x % 8 === 3 && y % 8 === 3) ? [255, 242, 160] : null; }],
    ['#f6c9a2', (x, y, c) => hash(x * 5.1 + y * 3.3) > .992 ? [220, 150, 120] : null]];
}
function bossRules(c1 = '#b8452e', c2 = '#ffb04a', c3 = '#6a221c', hl = [255, 230, 160]) {
  return [[c1, (x, y, c) => { const gx = x >> 2, gy = y >> 2, e = ((gx + gy) & 1); if (x % 8 === 0 || y % 8 === 0) return lit(c, -26); return e ? lit(c, 10) : null; }],
    [c2, (x, y, c) => (x + y) % 4 === 0 ? hl : null],
    [c3, (x, y, c) => (x % 4 === 0) ? lit(c, -14) : null]];
}
function bat2Rules() { return [['*', (x, y, c) => { const v = hash(x * 2.1 + y * 5.7); return v > .9 ? lit(c, 16) : v < .05 ? lit(c, -14) : null; }]]; }

/* ====================== اللاعب (روا) بالبدلات ====================== */
const HEAD = [
  '..H...H...H...', '.hLh.hLh.hLh..', 'hhhhhhhhhhhhhH', 'hLhhhhhhhhhhHH', 'hrrrrrrrrrrrrR', 'HhssssssssssSS', 'Hhssssssswwsss',
  'Hhssssssswesss', 'hSssssssssksss', 'SSsssssssmmsss', '.SSssssssssSS.', '..SSssssssSS..', '....SSSSSS....'
];
const HEADPAL = { h: K.h, H: K.H, L: K.L, r: K.r, R: K.R, s: K.s, S: K.S, w: '#ffffff', e: K.o, k: '#f08a8a', m: '#9a3a3a' };
/* الإطارات: 0-1 وقوف، 2-5 جري، 6 قفز، 7 سقوط، 8 تحليق، 9 تصويب، 10 إصابة */
function buildPlayer(fr, o) {
  const [c, x] = mk(40, 30), OX = 13, run = fr >= 2 && fr <= 5, air = fr >= 6 && fr <= 8;
  const by = (fr === 1 || fr === 3 || fr === 5) ? 1 : 0, shoeC = o.frog ? '#3fbf4a' : K.B;
  if (o.cloak) {
    if (fr === 8) { R(x, OX - 9, 9, 16, 2, K.m); R(x, OX - 8, 11, 14, 3, K.m); R(x, OX - 6, 14, 11, 2, K.M); R(x, OX - 11, 11, 2, 2, K.M); R(x, OX - 9, 11, 1, 3, '#d8fff0'); R(x, OX - 5, 11, 1, 3, '#d8fff0'); }
    else { const sw = run ? 2 : (air ? -1 : 0); R(x, OX + 1, 12 + by, 5, 9, K.m); R(x, OX - 1 - sw, 15, 4, 8, K.m); R(x, OX - 3 - sw, 20, 4, 3, K.M); R(x, OX + 1, 12 + by, 2, 9, K.M); R(x, OX - 1 - sw, 16, 1, 5, '#d8fff0'); }
  }
  const leg = (lx, ly, h, col) => { R(x, lx, ly, 3, h, col); R(x, lx, ly + h - 1, 5, 2, shoeC); R(x, lx + 3, ly + h - 1, 2, 1, o.frog ? '#7ae07a' : '#7a5030'); if (o.frog) R(x, lx + 3, ly + h - 2, 2, 1, '#ffe34a'); };
  const L = { 0: [[5, 6, 'S'], [9, 6, 's']], 1: [[5, 6, 'S'], [9, 6, 's']], 2: [[2, 4, 'S'], [11, 6, 's']], 3: [[6, 6, 'S'], [8, 6, 's']], 4: [[11, 6, 'S'], [2, 4, 's']], 5: [[6, 6, 'S'], [8, 6, 's']], 9: [[5, 6, 'S'], [9, 6, 's']] }[fr];
  if (L) L.forEach(([a, h, c2]) => leg(OX + a, 21, h, K[c2]));
  else if (fr === 6) { R(x, OX + 3, 22, 5, 3, K.S); R(x, OX + 2, 24, 4, 2, shoeC); leg(OX + 10, 21, 4, K.s); }
  else if (fr === 7) { leg(OX + 3, 21, 5, K.S); leg(OX + 11, 21, 5, K.s); }
  else if (fr === 8) { leg(OX + 2, 21, 4, K.S); leg(OX + 8, 21, 4, K.s); }
  else if (fr === 10) { leg(OX + 4, 21, 5, K.S); leg(OX + 11, 22, 4, K.s); }
  // الذراع الخلفي
  const A = { 0: [3, 13, 15, 13], 1: [3, 14, 15, 14], 2: [2, 14, 15, 12], 3: [3, 13, 15, 13], 4: [4, 12, 14, 14], 5: [3, 13, 15, 13], 6: [3, 10, 15, 9], 7: [2, 10, 16, 10], 8: [1, 10, 17, 10], 9: [3, 13, 15, 15], 10: [2, 9, 16, 9] }[fr];
  if (!o.hold) R(x, OX + A[0], A[1], 2, 6, K.S);
  // الجسم
  R(x, OX + 8, 11 + by, 4, 2, K.S);
  const bodyC = o.fur ? '#7f93bd' : K.t, bodyD = o.fur ? '#5f7399' : K.T;
  R(x, OX + 5, 12 + by, 10, 8, bodyC); R(x, OX + 5, 12 + by, 10, 1, o.fur ? '#a8b8dc' : '#ffb04a'); R(x, OX + 5, 13 + by, 2, 5, bodyD);
  R(x, OX + 13, 14 + by, 2, 4, o.fur ? '#6a7fa8' : '#d9701f');
  R(x, OX + 5, 18 + by, 10, 1, K.B); R(x, OX + 9, 18 + by, 2, 1, K.y);
  R(x, OX + 5, 20 + by, 2, 1, bodyC); R(x, OX + 8, 20 + by, 3, 1, bodyC); R(x, OX + 12, 20 + by, 3, 1, bodyC);
  if (o.fur) { R(x, OX + 4, 11 + by, 12, 3, '#f2f2fa'); R(x, OX + 5, 19 + by, 10, 2, '#f2f2fa'); for (let i = 0; i < 6; i++) R(x, OX + 4 + i * 2, 14 + by, 1, 1, '#f2f2fa'); }
  else { R(x, OX + 7, 14 + by, 1, 3, '#ffd08a'); R(x, OX + 10, 15 + by, 1, 2, '#ffd08a'); }
  grid(x, HEAD, OX + 3, by, HEADPAL);
  if (fr === 10) { R(x, OX + 12, 6 + by, 3, 1, K.o); R(x, OX + 13, 7 + by, 1, 1, K.o); R(x, OX + 11, 9 + by, 3, 2, '#7a2a2a'); }
  if (o.helmet) { R(x, OX + 4, by, 12, 2, K.y); R(x, OX + 3, 2 + by, 14, 2, K.y); R(x, OX + 2, 4 + by, 16, 1, '#c98a10'); R(x, OX + 5, by, 3, 1, '#fff0a0'); R(x, OX + 15, 1 + by, 3, 3, '#fffbd0'); R(x, OX + 9, by - 0, 2, 4, '#d99a10'); }
  // الذراع الأمامي
  if (o.hold) { R(x, OX + 2, 3, 2, 9, K.S); R(x, OX + 2, 2, 2, 2, K.s); R(x, OX + 16, 3, 2, 9, K.s); R(x, OX + 16, 2, 2, 2, K.s); }
  else if (fr === 9) { R(x, OX + 14, 14, 7, 2, K.s); R(x, OX + 20, 13, 2, 4, K.s); }
  else R(x, OX + A[2], A[3], 2, 6, K.s);
  return spr(outline(c), OX + 11);
}
const PCACHE = {};
function playerSpr(fr, o) { const k = fr + '|' + (o.hold ? 1 : 0) + (o.cloak ? 1 : 0) + (o.frog ? 1 : 0) + (o.helmet ? 1 : 0) + (o.fur ? 1 : 0); return PCACHE[k] || (PCACHE[k] = hiBuild(() => buildPlayer(fr, o), ruaRules(), ruaAccent((fr === 1 || fr === 3 || fr === 5) ? 1 : 0))); }

/* ====================== الوحوش ====================== */
function buildBeetle(fr, kind) {
  const col = kind === 'iceboss' ? { p: '#5aa8d8', P: '#2a5a8f', q: '#e8faff', l: '#a8dcf5', hd: '#1a3052' } : kind === 'boss' ? { p: '#b8452e', P: '#6a221c', q: '#ffb04a', l: '#e0785a', hd: '#3a1a22' } : kind === 'spike' ? { p: '#d6603a', P: '#8a2f1f', q: '#ffd08a', l: '#f08a5a', hd: '#4a2018' } : { p: '#9a5ad6', P: '#5a2f93', q: '#e6ccff', l: '#b988ee', hd: '#3b2763' };
  const T = 4, [c, x] = mk(28, T + 16), lo = fr ? 1 : -1;
  [4, 9, 14].forEach((lx, i) => R(x, lx + (i % 2 ? lo : -lo), T + 12, 2, 4, col.P));
  for (let yy = 0; yy <= 12; yy++) for (let xx = 0; xx <= 20; xx++) {
    const dx = (xx - 10) / 10.6, dy = (yy - 12) / 12.4; if (dx * dx + dy * dy > 1) continue;
    const v = dx * -.35 + dy * .9; let cl = col.p; if (v > .42) cl = col.P; else if (Math.hypot(xx - 6, yy - 4) < 3) cl = col.l; R(x, xx, T + yy, 1, 1, cl);
  }
  R(x, 1, T + 12, 19, 2, col.P); R(x, 3, T + 14, 15, 1, col.P);
  if (kind === 'spike') { [[4, 7], [9, 3], [14, 5]].forEach(([a, b]) => { R(x, a, T + b - 3, 3, 3, '#ffe8c0'); R(x, a + 1, T + b - 4, 1, 1, '#ffe8c0'); R(x, a, T + b, 3, 1, '#8a5a3a'); }); }
  else [[8, 3, 2, 2], [13, 6, 2, 2], [4, 8, 2, 1], [9, 9, 2, 1], [16, 3, 1, 2]].forEach(([a, b, w, h]) => R(x, a, T + b, w, h, col.q));
  R(x, 10, T, 1, 12, col.P);
  ell(x, 22, T + 10, 5, 5, col.hd); R(x, 19, T + 6, 2, 1, '#5a4a8a');
  R(x, 22, T + 7, 4, 4, '#fff'); R(x, 24, T + 8, 2, 3, kind === 'iceboss' ? '#3af' : (kind === 'boss' || kind === 'spike') ? '#e22' : '#111');
  R(x, 21, T + 5, 3, 1, '#111'); R(x, 24, T + 6, 3, 1, '#111'); R(x, 25, T + 12, 3, 1, col.q); R(x, 25, T + 13, 1, 1, col.q);
  if (kind === 'boss' || kind === 'iceboss') { R(x, 19, T + 3, 8, 2, kind === 'iceboss' ? '#e8faff' : K.y); R(x, 19, T + 1, 1, 2, K.y); R(x, 22, T, 1, 3, K.y); R(x, 25, T + 1, 1, 2, K.y); R(x, 22, T + 3, 1, 1, '#e22'); }
  return spr(outline(c), 14);
}
function buildPrincess(fr) {
  const [c, x] = mk(30, 36), OX = 4, by = fr ? 1 : 0;
  const skin = '#f6c9a2', skinD = '#d99a78', hair = '#8a4a2a', hairD = '#5a2f1a', hairL = '#b87a4a', dress = '#c8a8ff', dressD = '#8a6ad0', white = '#ffffff', gold = '#ffd24a';
  for (let r = 0; r < 12; r++) { const w = 8 + Math.floor(r * 1.1); R(x, OX + 10 - Math.floor(w / 2), 14 + by + r, w, 1, r % 4 === 3 ? dressD : dress); }
  R(x, OX + 4, 25 + by, 13, 1, white); R(x, OX + 5, 14 + by, 10, 2, white); R(x, OX + 9, 16 + by, 2, 2, gold);
  R(x, OX + 4, 16 + by, 2, 6, skin); R(x, OX + 14, 16 + by, 2, 6, skin); R(x, OX + 7, 27 + by, 2, 5 - by, skin); R(x, OX + 11, 27 + by, 2, 5 - by, skin);
  R(x, OX + 6, 31, 4, 2, gold); R(x, OX + 11, 31, 4, 2, gold);
  ell(x, OX + 10, 8 + by, 7, 7, skin); R(x, OX + 6, 13 + by, 8, 1, skinD);
  ell(x, OX + 10, 5 + by, 8, 5, hair); R(x, OX + 2, 5 + by, 3, 14, hair); R(x, OX + 15, 5 + by, 3, 14, hair); R(x, OX + 4, 4 + by, 4, 1, hairL); R(x, OX + 3, 9 + by, 1, 7, hairD);
  R(x, OX + 5, 7 + by, 11, 2, hair); R(x, OX + 8, 7 + by, 2, 3, hair);
  R(x, OX + 5, 1 + by, 11, 2, gold); [5, 8, 12, 15].forEach(a => R(x, OX + a, by - 1, 1, 3, gold)); R(x, OX + 10, 1 + by, 1, 1, '#ff5a8a');
  R(x, OX + 7, 9 + by, 3, 3, '#2a1a3a'); R(x, OX + 12, 9 + by, 3, 3, '#2a1a3a'); R(x, OX + 8, 9 + by, 1, 1, white); R(x, OX + 13, 9 + by, 1, 1, white);
  R(x, OX + 6, 12 + by, 2, 1, '#ff9aa8'); R(x, OX + 14, 12 + by, 2, 1, '#ff9aa8'); R(x, OX + 10, 13 + by, 2, 1, '#c8505a');
  return spr(outline(c), OX + 10);
}
function buildBat(fr, boss) {
  const [c, x] = mk(boss ? 44 : 30, boss ? 30 : 18), cx = boss ? 22 : 15, body = boss ? '#3a3a8a' : '#5a4a8a', dk = boss ? '#22225a' : '#3a2f66';
  const up = fr === 0, ws = boss ? 20 : 12;
  for (const s of [-1, 1]) {
    for (let i = 0; i < ws; i++) { const wy = (up ? 2 : 6) + Math.floor(Math.abs(Math.sin(i / ws * 2.2)) * (up ? 4 : 8)) + (boss ? 3 : 0) - Math.floor(i * (up ? .2 : -.12)); R(x, cx + s * (4 + i) - (s < 0 ? 0 : 0), wy, 1, (boss ? 9 : 6) - Math.floor(i * .25), i % 3 === 2 ? dk : body); }
  }
  ell(x, cx, boss ? 15 : 10, boss ? 7 : 5, boss ? 8 : 6, body); R(x, cx - (boss ? 6 : 4), boss ? 6 : 3, 2, 4, dk); R(x, cx + (boss ? 4 : 2), boss ? 6 : 3, 2, 4, dk);
  R(x, cx - (boss ? 4 : 3), boss ? 13 : 8, 2, 2, boss ? '#ffe34a' : '#ff5a5a'); R(x, cx + (boss ? 2 : 1), boss ? 13 : 8, 2, 2, boss ? '#ffe34a' : '#ff5a5a');
  R(x, cx - 1, boss ? 19 : 12, 2, 1, '#fff'); if (boss) { R(x, cx - 6, 5, 12, 2, K.y); [-5, 0, 4].forEach(a => R(x, cx + a, 2, 2, 3, K.y)); }
  return spr(outline(c), cx);
}
function buildFrog(fr) {
  const [c, x] = mk(22, 18), up = fr === 1;
  ell(x, 11, up ? 9 : 11, 8, up ? 6 : 5, '#4aa84a'); ell(x, 11, up ? 11 : 13, 5, 3, '#a8e08a');
  R(x, 4, up ? 3 : 5, 4, 4, '#4aa84a'); R(x, 14, up ? 3 : 5, 4, 4, '#4aa84a'); R(x, 5, up ? 4 : 6, 2, 2, '#fff'); R(x, 15, up ? 4 : 6, 2, 2, '#fff'); R(x, 6, up ? 5 : 7, 1, 1, '#111'); R(x, 16, up ? 5 : 7, 1, 1, '#111');
  if (up) { R(x, 2, 14, 4, 3, '#3a8a3a'); R(x, 16, 14, 4, 3, '#3a8a3a'); } else { R(x, 2, 14, 5, 3, '#3a8a3a'); R(x, 15, 14, 5, 3, '#3a8a3a'); }
  R(x, 8, up ? 12 : 13, 6, 1, '#2a6a2a'); R(x, 7, 9, 2, 1, '#2a6a2a'); R(x, 12, 8, 2, 1, '#6ac86a');
  return spr(outline(c), 11);
}
function buildSnow(fr) {
  const [c, x] = mk(20, 24), t = fr === 2;
  ell(x, 10, 16, 8, 7, '#eef4ff'); ell(x, 10, 9, 6, 5, '#f8fbff'); R(x, 4, 17, 12, 2, '#c8d8f0');
  R(x, 7, 8, 2, 2, '#223'); R(x, 12, 8, 2, 2, '#223'); R(x, 9, 11, 3, 2, '#ff8a3a'); R(x, 10, 13, 2, 1, '#ff8a3a');
  R(x, 4, 13, 12, 2, '#3a7ae0'); R(x, 14, 14, 2, 4, '#3a7ae0');
  if (t) { R(x, 1, 3, 2, 8, '#6a4a2a'); R(x, 0, 1, 4, 3, '#fff'); } else { R(x, 1, 14, 3, 2, '#6a4a2a'); R(x, 16, 14, 3, 2, '#6a4a2a'); }
  R(x, 5, 21, 4, 3, '#4a6a9a'); R(x, 11, 21 - (fr ? 1 : 0), 4, 3, '#4a6a9a');
  return spr(outline(c), 10);
}
function buildWisp(fr) {
  const [c, x] = mk(18, 24);
  ell(x, 9, 9, 6, 7, '#7affe8'); ell(x, 9, 8, 4, 5, '#d8fff8');
  for (let i = 0; i < 9; i++) R(x, 9 - 2 + Math.round(Math.sin(i * .8 + fr * 1.6) * 2), 14 + i, 4 - Math.floor(i / 3), 1, i < 5 ? '#7affe8' : '#3ab8a8');
  R(x, 6, 7, 2, 3, '#1a3a4a'); R(x, 11, 7, 2, 3, '#1a3a4a'); R(x, 8, 12, 3, 1, '#1a3a4a');
  return spr(outline(c, '#1a4a5a'), 9, true);
}

/* ====================== الكائنات ====================== */
function buildMole() {
  const [c, x] = mk(26, 30);
  ell(x, 12, 20, 9, 9, K.n); ell(x, 13, 22, 5, 6, K.N); ell(x, 14, 11, 7, 6, K.n);
  R(x, 4, 17, 3, 6, K.n); R(x, 21, 17, 3, 6, K.n); R(x, 4, 23, 3, 1, K.N); R(x, 21, 23, 3, 1, K.N);
  R(x, 8, 27, 5, 2, K.B); R(x, 15, 27, 5, 2, K.B); R(x, 21, 10, 4, 3, K.k); R(x, 22, 10, 1, 1, '#fff');
  const lens = (cx, cy) => { R(x, cx - 2, cy - 2, 5, 5, '#fff'); R(x, cx, cy, 2, 2, K.o); x.fillStyle = K.o; [[-1, -3], [0, -3], [1, -3], [-1, 3], [0, 3], [1, 3], [-3, -1], [-3, 0], [-3, 1], [3, -1], [3, 0], [3, 1]].forEach(([a, b]) => x.fillRect(cx + a, cy + b, 1, 1)); };
  lens(14, 9); lens(20, 9); R(x, 17, 9, 1, 1, K.o);
  for (let i = 0; i < 5; i++) R(x, 14 - i, i, 2 * i + 2, 1, K.r);
  R(x, 8, 5, 17, 1, K.R); R(x, 11, 1, 1, 2, '#ff8a80');
  return spr(outline(c), 12);
}
function buildBerry() { const [c, x] = mk(14, 15); ell(x, 7, 8.5, 5, 5, K.y); R(x, 4, 11, 7, 2, '#d99a10'); R(x, 9, 8, 2, 3, '#d99a10'); R(x, 4, 5, 2, 2, '#fff7b0'); R(x, 6, 5, 1, 1, '#fff7b0'); R(x, 7, 0, 5, 2, K.g); R(x, 6, 2, 2, 2, K.G); R(x, 9, 1, 3, 1, K.gg); return spr(outline(c), 7, true); }
function buildCoin(fr) { const w = [7, 5, 2, 5][fr], [c, x] = mk(8, 9); ell(x, 4, 4.5, w / 2, 4, '#ffc83d'); if (w > 3) { R(x, 4 - Math.floor(w / 2) + 1, 2, 1, 3, '#fff3a0'); R(x, 4 + Math.floor(w / 2) - 1, 5, 1, 2, '#c98a10'); } return spr(outline(c), 5, true); }
function buildGem(col, dk, lt) { const [c, x] = mk(12, 12); const rows = [[3, 6], [2, 8], [1, 10], [0, 12], [1, 10], [2, 8], [3, 6], [4, 4], [5, 2]]; rows.forEach(([a, w], i) => R(x, a, i + 1, w, 1, col)); R(x, 2, 3, 3, 1, lt); R(x, 3, 2, 2, 1, lt); R(x, 6, 5, 4, 2, dk); R(x, 5, 7, 3, 1, dk); return spr(outline(c), 7, true); }
function buildHeartSpr(col, dk) { const [c, x] = mk(9, 8); grid(x, ['.rr...rr.', 'rrrr.rrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'], 0, 0, { r: col }); R(x, 1, 1, 2, 1, '#ffd0d8'); R(x, 6, 4, 2, 2, dk); return spr(outline(c), 5, true); }
function buildCrate() { const [c, x] = mk(18, 18); R(x, 0, 0, 18, 18, '#a8743a'); R(x, 1, 1, 16, 16, '#c08a4a'); R(x, 0, 0, 18, 2, '#5a3a1a'); R(x, 0, 16, 18, 2, '#5a3a1a'); R(x, 0, 0, 2, 18, '#5a3a1a'); R(x, 16, 0, 2, 18, '#5a3a1a'); for (let i = 0; i < 14; i++) { R(x, 2 + i, 2 + i, 1, 1, '#5a3a1a'); R(x, 15 - i, 2 + i, 1, 1, '#7a5228'); } R(x, 7, 7, 4, 4, '#7a5228'); R(x, 8, 8, 2, 2, '#ffd08a'); R(x, 2, 3, 3, 1, '#d8a868'); return spr(outline(c), 9, true); }
function buildLever(on) { const [c, x] = mk(14, 16); R(x, 1, 11, 12, 5, '#6d6a86'); R(x, 1, 11, 12, 1, '#a9a6c4'); R(x, 3, 12, 8, 2, '#47435f'); const lx = on ? 10 : 3, ly = 2; x.fillStyle = '#c8c4e0'; for (let i = 0; i < 9; i++) x.fillRect(Math.round(7 + (lx - 7) * i / 8), 11 - i, 2, 1); ell(x, lx, ly + 1, 2.4, 2.4, on ? '#7affc3' : '#ff5a6a'); R(x, lx - 1, ly, 1, 1, '#fff'); return spr(outline(c), 7, true); }
function buildPlate(on) { const [c, x] = mk(22, 5); R(x, 0, on ? 3 : 1, 22, on ? 2 : 4, '#6d6a86'); R(x, 2, on ? 3 : 1, 18, 1, on ? '#7affc3' : '#ffc83d'); R(x, 0, on ? 3 : 1, 22, 1, '#a9a6c4'); return spr(outline(c), 11, true); }
function buildKey() { const [c, x] = mk(12, 14); ell(x, 6, 4, 3.4, 3.4, K.y); ell(x, 6, 4, 1.4, 1.4, '#a06a10'); R(x, 5, 7, 2, 7, K.y); R(x, 7, 10, 3, 1, K.y); R(x, 7, 12, 2, 1, K.y); R(x, 4, 2, 1, 1, '#fff7b0'); return spr(outline(c), 6, true); }
function buildChest(open) { const [c, x] = mk(22, 18); R(x, 1, 8, 20, 9, '#8a5a2a'); R(x, 1, 8, 20, 2, '#a8743a'); R(x, 1, 15, 20, 2, '#5a3a1a'); R(x, 0, 8, 2, 9, '#d9b04a'); R(x, 20, 8, 2, 9, '#d9b04a'); R(x, 10, 8, 2, 4, '#d9b04a');
  if (open) { R(x, 1, 2, 20, 3, '#5a3a1a'); R(x, 0, 4, 22, 4, '#a8743a'); R(x, 2, 8, 18, 2, '#ffe9a0'); } else { R(x, 1, 1, 20, 8, '#a8743a'); R(x, 2, 2, 18, 2, '#c8904a'); R(x, 0, 1, 2, 8, '#d9b04a'); R(x, 20, 1, 2, 8, '#d9b04a'); R(x, 9, 6, 4, 4, '#ffc83d'); R(x, 10, 7, 2, 2, '#6a3a10'); }
  return spr(outline(c), 11, true); }
function buildSign() { const [c, x] = mk(16, 22); R(x, 7, 10, 3, 12, '#6a4326'); R(x, 1, 1, 14, 10, '#a8743a'); R(x, 1, 1, 14, 1, '#d8a868'); R(x, 1, 10, 14, 1, '#5a3a1a'); R(x, 4, 4, 8, 1, '#4a2c18'); R(x, 4, 6, 6, 1, '#4a2c18'); return spr(outline(c), 8); }
function buildBouncer(sq) { const [c, x] = mk(26, 14); const h = sq ? 7 : 12; R(x, 11, 14 - h, 4, h, '#f4e8d0'); ell(x, 13, 14 - h, 12, sq ? 4 : 6, '#e0443c'); ell(x, 12, 14 - h - 1, 9, sq ? 2.5 : 4, '#ff6a5a'); [[6, 0], [12, -2], [18, 0], [10, 2]].forEach(([a, b]) => R(x, a, 14 - h + b - 1, 2, 2, '#fff')); R(x, 1, 14 - h + (sq ? 2 : 4), 24, 1, '#a02a30'); return spr(outline(c), 13); }
function buildSpikes(col) { const [c, x] = mk(16, 10); for (let i = 0; i < 4; i++) { for (let r = 0; r < 9; r++) R(x, i * 4 + 2 - Math.floor((9 - r) / 5), r, 1 + Math.floor((9 - r) / 5) * 2 + 0, 1, r < 3 ? '#fff' : col); } R(x, 0, 8, 16, 2, '#585470'); return spr(outline(c), 8, true); }
function buildBomb(fr) { const [c, x] = mk(12, 14); ell(x, 6, 8, 5, 5, '#2a2a44'); ell(x, 5, 7, 3, 3, '#44446a'); R(x, 3, 5, 2, 2, '#8a8ab8'); R(x, 6, 2, 2, 3, '#6a5a3a'); R(x, 7, 0, 1, 2, fr ? '#fff' : '#ffc83d'); R(x, 8, 0 + fr, 2, 1, fr ? '#ffc83d' : '#ff5a2a'); return spr(outline(c), 6, true); }
function buildBoom(fr) { const [c, x] = mk(12, 12); const a = fr * .8; x.fillStyle = '#d98a2a'; for (let i = 0; i < 12; i++) { const t = i / 11 * Math.PI * .9 - .45 + a; x.fillRect(Math.round(6 + Math.cos(t) * 4.5), Math.round(6 + Math.sin(t) * 4.5), 2, 2); } x.fillStyle = '#ffe9a0'; x.fillRect(Math.round(6 + Math.cos(a + .2) * 4.5), Math.round(6 + Math.sin(a + .2) * 4.5), 1, 1); return spr(outline(c), 6, true); }
function buildOrb(col, hi) { const [c, x] = mk(10, 10); ell(x, 5, 5, 4, 4, col); ell(x, 4, 4, 2, 2, hi); return spr(outline(c, '#223'), 5, true); }
function buildSlingIcon() { const [c, x] = mk(12, 12); R(x, 5, 6, 2, 6, '#8a5a2a'); R(x, 2, 2, 2, 5, '#8a5a2a'); R(x, 8, 2, 2, 5, '#8a5a2a'); R(x, 3, 6, 6, 1, '#8a5a2a'); R(x, 3, 3, 6, 1, '#e0443c'); ell(x, 6, 3, 1.5, 1.5, '#aaa'); return outline(c); }
function buildBombIcon() { return buildBomb(0).a; }
function buildBoomIcon() { return buildBoom(0).a; }

/* بدلات للمعرض */
function buildHelmetIcon() { const [c, x] = mk(14, 10); R(x, 2, 0, 10, 3, K.y); R(x, 1, 3, 12, 3, K.y); R(x, 0, 6, 14, 2, '#c98a10'); R(x, 10, 2, 3, 3, '#fffbd0'); R(x, 3, 1, 3, 1, '#fff0a0'); return outline(c); }
function buildBootIcon() { const [c, x] = mk(14, 12); R(x, 2, 0, 5, 8, '#3fbf4a'); R(x, 2, 7, 11, 4, '#3fbf4a'); R(x, 10, 6, 3, 2, '#ffe34a'); R(x, 3, 1, 2, 5, '#7ae07a'); return outline(c); }
function buildFurIcon() { const [c, x] = mk(14, 12); R(x, 1, 2, 12, 9, '#7f93bd'); R(x, 0, 0, 14, 3, '#f2f2fa'); R(x, 1, 9, 12, 2, '#f2f2fa'); R(x, 6, 3, 2, 6, '#5f7399'); return outline(c); }
function buildCloakIcon() { const [c, x] = mk(14, 12); R(x, 1, 0, 12, 2, K.m); R(x, 0, 2, 14, 4, K.m); R(x, 2, 6, 10, 3, K.M); R(x, 4, 9, 6, 2, K.M); [4, 7, 10].forEach(a => R(x, a, 2, 1, 6, '#d8fff0')); return outline(c); }

/* ====================== بلاطات وثيمات ====================== */
let GS = 0;
function groundTile(p) {
  const [c, x] = mk(64, 55);
  for (let y = 4; y < 55; y++) for (let i = 0; i < 64; i++) { const lvl = Math.min(4, Math.floor((y - 4) / 11)); let col = p.dirt[lvl]; const hs = hash(i * 3.1 + y * 11.7 + GS); if (hs > .86) col = p.dirt[Math.min(4, lvl + 1)]; else if (hs < .07) col = p.dirt[Math.max(0, lvl - 1)]; R(x, i, y, 1, 1, col); }
  [[10, 18], [40, 26], [24, 38], [52, 44], [6, 46]].forEach(([a, b], i) => { ell(x, a, b, 4 + i % 2, 2.6, p.stone[0]); R(x, a - 2, b - 1, 3, 1, p.stone[1]); });
  if (p.speck) for (let i = 0; i < 9; i++) { const a = Math.floor(hash(i * 4.1 + GS) * 62) + 1, b = 8 + Math.floor(hash(i * 9.3 + GS) * 44); R(x, a, b, 2, 2, p.speck); R(x, a, b, 1, 1, '#fff'); }
  R(x, 0, 0, 64, 4, p.cap[0]); R(x, 0, 0, 64, 1, p.cap[1]); R(x, 0, 4, 64, 1, p.cap[2]);
  for (let i = 0; i < 64; i++) { const d = Math.floor(hash(i * 1.7 + GS) * 4); R(x, i, 4, 1, d, i % 3 ? p.cap[2] : p.cap[3] || p.cap[2]); if (hash(i + 4 + GS) > .85) R(x, i, 1, 1, 1, p.cap[1]); }
  if (p.ice) for (let i = 0; i < 64; i += 9) { R(x, i, 1, 4, 1, '#fff'); R(x, i + 2, 2, 3, 1, '#dff0ff'); }
  return c;
}
function backTile(p) {
  const [c, x] = mk(64, LOP);
  for (let y = 3; y < LOP; y++) for (let i = 0; i < 64; i++) R(x, i, y, 1, 1, hash(i * 2.3 + y * 5.1) > .85 ? p.dirt[4] : p.dirt[Math.min(4, 1 + Math.floor((y - 3) / 5))]);
  R(x, 0, 0, 64, 3, p.cap[2]); R(x, 0, 0, 64, 1, p.cap[0]);
  for (let i = 0; i < 64; i++) if (hash(i * 5) > .5) R(x, i, 3, 1, 1 + Math.floor(hash(i) * 3), p.cap[2]);
  return recolor(c, TINT);
}
const PLATC = {};
function platCanvas(wp, st) {
  const key = st.id + wp; if (PLATC[key]) return PLATC[key];
  const [c, x] = mk(wp + 4, 12);
  R(x, 0, 3, wp + 4, 6, st.body); R(x, 0, 3, wp + 4, 1, st.body2); R(x, 0, 8, wp + 4, 1, st.dark);
  for (let i = 6; i < wp; i += 9) { R(x, i, 5, 4, 1, st.dark); R(x, i + 1, 6, 1, 1, st.body2); }
  ell(x, 2, 6, 2, 3, st.end); ell(x, wp + 2, 6, 2, 3, st.end); R(x, 1, 5, 2, 1, st.dark); R(x, wp + 1, 5, 2, 1, st.dark);
  R(x, 0, 0, wp + 4, 4, st.cap[0]); R(x, 0, 0, wp + 4, 1, st.cap[1]); R(x, 0, 4, wp + 4, 1, st.cap[2]);
  for (let i = 0; i < wp + 4; i++) { const d = 1 + Math.floor(hash(i * 2.9) * 3); R(x, i, 4, 1, d, i % 2 ? st.cap[2] : (st.cap[3] || st.cap[2])); }
  if (st.drip) for (let i = 3; i < wp; i += 8) R(x, i, 9, 1, 2 + (i % 3), st.drip);
  const o = outline(c); return PLATC[key] = { a: o, b: recolor(o, TINT) };
}
function leaves(x, cx, cy, r, c3) {
  c3 = c3 || ['#2d6e34', '#3b8a3a', '#62c04a', '#86dc5c'];
  ell(x, cx, cy, r, r * .85, c3[0]); ell(x, cx - 1, cy - 2, r - 2, r * .8 - 2, c3[1]); ell(x, cx - 3, cy - 4, r * .55, r * .42, c3[2]);
  for (let i = 0; i < r * 1.4; i++) { const a = hash(cx * 7 + i + cy) * 6.28, d = hash(i + cx) * r * .7; R(x, Math.round(cx - 3 + Math.cos(a) * d), Math.round(cy - 4 + Math.sin(a) * d * .7), 1, 1, c3[3]); }
}
function buildTree(seed, pal, ol) {
  const [c, x] = mk(64, 104), tx = 28;
  R(x, tx, 40, 9, 62, K.b); R(x, tx, 40, 2, 62, '#8a5a36'); R(x, tx + 7, 40, 2, 62, K.B);
  for (let i = 0; i < 9; i++) R(x, tx + 2 + Math.floor(hash(i + seed) * 4), 46 + i * 6, 3, 1, K.B);
  R(x, tx - 4, 96, 17, 5, K.b); R(x, tx - 7, 99, 10, 3, K.b); R(x, tx + 9, 99, 10, 3, K.b); R(x, tx - 6, 100, 4, 2, K.B);
  [[32, 30, 16], [18, 38, 12], [46, 38, 12], [32, 14, 12], [22, 22, 10], [43, 24, 10]].forEach(([a, b, r]) => leaves(x, a + Math.floor((hash(seed) - .5) * 4), b, r, pal));
  return spr(outline(c, ol || '#1f4a2a'), 32);
}
function buildBush(s, pal) { const [c, x] = mk(30, 14); leaves(x, 9, 9, 7, pal); leaves(x, 20, 8, 8, pal); leaves(x, 15, 6, 6, pal); if (s) [[6, 6], [18, 4], [23, 9], [12, 9]].forEach(([a, b]) => { R(x, a, b, 2, 2, '#ff7a8a'); R(x, a, b, 1, 1, '#ffd0d8'); }); return spr(outline(c, '#1f4a2a'), 15); }
function buildFlower(col) { const [c, x] = mk(7, 10); R(x, 3, 4, 1, 6, K.G); R(x, 1, 7, 2, 1, K.g); R(x, 4, 6, 2, 1, K.g); R(x, 2, 1, 3, 3, col); R(x, 3, 0, 1, 5, col); R(x, 3, 2, 1, 1, '#fff2a0'); return spr(c, 3); }
function buildMush(cap, dot) { const [c, x] = mk(11, 10); R(x, 4, 5, 3, 5, '#f4e8d0'); ell(x, 5.5, 5, 5, 4, cap); R(x, 0, 5, 11, 1, 'rgba(0,0,0,.3)'); R(x, 3, 2, 2, 2, dot); R(x, 7, 3, 1, 1, dot); R(x, 6, 1, 1, 1, dot); const s = spr(outline(c), 5); return s; }
function buildRock(a, b, hi) { const [c, x] = mk(14, 9); ell(x, 7, 6, 6.5, 3.5, a); ell(x, 6, 5, 5, 2.6, b); R(x, 4, 3, 3, 1, hi); R(x, 2, 7, 10, 2, a); return spr(outline(c), 7); }
function buildStalag(h, col, hi) { const [c, x] = mk(20, h); for (let y = 0; y < h; y++) { const w = Math.max(2, Math.round(2 + (y / h) * 14)); R(x, 10 - Math.floor(w / 2), y, w, 1, y % 5 < 2 ? hi : col); } R(x, 9, 0, 1, 3, hi); return spr(outline(c), 10); }
function buildCrystal(c1, c2, h) { const [c, x] = mk(24, h); [[12, h, 5, h - 2], [6, h, 3, h * .66], [18, h, 4, h * .6]].forEach(([cx, by, hw, ht]) => { for (let y = 0; y < ht; y++) { const w = Math.max(1, Math.round(hw * 2 * (1 - Math.max(0, (ht - y) / ht - .55)))); R(x, cx - Math.floor(w / 2), by - 1 - y, w, 1, y % 2 ? c1 : c2); } R(x, cx - 1, by - ht + 1, 1, Math.floor(ht * .6), '#fff'); }); const s = spr(outline(c, '#1a1a40'), 12, true); s.glow = c1; return s; }
function buildReed() { const [c, x] = mk(12, 28); R(x, 5, 6, 1, 22, '#4a7a3a'); R(x, 9, 12, 1, 16, '#4a7a3a'); R(x, 2, 14, 1, 14, '#3a6a2a'); ell(x, 5.5, 4, 1.5, 4, '#6a3a1a'); ell(x, 9.5, 10, 1.4, 3, '#6a3a1a'); R(x, 5, 28 - 8, 3, 1, '#6aa05a'); return spr(outline(c, '#1a3a2a'), 6); }
function buildLily() { const [c, x] = mk(16, 8); ell(x, 8, 5, 7, 2.5, '#4aa05a'); R(x, 8, 3, 1, 3, '#2a6a3a'); ell(x, 8, 2.5, 3, 2.2, '#ffb0d0'); R(x, 8, 1, 1, 2, '#fff'); return spr(outline(c, '#1a3a2a'), 8); }
function buildLantern() { const [c, x] = mk(10, 30); R(x, 4, 8, 2, 22, '#4a3a2a'); R(x, 1, 2, 8, 8, '#ffd870'); R(x, 2, 3, 6, 6, '#fff3b0'); R(x, 0, 1, 10, 2, '#3a2a1a'); R(x, 0, 10, 10, 1, '#3a2a1a'); const s = spr(outline(c), 5, true); s.glow = '#ffd870'; s.glowY = 8; return s; }
function buildSnowPine(h, v) { const [c, x] = mk(36, h); R(x, 16, h - 10, 4, 10, '#5a3a22'); const n = 4 + v; for (let i = 0; i < n; i++) { const w = 12 + i * 5, y = 2 + Math.floor(i * (h - 14) / n), th = Math.floor((h - 12) / n) + 5; for (let r = 0; r < th; r++) { const ww = Math.max(2, Math.floor(w * (r + 1) / th)); R(x, 18 - Math.floor(ww / 2), y + r, ww, 1, '#2f6a52'); if (r < 3) R(x, 18 - Math.floor(ww / 2), y + r, ww, 1, '#f4f8ff'); else if (hash(r + i) > .6) R(x, 18 - Math.floor(ww / 2) + 1, y + r, 2, 1, '#e8f0ff'); } R(x, 18 - Math.floor(w / 2), y + th - 1, w, 1, '#1f4a38'); } return spr(outline(c, '#1a3a4a'), 18); }
function buildIceCrystal() { const [c, x] = mk(22, 26); [[8, 26, 4, 22], [15, 26, 3, 14], [3, 26, 2, 11]].forEach(([cx, by, hw, ht]) => { for (let y = 0; y < ht; y++) { const w = Math.max(1, Math.round(hw * 2 * (1 - Math.max(0, (ht - y) / ht - .5)))); R(x, cx - Math.floor(w / 2), by - 1 - y, w, 1, y % 2 ? '#9adcff' : '#c8f0ff'); } R(x, cx - 1, by - ht + 2, 1, Math.floor(ht * .6), '#fff'); }); return spr(outline(c, '#2a4a7a'), 11); }
function buildSnowman() { const [c, x] = mk(20, 30); ell(x, 10, 22, 8, 7, '#fff'); ell(x, 10, 12, 6, 5.5, '#fff'); ell(x, 10, 5, 4, 4, '#fff'); R(x, 6, 0, 8, 2, '#3a3a5a'); R(x, 4, 2, 12, 1, '#3a3a5a'); R(x, 6, 3, 8, 1, '#c0392b'); R(x, 8, 4, 1, 1, '#111'); R(x, 12, 4, 1, 1, '#111'); R(x, 10, 6, 5, 1, '#ff8a3a'); R(x, 9, 11, 2, 2, '#111'); R(x, 9, 16, 2, 2, '#111'); R(x, 0, 11, 4, 1, '#6a4a2a'); R(x, 16, 11, 4, 1, '#6a4a2a'); R(x, 5, 10, 10, 2, '#c0392b'); return spr(outline(c, '#2a4a7a'), 10); }
function buildTorch() { const [c, x] = mk(8, 24); R(x, 3, 6, 2, 18, '#5a3a22'); R(x, 1, 3, 6, 4, '#3a2a1a'); R(x, 2, 6, 4, 1, '#7a5a3a'); const s = spr(outline(c), 4, true); s.glow = '#ffa040'; s.flame = true; s.glowY = 2; return s; }
function buildPortal() { const [c, x] = mk(30, 44); ell(x, 15, 22, 13, 20, '#5a3aa6'); ell(x, 15, 22, 10, 17, '#8a6aff'); ell(x, 15, 22, 7, 14, '#d8c8ff'); return c; }

/* ====================== الخلفيات والثيمات ====================== */
function skyCanvas(pal, h) {
  const P = pal.map(hex), [c, x] = mk(PW, PH), id = x.createImageData(PW, PH), B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y < PH; y++) for (let i = 0; i < PW; i++) {
    const t = Math.min(1, y / (h || GP)) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, th = (B[y & 3][i & 3] + .5) / 16;
    const col = f > th ? P[k + 1] : P[k], p = (y * PW + i) * 4; id.data[p] = col[0]; id.data[p + 1] = col[1]; id.data[p + 2] = col[2]; id.data[p + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}
function buildBgPine(v, c1, c2) { const [c, x] = mk(44, 64); for (let i = 0; i < 5; i++) { const w = 8 + i * 8 + (v ? 2 : 0), y = 6 + i * 11; for (let r = 0; r < 12; r++) R(x, 22 - Math.floor((w * (r + 1) / 12) / 2), y + r, Math.floor(w * (r + 1) / 12), 1, i % 2 ? c1 : c2); } R(x, 20, 58, 4, 6, c1); return c; }
function buildBgDead(v, c1) { const [c, x] = mk(44, 70); R(x, 20, 20, 4, 50, c1); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; for (let k = 0; k < 10 + i * 2; k++) R(x, 22 + s * (2 + k), 28 + i * 8 - Math.floor(k * .8), 2, 2, c1); } if (v) { ell(x, 22, 12, 12, 8, c1); } return c; }
function buildBgStalag(h, c1) { const [c, x] = mk(30, h); for (let y = 0; y < h; y++) { const w = Math.max(2, Math.round(2 + (y / h) * 22)); R(x, 15 - Math.floor(w / 2), y, w, 1, c1); } return c; }
function buildCeiling(c1, c2) {
  const [c, x] = mk(160, 60);
  R(x, 0, 0, 160, 5, c1);
  for (let i = 0; i < 160; i++) { const d = Math.floor(hash(i * .37) * 5); R(x, i, 5, 1, d, c1); }
  for (let k = 0; k < 9; k++) { const sx = 6 + k * 17 + Math.floor(hash(k) * 8), h = 14 + Math.floor(hash(k + 4) * 36), w = 6 + Math.floor(hash(k + 8) * 6); for (let y = 0; y < h; y++) { const ww = Math.max(1, Math.round(w * (1 - y / h))); R(x, sx - Math.floor(ww / 2), 5 + y, ww, 1, y % 6 < 2 ? c2 : c1); } }
  return c;
}
function buildVines() { const [c, x] = mk(160, 46); for (let i = 0; i < 160; i++) { const h = 2 + Math.floor(hash(i * .37) * 4 + hash(Math.floor(i / 6)) * 5); R(x, i, 0, 1, h, K.gd); if (hash(i + 9) > .8) R(x, i, h, 1, 1, K.G); } for (let i = 0; i < 6; i++) { const vx = 8 + i * 26 + Math.floor(hash(i + 3) * 10), len = 14 + Math.floor(hash(i + 5) * 26); R(x, vx, 0, 1, len, K.gd); for (let y = 6; y < len; y += 5) { R(x, vx + 1, y, 2, 1, K.G); R(x, vx - 2, y + 2, 2, 1, K.g); } R(x, vx - 1, len, 3, 2, K.gg); } return c; }
function buildIcicles() { const [c, x] = mk(160, 40); R(x, 0, 0, 160, 3, '#dff0ff'); for (let k = 0; k < 22; k++) { const sx = k * 7 + Math.floor(hash(k) * 5), h = 6 + Math.floor(hash(k + 3) * 22); for (let y = 0; y < h; y++) { const w = Math.max(1, Math.round(4 * (1 - y / h))); R(x, sx - Math.floor(w / 2), 3 + y, w, 1, y % 4 < 1 ? '#fff' : '#bcdcf4'); } } return c; }
function buildMossHang() { const [c, x] = mk(160, 44); R(x, 0, 0, 160, 3, '#2a4a3a'); for (let i = 0; i < 160; i++) { const h = 2 + Math.floor(hash(i * .31) * 5); R(x, i, 3, 1, h, '#2f5a3e'); } for (let k = 0; k < 8; k++) { const vx = 5 + k * 20 + Math.floor(hash(k) * 8), len = 10 + Math.floor(hash(k + 2) * 26); for (let y = 0; y < len; y++) R(x, vx + Math.round(Math.sin(y * .5) * 1), 3 + y, 1, 1, y % 5 ? '#4a8a56' : '#7ac078'); R(x, vx - 1, 3 + len, 3, 1, '#9adc90'); } return c; }

/* ===== عالم الماء ===== */
function buildKelp(h, c1, c2) { const [c, x] = mk(16, h); for (let s = 0; s < 3; s++) { const bx = 4 + s * 4, hh = h - s * 6 - 2; for (let y = 0; y < hh; y++) { const sw = Math.round(Math.sin(y * .18 + s * 2) * 2.2); R(x, bx + sw, h - 1 - y, 2, 1, y % 7 < 3 ? c1 : c2); if (y % 9 === 5) { R(x, bx + sw + 2, h - 1 - y, 2, 1, c1); R(x, bx + sw - 2, h - 3 - y, 2, 1, c2); } } } return spr(outline(c, '#07302a'), 8); }
function buildCoralFan(c1, c2, h) { const [c, x] = mk(30, h); const cx = 15; for (let i = -7; i <= 7; i++) { const len = Math.round(h * (.45 + .5 * Math.cos(i / 7 * 1.3))); for (let y = 0; y < len; y++) R(x, cx + i * 2, h - 3 - y, 1, 1, (i + y) % 5 === 0 ? c2 : c1); } R(x, cx - 1, h - 6, 3, 6, c2); for (let y = 0; y < h - 6; y += 4) for (let i = -6; i <= 6; i += 2) if ((i + y) % 6 === 0) R(x, cx + i * 2, h - 5 - y, 1, 1, '#fff'); return spr(outline(c, '#2a0a24'), 15); }
function buildBranchCoral(c1, c2, h) { const [c, x] = mk(26, h); const br = (bx, by, len, dir) => { for (let k = 0; k < len; k++) { const px = bx + Math.round(Math.sin(k * .25) * 2 * dir) + Math.round(dir * k * .35); R(x, px, by - k, 3, 1, k % 5 < 2 ? c2 : c1); } return [bx + Math.round(dir * len * .35), by - len]; }; br(12, h - 1, h - 6, 0); const a = br(12, h - 12, h * .55, -1), b = br(12, h - 18, h * .5, 1); [a, b].forEach(([px, py]) => { R(x, px - 1, py - 2, 5, 3, '#fff'); R(x, px, py - 1, 3, 2, c2); }); return spr(outline(c, '#2a0a24'), 13); }
function buildAnemone(c1, c2) { const [c, x] = mk(22, 18); R(x, 7, 12, 8, 6, c2); for (let i = 0; i < 9; i++) { const bx = 4 + i * 1.6, len = 8 + (i % 3) * 2; for (let k = 0; k < len; k++) R(x, Math.round(bx + Math.sin(k * .5 + i) * 1.5 + (i - 4) * k * .15), 12 - k, 1, 1, k > len - 3 ? '#fff' : (i % 2 ? c1 : c2)); } return spr(outline(c, '#2a0a24'), 11); }
function buildShell(c1) { const [c, x] = mk(16, 12); ell(x, 8, 8, 6.5, 4.5, c1); for (let i = -3; i <= 3; i++) R(x, 8 + i * 2, 4 + Math.abs(i), 1, 8 - Math.abs(i), '#fff4e0'); R(x, 6, 10, 5, 2, '#d8a070'); return spr(outline(c, '#3a1a20'), 8); }
function buildTube(c1, c2, h) { const [c, x] = mk(22, h); [[4, h - 4], [11, h], [17, h - 8]].forEach(([bx, hh]) => { R(x, bx, h - hh, 5, hh, c1); R(x, bx, h - hh, 5, 2, c2); R(x, bx + 1, h - hh + 2, 3, 1, '#2a0a24'); R(x, bx, h - hh + 4, 1, hh - 4, c2); }); return spr(outline(c, '#2a0a24'), 11); }
function buildKelpCeiling() { const [c, x] = mk(160, 56); R(x, 0, 0, 160, 5, '#06243e'); for (let i = 0; i < 160; i++) { const d = Math.floor(hash(i * .37) * 6); R(x, i, 5, 1, d, '#0a3052'); if (hash(i * 1.3) > .9) R(x, i, 2, 1, 1, '#1a5a8a'); } for (let k = 0; k < 14; k++) { const sx = 3 + k * 11 + Math.floor(hash(k) * 6), len = 10 + Math.floor(hash(k + 3) * 36); for (let y = 0; y < len; y++) { R(x, sx + Math.round(Math.sin(y * .22 + k) * 1.6), 8 + y, 2, 1, y % 6 < 3 ? '#1f8a52' : '#2faa66'); } R(x, sx - 1, 8 + len, 4, 1, '#6af0a0'); } return c; }
function buildBgReef(h, c1) { const [c, x] = mk(36, h); for (let k = 0; k < 4; k++) { const bx = 4 + k * 8, hh = h - k * 7 - Math.floor(hash(k) * 8); for (let y = 0; y < hh; y++) R(x, bx + Math.round(Math.sin(y * .15 + k) * 2), h - 1 - y, 4, 1, c1); } return c; }
function buildJelly(fr) {
  const [c, x] = mk(26, 30), cx = 13, up = fr === 0; ell(x, cx, 9, 10, 8, '#e69aff'); R(x, 2, 9, 22, 8, 'rgba(0,0,0,0)'); x.clearRect(0, up ? 15 : 14, 26, 3); R(x, 3, up ? 14 : 13, 20, 2, '#c060f0');
  ell(x, cx - 3, 6, 3.5, 2, '#fbe0ff'); R(x, 8, 9, 2, 2, '#4a1a6a'); R(x, 16, 9, 2, 2, '#4a1a6a'); R(x, 11, 12, 4, 1, '#a040d0');
  for (let s = 0; s < 5; s++) { const bx = 5 + s * 4, len = 11 + (s % 2) * 3; for (let y = 0; y < len; y++) R(x, bx + Math.round(Math.sin(y * .5 + s + (up ? 0 : 1.6)) * 1.5), 16 + y, 1, 1, y % 4 === 3 ? '#fff' : '#d58af8'); }
  return spr(outline(c, '#3a0a5a'), cx);
}
function buildPuffer(big, fr) {
  const w = big ? 40 : 30, h = big ? 36 : 22, [c, x] = mk(w, h), cx = w / 2, cy = h / 2 + 1, rx = big ? 13 : 10, ry = big ? 13 : 7.5;
  if (big) { for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2, bx = cx + Math.cos(an) * rx, by = cy + Math.sin(an) * ry; for (let k = 0; k < 6; k++) R(x, Math.round(bx + Math.cos(an) * k), Math.round(by + Math.sin(an) * k), 1, 1, k > 3 ? '#fff' : '#8a5a20'); } }
  ell(x, cx, cy, rx, ry, '#f0a838'); ell(x, cx, cy + ry * .4, rx * .8, ry * .45, '#fff0c0'); ell(x, cx - rx * .3, cy - ry * .45, rx * .35, ry * .2, '#ffd880');
  for (let i = 0; i < 5; i++) R(x, Math.round(cx - rx * .5 + i * rx * .25), Math.round(cy - ry * .5 + (i % 2) * 2), 2, 1, '#c07820');
  const ex = cx + rx * .45; ell(x, ex, cy - ry * .15, 2.6, 2.6, '#fff'); R(x, Math.round(ex), Math.round(cy - ry * .15) - 1, 2, 3, '#201030'); R(x, Math.round(cx + rx * .8), Math.round(cy + ry * .25), 3, 1, big ? '#a02020' : '#7a3a10');
  const tw = fr ? 2 : -1; R(x, 1, Math.round(cy - 3 + tw), 4, 6, '#e08820'); R(x, 0, Math.round(cy - 4 + tw), 2, 8, '#c06810'); R(x, Math.round(cx - 1), Math.round(cy - ry - 2 + (fr ? 1 : 0)), 5, 2, '#e08820');
  return spr(outline(c, '#3a1a08'), cx);
}
function buildPiranha(fr, mad) {
  const [c, x] = mk(34, 20), cy = 10; const bc = mad ? '#d83a3a' : '#3aa0b8', dk = mad ? '#8a1a2a' : '#1a6a88';
  ell(x, 18, cy, 12, 7, bc); ell(x, 18, cy + 3, 10, 3.5, mad ? '#ffb090' : '#d0f4ff');
  for (let i = 0; i < 4; i++) R(x, 12 + i * 3, cy - 4, 1, 4, dk);
  R(x, 4, cy - 5 + (fr ? 1 : 0), 6, 10 - (fr ? 2 : 0), dk); R(x, 1, cy - 6, 4, 12, bc); R(x, 0, cy - 7 + (fr ? 1 : 0), 2, 14 - (fr ? 2 : 0), dk);
  R(x, 15, cy - 9, 7, 3, dk); R(x, 18, cy + 5, 5, 3, dk);
  ell(x, 25, cy - 2, 2.4, 2.4, '#ffee66'); R(x, 25, cy - 3, 2, 3, '#201030');
  R(x, 28, cy + 1, 5, 2, '#201030'); R(x, 28, cy + 1, 1, 1, '#fff'); R(x, 30, cy + 1, 1, 1, '#fff'); R(x, 32, cy + 1, 1, 1, '#fff'); R(x, 29, cy + 3, 1, 1, '#fff'); R(x, 31, cy + 3, 1, 1, '#fff');
  return spr(outline(c, '#08202a'), 17);
}
function buildUrchin() {
  const [c, x] = mk(26, 24), cx = 13, cy = 13;
  for (let a = 0; a < 20; a++) { const an = a / 20 * Math.PI * 2; for (let k = 4; k < 12; k++) R(x, Math.round(cx + Math.cos(an) * k), Math.round(cy + Math.sin(an) * k * .9), 1, 1, k > 9 ? '#d890ff' : '#5a2a8a'); }
  ell(x, cx, cy, 6, 6, '#3a1a6a'); ell(x, cx - 1, cy - 2, 3, 2, '#6a3aa8'); R(x, cx - 3, cy, 2, 2, '#ff6a8a'); R(x, cx + 1, cy, 2, 2, '#ff6a8a');
  return spr(outline(c, '#12062a'), cx);
}
function buildMaskIcon() { const [c, x] = mk(16, 14); R(x, 1, 4, 14, 8, '#2a5a8a'); R(x, 2, 5, 12, 6, '#7ae0ff'); R(x, 3, 6, 4, 2, '#fff'); R(x, 9, 7, 3, 1, '#c8f8ff'); R(x, 0, 6, 2, 4, '#10304a'); R(x, 14, 6, 2, 4, '#10304a'); R(x, 6, 12, 4, 2, '#f08a2c'); R(x, 7, 0, 2, 4, '#f08a2c'); R(x, 5, 0, 6, 2, '#ffc83d'); return outline(c, '#10304a'); }

const SKIES = {
  water: ['#0b4a86', '#0e5c9c', '#1270ae', '#1684bc', '#1a96c4', '#16789c', '#0f5a7e', '#0a4262'],
  dawn: ['#2a1d5e', '#4a2a7a', '#8a3a8c', '#c4568f', '#ee7a7a', '#ff9a5c', '#ffc070', '#ffe0a0'],
  day: ['#3a78d8', '#5a9aea', '#7ab8f4', '#9acaf8', '#b8dcfa', '#d4ecfc', '#ecf6fc', '#fff4d8'],
  cave: ['#05030f', '#0a0620', '#0f0a30', '#140e3c', '#1a1248', '#1e1650', '#221a58', '#26205e'],
  swamp: ['#0f2a2a', '#1a4040', '#2a5a50', '#3a7060', '#5a8a6a', '#7a9a7a', '#9ab08a', '#b8c49a'],
  frost: ['#1a2a6a', '#2a4a9a', '#4a7ac8', '#7aa8e0', '#a8c8f0', '#cce0f8', '#e4f0fc', '#f8fcff'],
  castle: ['#12040c', '#200612', '#340a1a', '#4a1022', '#601a2a', '#7a2a30', '#9a3c34', '#b85438'],
  storm: ['#0a0a1e', '#14122e', '#221c46', '#32285e', '#463478', '#5a4290', '#6e52a4', '#8266b8']
};
const THEMES = {};
function theme(name) {
  if (THEMES[name]) return THEMES[name];
  const T = { name };
  if (name === 'forest') {
    TINT = 'rgba(60,30,120,.40)';
    const gp = { cap: ['#62c04a', '#86dc5c', '#3b8a3a', '#2d6e34'], dirt: ['#7a4e32', '#6d4429', '#5f3d29', '#53341f', '#442a19'], stone: ['#8a6a52', '#a8846a'] };
    T.sky = skyCanvas(SKIES.dawn); T.sky2 = skyCanvas(SKIES.day);
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 'f', body: K.b, body2: '#8a5a36', dark: K.B, end: '#a47850', cap: ['#62c04a', '#86dc5c', '#3b8a3a', '#2d6e34'], drip: '#2d6e34' };
    T.mtn = [['#7a3f86', '#a05bb0', .08, 150, 24, .012, 0], ['#5b2f75', '#7e4a96', .16, 172, 20, .02, 300], ['#3f2766', '#5a3a86', .28, 196, 12, .03, 90]];
    T.bg = [buildBgPine(0, '#2f2a5e', '#38336a'), buildBgPine(1, '#2f2a5e', '#38336a')];
    T.top = buildVines(); T.topPar = 1.4; T.sun = true; T.clouds = true; T.part = 'leaf';
    T.pit = { bands: ['#2a1650', '#21113f', '#190c31', '#110624'], mote: ['#9a6bff', '#5a3aa6'] };
    HD = true; OL = false; try { T.dec = [[buildTree(1), 0, 1, .22], [buildTree(2), 0, 1, .22], [buildTree(3), 0, 1, .22], [buildBush(0), 1, 2, .2], [buildBush(1), 1, 2, .2], [buildFlower('#ff7a8a'), 2, 2, .32], [buildFlower('#7ab8ff'), 2, 2, .32], [buildFlower('#fff2a0'), 2, 2, .32], [buildMush('#e0443c', '#fff'), 2, 2, .14], [buildRock('#585470', '#8b88a6', '#b9b6d4'), 2, 2, .12]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(60,30,120,.40)'; T.fogCol = '200,120,200'; T.grade = ['rgba(255,170,120,.30)', 'rgba(120,60,200,.20)']; T.fly = '#d8ff7a'; T.birds = true;
  } else if (name === 'cave') {
    TINT = 'rgba(10,10,60,.45)';
    const gp = { cap: ['#7a7ab0', '#a0a0d8', '#4a4a78', '#3a3a68'], dirt: ['#3d3a5c', '#35325a', '#2c2a4c', '#242240', '#1c1a34'], stone: ['#4a4878', '#6a68a0'], speck: '#5af0ff' };
    T.sky = skyCanvas(SKIES.cave); T.sky2 = null;
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 'c', body: '#4a4878', body2: '#6a68a0', dark: '#2a2850', end: '#5a58a0', cap: ['#8a8ac0', '#b0b0e8', '#5a5a90', '#4a4a80'], drip: '#5af0ff' };
    T.mtn = [['#1a1440', '#2a2260', .06, 170, 26, .014, 40], ['#140f34', '#241c54', .14, 190, 22, .022, 200]];
    T.bg = [buildBgStalag(70, '#1c1646'), buildBgStalag(48, '#1c1646')]; T.bgUp = true;
    T.top = buildCeiling('#15103a', '#241c58'); T.topPar = 1.2; T.part = 'dust'; T.dark = true;
    T.pit = { bands: ['#1a0f40', '#140b34', '#0e0828', '#08041a'], mote: ['#5af0ff', '#c46aff'] };
    HD = true; OL = false; try { T.dec = [[buildStalag(34, '#4a4878', '#8a88c0'), 0, 1, .2], [buildStalag(22, '#4a4878', '#8a88c0'), 0, 2, .16], [buildCrystal('#5af0ff', '#2a9ac8', 30), 1, 1, .26], [buildCrystal('#e07aff', '#9a3ac8', 24), 1, 1, .2], [buildCrystal('#7aff9a', '#2ac86a', 20), 1, 2, .16], [buildMush('#4aa8ff', '#fff'), 2, 2, .2], [buildRock('#2a2850', '#4a4878', '#7a78b0'), 2, 2, .14], [buildTorch(), 3, 1, .18]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(10,10,60,.45)'; T.fogCol = '80,70,200'; T.grade = ['rgba(60,90,255,.12)', 'rgba(160,60,255,.14)'];
  } else if (name === 'swamp') {
    TINT = 'rgba(10,50,40,.42)';
    const gp = { cap: ['#4a8a4a', '#6aaa5a', '#2a5a3a', '#1e4a2e'], dirt: ['#4a4a32', '#3e3e2a', '#343424', '#2a2a1c', '#202014'], stone: ['#6a6a48', '#8a8a5a'] };
    T.sky = skyCanvas(SKIES.swamp); T.sky2 = null;
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 's', body: '#5a4a2a', body2: '#7a6a3a', dark: '#3a2a14', end: '#8a7a4a', cap: ['#3a7a4a', '#5aaa5a', '#2a5a3a', '#1e4a2e'], drip: '#2a6a3a' };
    T.mtn = [['#2a5a4a', '#4a8a6a', .06, 160, 18, .014, 10], ['#1e463a', '#3a7a5a', .14, 184, 14, .02, 220]];
    T.bg = [buildBgDead(0, '#173a30'), buildBgDead(1, '#173a30')]; T.top = buildMossHang(); T.topPar = 1.3; T.part = 'rain'; T.fog = true;
    T.pit = { water: true, bands: ['#1f5a5a', '#174646', '#103636', '#0a2828'], mote: ['#7affd8', '#3ab8a8'] };
    HD = true; OL = false; try { T.dec = [[buildTree(4, ['#1e4a2e', '#2a5a3a', '#3a7a4a', '#5aaa5a'], '#10281c'), 0, 1, .2], [buildReed(), 1, 2, .3], [buildLily(), 1, 2, .12], [buildMush('#c46aff', '#ffe8ff'), 2, 2, .22], [buildBush(0, ['#1e4a2e', '#2a5a3a', '#3a7a4a', '#5aaa5a']), 1, 2, .2], [buildLantern(), 3, 1, .14], [buildRock('#3a4a32', '#5a6a48', '#8a9a68'), 2, 2, .12]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(10,50,40,.42)'; T.fogCol = '150,210,180'; T.grade = ['rgba(255,240,150,.12)', 'rgba(20,140,120,.22)']; T.fly = '#a8ffd0';
  } else if (name === 'frost') {
    TINT = 'rgba(40,70,150,.40)';
    const gp = { cap: ['#f4f8ff', '#ffffff', '#bcd4ee', '#9ab8da'], dirt: ['#7a9ac0', '#6a8ab0', '#5a7aa0', '#4a6a90', '#3a5a80'], stone: ['#9ab8da', '#c4dcf4'], ice: true };
    T.sky = skyCanvas(SKIES.frost); T.sky2 = null;
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 'i', body: '#8ab8e8', body2: '#bcdcf8', dark: '#4a7ab0', end: '#cfe8ff', cap: ['#f4f8ff', '#ffffff', '#bcd4ee', '#9ab8da'], drip: '#dff0ff' };
    T.mtn = [['#a8c4ec', '#e4f0ff', .05, 140, 44, .01, 0], ['#7a9cd0', '#bcd4f4', .12, 170, 30, .016, 250], ['#4a6ca8', '#8aa8e0', .24, 196, 16, .026, 60]];
    T.bg = [buildBgPine(0, '#3a5a8a', '#46689c'), buildBgPine(1, '#3a5a8a', '#46689c')]; T.top = buildIcicles(); T.topPar = 1.1; T.part = 'snow'; T.aurora = true; T.sun = false; T.clouds = true;
    T.pit = { bands: ['#223a70', '#1a2e5c', '#132248', '#0c1634'], mote: ['#bcdcff', '#8ab8f0'] };
    HD = true; OL = false; try { T.dec = [[buildSnowPine(74, 1), 0, 1, .26], [buildSnowPine(58, 0), 0, 1, .22], [buildSnowPine(42, 0), 1, 2, .2], [buildIceCrystal(), 1, 2, .2], [buildSnowman(), 2, 2, .08], [buildRock('#8aa4cc', '#c4d8f0', '#fff'), 2, 2, .14]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(40,70,150,.40)'; T.fogCol = '220,236,255'; T.grade = ['rgba(120,170,255,.2)', 'rgba(255,255,255,.10)']; T.birds = true;
  } else if (name === 'castle') {
    TINT = 'rgba(90,20,40,.42)';
    const gp = { cap: ['#8a5a6a', '#b07a8a', '#5a3042', '#4a2436'], dirt: ['#3e2430', '#36202c', '#2e1a26', '#261620', '#1e1018'], stone: ['#5a3448', '#7a4a62'], speck: '#ff8a3a' };
    T.sky = skyCanvas(SKIES.castle); T.sky2 = null;
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 'k', body: '#5a3448', body2: '#7a4a62', dark: '#2a1420', end: '#8a5a72', cap: ['#a07088', '#c890a8', '#6a4058', '#5a3248'], drip: '#ff8a3a' };
    T.mtn = [['#3a1830', '#5a2848', .05, 150, 30, .012, 0], ['#2a1024', '#4a2040', .14, 178, 24, .02, 150], ['#1c0a1a', '#381a34', .26, 200, 14, .03, 80]];
    T.bg = [buildBgStalag(60, '#2a1028'), buildBgStalag(40, '#2a1028')]; T.bgUp = true; T.top = buildCeiling('#1a0a18', '#3a1830'); T.topPar = 1.2; T.part = 'dust'; T.dark = true;
    T.pit = { bands: ['#7a2208', '#5a1606', '#3a0e04', '#220802'], mote: ['#ff8a3a', '#ffd24a'] };
    HD = true; OL = false; try { T.dec = [[buildStalag(40, '#5a3448', '#9a6a88'), 0, 1, .18], [buildTorch(), 3, 1, .3], [buildCrystal('#ff5a5a', '#a82a2a', 26), 1, 1, .14], [buildRock('#3a1c30', '#5a3448', '#8a5a78'), 2, 2, .14]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(90,20,40,.42)'; T.fogCol = '200,70,70'; T.grade = ['rgba(255,110,60,.12)', 'rgba(160,30,80,.18)'];
  } else if (name === 'water') {
    TINT = 'rgba(0,40,90,.40)';
    const gp = { cap: ['#e8d49a', '#f8ecc0', '#c4a468', '#a08450'], dirt: ['#a08454', '#8e7046', '#7a5e3a', '#664c2e', '#523c24'], stone: ['#b89a64', '#d8be88'], speck: '#ffe9b0' };
    T.sky = skyCanvas(SKIES.water); T.sky2 = null;
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 'w', body: '#b0486a', body2: '#d8708a', dark: '#6a2040', end: '#e890a8', cap: ['#ff9ab8', '#ffc4d4', '#d85a84', '#a83a64'], drip: '#7affd8' };
    T.mtn = [['#1668a0', '#2a88c0', .05, 150, 34, .012, 0], ['#0f5688', '#2478ac', .12, 176, 24, .02, 200], ['#0a4470', '#1a6a98', .24, 200, 14, .03, 90]];
    T.bg = [buildBgReef(70, '#0c4a78'), buildBgReef(52, '#0c4a78')];
    T.top = buildKelpCeiling(); T.topPar = 1.15; T.part = 'bubble'; T.water = true; T.fog = false;
    T.pit = { bands: ['#0a3a60', '#082e4e', '#06223c', '#04182c'], mote: ['#7affd8', '#3ab8e8'] };
    HD = true; OL = false; try { T.dec = [[buildKelp(60, '#1f8a52', '#3aba6a'), 0, 1, .22], [buildKelp(40, '#2a9a5a', '#5ada8a'), 1, 2, .22], [buildCoralFan('#ff6a9a', '#c83a74', 36), 1, 1, .16], [buildCoralFan('#ffa04a', '#c8602a', 28), 1, 2, .14], [buildBranchCoral('#ff8a5a', '#c8502a', 44), 0, 1, .14], [buildBranchCoral('#b07aff', '#6a3ac8', 34), 1, 2, .12], [buildAnemone('#ff7aff', '#a02a9a'), 2, 2, .16], [buildTube('#4ac8e8', '#8af0ff', 26), 2, 2, .1], [buildShell('#ffb0c0'), 2, 2, .1], [buildRock('#3a6a8a', '#5a9ac0', '#8ac8e8'), 2, 2, .1]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(0,40,90,.40)'; T.fogCol = '60,180,230'; T.grade = ['rgba(120,230,255,.20)', 'rgba(0,70,160,.28)']; T.fly = '#aaffff';
  } else if (name === 'storm') {
    TINT = 'rgba(40,20,90,.42)';
    const gp = { cap: ['#6a5a9a', '#9a8ad0', '#3a2a6a', '#2a1a5a'], dirt: ['#2e2850', '#282246', '#221c3c', '#1c1632', '#161228'], stone: ['#3a3468', '#5a5090'], speck: '#ffe34a' };
    T.sky = skyCanvas(SKIES.storm); T.sky2 = null;
    T.groundV = [0, 1, 2].map(s => { GS = s * 37.3; return groundTile(gp); }); GS = 0; T.ground = T.groundV[0]; T.back = backTile(gp); T.plat = { id: 'z', body: '#3a3468', body2: '#5a5090', dark: '#1c1632', end: '#6a60a8', cap: ['#8a7ac0', '#b0a0f0', '#5a4a90', '#4a3a80'], drip: '#ffe34a' };
    T.mtn = [['#2a2050', '#4a3a80', .05, 150, 30, .012, 0], ['#1e1640', '#3a2c6c', .14, 178, 24, .02, 150], ['#140e30', '#2a2058', .26, 200, 14, .03, 80]];
    T.bg = [buildBgStalag(60, '#1c1646'), buildBgStalag(40, '#1c1646')]; T.bgUp = true; T.top = buildCeiling('#120e2c', '#241c58'); T.topPar = 1.2; T.part = 'rain'; T.storm = true;
    T.pit = { bands: ['#241450', '#1a0e3c', '#120a2c', '#0a061c'], mote: ['#ffe34a', '#c46aff'] };
    HD = true; OL = false; try { T.dec = [[buildStalag(40, '#3a3468', '#7a70b8'), 0, 1, .2], [buildCrystal('#ffe34a', '#c8a82a', 28), 1, 1, .2], [buildCrystal('#e07aff', '#9a3ac8', 24), 1, 1, .2], [buildTorch(), 3, 1, .22], [buildRock('#2a2450', '#4a4478', '#7a70b0'), 2, 2, .14]]; } finally { HD = false; OL = true; }
    T.tint = 'rgba(40,20,90,.42)'; T.fogCol = '130,90,210'; T.grade = ['rgba(255,220,80,.08)', 'rgba(120,60,200,.2)'];
  }
  T.tint = T.tint || TINT; THEMES[name] = T; return T;
}
function rebuildTintFor(name) { /* يُستدعى قبل بناء الـ sprites لتلوين المسار الخلفي بحسب الثيم */ TINT = ({ forest: 'rgba(60,30,120,.40)', cave: 'rgba(10,10,60,.45)', swamp: 'rgba(10,50,40,.42)', frost: 'rgba(40,70,150,.40)', storm: 'rgba(40,20,90,.42)', castle: 'rgba(90,20,40,.42)', water: 'rgba(0,40,90,.40)' })[name] || TINT; }

/* sprites ثابتة */
const beetleRules = (p, P, q) => [[p, (x, y, c) => { if (x % 8 === 0 || y % 8 === 0) return lit(c, -22); return ((x >> 2) + (y >> 2)) & 1 ? lit(c, 9) : null; }], [q, (x, y, c) => (x + y) % 4 === 0 ? lit(c, 30) : null], [P, (x, y, c) => x % 4 === 0 ? lit(c, -12) : null]];
const softRules = () => [['*', (x, y, c) => { const v = hash(x * 2.3 + y * 4.1); return v > .9 ? lit(c, 14) : v < .05 ? lit(c, -12) : null; }]];
const BEETLE = [0, 1].map(f => hiBuild(() => buildBeetle(f, 'mud'), beetleRules('#9a5ad6', '#5a2f93', '#e6ccff'))), SPIKEB = [0, 1].map(f => hiBuild(() => buildBeetle(f, 'spike'), beetleRules('#d6603a', '#8a2f1f', '#ffd08a')));
const BOSS1 = [hiBuild(() => buildBeetle(0, 'boss'), bossRules()), hiBuild(() => buildBeetle(1, 'boss'), bossRules())]; BOSS1.forEach(s => s.w2 = recolor(s.a, '#fff'));
const BOSS3 = [0, 1].map(f => hiBuild(() => buildBeetle(f, 'iceboss'), bossRules('#5aa8d8', '#e8faff', '#2a5a8f', [255, 255, 255]))); BOSS3.forEach(s => s.w2 = recolor(s.a, '#fff'));
const BAT = [0, 1].map(f => hiBuild(() => buildBat(f, false), softRules())), BOSS2 = [hiBuild(() => buildBat(0, true), bat2Rules()), hiBuild(() => buildBat(1, true), bat2Rules())]; BOSS2.forEach(s => s.w2 = recolor(s.a, '#fff'));
const FROG = [0, 1].map(f => hiBuild(() => buildFrog(f), softRules())), SNOW = [0, 1, 2].map(f => hiBuild(() => buildSnow(f), softRules())), WISP = [0, 1].map(f => hiBuild(() => buildWisp(f), softRules()));
const JELLY = [0, 1].map(f => hiBuild(() => buildJelly(f), softRules())), PUFFER = [hiBuild(() => buildPuffer(false, 0), softRules()), hiBuild(() => buildPuffer(false, 1), softRules()), hiBuild(() => buildPuffer(true, 0), softRules()), hiBuild(() => buildPuffer(true, 1), softRules())], PIRANHA = [hiBuild(() => buildPiranha(0, false), softRules()), hiBuild(() => buildPiranha(1, false), softRules()), hiBuild(() => buildPiranha(0, true), softRules()), hiBuild(() => buildPiranha(1, true), softRules())], URCHIN = [hiBuild(buildUrchin, softRules())];
const MOLE = hiBuild(buildMole, maraRules());
HD = true; OL = false;
const BERRY = buildBerry(), COINS = [0, 1, 2, 3].map(buildCoin);
const GEMS = [buildGem('#5af0ff', '#2a9ac8', '#d0ffff'), buildGem('#ff7ac8', '#c83a8a', '#ffd0ec'), buildGem('#8aff6a', '#3ac84a', '#e0ffd0')];
const HEART = buildHeartSpr('#ff4d63', '#b81e3a'), HEART0 = buildHeartSpr('#4a3a5a', '#2a2040');
const CRATE = buildCrate(), LEVER = [buildLever(false), buildLever(true)], PLATE = [buildPlate(false), buildPlate(true)], KEYS = buildKey(), CHEST = [buildChest(false), buildChest(true)], SIGN = buildSign();
const BOUNCER = [buildBouncer(false), buildBouncer(true)], SPIKES = buildSpikes('#c8c4e0'), BOMB = [buildBomb(0), buildBomb(1)], BOOM = [buildBoom(0), buildBoom(1), buildBoom(2), buildBoom(3)];
const ORBS = { snow: buildOrb('#eef4ff', '#fff'), spit: buildOrb('#7affd8', '#fff'), bolt: buildOrb('#ffe34a', '#fff') }, PEBBLE = buildOrb('#d8d0c0', '#fff');
HD = false; OL = true;
const ICONS = { sling: buildSlingIcon(), bomb: buildBombIcon(), boom: buildBoomIcon(), helmet: buildHelmetIcon(), frog: buildBootIcon(), fur: buildFurIcon(), cloak: buildCloakIcon() };
const PORTAL = buildPortal();
const CLOUDS = [0, 1].map(v => { const [c, x] = mk(60, 20); const bl = v ? [[14, 12, 12, 6], [28, 9, 14, 7], [42, 12, 12, 5]] : [[12, 12, 10, 5], [26, 10, 14, 7], [40, 12, 11, 5], [30, 14, 18, 4]]; bl.forEach(([cx, cy, rx, ry]) => ell(x, cx, cy, rx, ry, '#ffe9ee')); bl.forEach(([cx, cy, rx, ry]) => ell(x, cx, cy + 2, rx - 1, ry - 1, '#f6c3d8')); bl.forEach(([cx, cy, rx, ry]) => ell(x, cx - 1, cy - 1, rx - 1, ry - 2, '#fff7f7')); return c; });

/* ====================== لولي (بائعة الأدوات) وأيقونات جديدة ====================== */
function buildLolly(fr) {
  const [c, x] = mk(30, 34), OX = 4, by = fr ? 1 : 0;
  const skin = '#f6c9a2', skinD = '#d99a78', hair = '#ff6fb0', hairD = '#c83e84', hairL = '#ffb0d6', dress = '#ffd24a', dressD = '#e0a020', white = '#ffffff';
  // الحقيبة
  R(x, OX + 14, 14 + by, 5, 9, '#2fb8b8'); R(x, OX + 14, 14 + by, 5, 2, '#7ae8e8'); R(x, OX + 15, 18 + by, 3, 3, '#1c7a80');
  // الجسم: فستان
  for (let r = 0; r < 9; r++) { const w = 9 + Math.floor(r * .8); R(x, OX + 9 - Math.floor(w / 2) + 1, 14 + by + r, w, 1, r % 4 === 3 ? dressD : dress); }
  R(x, OX + 5, 14 + by, 10, 2, white); R(x, OX + 7, 16 + by, 6, 1, '#ff6fb0');
  R(x, OX + 4, 22 + by, 12, 1, dressD);
  // الأرجل
  R(x, OX + 6, 23 + by, 2, 6 - by, skin); R(x, OX + 11, 23 + by, 2, 6 - by, skin); R(x, OX + 5, 28, 4, 3, '#a02a70'); R(x, OX + 10, 28, 4, 3, '#a02a70'); R(x, OX + 5, 28, 4, 1, '#ff6fb0'); R(x, OX + 10, 28, 4, 1, '#ff6fb0');
  // ذراع
  R(x, OX + 4, 16 + by, 2, 5, skin); R(x, OX + 14, 16 + by, 2, 5, skin);
  // الرأس
  ell(x, OX + 10, 8 + by, 7, 7, skin); R(x, OX + 6, 13 + by, 8, 1, skinD);
  // الشعر
  ell(x, OX + 10, 5 + by, 8, 5, hair); R(x, OX + 2, 5 + by, 3, 9, hair); R(x, OX + 15, 5 + by, 3, 9, hair); R(x, OX + 1, 12 + by, 3, 4, hair); R(x, OX + 16, 12 + by, 3, 4, hair);
  R(x, OX + 4, 4 + by, 4, 1, hairL); R(x, OX + 3, 8 + by, 1, 4, hairD); R(x, OX + 16, 8 + by, 1, 4, hairD);
  R(x, OX + 5, 7 + by, 11, 2, hair); R(x, OX + 8, 7 + by, 2, 3, hair); R(x, OX + 13, 7 + by, 2, 2, hair);
  // أربطة الشعر
  R(x, OX + 1, 6 + by, 3, 2, '#ffe27a'); R(x, OX + 16, 6 + by, 3, 2, '#ffe27a');
  // عيون كبيرة
  R(x, OX + 7, 9 + by, 3, 3, '#2a1a3a'); R(x, OX + 12, 9 + by, 3, 3, '#2a1a3a'); R(x, OX + 8, 9 + by, 1, 1, white); R(x, OX + 13, 9 + by, 1, 1, white); R(x, OX + 7, 11 + by, 3, 1, '#7a3a8a'); R(x, OX + 12, 11 + by, 3, 1, '#7a3a8a');
  R(x, OX + 6, 12 + by, 2, 1, '#ff9aa8'); R(x, OX + 14, 12 + by, 2, 1, '#ff9aa8'); R(x, OX + 10, 13 + by, 2, 1, '#c8505a');
  return spr(outline(c), OX + 10);
}
function buildBootsIcon() { const [c, x] = mk(14, 14); R(x, 3, 1, 5, 8, '#e0443c'); R(x, 3, 8, 9, 3, '#e0443c'); R(x, 3, 1, 5, 2, '#fff'); R(x, 3, 11, 9, 2, '#6a2a1a'); R(x, 9, 9, 2, 1, '#ffb0a0'); R(x, 0, 4, 3, 1, '#fff'); R(x, 0, 6, 4, 1, '#fff'); R(x, 1, 5, 2, 1, '#cfe8ff'); R(x, 4, 4, 2, 4, '#ff7a6a'); return outline(c); }
function buildMagnetIcon() { const [c, x] = mk(14, 14); R(x, 2, 2, 4, 9, '#e0443c'); R(x, 8, 2, 4, 9, '#e0443c'); R(x, 4, 1, 6, 4, '#e0443c'); R(x, 5, 3, 4, 2, '#00000000'); R(x, 2, 9, 4, 3, '#dfe4ee'); R(x, 8, 9, 4, 3, '#dfe4ee'); R(x, 3, 3, 1, 5, '#ff9a8a'); R(x, 9, 3, 1, 5, '#ff9a8a'); return outline(c); }
function buildStarIcon() { const [c, x] = mk(14, 14); const P2 = [[7, 0], [8, 4], [13, 5], [9, 8], [10, 13], [7, 10], [3, 13], [4, 8], [0, 5], [6, 4]]; x.fillStyle = '#ffe34a'; x.beginPath(); P2.forEach(([a, b], i) => i ? x.lineTo(a + .5, b + .5) : x.moveTo(a + .5, b + .5)); x.closePath(); x.fill(); R(x, 6, 4, 3, 4, '#fff7b0'); return outline(c); }
function buildLifeIcon() { const s = buildPlayer(0, {}).a, [c, x] = mk(16, 14); x.drawImage(s, 13 + 3, 0, 16, 14, 0, 0, 16, 14); return c; }
function buildHeartIcon() { return HEART.a; }
ICONS.mask = buildMaskIcon(); ICONS.boots = buildBootsIcon(); ICONS.magnet = buildMagnetIcon(); ICONS.star = buildStarIcon(); ICONS.life = buildLifeIcon(); ICONS.heart = HEART.a;
const PRINCESS = [0, 1].map(f => hiBuild(() => buildPrincess(f), softRules()));
const LOLLY0 = [buildLolly(0), buildLolly(1)], LOLLY = [hiBuild(() => buildLolly(0), lollyRules()), hiBuild(() => buildLolly(1), lollyRules())];
