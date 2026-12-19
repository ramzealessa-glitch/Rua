"use strict";
/* ====================== الرسم، الواجهات، الحلقة ====================== */
let hudDirty = true;
const FLIP = new WeakMap();
const flipOf = c => FLIP.get(c) || (FLIP.set(c, flipC(c)), FLIP.get(c));
const PX = wx => Math.round(wx / 2 - camPx), PY = (wy, lv) => Math.round(wy / 2 - LOP * lv);
const ctxL = (lane) => lane;
/* رسم sprite: (wx, wy) = نقطة القدم في عالم اللعبة */
function blit(s, img, px, py, flip) {
  if (s.hi) { g.save(); g.setTransform(1, 0, 0, 1, 0, -OY * 2); g.drawImage(img, px * 2 - (flip ? s.w - s.ax : s.ax), py * 2 - s.h); g.restore(); }
  else g.drawImage(img, px - (flip ? s.w - s.ax : s.ax), py - s.h);
}
function dr(s, wx, wy, lv, flip, tinted) {
  const c = lv > .5 ? s.b : s.a; blit(s, flip ? flipOf(c) : c, PX(wx), PY(wy, lv), flip);
}
function drc(s, cx, cy, lv, flip) { dr(s, cx, cy + (s.hi ? s.h / 2 : s.h), lv, flip); }

/* ====================== الخلفية ====================== */
function drawSky() {
  const th = LV.th; g.drawImage(th.sky, 0, 0);
  if (th.sky2) { const k = clamp((cam - 300) / 1200, 0, 1); if (k > 0) { g.globalAlpha = k; g.drawImage(th.sky2, 0, 0); g.globalAlpha = 1; } }
  if (th.aurora) { for (let i = 0; i < 3; i++) { g.fillStyle = ['rgba(120,255,200,.12)', 'rgba(160,140,255,.1)', 'rgba(120,255,255,.08)'][i]; for (let x = 0; x < PW; x += 2) { const y = 30 + i * 12 + Math.sin((x + t * .3 + i * 90) * .03) * 10; g.fillRect(x, y, 2, 30 + Math.sin(x * .05 + t * .02 + i) * 12); } } }
  if (th.storm) { /* ومضات */ if (flash > 0) { g.fillStyle = 'rgba(255,240,150,' + flash * .5 + ')'; g.fillRect(0, 0, PW, PH); } }
  if (th.sun) { const k = clamp((cam - 300) / 1200, 0, 1), sx = 360 - camPx * .02, sy = 105 - k * 50; g.fillStyle = 'rgba(255,230,160,.25)'; g.fillRect(sx - 18, sy - 18, 36, 36); g.fillStyle = k > .5 ? '#fff4c0' : '#ffd890'; g.fillRect(sx - 10, sy - 10, 20, 20); g.fillRect(sx - 12, sy - 8, 24, 16); g.fillRect(sx - 8, sy - 12, 16, 24); }
  if (th.clouds) for (let i = 0; i < 6; i++) { const cl = CLOUDS[i & 1], x = ((i * 130 - camPx * .08 + t * .04) % (PW + 120) + PW + 120) % (PW + 120) - 60; g.globalAlpha = .75; g.drawImage(cl, Math.round(x), OY + 8 + (i * 23) % 70); g.globalAlpha = 1; }
  // جبال
  for (const [col, hl, par, base, amp, fr, off] of th.mtn) {
    for (let x = 0; x < PW; x += 2) {
      const wx = x + camPx * par + off, h = base - (Math.sin(wx * fr) * amp + Math.sin(wx * fr * 2.3 + 1.7) * amp * .45) - amp;
      const top = Math.round(h); g.fillStyle = col; g.fillRect(x, top, 2, PH - top); g.fillStyle = hl; g.fillRect(x, top, 2, 1);
    }
    if (th.fogCol) for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(' + th.fogCol + ',' + (.035 + k * .012) + ')'; g.fillRect(0, base - 18 + k * 7, PW, 7); }
  }
  // عناصر خلفية بعيدة
  if (th.bg) {
    const par = .35, sp = th.bgUp ? 0 : 1;
    for (let i = 0; i < 40; i++) {
      const s = th.bg[i & 1], wx = i * 96 + hash(i) * 40 - camPx * par; const x = ((wx % (PW + 200)) + PW + 200) % (PW + 200) - 100; const c = s.a || s;
      if (th.bgUp) g.drawImage(c, Math.round(x), OY, c.width, c.height); else g.drawImage(c, Math.round(x), GP - c.height + 2 - LOP);
    }
  }
  if (th.fog) { g.fillStyle = 'rgba(160,200,180,.10)'; g.fillRect(0, 120, PW, 140); g.fillStyle = 'rgba(160,200,180,.08)'; for (let i = 0; i < 5; i++) g.fillRect(((i * 150 - t * .2 - camPx * .1) % (PW + 80) + PW + 80) % (PW + 80) - 40, 150 + i * 12, 120, 8); }
}
function drawGround(back) {
  const th = LV.th, til = back ? th.back : th.ground, y = back ? GP - LOP : GP;
  const x0 = camPx, x1 = camPx + PW;
  for (const [l, r] of LV.segs) {
    const a = Math.max(l / 2, x0 - 2), b = Math.min(r / 2, x1 + 2); if (b <= a) continue;
    for (let x = Math.floor(a / 64) * 64; x < b; x += 64) { const til = back ? th.back : th.groundV[Math.floor(hash(Math.floor(x / 64) * 3.7) * 3)]; const sx = Math.max(a, x), ex = Math.min(b, x + 64); g.drawImage(til, sx - x, 0, ex - sx, til.height, Math.round(sx - camPx), y, ex - sx, til.height); }
  }
  // الجسور
  for (const br of LV.bridges) if (br.anim > .01) { const w = Math.round(br.w / 2 * br.anim), bx = PX(br.x), by = back ? GP - LOP : GP; for (let i = 0; i < w; i += 2) { g.fillStyle = (i / 2) & 1 ? '#a8743a' : '#8a5a2a'; g.fillRect(bx + i, by, 2, 4); } g.fillStyle = '#d8a868'; g.fillRect(bx, by, w, 1); g.fillStyle = '#4a2c18'; g.fillRect(bx, by + 4, w, 1); }
}
function drawPits() {
  const th = LV.th;
  for (const [l, r] of LV.gaps) {
    const a = PX(l), b = PX(r); if (b < 0 || a > PW) continue;
    const bands = th.pit.bands; const h = PH - GP;
    for (let i = 0; i < bands.length; i++) { g.fillStyle = bands[i]; g.fillRect(a, GP + Math.floor(i * h / bands.length), b - a, Math.ceil(h / bands.length)); }
    // دفوف جانبية
    g.fillStyle = bands[0]; g.fillRect(a, GP, 2, h); g.fillRect(b - 2, GP, 2, h);
    for (let k = 0; k < 14; k++) { const mx = a + ((hash(k + l) * (b - a) + t * (.3 + hash(k) * .5)) % Math.max(4, b - a)), my = GP + 10 + ((hash(k * 3) * h + (th.pit.water ? Math.sin(t * .05 + k) * 4 : -t * .4)) % (h - 12) + h) % (h - 12); g.fillStyle = th.pit.mote[k & 1]; g.fillRect(Math.round(mx), Math.round(my), 1, 1); }
    if (th.pit.water) { g.fillStyle = '#7ae8e0'; for (let x = a; x < b; x += 1) g.fillRect(x, GP + 6 + Math.round(Math.sin((x + t * .8) * .35) * 1.5), 1, 1); g.fillStyle = 'rgba(122,232,224,.25)'; g.fillRect(a, GP + 7, b - a, 5); }
  }
}

/* ====================== عناصر مع المسار ====================== */
function drawPlat(p, lane) { const cv = platCanvas(Math.round(p.w / 2), LV.th.plat), c = lane > .5 ? cv.b : cv.a; g.drawImage(c, PX(p.x) - 2, PY(p.y, lane)); }
function drawDoor(d) {
  const h = Math.round(d.h / 2 * (1 - d.anim)); if (h <= 1) return; const x = PX(d.x), y = GP - h, w = 10;
  g.fillStyle = '#4c4968'; g.fillRect(x, y, w, h); g.fillStyle = '#6d6a86'; g.fillRect(x + 1, y, w - 2, h);
  for (let r = 0; r < h; r += 8) { g.fillStyle = '#47435f'; g.fillRect(x, y + r, w, 1); g.fillStyle = '#8a87a8'; g.fillRect(x + 1, y + r + 1, 3, 1); }
  g.fillStyle = '#a9a6c4'; g.fillRect(x, y, 1, h); g.fillStyle = '#2a2840'; g.fillRect(x + w - 1, y, 1, h);
  if (d.gate) { for (let i = 0; i < 5; i++) { g.fillStyle = i < LV.berryCount ? '#ffe27a' : '#2a2840'; g.fillRect(x + 3, y + 10 + i * 10, 4, 4); if (i < LV.berryCount) { g.fillStyle = '#fff'; g.fillRect(x + 4, y + 11 + i * 10, 1, 1); } } }
  else if (d.key) { g.fillStyle = '#ffd24a'; g.fillRect(x + 2, GP - h / 2 - 4, 6, 6); g.fillStyle = '#4a3a10'; g.fillRect(x + 4, GP - h / 2 - 2, 2, 4); }
  else { const on = d.open; g.fillStyle = on ? '#7affc3' : '#ffc83d'; g.fillRect(x + 3, y + 6, 4, 3); }
}
function drawBreakable(b) {
  const x = PX(b.x), h = Math.round(b.h / 2), y = GP - h, ice = LV.def.theme === 'frost', c1 = ice ? '#9ac4ec' : '#5a5890', c2 = ice ? '#c8e4ff' : '#7a78b0', c3 = ice ? '#6a9ad0' : '#3a3868';
  g.fillStyle = c1; g.fillRect(x, y, 11, h); g.fillStyle = c2; g.fillRect(x, y, 11, 1); g.fillRect(x, y, 1, h); g.fillStyle = c3; g.fillRect(x + 10, y, 1, h);
  for (let r = 6; r < h; r += 9) { g.fillStyle = c3; g.fillRect(x, y + r, 11, 1); }
  g.fillStyle = '#10102a'; let cx = x + 5; for (let r = 2; r < h - 2; r += 3) { cx += hash(r + b.x) > .5 ? 1 : -1; g.fillRect(cx, y + r, 1, 3); }
  g.fillStyle = 'rgba(255,230,120,' + (.4 + Math.sin(t * .1) * .3) + ')'; g.fillRect(x + 3, y + h / 2 - 1, 5, 2);
}
function drawEnemy(e) {
  if (e.dead) return; const lv = e.lv, fl = e.f < 0, S = { beetle: BEETLE, spike: SPIKEB, frog: FROG, bat: BAT, snow: SNOW, wisp: WISP, jelly: JELLY, puffer: PUFFER, piranha: PIRANHA, urchin: URCHIN }[e.t], AIR = { bat: 1, wisp: 1, jelly: 1, puffer: 1, piranha: 1 }[e.t];
  let s, fi = Math.floor(e.ph) & 1;
  if (e.t === 'snow') fi = e.st === 'wind' ? 2 : fi; if (e.t === 'frog') fi = e.st === 'air' ? 1 : 0; if (e.t === 'bat') fi = e.st === 'hang' ? 0 : Math.floor(t / 5) & 1;
  if (e.t === 'jelly') fi = Math.floor(t / 14 + e.ph) & 1; else if (e.t === 'puffer') fi = (e.st === 'big' ? 2 : e.st === 'inflate' ? 0 : 0) + (Math.floor(e.ph * .8) & 1); else if (e.t === 'piranha') fi = (e.st === 'dash' || e.st === 'alert' ? 2 : 0) + (Math.floor(e.ph * (e.st === 'dash' ? 2.5 : 1)) & 1); else if (e.t === 'urchin') fi = 0;
  s = S[Math.min(fi, S.length - 1)]; const fl2 = e.f > 0 ? false : true;
  if (e.fade) g.globalAlpha = .35 + Math.sin(t * .4) * .15;
  if (!AIR && !LV.water && e.y >= GROUND - 2) shadow(e.x, GROUND, lv, e.t === 'frog' ? 14 : 18); else if (AIR && !LV.water) shadow(e.x, GROUND, lv, 8);
  if (AIR) drc(s, e.x, e.y - (LV.water ? 0 : 10), lv, fl2); else dr(s, e.x, e.y + (e.thrown ? 16 : 0), lv, fl2);
  g.globalAlpha = 1;
  if (e.flash > 0 && e.flash % 4 < 2) { g.globalAlpha = .7; g.fillStyle = '#fff'; g.fillRect(PX(e.x) - 8, PY(e.y - 24, lv), 16, 18); g.globalAlpha = 1; }
  const ex = PX(e.x), ey = PY(e.y, lv) - (AIR ? 22 : 32) - (LV.water && AIR ? 14 : 0);
  if (e.st === 'alert') { g.fillStyle = '#ff4d4d'; g.fillRect(ex - 1, ey - 8, 3, 6); g.fillRect(ex - 1, ey - 1, 3, 2); }
  if (e.st === 'tired') { for (let i = 0; i < 3; i++) { const a = t * .15 + i * 2.1; g.fillStyle = '#ffe27a'; g.fillRect(Math.round(ex + Math.cos(a) * 8), Math.round(ey - 2 + Math.sin(a) * 2), 2, 2); } }
  if (e.armored && e.t === 'spike') { /* لا يمكن القفز عليه */ }
  if (e.st === 'wind') { g.fillStyle = '#fff'; g.fillRect(ex + (e.f > 0 ? 5 : -7), ey + 4, 3, 3); }
}
function drawBoss(b) {
  if (!b) return; const lv = b.lv, S = b.type === 1 ? (b.ice ? BOSS3 : BOSS1) : BOSS2; let fi = b.type === 1 ? (Math.floor(b.t / 8) & 1) : (Math.floor(b.t / 5) & 1), s = S[fi], fl = b.f > 0 ? false : true;
  if (b.dying) { g.globalAlpha = Math.max(0, 1 - b.dying / 100); }
  if (b.type === 1) { dr(s, b.x, b.y, lv, fl); if (b.st === 'stun') { for (let i = 0; i < 4; i++) { const a = t * .12 + i * 1.57; g.fillStyle = '#ffe27a'; g.fillRect(Math.round(PX(b.x) + Math.cos(a) * 16), Math.round(PY(b.y - 110, lv) + Math.sin(a) * 3), 3, 3); } } }
  else { drc(s, b.x, b.y - 40, lv, fl); if (b.st === 'crash') { for (let i = 0; i < 4; i++) { const a = t * .12 + i * 1.57; g.fillStyle = '#ffe27a'; g.fillRect(Math.round(PX(b.x) + Math.cos(a) * 16), Math.round(PY(b.y - 100, lv) + Math.sin(a) * 3), 3, 3); } } }
  if (b.flash > 0 && b.flash % 4 < 2) { g.globalAlpha = .6; const c = s.w2; if (c) blit(s, fl ? flipOf(c) : c, PX(b.x), PY(b.type === 1 ? b.y : b.y - 40 + (s.hi ? s.h / 2 : s.h), lv), fl); }
  g.globalAlpha = 1;
  if (b.ph2 && !b.dying) { s.rd = s.rd || recolor(s.a, 'rgba(255,40,20,.38)'); g.globalAlpha = .55 + Math.sin(t * .2) * .2; const c = s.rd; blit(s, fl ? flipOf(c) : c, PX(b.x), PY(b.type === 1 ? b.y : b.y - 40 + (s.hi ? s.h / 2 : s.h), lv), fl); g.globalAlpha = 1; }
  if (b.type === 1 && b.st === 'tele') { g.fillStyle = 'rgba(255,60,60,.25)'; const dir = Math.sign(P.x - b.x) || 1; for (let i = 0; i < 8; i++) g.fillRect(PX(b.x + dir * (60 + i * 40)), PY(GROUND, lv) - 3, 14, 2); }
  if (b.type === 2 && b.bolts) for (const bo of b.bolts) {
    const x = PX(bo.x), by = PY(GROUND, bo.l);
    if (b.st === 'bolt' && bo.hit <= 0) { g.fillStyle = 'rgba(255,227,74,' + (.15 + (b.stT % 10 < 5 ? .2 : .05)) + ')'; g.fillRect(x - 14, 0, 28, by); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 1, by - 4, 2, 4); }
    if (bo.hit > 0) { g.fillStyle = '#fff'; g.fillRect(x - 3, 0, 6, by); g.fillStyle = '#ffe34a'; g.fillRect(x - 6, 0, 3, by); g.fillRect(x + 3, 0, 3, by); }
  }
}
function shadow(x, y, lv, w) { const px = PX(x), py = PY(y, lv); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(px - (w >> 1), py, w, 1); g.fillRect(px - (w >> 1) + 2, py + 1, w - 4, 1); }
function drawPlayer() {
  if (P.on) shadow(P.x, P.y, P.lv, 14);

  const s2 = SAVE.suit, fl = P.f < 0;
  let fr = 0; if (P.hurtT > 0) fr = 10; else if (P.aimT > 0) fr = 9; else if (P.glide) fr = 8; else if (!P.on) fr = LV.water ? (P.stk > 0 ? 6 : 2 + (Math.floor(t / 9) & 3)) : (P.vy < 0 ? 6 : 7); else if (Math.abs(P.vx) > .6 || Math.abs(axisX || 0) > .3) fr = 2 + (Math.floor(P.run) & 3); else fr = Math.floor(t / 28) & 1;
  const s = playerSpr(fr, { hold: !!P.hold, cloak: s2.cloak, frog: s2.frog, helmet: s2.helmet, fur: s2.fur });
  if (P.inv > 0 && state === 'play' && Math.floor(t / 3) % 2 && P.hurtT <= 0) g.globalAlpha = .45;
  dr(s, P.x, P.y, P.lv, fl);
  g.globalAlpha = 1;
  if (LV.mask) drawMask(fl);
  if (LV.def.ice && !SAVE.suit.fur && (P.frozen > 0 || P.idle > 90)) { const x = PX(P.x), y = PY(P.y, P.lv); if (P.frozen > 0) { g.fillStyle = 'rgba(150,220,255,.55)'; g.fillRect(x - 12, y - 28, 24, 29); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - 12, y - 28, 24, 1); g.fillRect(x - 12, y - 28, 1, 29); g.fillRect(x - 8, y - 24, 2, 8); g.fillRect(x - 6, y - 14, 5, 1); g.fillStyle = 'rgba(60,130,200,.6)'; g.fillRect(x + 11, y - 28, 1, 29); g.fillRect(x - 12, y, 24, 1); } else { g.fillStyle = 'rgba(150,220,255,' + (((P.idle - 90) / 90) * .45) + ')'; g.fillRect(x - 8, y - 26, 16, 26); } }
  if (P.star > 0 && (P.star > 90 || Math.floor(t / 4) % 2)) { s.gl = s.gl || {}; const cols = ['#ffe34a', '#7affc3', '#ff7ab8', '#7ab8ff'], col = cols[(t >> 2) & 3]; const k = s.w + col; if (!s.gl[k]) s.gl[k] = recolor(s.a, col); g.globalAlpha = .5; const c = s.gl[k]; blit(s, fl ? flipOf(c) : c, PX(P.x), PY(P.y, P.lv), fl); g.globalAlpha = 1; }
}
function drawMask(fl) {
  const x = PX(P.x), y = PY(P.y, P.lv) - 24 + (P.on && Math.abs(P.vx) < .5 ? Math.round(Math.sin(t * .05)) : 0);
  g.fillStyle = 'rgba(150,235,255,.28)'; for (let dy = -9; dy <= 9; dy++) { const hw = Math.floor(Math.sqrt(81 - dy * dy)); g.fillRect(x - hw, y + dy, hw * 2, 1); }
  g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 6, y - 8, 4, 1); g.fillRect(x - 8, y - 6, 1, 3); g.fillRect(x + 5, y + 5, 2, 1);
  g.fillStyle = 'rgba(190,245,255,.9)'; for (let a = 0; a < 24; a++) { const an = a / 24 * 6.283; g.fillRect(Math.round(x + Math.cos(an) * 9.5), Math.round(y + Math.sin(an) * 9.5), 1, 1); }
  g.fillStyle = '#f08a2c'; g.fillRect(x - 3, y + 9, 6, 2); g.fillStyle = '#ffc83d'; g.fillRect(x - 3, y + 9, 6, 1);
}
function drawProj(p) {
  const lv = p.lane;
  if (p.type === 'pebble') drc(PEBBLE, p.x, p.y, lv); else if (p.type === 'bomb') drc(BOMB[Math.floor(t / 5) & 1], p.x, p.y, lv);
  else if (p.type === 'boom') drc(BOOM[Math.floor(t / 2) & 3], p.x, p.y, lv); else if (p.type === 'wave') { const x = PX(p.x), y = PY(p.y, lv), d = Math.sign(p.vx); g.fillStyle = '#d8c8a8'; g.fillRect(x - 4, y - 6, 8, 8); g.fillStyle = '#8a6a4a'; g.fillRect(x - 2 + d * 2, y - 10, 4, 4); g.fillStyle = '#fff'; g.fillRect(x - 3, y - 6, 3, 2); }
  else if (p.type === 'snow') drc(ORBS.snow, p.x, p.y, lv); else if (p.type === 'spit') { g.globalAlpha = .9; drc(ORBS.spit, p.x, p.y, lv); g.globalAlpha = 1; }
}
function drawVentsBubbles() {
  for (const v of LV.vents) { const x = PX(v.x); if (x < -30 || x > PW + 30) continue; const y = GP; g.fillStyle = '#2a5a7a'; g.fillRect(x - 9, y - 3, 18, 3); g.fillStyle = '#3a7a9a'; g.fillRect(x - 6, y - 6, 12, 3); g.fillStyle = '#5aaad0'; g.fillRect(x - 3, y - 8, 6, 2); g.fillStyle = '#9ae8ff'; g.fillRect(x - 6, y - 6, 2, 1); g.fillStyle = '#0a2a44'; g.fillRect(x - 2, y - 9, 4, 1); if (v.t > 200 || v.t < 14) { g.fillStyle = 'rgba(200,245,255,' + (.35 + .3 * Math.sin(t * .4)) + ')'; g.fillRect(x - 5, y - 12, 10, 3); } }
  for (const b of LV.bubs) { const x = PX(b.x), y = PY(b.y, 0), pul = Math.sin(t * .1 + b.ph) > 0 ? 0 : 1, R2 = 6 - pul * .5; g.fillStyle = 'rgba(160,230,255,.30)'; for (let dy = -7; dy <= 7; dy++) { const hw = Math.floor(Math.sqrt(R2 * R2 + 1 - dy * dy)); if (hw > 0) g.fillRect(x - hw, y + dy, hw * 2, 1); } g.fillStyle = 'rgba(230,252,255,.95)'; for (let a = 0; a < 28; a++) { const an = a / 28 * 6.283; g.fillRect(Math.round(x + Math.cos(an) * R2), Math.round(y + Math.sin(an) * R2), 1, 1); } g.fillStyle = '#fff'; g.fillRect(x - 3, y - 3, 2, 2); g.fillRect(x - 4, y - 1, 1, 2); }
}
function drawPrompt() {
  if (state !== 'play') return; let tg = null, txt = '';
  if (P.hold) { txt = 'ارمِ'; tg = { x: P.x, l: P.lane, y: P.y - 100 }; }
  else { const g2 = grabTarget(); if (g2) { tg = { x: g2.x, l: g2.lane, y: g2.y - 50 }; txt = 'أمسك'; } else { const it = interactTarget(); if (it) { const o = it.o; tg = { x: it.k === "lock" ? o.x + 9 : o.x, l: it.k === 'lock' || it.k === 'npc' || it.k === 'lolly' ? (it.k === 'lock' ? P.lane : o.l) : o.l, y: GROUND - (it.k === 'npc' || it.k === 'lolly' ? 100 : (it.k === 'lock' ? o.h * (1 - o.anim) * .5 + 30 : 60)) }; txt = { chest: 'افتح', lever: 'اسحب', lock: 'افتح', sign: 'اقرأ', npc: 'تكلّم', lolly: 'تكلّم', secdoor: LV.inSecret ? 'اخرج' : 'ادخل' }[it.k]; } } }
  if (!tg) return; const x = PX(tg.x), y = PY(tg.y, tg.l) - 6 + Math.round(Math.sin(t * .15) * 1.5);
  g.fillStyle = '#10102a'; g.fillRect(x - 15, y - 9, 30, 12); g.fillStyle = '#ffe27a'; g.fillRect(x - 14, y - 8, 28, 10);
  g.fillStyle = '#2a1c0a'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText('X', x - 7, y); g.font = 'bold 7px sans-serif'; g.fillText(txt, x + 4, y - .5);
  g.fillStyle = '#10102a'; g.fillRect(x - 1, y + 3, 3, 2);
}

function drawSecretDoor(L) {
  const S = LV.sec; if (!S) return;
  const door = (x, y, glow) => { g.fillStyle = '#2a1a3a'; g.fillRect(x - 8, y - 26, 16, 26); g.fillStyle = '#ffe27a'; g.fillRect(x - 8, y - 27, 16, 1); g.fillRect(x - 9, y - 26, 1, 26); g.fillRect(x + 8, y - 26, 1, 26); g.fillStyle = 'rgba(255,226,122,.35)'; g.fillRect(x - 6, y - 24, 12, 24); g.fillStyle = '#ffe27a'; g.fillRect(x + 4, y - 12, 2, 2); };
  if (!LV.inSecret && L === S.l) { const x = PX(S.x), y = PY(GROUND, S.l), near = Math.abs(P.x - S.x) < 120 && P.lane === S.l;
    if (near) door(x, y);
    for (let k = 0; k < 3; k++) { const a = Math.max(0, Math.sin(t * .05 + k * 2.1)); g.fillStyle = 'rgba(255,240,160,' + (a * (near ? 1 : .7)) + ')'; const sx = Math.round(x - 7 + k * 7), sy = Math.round(y - 6 - ((t * .3 + k * 9) % 22)); g.fillRect(sx, sy, 1, 1); g.fillRect(sx - 1, sy, 3, 1); g.fillRect(sx, sy - 1, 1, 3); } }
  if (LV.inSecret && L === 0) door(PX(S.ex), PY(GROUND, 0));
}
function drawHazards(L) {
  const pl = LV.th.plat, gy = PY(GROUND, L);
  for (const s of LV.tsp) if (s.l === L) {
    g.save(); g.beginPath(); g.rect(0, 0, PW, gy); g.clip();
    const sh = s.st === 2 ? 0 : s.st === 1 ? 26 + Math.round(Math.sin(t * 1.5) * 2) : 44;
    for (let x = 0; x < s.w; x += 32) dr(SPIKES, s.x + x + 16, GROUND + sh, L);
    g.restore();
    g.fillStyle = s.st === 1 ? 'rgba(255,70,70,.8)' : 'rgba(0,0,0,.5)'; g.fillRect(PX(s.x), gy - 1, Math.round(s.w / 2), 1);
    if (s.st === 1) { g.fillStyle = 'rgba(255,60,60,.22)'; g.fillRect(PX(s.x), gy - 7, Math.round(s.w / 2), 7); }
  }
  for (const s of LV.fires) if (s.l === L) {
    const x = PX(s.x + s.w / 2);
    g.fillStyle = s.st === 1 ? '#ff7a2a' : '#1c0c10'; g.fillRect(x - 5, gy - 2, 10, 2); g.fillStyle = '#5a3a44'; g.fillRect(x - 5, gy - 3, 10, 1);
    if (s.st === 1) { g.fillStyle = '#ff7a2a'; g.fillRect(x - 1, gy - 5 - ((t >> 2) & 3), 2, 3); g.fillStyle = 'rgba(255,90,40,.2)'; g.fillRect(x - 8, gy - 12, 16, 10); }
    if (s.st === 2) {
      const f = (t >> 1) & 3; g.fillStyle = 'rgba(255,120,40,.18)'; g.fillRect(x - 14, gy - 56, 28, 54);
      g.fillStyle = '#ff5a1a'; g.fillRect(x - 5, gy - 46 - f, 10, 44 + f); g.fillStyle = '#ffb02a'; g.fillRect(x - 3, gy - 38 - f, 6, 36 + f); g.fillStyle = '#ffe27a'; g.fillRect(x - 1, gy - 28 - f, 2, 26 + f);
    }
  }
  for (const s of LV.saws) if (s.l === L) {
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(PX(s.x0), gy - 1, Math.round((s.x1 - s.x0) / 2), 1);
    const cx = PX(s.x), cy = gy - 9;
    g.fillStyle = '#9a9ab8'; for (let i = 0; i < 10; i++) { const a = s.rot + i * Math.PI / 5; g.fillRect(Math.round(cx + Math.cos(a) * 9) - 1, Math.round(cy + Math.sin(a) * 9) - 1, 2, 2); }
    g.fillStyle = '#d0d0ea'; g.beginPath(); g.arc(cx, cy, 7.5, 0, 6.283); g.fill(); g.fillStyle = '#7a7a98'; g.beginPath(); g.arc(cx, cy, 4.5, 0, 6.283); g.fill();
    g.fillStyle = '#e8e8f8'; g.fillRect(Math.round(cx + Math.cos(s.rot) * 5.5) - 1, Math.round(cy + Math.sin(s.rot) * 5.5) - 1, 2, 2); g.fillStyle = '#2a2a40'; g.beginPath(); g.arc(cx, cy, 1.8, 0, 6.283); g.fill();
  }
  for (const c of LV.crumble) if (c.l === L || (L === 0 && c.l === -1)) {
    if (c.st === 2) { const dy = c.t * c.t * .3; if (dy > 160) continue; g.globalAlpha = Math.max(0, 1 - c.t / 36); drawPlat({ x: c.x, y: c.y + dy, w: c.w }, L); g.globalAlpha = 1; continue; }
    const sx = c.st === 1 ? Math.round(Math.sin(c.t * 1.9)) * 2 : 0; drawPlat({ x: c.x + sx, y: c.y, w: c.w }, L);
    const x0 = PX(c.x + sx), y0 = PY(c.y, L); g.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 1; k < 3; k++) { g.fillRect(x0 + Math.round(c.w / 6 * k * 1.3), y0 + 1, 1, 3); g.fillRect(x0 + Math.round(c.w / 6 * k * 1.3) + 1, y0 + 4, 1, 2); }
  }
  for (const r of LV.rocks) if (r.l === L) {
    const lx = PX(r.x), ly = PY(r.ly, L);
    if (r.st === 0) { g.fillStyle = 'rgba(255,40,40,' + (.22 + .22 * Math.sin(t * .5)) + ')'; g.beginPath(); g.ellipse(lx, ly - 1, 12, 3, 0, 0, 6.283); g.fill(); g.fillStyle = pl.body2; g.fillRect(lx - 3, OY, 6, 2); }
    else {
      const y = PY(r.y, L); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(lx - 1, y - 40, 2, 26);
      g.fillStyle = pl.dark; g.beginPath(); g.moveTo(lx - 7, y - 15); g.lineTo(lx + 7, y - 15); g.lineTo(lx, y + 1); g.fill();
      g.fillStyle = pl.body; g.beginPath(); g.moveTo(lx - 6, y - 15); g.lineTo(lx + 4, y - 15); g.lineTo(lx, y - 1); g.fill(); g.fillStyle = pl.body2; g.fillRect(lx - 4, y - 14, 2, 5);
    }
  }
}
function drawPrincessScene() {
  const pr = LV.princess; if (!pr) return;
  dr(PRINCESS[(t >> 5) & 1], pr.x, GROUND, 0, true);
  if (pr.friends) { dr(MOLE, pr.x - 130, GROUND, 0, true); dr(LOLLY[(t >> 5) & 1], pr.x - 80, GROUND, 0, false); }
  if (pr.caged) { const x = PX(pr.x), y = GP; for (let i = -13; i <= 13; i += 5) { g.fillStyle = '#2a2030'; g.fillRect(x + i, y - 40, 2, 40); g.fillStyle = '#8a7a98'; g.fillRect(x + i, y - 40, 1, 40); } g.fillStyle = '#2a2030'; g.fillRect(x - 15, y - 42, 31, 3); g.fillRect(x - 15, y - 2, 31, 2); g.fillStyle = '#8a7a98'; g.fillRect(x - 15, y - 42, 31, 1); }
  else { g.fillStyle = '#ff7ab8'; const hy = PY(GROUND - 100, 0) + Math.round(Math.sin(t * .1) * 2); g.fillRect(PX(pr.x) - 2, hy, 2, 2); g.fillRect(PX(pr.x) + 1, hy, 2, 2); g.fillRect(PX(pr.x) - 3, hy + 1, 7, 1); g.fillRect(PX(pr.x) - 2, hy + 2, 5, 1); g.fillRect(PX(pr.x) - 1, hy + 3, 3, 1); }
}
function drawWorldPass(lane) {
  const L = lane;
  for (const d of LV.decor) if (d.l === L) { const s = d.s; const cx = PX(d.x); if (cx < -50 || cx > PW + 50) continue; dr(s, d.x, GROUND, L); }
  for (const p of LV.plats) if (p.l === L || (L === 0 && p.l === -1)) drawPlat(p, L === 0 ? 0 : 1);
  if (L === 0) for (const m of LV.movers) drawPlat({ x: m.x, y: m.y, w: m.w }, 0);
  for (const s of LV.spikes) if (s.l === L) for (let x = 0; x < s.w; x += 32) dr(SPIKES, s.x + x + 16, GROUND, L);
  drawHazards(L); drawSecretDoor(L); if (L === 0) drawPrincessScene();
  if (LV.water && L === 0) drawVentsBubbles();
  for (const b of LV.bouncers) if (b.l === L) dr(BOUNCER[b.sq > 0 ? 1 : 0], b.x, GROUND, L);
  for (const p of LV.plates) if (p.l === L) dr(PLATE[p.on ? 1 : 0], p.x, GROUND, L);
  for (const l of LV.levers) if (l.l === L) dr(LEVER[l.on ? 1 : 0], l.x, GROUND, L);
  for (const s of LV.signs) if (s.l === L) dr(SIGN, s.x, GROUND, L);
  for (const c of LV.chests) if (c.l === L) dr(CHEST[c.open ? 1 : 0], c.x, GROUND, L);
  for (const c of LV.crates) if (c.l === L && c.lost <= 0) dr(CRATE, c.x, c.y, L);
  for (const s of LV.switches) if (s.l === L) { const x = PX(s.x), y = PY(s.y, L); g.fillStyle = '#10102a'; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = s.on ? '#7affc3' : '#ff5a6a'; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = '#fff'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = s.on ? '#2ac88a' : '#c83a4a'; g.fillRect(x - 1, y - 1, 2, 2); if (!s.on) { g.fillStyle = 'rgba(255,90,106,' + (.25 + Math.sin(t * .1) * .15) + ')'; g.fillRect(x - 8, y - 8, 16, 2); } }
  for (const k of LV.keys) if (!k.got && k.l === L) drc(KEYS, k.x, k.y + Math.sin(t * .08) * 4, L);
  for (const c of LV.coins) if (!c.got && c.l === L) drc(COINS[(Math.floor(t / 6) + Math.floor(c.x / 40)) & 3], c.x, c.y + Math.sin(t * .07 + c.x * .02) * 2, L);
  LV.gems.forEach((q, i) => { if (!q.got && q.l === L) { drc(GEMS[i % 3], q.x, q.y + Math.sin(t * .06 + i) * 5, L); if ((t + i * 9) % 50 < 4) { g.fillStyle = '#fff'; g.fillRect(PX(q.x) + 6, PY(q.y, L) - 8, 1, 3); } } });
  for (const b of LV.berries) if (!b.got && b.l === L) { drc(BERRY, b.x, b.y + Math.sin(t * .06 + b.x) * 4, L); g.fillStyle = 'rgba(255,230,120,.25)'; g.fillRect(PX(b.x) - 6, PY(b.y, L) - 6, 12, 12); }
  for (const e of LV.enemies) if (e.lane === L && !e.held && !e.thrown) drawEnemy(e);
  if (LV.boss && LV.boss.lane === L) drawBoss(LV.boss);
  if (LV.portal && L === 0) { const x = PX(LV.portal.x), y = GP; g.drawImage(PORTAL, x - 15, y - 44 + Math.round(Math.sin(t * .05) * 1)); if (LV.def.boss && !LV.bossDead) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - 15, y - 44, 30, 44); } }
  if (LV.def.npc && LV.def.npc.l === L) { const n = LV.def.npc; dr(MOLE, n.x, GROUND, L, true); if (!LV.accepted) { const x = PX(n.x), y = PY(GROUND - 90, L) + Math.round(Math.sin(t * .1) * 2); g.fillStyle = '#ffe27a'; g.fillRect(x - 1, y - 6, 3, 6); g.fillRect(x - 1, y + 2, 3, 2); } }
  if (LV.def.lolly && !SAVE.lolly && LV.def.lolly.l === L) { const n = LV.def.lolly; dr(LOLLY[(t >> 5) & 1], n.x, GROUND, L, P.x < n.x); { const x = PX(n.x), y = PY(GROUND - 100, L) + Math.round(Math.sin(t * .1) * 2); g.fillStyle = '#ff7ab8'; g.fillRect(x - 1, y - 6, 3, 6); g.fillRect(x - 1, y + 2, 3, 2); } }
  for (const g2 of LV.pick) if (g2.l === L) { if (g2.t === 'coin') drc(COINS[(t >> 2) & 3], g2.x, g2.y, L); else if (g2.t === 'heart') drc(HEART, g2.x, g2.y, L); else drc(BOMB[0], g2.x, g2.y, L); }
  for (const e of LV.enemies) if (e.lane === L && (e.thrown)) drawEnemy(e);
  if (P.lane === L) { drawPlayer(); if (P.hold) { const e = P.hold; drawEnemy(e); } }
  for (const p of LV.projs) if (p.lane === L) drawProj(p);
  for (const p of LV.parts) if (p.lane === L) { g.fillStyle = p.c; g.fillRect(PX(p.x), PY(p.y, L), p.r, p.r); }
}

/* ====================== الإضاءة والطقس ====================== */
let LIGHT = null;
function drawLighting() {
  if (!LV.th.dark) return; if (!LIGHT) { LIGHT = mk(PW, PH); }
  const [c, x] = LIGHT; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, PW, PH); x.fillStyle = 'rgba(4,2,16,.9)'; x.fillRect(0, 0, PW, PH);
  x.globalCompositeOperation = 'destination-out';
  const disc = (cx, cy, r, a) => { x.fillStyle = 'rgba(0,0,0,' + a + ')'; for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy)); x.fillRect(cx - hw, cy + dy, hw * 2, 1); } };
  const light = (wx, wy, lv, R, k) => { const cx = PX(wx), cy = PY(wy, lv); if (cx < -R || cx > PW + R) return; const fl = Math.sin(t * .2 + wx) * 1.5 * k; disc(cx, cy, Math.round(R + fl), .28); disc(cx, cy, Math.round(R * .78 + fl), .28); disc(cx, cy, Math.round(R * .56 + fl), .3); disc(cx, cy, Math.round(R * .34 + fl), .35); };
  light(P.x, P.y - 30, P.lv, SAVE.suit.helmet ? 105 : 58, 1);
  light(LV.comp.x, LV.comp.y, P.lv, 46, 1);
  for (const l of LV.lights) light(l.x, l.y, l.l, l.r, 1);
  for (const q of LV.gems) if (!q.got) light(q.x, q.y, q.l, 22, 0);
  for (const pj of LV.projs) if (pj.type === 'bomb' || pj.type === 'boom') light(pj.x, pj.y, pj.lane, 24, 0);
  if (LV.boss && LV.boss.hp > 0) light(LV.boss.x, LV.boss.y - 40, LV.boss.lane, 90, 1);
  if (LV.portal) light(LV.portal.x, GROUND - 40, 0, 50, 1);
  g.drawImage(c, 0, 0);
}
const FGC = { forest: ['#1d4a2a', '#2f7a38'], cave: ['#0c0824', '#1c1450'], swamp: ['#0c2418', '#1e4a30'], frost: ['#e8f4ff', '#bcd4ee'], storm: ['#0e0a24', '#1e1650'], castle: ['#2a0e1c', '#4a1c30'], water: ['#0f5a3a', '#2a9a5a'] };
function drawForeground() {
  const c = FGC[LV.def.theme], nm = LV.def.theme; if (!c) return;
  for (let x = -4; x < PW + 4; x += 3) {
    const wx = Math.floor((x + camPx) / 3), h = hash(wx * 1.7);
    if (h > .38) continue; const wxx = (x + camPx) * 2; if (isVoid(wxx)) continue;
    const bh = nm === 'frost' ? 1 + Math.floor(hash(wx) * 2) : 2 + Math.floor(hash(wx + 9) * 4), sx = Math.round(x);
    g.fillStyle = c[hash(wx * 3) > .5 ? 0 : 1];
    if (nm === 'frost') { g.fillRect(sx, GP - bh, 3, bh); g.fillStyle = '#fff'; g.fillRect(sx, GP - bh, 2, 1); }
    else if (nm === 'cave' || nm === 'storm' || nm === 'castle') { g.fillRect(sx, GP - bh - 1, 2, bh + 1); g.fillRect(sx, GP - bh - 2, 1, 1); }
    else { const sw = Math.round(Math.sin(t * .05 + wx * .7)); g.fillRect(sx, GP - bh + 1, 1, bh - 1); g.fillRect(sx + sw, GP - bh, 1, 1); g.fillRect(sx + 1, GP - bh + 2, 1, bh - 2); g.fillRect(sx - 1 + sw, GP - bh + 2, 1, 1); g.fillRect(sx - 1, GP - bh + 3, 1, bh - 3); }
  }
}

/* ====================== لمسات الجودة: توهج، طيور، يراعات، تدرّج لوني ====================== */
const GLOWC = {};
function glowSpr(col, r) {
  const k = col + r; if (GLOWC[k]) return GLOWC[k]; const [c, x] = mk(r * 2, r * 2), [cr, cg, cb] = hex(col.length === 4 ? '#' + col[1] + col[1] + col[2] + col[2] + col[3] + col[3] : col);
  for (let b = 5; b >= 1; b--) { x.fillStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (.09 * (6 - b) * .7) + ')'; const rr = r * b / 5; for (let dy = -rr; dy <= rr; dy++) { const hw = Math.floor(Math.sqrt(Math.max(0, rr * rr - dy * dy))); x.fillRect(r - hw, r + dy, hw * 2, 1); } }
  return GLOWC[k] = c;
}
function glowAt(wx, wy, lv, col, r, a) { const cx = PX(wx), cy = PY(wy, lv); if (cx < -r || cx > PW + r) return; g.globalAlpha = a; g.drawImage(glowSpr(col, r), cx - r, cy - r); }
function drawGlows() {
  const th = LV.th; g.globalCompositeOperation = 'lighter';
  for (const l of LV.lights) glowAt(l.x, l.y, l.l, l.col.length > 7 ? '#ffa040' : l.col, l.flame ? 22 : 16, (l.flame ? .55 + Math.sin(t * .3 + l.x) * .12 : .45));
  LV.gems.forEach((q, i) => { if (!q.got) glowAt(q.x, q.y, q.l, ['#5af0ff', '#ff7ac8', '#8aff6a'][i % 3], 14, .45 + Math.sin(t * .08 + i) * .12); });
  for (const b of LV.berries) if (!b.got) glowAt(b.x, b.y, b.l, '#ffd24a', 12, .4);
  for (const c of LV.coins) if (!c.got && ((c.x / 30 | 0) + (t >> 3)) % 5 === 0) glowAt(c.x, c.y, c.l, '#ffe27a', 8, .35);
  for (const k of LV.keys) if (!k.got) glowAt(k.x, k.y, k.l, '#ffe27a', 14, .5);
  if (LV.portal) glowAt(LV.portal.x, GROUND - 40, 0, '#a98aff', 30, .5 + Math.sin(t * .08) * .1);
  for (const p of LV.projs) if (p.type === 'spit' || p.type === 'snow' || p.type === 'bomb') glowAt(p.x, p.y, p.lane, p.type === 'spit' ? '#7affd8' : (p.type === 'bomb' ? '#ff8a3a' : '#cfe8ff'), 10, .5);
  for (const e of LV.enemies) if (e.t === 'wisp' && !e.dead) glowAt(e.x, e.y - 12, e.lane, '#7affd8', 22, .5);
  if (P.star > 0) glowAt(P.x, P.y - 28, P.lv, ['#ffe34a', '#7affc3', '#ff7ab8', '#7ab8ff'][(t >> 2) & 3], 30, .6);
  if (LV.boss && LV.boss.ph2 && LV.boss.hp > 0) glowAt(LV.boss.x, LV.boss.y - (LV.boss.type === 1 ? 60 : 40), LV.boss.lane, '#ff3a2a', 54, .3 + Math.sin(t * .2) * .1);
  if (th.fly) for (let i = 0; i < 16; i++) {
    const bx = (hash(i * 4.1) * PW * 1.2 + Math.sin(t * .01 + i) * 18 - camPx * .9 + t * .05 * (i % 3 - 1)) % PW, x = (bx + PW) % PW, y = GP - 14 - hash(i * 7.7) * 60 + Math.sin(t * .03 + i * 2) * 6, a = .35 + .6 * Math.max(0, Math.sin(t * .07 + i * 5));
    g.globalAlpha = a * .5; g.drawImage(glowSpr(th.fly, 6), Math.round(x) - 6, Math.round(y) - 6); g.globalAlpha = a; g.fillStyle = '#fff'; g.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function drawWaterBg() {
  // أسماك بعيدة
  for (let i = 0; i < 14; i++) { const sp = .2 + hash(i * 3.3) * .5, dir = i % 3 === 0 ? -1 : 1, x = (((hash(i * 7.1) * (PW + 160) + dir * t * sp - camPx * (.12 + (i % 3) * .05)) % (PW + 160)) + PW + 160) % (PW + 160) - 80, y = OY + 28 + hash(i * 5.7) * 120 + Math.sin(t * .03 + i) * 3; g.fillStyle = i % 4 === 0 ? 'rgba(255,200,120,.55)' : 'rgba(150,215,255,.4)'; const lead = dir > 0 ? 1 : -1; g.fillRect(Math.round(x), Math.round(y), 6, 2); g.fillRect(Math.round(x) + 1, Math.round(y) - 1, 4, 4); g.fillRect(Math.round(x) - lead * 3, Math.round(y) - 1 + (Math.floor(t / 8 + i) & 1), 2, 3); }
}
function drawWaterFx() {
  const gd = g.createLinearGradient(0, 0, 0, PH); gd.addColorStop(0, 'rgba(60,170,255,.10)'); gd.addColorStop(1, 'rgba(0,30,90,.22)'); g.fillStyle = gd; g.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 6; i++) { const x = ((i * 90 - camPx * .15 + Math.sin(t * .01 + i) * 14) % (PW + 120) + PW + 120) % (PW + 120) - 40, w = 10 + (i % 3) * 6; g.fillStyle = 'rgba(190,240,255,' + (.05 + .02 * Math.sin(t * .03 + i)) + ')'; g.beginPath(); g.moveTo(x, OY); g.lineTo(x + w, OY); g.lineTo(x + w - 50, GP); g.lineTo(x - 50, GP); g.closePath(); g.fill(); }
  for (const c of LV.cur) { const x0 = PX(c.x0), x1 = PX(c.x1), y0 = Math.max(OY + 20, PY(c.y0, 0)), y1 = PY(c.y1, 0); if (x1 < 0 || x0 > PW) continue; const dx = Math.sign(c.vx), dy = Math.sign(c.vy); g.fillStyle = 'rgba(200,245,255,.10)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); for (let k = 0; k < 22; k++) { const fx = hash(k * 3.1), fy = hash(k * 7.7), ph = (t * .02 * (.6 + fx) + fx * 7) % 1, px = dx ? (dx > 0 ? x0 + ph * (x1 - x0) : x1 - ph * (x1 - x0)) : x0 + fx * (x1 - x0), py = dy ? (dy > 0 ? y0 + ph * (y1 - y0) : y1 - ph * (y1 - y0)) : y0 + fy * (y1 - y0); g.fillStyle = 'rgba(225,250,255,.55)'; if (dx) g.fillRect(Math.round(px) - (dx > 0 ? 7 : 0), Math.round(py), 7, 1); else g.fillRect(Math.round(px), Math.round(py) - (dy > 0 ? 7 : 0), 1, 7); } }
  if (!LV.mask) { const k = LV.o2 / o2Max(); if (k < .25 && Math.floor(t / 12) % 2) { g.fillStyle = 'rgba(255,40,60,.10)'; g.fillRect(0, 0, PW, VH); } }
}
function drawBirds() {
  if (!LV.th.birds) return; g.fillStyle = LV.th.name === 'frost' ? '#3a5a8a' : '#3a1f5e';
  for (let i = 0; i < 4; i++) { const x = ((t * (.25 + i * .05) + i * 140 - camPx * .12) % (PW + 80) + PW + 80) % (PW + 80) - 40, y = OY + 18 + i * 14 + Math.sin(t * .03 + i) * 4, f = Math.floor(t / 9 + i) & 1; if (f) { g.fillRect(x - 3, y, 2, 1); g.fillRect(x - 1, y + 1, 2, 1); g.fillRect(x + 1, y, 2, 1); } else { g.fillRect(x - 3, y + 1, 2, 1); g.fillRect(x - 1, y, 2, 1); g.fillRect(x + 1, y + 1, 2, 1); } }
}
function drawGrade() {
  const gr = LV.th.grade; if (!gr) return; const gd = g.createLinearGradient(0, 0, 0, VH); gd.addColorStop(0, gr[0]); gd.addColorStop(1, gr[1]);
  g.globalCompositeOperation = 'overlay'; g.fillStyle = gd; g.fillRect(0, 0, PW, VH); g.globalCompositeOperation = 'source-over';
}
let VIG = null;
function drawVignette() {
  if (!VIG) { VIG = mk(PW, VH)[0]; const x = VIG.getContext('2d'), gr = x.createRadialGradient(PW / 2, VH / 2, VH * .55, PW / 2, VH / 2, PW * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(8,4,24,.55)'); x.fillStyle = gr; x.fillRect(0, 0, PW, VH); }
  g.drawImage(VIG, 0, 0);
}
function drawRays() {
  if (!LV.th.sun) return; g.fillStyle = 'rgba(255,238,170,.055)';
  for (let i = 0; i < 5; i++) { const x = 300 + i * 70 - ((camPx * .05 + t * .05) % 40), w = 14 + (i % 3) * 8; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 120, GP); g.lineTo(x - 120, GP); g.closePath(); g.fill(); }
}
function drawStars() {
  const nm = LV.def.theme; if (nm !== 'cave' && nm !== 'storm' && nm !== 'castle') return;
  for (let i = 0; i < 46; i++) { const x = (hash(i * 5.1) * PW * 1.4 - camPx * .03) % PW, y = OY + hash(i * 8.3) * 110; if ((t + i * 13) % 90 < 60 || i % 3 === 0) { g.fillStyle = i % 5 === 0 ? '#bfe9ff' : '#ffffff'; g.globalAlpha = .4 + .5 * hash(i); g.fillRect(Math.round((x + PW) % PW), Math.round(y), 1, 1); g.globalAlpha = 1; } }
}
function drawWeather() {
  const th = LV.th, p = th.part; if (!p) return; g.save(); g.translate(0, OY);
  const n = p === 'bubble' ? 40 : p === 'rain' ? 70 : (p === 'snow' ? 60 : 24);
  for (let i = 0; i < n; i++) {
    const sx = hash(i * 1.3) * PW, sp = .5 + hash(i * 2.9);
    if (p === 'rain') { const x = ((sx - t * 1.2 * sp - camPx * .5) % PW + PW) % PW, y = ((hash(i * 7) * VH + t * (4 + sp * 3)) % VH); g.fillStyle = th.storm ? 'rgba(180,180,255,.5)' : 'rgba(180,230,230,.4)'; g.fillRect(Math.round(x), Math.round(y), 1, 4); }
    else if (p === 'snow') { const x = ((sx + Math.sin(t * .02 + i) * 10 - t * .3 * sp - camPx * .6) % PW + PW) % PW, y = ((hash(i * 7) * VH + t * (.6 + sp * .8)) % VH); g.fillStyle = '#fff'; g.fillRect(Math.round(x), Math.round(y), sp > 1 ? 2 : 1, sp > 1 ? 2 : 1); }
    else if (p === 'bubble') { const x = ((sx + Math.sin(t * .02 + i) * 8 - camPx * .45) % PW + PW) % PW, y = ((hash(i * 7) * VH - t * (.25 + sp * .35)) % VH + VH) % VH; g.fillStyle = 'rgba(210,245,255,.55)'; g.fillRect(Math.round(x), Math.round(y), 1, 1); if (i % 4 === 0) { g.fillRect(Math.round(x) - 1, Math.round(y) + 1, 1, 1); g.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1); g.fillRect(Math.round(x), Math.round(y) + 2, 1, 1); } }
    else if (p === 'leaf') { const x = ((sx - t * .5 * sp - camPx * .7) % PW + PW) % PW, y = ((hash(i * 7) * VH + t * .5 * sp + Math.sin(t * .05 + i) * 6) % VH); g.fillStyle = i & 1 ? '#a8e060' : '#e8c050'; g.fillRect(Math.round(x), Math.round(y), 2, 1); }
    else { const x = ((sx + Math.sin(t * .01 + i) * 20 - camPx * .5) % PW + PW) % PW, y = ((hash(i * 7) * VH - t * .2 * sp) % VH + VH) % VH; g.fillStyle = 'rgba(190,190,255,.5)'; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }
  g.restore();
}
function drawCompanion() {
  const c = LV.comp, x = PX(c.x), y = PY(c.y, P.lv); const a = .5 + Math.sin(t * .2) * .3;
  g.fillStyle = 'rgba(255,240,150,' + a * .3 + ')'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = 'rgba(255,240,150,' + a * .6 + ')'; g.fillRect(x - 3, y - 2, 6, 4); g.fillRect(x - 2, y - 3, 4, 6);
  g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2);
  const wy = Math.sin(t * .6) > 0 ? -3 : -2; g.fillStyle = 'rgba(200,255,255,.7)'; g.fillRect(x - 5, y + wy, 3, 1); g.fillRect(x + 2, y + wy, 3, 1);
  if (LV.hint) { const h = LV.hint, d = h.x - P.x; if (Math.abs(d) > 120) { g.fillStyle = '#ffe27a'; const dir = Math.sign(d); const ax = dir > 0 ? PW - 14 : 14, ay = 120 + Math.round(Math.sin(t * .2) * 3); for (let i = 0; i < 5; i++) g.fillRect(ax - dir * i - (dir > 0 ? 0 : -1), ay - 5 + i, 1, 10 - i * 2); } }
}

function updateCamY() {
  const maxO = PH - VH; if (LV.water) { oyS = 78; OY = 78; return; }
  const sy = P.y / 2 - LOP * P.lv; if (oyS === null) oyS = clamp(sy - 118, 0, maxO);
  const s = sy - oyS; if (s < 52) oyS += (s - 52) * .14; else if (s > 128) oyS += (s - 128) * .14;
  oyS = clamp(oyS, 0, maxO); OY = Math.round(oyS);
}
function draw() {
  updateCamY();
  camPx = Math.round(cam / 2 + (shake > .3 ? (Math.random() - .5) * shake : 0));
  g.setTransform(2, 0, 0, 2, 0, -OY * 2); g.imageSmoothingEnabled = false;
  drawSky(); if (LV.water) drawWaterBg(); drawStars(); drawBirds(); drawPits();
  drawGround(true); drawWorldPass(1);
  for (const d of LV.doors) if (d.lane !== 1) drawDoor(d);
  drawGround(false);
  g.fillStyle = LV.th.dirtFill || ''; drawWorldPass(0);
  for (const b of LV.breakables) if (!b.dead) drawBreakable(b);
  for (const d of LV.doors) drawDoor(d);
  drawForeground(); drawPrompt();
  // العناصر الأمامية الصغيرة
  if (LV.th.top) { const top = LV.th.top, ox = Math.round((-camPx * LV.th.topPar) % 160); for (let x = ox - 160; x < PW + 160; x += 160) g.drawImage(top, x, OY); }
  drawGlows(); drawRays(); if (LV.water) drawWaterFx(); drawWeather(); drawLighting(); drawCompanion();
  g.setTransform(2, 0, 0, 2, 0, 0); drawGrade(); drawVignette();
  g.setTransform(2, 0, 0, 2, 0, -OY * 2);
  for (const p of LV.pops) { g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#10102a'; g.fillText(p.txt, PX(p.x) + 1, PY(p.y, P.lv) + 1); g.fillStyle = p.col; g.fillText(p.txt, PX(p.x), PY(p.y, P.lv)); }
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (flash > 0 && !LV.th.storm) { g.fillStyle = 'rgba(255,255,255,' + flash * .4 + ')'; g.fillRect(0, 0, PW, VH); }
  if (P.hp === 1 && state === 'play' && Math.floor(t / 30) % 2) { g.fillStyle = 'rgba(255,0,40,.10)'; g.fillRect(0, 0, PW, 6); g.fillRect(0, VH - 6, PW, 6); g.fillRect(0, 0, 6, VH); g.fillRect(PW - 6, 0, 6, VH); }
  if (fade > 0) { g.fillStyle = 'rgba(0,0,0,' + fade + ')'; g.fillRect(0, 0, PW, VH); }
}

/* ====================== الواجهة (DOM) ====================== */
let toastT = null;
function toast(msg, ms = 2000) { ms = Math.min(ms, 2600); const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); }
function showBanner(a, b) { const el = $('banner'); el.innerHTML = '<b>' + a + '</b><span>' + b + '</span>'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
const iconUrl = {};
function icUrl(k) { if (iconUrl[k]) return iconUrl[k]; const ic = ICONS[k], [c, x] = mk(ic.width * 3, ic.height * 3); x.imageSmoothingEnabled = false; x.drawImage(ic, 0, 0, c.width, c.height); return iconUrl[k] = c.toDataURL(); }
function lollyHead() { const [c, x] = mk(26, 26); x.imageSmoothingEnabled = false; x.drawImage(LOLLY0[0].a, 3, 1, 22, 20, 2, 3, 22, 20); return c.toDataURL(); }
function updateHud() {
  const bar = $('bossbar'); if (LV.boss && LV.boss.hp > 0) { bar.style.display = 'block'; $('bossfill').style.width = (LV.boss.hp / LV.boss.max * 100) + '%'; $('bossname').textContent = LV.boss.type === 1 ? (LV.boss.ice ? 'ملك الجليد' : 'ملك الطين') : 'ملك الخفافيش'; } else bar.style.display = 'none';
  $('bLT').style.display = LV.water ? 'none' : '';
  const o2 = $('o2'); if (LV.water && !LV.mask) { const pc = Math.round(LV.o2 / o2Max() * 100); if (o2.style.display !== 'flex') o2.style.display = 'flex'; if (o2.dataset.pc != pc) { o2.dataset.pc = pc; $('o2f').style.width = pc + '%'; o2.classList.toggle('low', pc < 25); } } else if (o2.style.display !== 'none') o2.style.display = 'none';
  const sc = Math.floor(LV.stats.time / 60); if (sc !== lastSec) { lastSec = sc; $('timerN').textContent = '⏱ ' + fmtT(sc); }
  if (!hudDirty) return; hudDirty = false;
  const mx = maxHp(); let h = ''; for (let i = 0; i < mx; i++) h += '<i class="hp' + (i < P.hp ? ' f' : '') + '"></i>'; $('hearts').innerHTML = h;
  $('coinsN').textContent = SAVE.wallet; $('livesN').innerHTML = '<img src="' + icUrl('life') + '">×' + SAVE.lives; $('gemsN').textContent = LV.stats.gems + '/3';
  const bw = $('berries'); if (LV.def.berries && LV.def.berries.length) { bw.style.display = 'flex'; bw.textContent = '🍇 ' + LV.berryCount + '/5'; } else bw.style.display = 'none';
  const kk = Object.keys(LV.keysHave).length; $('keysN').style.display = kk ? 'flex' : 'none'; $('keysN').textContent = '🗝️ ' + kk;
  const w = $('wpn'), ws = weaponsList(); if (ws.length) { w.style.display = 'flex'; const k = P.wsel; w.innerHTML = '<img src="' + icUrl(k) + '">' + (k === 'bomb' ? '<b>×' + SAVE.bombs + '</b>' : ''); } else w.style.display = 'none';
  const lb = $('lolly'); lb.style.display = SAVE.lolly ? 'block' : 'none'; if (SAVE.lolly && !lb.dataset.img) { lb.dataset.img = 1; lb.style.backgroundImage = 'url(' + lollyHead() + ')'; }
  const sb = $('bST'); sb.style.display = SAVE.star > 0 ? 'flex' : 'none'; $('stN').textContent = '×' + SAVE.star;
  const sw = $('suits'); sw.innerHTML = ['cloak', 'frog', 'helmet', 'fur', 'boots'].filter(k => SAVE.suit[k]).map(k => '<img src="' + icUrl(k) + '">').join('');
}
$('lolly').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); initAudio(); openShop(); });
/* حوار */
let dlg = null;
function say(lines, who, cb) { dlg = { lines, i: 0, cb }; if (who === 'لافتة') { const d0 = dlg; setTimeout(() => { if (dlg === d0 && state === 'dialog') { dlg.i = 99; nextLine(); } }, 2600); } $('dwho').textContent = who || ''; setState('dialog'); $('dialog').style.display = 'block'; showLine(); sfx(500, .05, 'square', .02); }
function showLine() { let ln = dlg.lines[dlg.i]; if (Array.isArray(ln)) { $('dwho').textContent = ln[0]; ln = ln[1]; } $('dtext').innerHTML = ln; $('dnext').textContent = dlg.i < dlg.lines.length - 1 ? '▼ اضغط للمتابعة' : '✓ اضغط للإغلاق'; }
function nextLine() { if (!dlg) return; dlg.i++; sfx(560, .04, 'square', .02); if (dlg.i >= dlg.lines.length) { $('dialog').style.display = 'none'; const cb = dlg.cb; dlg = null; setState('play'); if (cb) cb(); } else showLine(); }
$('dialog').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); nextLine(); });
/* قوائم */
function stars(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
function showMenu(html) { const m = $('menu'); m.innerHTML = html; m.style.display = 'flex'; }
function hideMenu() { $('menu').style.display = 'none'; }
function titleMenu() {
  setState('title'); const started = SAVE.unlocked > 1 || SAVE.stars.some(x => x > 0), cur = Math.min(SAVE.unlocked, LEVELS.length) - 1;
  showMenu('<h1>روا</h1><h2>والملك الطيني</h2><div class="row col">' + '<button id="go">' + (started ? '▶ متابعة — ' + LEVELS[cur].name : '▶ ابدأ المغامرة') + '</button>' + (started ? '<button id="nw" class="sec">↺ لعبة جديدة</button>' : '') + '</div><div class="row"><button id="mode" class="sec">' + (SAVE.comfy ? '🌿 وضع مريح' : '🔥 وضع التحدّي') + '</button><button id="wardr" class="sec">🎒 خزانتي</button><button id="rec" class="sec">🏆 سجلّي</button><button id="uis" class="sec">⚙ الأزرار</button></div><p class="hint">اسحب على الشاشة للمشي · زر ⇅ لتبديل المسار · ✋ تفاعل · 🎯 هجوم</p>');
  $('go').onclick = () => { initAudio(); hideMenu(); startLevel(cur); };
  if (started) $('nw').onclick = () => { SAVE.stars = [0, 0, 0, 0, 0, 0]; SAVE.bestTime = []; SAVE.medal = []; resetRun(); initAudio(); hideMenu(); startLevel(0); };
  $('mode').onclick = () => { SAVE.comfy = !SAVE.comfy; SAVE.lives = Math.min(SAVE.lives, maxLives()); if (SAVE.lives < startLives()) SAVE.lives = startLives(); save(); titleMenu(); };
  $('rec').onclick = () => recordsScreen(titleMenu); $('wardr').onclick = wardrobe; $('uis').onclick = () => openSettings(titleMenu);
}
function wardrobe() {
  const nm = { cloak: 'عباءة الريش', frog: 'حذاء الضفدع', helmet: 'خوذة المنجم', fur: 'معطف الفرو', sling: 'المقلاع', bomb: 'القنابل', boom: 'الزمرانغ' };
  const own = k => (SAVE.suit[k] !== undefined ? SAVE.suit[k] : SAVE.wp[k]);
  const ik = { cloak: 'cloak', frog: 'frog', helmet: 'helmet', fur: 'fur', sling: 'sling', bomb: 'bomb', boom: 'boom' };
  showMenu('<h2>خزانتي</h2><div class="cards sm">' + Object.keys(nm).map(k => '<div class="card' + (own(k) ? '' : ' lock') + '"><img src="' + icUrl(ik[k]) + '"><b>' + nm[k] + '</b><small>' + (own(k) ? 'مكتسب' : 'لم يُكتشف بعد') + '</small></div>').join('') + '</div><div class="row"><button id="back">رجوع</button></div>');
  $('back').onclick = titleMenu;
}
/* المتجر */
function renderShop() {
  const rows = SHOP.map(it => { const ok = it.can(), aff = SAVE.wallet >= it.price; return '<button class="item' + (ok && aff ? '' : ' off') + '" data-id="' + it.id + '"><img src="' + icUrl(it.icon) + '"><b>' + it.name + '</b><small>' + (it.note ? it.note() : '') + '</small><span>' + (ok ? '🪙 ' + it.price : '—') + '</span></button>'; }).join('');
  showMenu('<div class="shophead"><img src="' + lollyHead() + '"><div><h2>متجر لولي</h2><small>رصيدك: 🪙 ' + SAVE.wallet + '</small></div></div><div class="items">' + rows + '</div><div class="row"><button id="cl">✓ تابع المغامرة</button></div>');
  $('menu').querySelectorAll('.item').forEach(b => b.onclick = () => { if (buyItem(b.dataset.id)) { toast('شكرًا لك!', 900); } renderShop(); });
  $('cl').onclick = closeShop;
}
/* إعدادات الأزرار */
const UI = { size: 'm', side: 'r' };
try { Object.assign(UI, JSON.parse(localStorage.getItem('rua_ui'))); } catch (e) {}
function applyUI() { document.documentElement.style.setProperty('--bs', { s: .8, m: 1, l: 1.3 }[UI.size]); document.documentElement.classList.toggle('lefty', UI.side === 'l'); try { localStorage.setItem('rua_ui', JSON.stringify(UI)); } catch (e) {} }
applyUI();
function openSettings(back) {
  hideMenu(); const el = $('set'); el.style.display = 'block';
  const draw = () => { el.innerHTML = '<div><b>حجم الأزرار</b></div><div class="opt">' + [['s', 'صغير ٨٠٪'], ['m', 'وسط ١٠٠٪'], ['l', 'كبير ١٣٠٪']].map(([k, n]) => '<button data-sz="' + k + '" class="' + (UI.size === k ? 'sel' : '') + '">' + n + '</button>').join('') + '</div><div><b>مكان الأزرار</b></div><div class="opt">' + [['r', 'يمين (الأزرار)'], ['l', 'يسار (الأزرار)']].map(([k, n]) => '<button data-sd="' + k + '" class="' + (UI.side === k ? 'sel' : '') + '">' + n + '</button>').join('') + '</div><div><b>أزرار اللمس</b></div><div class="opt"><button id="stch" class="' + (touchOn ? 'sel' : '') + '">' + (touchOn ? 'ظاهرة' : 'مخفية') + '</button></div><div class="opt"><button id="sdone">✓ تم</button></div>';
    el.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => { UI.size = b.dataset.sz; applyUI(); draw(); });
    el.querySelectorAll('[data-sd]').forEach(b => b.onclick = () => { UI.side = b.dataset.sd; applyUI(); draw(); });
    $('stch').onclick = () => { toggleTouch(); draw(); };
    $('sdone').onclick = () => { el.style.display = 'none'; back(); };
  }; draw();
}
function pauseGame() {
  if (state !== 'play' && state !== 'pause') return; setState('pause'); releaseAll();
  showMenu('<h2>⚙ الإعدادات</h2><div class="row col"><button id="rs">▶ متابعة</button><button id="st" class="sec">🎛 إعدادات التحكم</button><button id="rt" class="sec">↻ إعادة المرحلة</button><button id="rc" class="sec">🏆 سجلّي</button><button id="mn" class="sec">🚪 خروج للقائمة</button></div>');
  $('st').onclick = () => openSettings(() => pauseGame()); $('rs').onclick = resumeGame; $('rc').onclick = () => recordsScreen(() => pauseGame());
  $('rt').onclick = () => { hideMenu(); startLevel(LV.i); }; $('mn').onclick = () => { startLevel(0); titleMenu(); };
}
function pauseGame2() { pauseGame(); }
function resumeGame() { if (state !== 'pause') return; hideMenu(); setState('play'); }
const fmtT = sc => Math.floor(sc / 60) + ':' + String(sc % 60).padStart(2, '0');
let lastSec = -1;
function recordsScreen(back) {
  const row = (d, i) => '<tr><td>' + (i + 1) + '. ' + d.name + '</td><td>' + (SAVE.stars[i] ? '⭐'.repeat(SAVE.stars[i]) : '—') + '</td><td>' + (SAVE.bestTime[i] ? fmtT(SAVE.bestTime[i]) : '—') + '</td><td>' + ['—', '🥉', '🥈', '🥇'][SAVE.medal[i] || 0] + '</td><td>' + (SAVE.gemLv[i] ? '💖' : '—') + '</td><td>' + (SAVE.secret[i] ? '🗝️' : '—') + '</td></tr>';
  showMenu('<h2>🏆 سجلّي</h2><table class="rec"><tr><th>المرحلة</th><th>النجوم</th><th>أفضل وقت</th><th>الوسام</th><th>قلب</th><th>سر</th></tr>' + LEVELS.map(row).join('') + '</table><p class="hint">💖 ثلاث ألماسات · 🗝️ الغرفة السرية · الوسام حسب السرعة</p><div class="row"><button id="rb">رجوع</button></div>');
  $('rb').onclick = back;
}
function showDone() {
  const s = LV.stats, st = s.stars, i = LV.i, last = i + 1 >= LEVELS.length; doneAdv = false;
  const tm = Math.floor(s.time / 3600) + ':' + String(Math.floor(s.time / 60) % 60).padStart(2, '0');
  const el = $('done'); el.style.display = 'flex';
  el.innerHTML = '<h2>' + (last ? '🎉 أنهيت المغامرة!' : 'أحسنت! ' + LEVELS[i].name) + '</h2><div class="stars">' + stars(st) + '</div><div class="stat">🪙 ' + s.coins + '/' + s.placed + ' &nbsp; 💎 ' + s.gems + '/3 &nbsp; ⏱ ' + fmtT(s.secs) + '</div><div class="stat">' + ['', '🥉 برونزية', '🥈 فضية', '🥇 ذهبية'][s.medal] + ' &nbsp; (الوقت المثالي ' + fmtT(s.par) + ')' + (s.newBest ? ' &nbsp; ✨ رقم قياسي!' : '') + '</div>' + (s.heartUp ? '<div class="stat">💖 جمعت الألماسات الثلاث: قلب إضافي دائم!</div>' : '') + (s.secretFound ? '<div class="stat">🗝️ وجدت الغرفة السرية!</div>' : '') + (last ? '<div class="row col"><button id="ag">↺ العب من جديد</button><button id="mn" class="sec">☰ القائمة</button></div>' : '<p class="hint">التالي: ' + LEVELS[i + 1].name + ' … (المس الشاشة للمتابعة)</p>');
  if (last) { $('ag').onclick = () => { el.style.display = 'none'; resetRun(); startLevel(0); }; $('mn').onclick = () => { el.style.display = 'none'; startLevel(0); titleMenu(); }; }
  else el.onpointerdown = () => { if (doneT > 40) doneAdv = true; };
}
let doneAdv = false;
function advanceLevel() { $('done').style.display = 'none'; const n = LV.i + 1; startLevel(n); }
/* ====================== الحلقة ====================== */
let acc = 0, last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); acc += Math.min(100, now - last); last = now;
  let n = 0; while (acc >= 1000 / 60 && n < 5) { acc -= 1000 / 60; n++; if (state === 'title') { t++; cam = (cam + .6) % Math.max(1, LV.width - W); pq = {}; for (const k in Q) delete Q[k]; } else update(); }
  if (LV) draw();
}
/* ====================== الإقلاع ====================== */
fit(); addEventListener('resize', fit);
(function boot() {
  const q = new URLSearchParams(location.search);
  startLevel(q.has('lv') ? +q.get('lv') : 0);
  if (q.has('lv')) {
    hideMenu(); LV.bannerT = 0; $('banner').classList.remove('on'); fade = 0;
    if (q.get('x')) { resetPlayer(+q.get('x'), GROUND); cam = clamp(+q.get('x') - 400, 0, LV.width - W); LV.comp.x = P.x; }
    if (q.get('lane')) { P.lane = P.lv = +q.get('lane'); }
    (q.get('sw') || '').split(',').forEach(k => { if (k in SAVE.suit) SAVE.suit[k] = true; }); (q.get('wp') || '').split(',').forEach(k => { if (k in SAVE.wp) SAVE.wp[k] = true; });
    if (SAVE.wp.bomb) SAVE.bombs = 9; P.wsel = weaponsList()[0] || null; if (q.get('acc')) LV.accepted = true; if (q.get('berries')) { LV.berryCount = +q.get('berries'); LV.berries.forEach(b => b.got = true); LV.accepted = true; }
    P.hp = maxHp(); hudDirty = true;
  } else { titleMenu(); }
  requestAnimationFrame(frame); musicLoop();
})();
