"use strict";
/* ====================== المحرك: الحالة، الفيزياء، الألغاز، الأسلحة، ذكاء الوحوش ====================== */
const SAVE = { unlocked: 1, ver: 2, stars: [0, 0, 0, 0, 0, 0], gemLv: [], secret: [], bestTime: [], medal: [], suit: { cloak: false, frog: false, helmet: false, fur: false, boots: false }, wp: { sling: false, bomb: false, boom: false }, bombs: 0, comfy: true, lives: 5, wallet: 0, earned: 0, best: {}, lolly: false, star: 0, magnet: false };
const maxLives = () => SAVE.comfy ? 7 : 5, startLives = () => SAVE.comfy ? 5 : 3;
function save() { try { localStorage.setItem('rua_save_v3', JSON.stringify(SAVE)); } catch (e) {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem('rua_save_v3')); if (s) { if (!s.ver) { s.ver = 2; for (const k of ['stars', 'gemLv', 'secret', 'bestTime', 'medal']) if (Array.isArray(s[k]) && s[k].length > 3) s[k].splice(3, 0, k === 'stars' ? 0 : undefined); if (s.unlocked >= 4) s.unlocked++; } Object.assign(SAVE, s); } } catch (e) {} }
loadSave(); SAVE.lives = clamp(SAVE.lives | 0 || startLives(), 1, maxLives()); if (SAVE.suit.boots === undefined) SAVE.suit.boots = false; while (SAVE.stars.length < 6) SAVE.stars.push(0);
function resetRun() { SAVE.unlocked = 1; SAVE.suit = { cloak: false, frog: false, helmet: false, fur: false, boots: false }; SAVE.wp = { sling: false, bomb: false, boom: false }; SAVE.bombs = 0; SAVE.wallet = 0; SAVE.earned = 0; SAVE.best = {}; SAVE.lolly = false; SAVE.star = 0; SAVE.magnet = false; SAVE.gemLv = []; SAVE.secret = []; SAVE.lives = startLives(); save(); }

let LV = null, state = 'title', t = 0, cam = 0, camPx = 0, shake = 0, hitstop = 0, fade = 0, flash = 0, dyingT = 0, doneT = 0;
const P = {};
const spd = () => SAVE.comfy ? .85 : 1;
const gemHearts = () => Math.min(4, (SAVE.gemLv || []).filter(Boolean).length);
const maxHp = () => (SAVE.comfy ? 5 : 3) + gemHearts();
const o2Max = () => SAVE.comfy ? 2700 : 1900;
const iceOn = () => LV.def.ice && !SAVE.suit.fur;
function setState(s) { state = s; gameState = s; }

/* ====================== بدء المرحلة ====================== */
function startLevel(i) {
  const d = LEVELS[i]; rebuildTintFor(d.theme); const th = theme(d.theme);
  const segs = []; { let a = -200; for (const [l, r] of d.gaps) { segs.push([a, l]); a = r; } segs.push([a, d.width + 200]); }
  LV = {
    i, def: d, th, gaps: d.gaps, segs, width: d.width,
    plats: d.plats.map(p => ({ ...p })), movers: (d.movers || []).filter(m => m.spd).map(m => ({ ...m, x0: m.x, dx: 0 })), bridges: (d.bridges || []).map(b => ({ ...b, open: false, anim: 0 })),
    coins: d.coins.map(c => ({ ...c, got: false })), gems: d.gems.map(c => ({ ...c, got: false })), berries: (d.berries || []).map(c => ({ ...c, got: false })),
    enemies: [], projs: [], pick: [], parts: [], pops: [],
    levers: (d.levers || []).map(l => ({ ...l, on: false })), switches: (d.switches || []).map(l => ({ ...l, on: false })),
    doors: (d.doors || []).map(x => ({ ...x, anim: 0, open: false, locked: !!x.key })), plates: (d.plates || []).map(p => ({ ...p, on: false, down: 0 })),
    crates: (d.crates || []).map(c => ({ ...c, x0: c.x, y: GROUND, vx: 0, vy: 0, lost: 0 })), keys: (d.keys || []).map(k => ({ ...k, got: false })),
    chests: (d.chests || []).map(c => ({ ...c, open: false })), signs: (d.signs || []).map(s => ({ ...s, seen: false })), breakables: (d.breakables || []).map(b => ({ ...b, dead: false })),
    bouncers: (d.bouncers || []).map(b => ({ ...b, sq: 0 })), spikes: d.spikes || [],
    tsp: (d.tspikes || []).map(x => ({ ...x, st: 0 })), fires: (d.fires || []).map(x => ({ ...x, st: 0 })), saws: (d.saws || []).map(x => ({ ...x, x: x.x0, dir: 1, rot: 0 })),
    crumble: (d.crumble || []).map(x => ({ ...x, st: 0, t: 0 })), rz: (d.rocks || []).map(x => ({ ...x, t: 0 })), rocks: [], princess: d.finale ? { x: d.arenaX + 750, caged: true, done: false } : null, cps: d.cps.map((x, k) => ({ x, on: k === 0 })),
    stats: { coins: 0, gems: 0, deaths: 0, time: 0, placed: d.coins.length }, keysHave: {}, accepted: false, berryCount: 0, gateAnim: 0, gateOpen: false,
    cnt: {}, bossOn: false, boss: null, bossDead: false, portal: d.goal ? { x: d.goal.x, l: 0 } : null, idle: 0, maxX: 0, hint: null, decor: [], lights: [], comp: { x: 100, y: 330, hx: 0 }, popT: 0, comboT: 0, comboN: 0, bannerT: 200, introT: 0
  };
  if (d.secret) { const rx0 = d.width + 500, rx1 = d.width + 1300; LV.sec = { x: d.secret.x, l: d.water ? 0 : 1, rx0, rx1, ex: rx1 - 110 }; segs.push([rx0 - 140, rx1 + 140]);
    for (let k = 0; k < 22; k++) LV.coins.push({ x: rx0 + 150 + k * 30, y: GROUND - 46 - Math.round(Math.sin(k / 21 * Math.PI) * 90), l: 0, got: false });
    LV.chests.push({ x: rx0 + 440, l: 0, give: 'secret', open: !!SAVE.secret[i], sec: true }); }
  LV.inSecret = false;
  LV.water = !!d.water; LV.o2 = o2Max(); LV.mask = false; LV.bubs = []; LV.vents = (d.vents || []).map(v => ({ ...v, t: Math.floor(Math.random() * 150) })); LV.cur = d.currents || [];
  if (d.gate) LV.doors.push({ id: 'gate', x: d.gate.x, h: 300, anim: 0, open: false, locked: false, gate: true });
  d.enemies.forEach(([tp, x, l, a, b, y]) => LV.enemies.push(makeEnemy(tp, x, l, a, b, y)));
  buildDecor();
  resetPlayer(100, GROUND); P.hp = maxHp(); P.wsel = SAVE.wp.sling ? 'sling' : (SAVE.wp.bomb ? 'bomb' : (SAVE.wp.boom ? 'boom' : null));
  cam = 0; oyS = null; musicCfg = { song: d.theme }; mstep = 0; fade = 1; setState('play'); hudDirty = true;
  showBanner(d.name, 'المرحلة ' + (i + 1) + ' · ' + d.sub);
}
function resetPlayer(x, y) {
  Object.assign(P, { star: 0, frozen: 0, idle: 0, px: x, x, y, vx: 0, vy: 0, lane: 0, lv: 0, f: 1, on: true, inv: 0, hold: null, glide: false, run: 0, coy: 0, jb: 0, jh: 0, dj: false, air: 0, combo: 0, wcd: 0, hurtT: 0, aimT: 0, ride: null, ground: true });
}
function buildDecor() {
  const th = LV.th, D = LV.def, list = th.dec; let wx = 90, i = 0, tot = list.reduce((a, e) => a + e[3], 0);
  const avoid = [...D.gaps.map(a => [a[0] - 40, a[1] + 40])];
  [].concat(D.doors || [], D.chests || [], D.signs || [], D.levers || [], D.plates || [], D.breakables || [], D.keys || [], D.bouncers || [], D.spikes || [], D.tspikes || [], D.fires || [], D.crates || []).forEach(o => avoid.push([o.x - 40, o.x + (o.w || 0) + 40]));
  if (D.npc) avoid.push([D.npc.x - 50, D.npc.x + 50]); if (D.gate) avoid.push([D.gate.x - 70, D.gate.x + 70]); if (D.goal) avoid.push([D.goal.x - 60, D.goal.x + 60]);
  while (wx < D.width - 40) {
    i++; wx += 38 + hash(i * 2.1) * 80;
    if (avoid.some(a => wx > a[0] && wx < a[1])) continue;
    let r = hash(i * 3.7) * tot, pick = list[0]; for (const e of list) { if ((r -= e[3]) <= 0) { pick = e; break; } }
    const lane = pick[2] === 1 ? 1 : (hash(i * 1.9) > .5 ? 1 : 0);
    const d = { x: wx, l: lane, s: pick[0], z: pick[1] }; LV.decor.push(d);
    if (pick[0].glow) LV.lights.push({ x: wx, y: GROUND - ((pick[0].lh || pick[0].h) > 20 ? 18 : 10) * 2 - (pick[0].glowY ? 0 : 0), l: lane, r: pick[0].flame ? 52 : 34, col: pick[0].glow, flame: !!pick[0].flame });
  }
  LV.decor.sort((a, b) => a.z - b.z);
}

/* ====================== الوحوش ====================== */
function makeEnemy(tp, x, lane, a, b, y0) {
  const e = { t: tp, x, y: GROUND, vx: 0, vy: 0, lane, lv: lane, f: -1, hp: 1, st: 'patrol', stT: 0, ph: Math.random() * 6, a, b, flash: 0, cool: 40 + Math.random() * 80, hopT: 0, dead: false, armored: false, held: false, thrown: false, inv: 0 };
  if (tp === 'beetle') { e.vx = (Math.random() < .5 ? -1 : 1) * .9; }
  if (tp === 'spike') { e.hp = 2; e.armored = true; e.vx = .9; }
  if (tp === 'frog') { e.st = 'idle'; e.stT = 50 + Math.random() * 60; }
  if (tp === 'bat') { e.y = 165; e.hy = 165; e.st = 'hang'; }
  if (tp === 'snow') { e.hp = 2; }
  if (tp === 'wisp') { e.hp = 2; e.y = GROUND - 110; e.hy = e.y; e.st = 'float'; e.fade = 0; }
  if (tp === 'jelly') { e.hp = 2; e.armored = true; e.y = y0 || 300; e.hy = e.y; e.rx = 22; e.ry = 26; e.st = 'float'; }
  if (tp === 'puffer') { e.hp = 1; e.y = y0 || 380; e.hy = e.y; e.rx = 24; e.ry = 18; e.vx = .7; e.st = 'patrol'; e.cool = 60; }
  if (tp === 'piranha') { e.hp = 1; e.y = y0 || 330; e.hy = e.y; e.rx = 26; e.ry = 14; e.vx = 1; e.st = 'patrol'; e.cool = 30; }
  if (tp === 'urchin') { e.hp = 2; e.armored = true; e.vx = .45; e.rx = 22; e.ry = 24; e.st = 'patrol'; }
  return e;
}
const grabbable = e => !e.dead && ((e.t === 'beetle' && e.st !== 'charge') || (e.t === 'spike' && e.st === 'tired') || (e.t === 'frog' && e.st === 'idle'));
const groundAhead = (e, dir) => !isVoid(e.x + dir * 26);
function isVoid(x) { for (const g2 of LV.gaps) if (x > g2[0] && x < g2[1]) { for (const b of LV.bridges) if (b.anim > .9 && x > b.x && x < b.x + b.w) return false; return true; } return false; }

function hitEnemy(e, dmg, src) {
  if (e.dead || e.inv > 0) return false;
  if (e.t === 'wisp' && e.fade > 0) return false;
  if (e.armored && src === 'stomp') return false;
  e.hp -= dmg; e.flash = 10; e.inv = 6; sfx(260, .1, 'square', .04, -100); puff(e.x, e.y - 20, e.lane, '#fff', 5, 2);
  if (e.hp <= 0) killEnemy(e, src); else e.vx += (e.x < P.x ? -1.5 : 1.5);
  return true;
}
function killEnemy(e, src) {
  e.dead = true; hitstop = 3; puff(e.x, e.y - 16, e.lane, e.t === 'wisp' ? '#7affe8' : '#c18af0', 14, 3.4); sfx(300, .18, 'square', .05, -200);
  if (P.hold === e) P.hold = null;
  if (!P.on && src !== 'proj') { P.combo++; if (P.combo >= 2) { popup(e.x, e.y - 50, '×' + P.combo, '#ffe27a'); jingle([523, 659, 784].slice(0, Math.min(3, P.combo)), .06); } }
  else if (src === 'proj' || src === 'bomb' || src === 'boom') { LV.comboN = 0; }
  const n = 1 + (e.t === 'snow' || e.t === 'wisp' ? 1 : 0) + Math.max(0, P.combo - 1);
  for (let i = 0; i < n; i++) LV.pick.push({ t: 'coin', x: e.x + (Math.random() - .5) * 10, y: e.y - 24, vx: (Math.random() - .5) * 4, vy: -5 - Math.random() * 3, l: e.lane, life: 700 });
  if (Math.random() < (SAVE.comfy ? .22 : .12) && P.hp < maxHp()) LV.pick.push({ t: 'heart', x: e.x, y: e.y - 24, vx: 0, vy: -6, l: e.lane, life: 700 });
  if (SAVE.wp.bomb && Math.random() < .1) LV.pick.push({ t: 'bomb', x: e.x, y: e.y - 24, vx: 1, vy: -6, l: e.lane, life: 700 });
}
function popup(x, y, txt, col) { LV.pops.push({ x, y, txt, col: col || '#fff', life: 50 }); }
function puff(x, y, lane, col, n = 10, sp = 3) { for (let i = 0; i < n; i++) LV.parts.push({ x, y, vx: (Math.random() - .5) * sp * 2, vy: -Math.random() * sp - 1, lane, c: col, life: 26 + Math.random() * 20, r: Math.random() < .5 ? 1 : 2, g: .15 }); }

const pcy = () => P.y - 28;
function overlapP(e, rx, ry, cyOff) { return e.lane === P.lane && Math.abs(e.x - P.x) < rx && Math.abs((e.y - (cyOff === undefined ? 16 : cyOff)) - pcy()) < ry; }
function stompable(e) { if (e.cy0 === 0) return P.vy > 0 && P.y < e.y + 4; return P.vy > 0 && P.y < e.y - 12 && P.y > e.y - 60; }

function updateEnemy(e) {
  if (e.dead || e.held) return;
  e.ph += .12; if (e.flash > 0) e.flash--; if (e.inv > 0) e.inv--;
  e.lv += (e.lane - e.lv) * .15; if (Math.abs(e.lane - e.lv) < .02) e.lv = e.lane;
  if (e.thrown) {
    e.x += e.vx; e.y += e.vy; e.vy += .22; e.ph += .3; e.stT--;
    for (const o of LV.enemies) if (o !== e && !o.dead && !o.held && !o.thrown && o.lane === e.lane && Math.abs(o.x - e.x) < 40 && Math.abs(o.y - e.y) < 54) { hitEnemy(o, 2, 'throw'); killEnemy(e, 'throw'); return; }
    if (LV.boss && LV.boss.hp > 0 && LV.boss.lane === e.lane && Math.abs(LV.boss.x - e.x) < 70 && e.y > LV.boss.y - 120 && e.y < LV.boss.y + 20) { bossHit(LV.boss, 'throw'); killEnemy(e, 'throw'); return; }
    if (e.stT <= 0 || e.y >= GROUND + 10) killEnemy(e, 'throw');
    return;
  }
  const dx = P.x - e.x, adx = Math.abs(dx), same = e.lane === P.lane, S = spd();
  const faceP = () => { e.f = dx >= 0 ? 1 : -1; };
  const hurtOnTouch = () => { if (e.cy0 === 0 ? (e.lane === P.lane && Math.abs(e.x - P.x) < e.rx && P.y > e.y - e.ry && P.y - 46 < e.y + e.ry * .8) : overlapP(e, e.rx || 30, e.ry || 34, e.t === 'bat' ? 18 : 16)) { if (P.star > 0) { hitEnemy(e, 2, 'star'); } else if (stompable(e) && !e.armored) { stompKill(e); } else if (stompable(e) && e.armored) { hurtPlayer(1, Math.sign(P.x - e.x)); P.vy = -9; } else hurtPlayer(1, Math.sign(P.x - e.x)); } };
  switch (e.t) {
    case 'beetle': case 'spike': {
      e.cool--;
      if (e.st === 'patrol') {
        e.x += e.vx * S; e.f = e.vx >= 0 ? 1 : -1;
        if ((e.a && (e.x < e.a || e.x > e.b)) || !groundAhead(e, Math.sign(e.vx))) e.vx *= -1;
        if (adx < 260 && same && e.cool <= 0) { e.st = 'alert'; e.stT = 28; faceP(); sfx(520, .08, 'square', .04, 200); }
        else if (adx < 200 && !same && e.cool <= 0 && e.hopT <= 0) { e.st = 'hop'; e.stT = 26; e.hopTo = P.lane; faceP(); }
      } else if (e.st === 'alert') { e.stT--; faceP(); if (e.stT <= 0) { e.st = 'charge'; e.stT = 80; e.vx = (dx >= 0 ? 1 : -1) * 2.7 * S; sfx(180, .25, 'sawtooth', .04, 80); } }
      else if (e.st === 'charge') {
        e.x += e.vx; e.stT--; e.f = e.vx >= 0 ? 1 : -1; if (e.stT % 6 === 0) puff(e.x - e.f * 14, e.y - 2, e.lane, '#d8c8a8', 1, 1);
        if (e.stT <= 0 || !groundAhead(e, Math.sign(e.vx)) || solidHit(e)) { e.st = 'tired'; e.stT = 100; e.vx = 0; shake = Math.max(shake, 3); puff(e.x, e.y - 20, e.lane, '#fff', 6, 2); if (e.armored) e.armored = false; }
      } else if (e.st === 'tired') { e.stT--; if (e.stT <= 0) { e.st = 'patrol'; e.vx = (Math.random() < .5 ? -1 : 1) * .9; e.cool = 90; if (e.t === 'spike') e.armored = true; } }
      else if (e.st === 'hop') { e.stT--; e.y = GROUND - Math.sin((1 - e.stT / 26) * Math.PI) * 26; if (e.stT === 13) e.lane = e.hopTo; if (e.stT <= 0) { e.y = GROUND; e.st = 'alert'; e.stT = 18; e.hopT = 120; e.cool = 0; } }
      if (e.hopT > 0) e.hopT--;
      if (e.st !== 'tired') hurtOnTouch(); else if (overlapP(e, 30, 34) && stompable(e)) stompKill(e);
      break;
    }
    case 'frog': {
      if (e.st === 'idle') {
        e.stT--; if (adx < 420) faceP();
        if (e.stT <= 0 && adx < 340) {
          let dir = dx >= 0 ? 1 : -1; if (isVoid(e.x + dir * 80)) dir = -dir; if (isVoid(e.x + dir * 80)) { e.stT = 40; break; }
          if (!same && adx < 240) e.lane = P.lane;
          e.st = 'air'; e.vx = dir * 2.5; e.vy = -10.5; e.f = dir; sfx(330, .12, 'square', .03, 200);
        } else if (e.stT <= 0) e.stT = 40;
      } else if (e.st === 'air') {
        e.x += e.vx * (S > .9 ? 1 : .9); e.y += e.vy; e.vy += .55;
        if (e.y >= GROUND && e.vy > 0) { e.y = GROUND; e.vx = 0; e.st = 'idle'; e.stT = 60 + Math.random() * 50; puff(e.x, e.y, e.lane, '#8ac88a', 3, 1.5); }
      }
      hurtOnTouch(); break;
    }
    case 'bat': {
      e.cool--;
      if (e.st === 'hang') { e.y = e.hy + Math.sin(t * .05 + e.ph) * 2; if (adx < 240 && e.cool <= 0) { e.st = 'tele'; e.stT = 24; faceP(); sfx(700, .08, 'square', .03, 300); } }
      else if (e.st === 'tele') { e.stT--; faceP(); if (e.stT <= 0) { e.st = 'swoop'; e.stT = 0; e.sx = e.x; e.sy = e.y; e.tx = P.x; e.ty = P.y - 4; e.lane = P.lane; } }
      else if (e.st === 'swoop') { e.stT++; const k = e.stT / 48, u = 1 - k; e.x = u * u * e.sx + 2 * u * k * ((e.sx + e.tx) / 2) + k * k * e.tx * 1; e.y = u * u * e.sy + 2 * u * k * (e.sy - 10) + k * k * e.ty + Math.sin(k * 3.14) * 28 * 0; if (k >= 1) { e.st = 'rise'; e.stT = 0; e.sx = e.x; e.sy = e.y; } }
      else if (e.st === 'rise') { e.stT++; const k = Math.min(1, e.stT / 60); e.x = lerp(e.sx, e.a ? e.a : e.sx, 0) + (e.homeX !== undefined ? (e.homeX - e.sx) * k : 0); e.y = lerp(e.sy, e.hy, k); if (k >= 1) { e.st = 'hang'; e.cool = 140; } }
      if (e.homeX === undefined) e.homeX = e.x;
      hurtOnTouch(); break;
    }
    case 'snow': {
      e.cool--; e.armedAnim = e.st === 'wind';
      if (e.st === 'patrol') {
        if (same && adx < 380) { faceP(); const want = adx < 120 ? -1 : (adx > 250 ? 1 : 0); const dir = want * (dx >= 0 ? 1 : -1); if (want) { const nx = e.x + dir * 1.0 * S; if (!isVoid(nx + dir * 20)) e.x = nx; } }
        else if (!same && adx < 260 && e.hopT <= 0) { e.st = 'hop'; e.stT = 26; e.hopTo = P.lane; }
        if (same && adx < 330 && e.cool <= 0) { e.st = 'wind'; e.stT = 22; faceP(); }
      } else if (e.st === 'wind') { e.stT--; faceP(); if (e.stT <= 0) { const sp = clamp(adx / 43, 2.2, 6); LV.projs.push({ type: 'snow', x: e.x + e.f * 10, y: e.y - 34, vx: e.f * sp, vy: -7.5, g: .35, lane: e.lane, enemy: true, t: 0 }); sfx(400, .1, 'triangle', .04, -100); e.st = 'patrol'; e.cool = 110 + Math.random() * 40; } }
      else if (e.st === 'hop') { e.stT--; e.y = GROUND - Math.sin((1 - e.stT / 26) * Math.PI) * 26; if (e.stT === 13) e.lane = e.hopTo; if (e.stT <= 0) { e.y = GROUND; e.st = 'patrol'; e.hopT = 200; } }
      if (e.hopT > 0) e.hopT--;
      hurtOnTouch(); break;
    }
    case 'jelly': {
      e.cy0 = 0; e.y = clamp(e.hy + Math.sin(t * .04 + e.ph) * 16, 215, GROUND - 24);
      if (adx < 380) { e.x += clamp(dx, -1, 1) * .55 * S; e.hy += clamp(pcy() - e.hy, -.35, .35); faceP(); } e.hy = clamp(e.hy, 225, GROUND - 40);
      hurtOnTouch(); break;
    }
    case 'puffer': {
      e.cy0 = 0; e.cool--; const dy = Math.abs(pcy() - e.y);
      if (e.st === 'patrol') { e.x += e.vx * S; e.f = e.vx >= 0 ? 1 : -1; e.y = e.hy + Math.sin(t * .05 + e.ph) * 6; if (e.a && (e.x < e.a || e.x > e.b)) e.vx *= -1; if (adx < 190 && dy < 120 && e.cool <= 0) { e.st = 'inflate'; e.stT = 34; faceP(); sfx(300, .25, 'sine', .04, 300); } }
      else if (e.st === 'inflate') { e.stT--; e.rx = 24 + (34 - e.stT) * .3; e.ry = 18 + (34 - e.stT) * .4; if (e.stT <= 0) { e.st = 'big'; e.stT = 170; e.armored = true; e.rx = 34; e.ry = 30; } }
      else if (e.st === 'big') { e.stT--; e.x += clamp(dx, -1, 1) * .9 * S; e.hy += clamp(pcy() - e.hy, -.5, .5); e.y = e.hy; e.f = dx >= 0 ? 1 : -1; if (e.stT <= 0) { e.st = 'patrol'; e.armored = false; e.rx = 24; e.ry = 18; e.cool = 140; e.hy = clamp(e.hy, 240, GROUND - 40); sfx(500, .2, 'sine', .03, -300); } }
      hurtOnTouch(); break;
    }
    case 'piranha': {
      e.cy0 = 0; e.cool--; const dy = pcy() - e.y;
      if (e.st === 'patrol') { e.x += e.vx * S; e.f = e.vx >= 0 ? 1 : -1; e.y = e.hy + Math.sin(t * .06 + e.ph) * 8; if (e.a && (e.x < e.a || e.x > e.b)) e.vx *= -1; if (adx < 330 && Math.abs(dy) < 110 && e.cool <= 0) { e.st = 'alert'; e.stT = 26; faceP(); sfx(520, .08, 'square', .04, 200); } }
      else if (e.st === 'alert') { e.stT--; faceP(); e.y += clamp(dy, -1, 1) * .8; if (e.stT <= 0) { e.st = 'dash'; e.stT = 56; e.vx = (dx >= 0 ? 1 : -1) * 4 * S; e.dyT = clamp(dy / 40, -1.6, 1.6); sfx(160, .3, 'sawtooth', .04, 80); } }
      else if (e.st === 'dash') { e.stT--; e.x += e.vx; e.y = clamp(e.y + e.dyT, 215, GROUND - 20); e.f = e.vx >= 0 ? 1 : -1; if (e.stT % 5 === 0) LV.parts.push({ x: e.x - e.f * 18, y: e.y, vx: 0, vy: -.3, lane: e.lane, c: 'rgba(220,245,255,.7)', life: 22, r: 2, g: -.01 }); if (e.stT <= 0 || (e.a && (e.x < e.a - 150 || e.x > e.b + 150))) { e.st = 'tired'; e.stT = 80; } }
      else if (e.st === 'tired') { e.stT--; e.x += e.f * .3; e.y += (e.hy - e.y) * .02; if (e.stT <= 0) { e.st = 'patrol'; e.vx = e.f >= 0 ? 1 : -1; e.cool = 100; e.hy = e.y; } }
      hurtOnTouch(); break;
    }
    case 'urchin': {
      e.x += e.vx * S; e.f = e.vx >= 0 ? 1 : -1; if (e.a && (e.x < e.a || e.x > e.b)) e.vx *= -1;
      if (overlapP(e, 24, 30, 16)) { if (P.star > 0) hitEnemy(e, 2, 'star'); else hurtPlayer(1, Math.sign(P.x - e.x)); } break;
    }
    case 'wisp': {
      e.cool--; e.y = e.hy + Math.sin(t * .05 + e.ph) * 12;
      if (e.st === 'float') {
        if (adx < 520) e.x += clamp(dx, -1, 1) * .8 * S; faceP();
        if (e.cool <= 0 && adx < 380) { const a = Math.atan2((pcy()) - (e.y - 12), dx); LV.projs.push({ type: 'spit', x: e.x, y: e.y - 12, vx: Math.cos(a) * 3.1, vy: Math.sin(a) * 3.1, g: 0, lane: e.lane, enemy: true, t: 0 }); e.cool = 150; sfx(800, .1, 'sine', .03, -300); }
        if (t % 260 === Math.floor(e.ph * 40) % 260 && !same) { e.st = 'fade'; e.stT = 40; e.hopTo = P.lane; }
      } else if (e.st === 'fade') { e.stT--; e.fade = 1; if (e.stT === 20) e.lane = e.hopTo; if (e.stT <= 0) { e.st = 'float'; e.fade = 0; } }
      if (e.fade === 0) hurtOnTouch(); break;
    }
  }
}
function stompKill(e) {
  if (hitEnemy(e, 1, 'stomp')) { P.vy = keys.J ? -12.5 : -8; P.on = false; P.dj = false; }
}
function solidHit(e) { for (const s of solidsList()) if (e.y > s.top + 2 && Math.abs(e.x + e.f * 18 - (s.x0 + s.x1) / 2) < (s.x1 - s.x0) / 2 + 6) return true; return false; }

/* ====================== المشاكل الصلبة والسطوح ====================== */
function solidsList() {
  const l = [];
  for (const d of LV.doors) { const h = d.h * (1 - d.anim); if (h > 6) l.push({ x0: d.x, x1: d.x + 18, top: GROUND - h, bot: GROUND }); }
  for (const b of LV.breakables) if (!b.dead) l.push({ x0: b.x, x1: b.x + 22, top: GROUND - b.h, bot: GROUND, br: b });
  return l;
}
function surfaceY(x, lane, prevY, newY, self) {
  let best = null; const test = y => { if (prevY <= y + .01 && newY >= y && (best === null || y < best)) best = y; };
  if (!isVoid(x)) test(GROUND);
  for (const p of LV.plats) if ((p.l === -1 || p.l === lane) && x > p.x - 8 && x < p.x + p.w + 8) test(p.y);
  for (const m of LV.movers) if ((m.l === -1 || m.l === lane) && x > m.x - 8 && x < m.x + m.w + 8) test(m.y);
  for (const c of LV.crates) if (c !== self && c.l === lane && Math.abs(x - c.x) < 22 && c.lost <= 0) test(c.y - 32);
  for (const c of LV.crumble) if (c.st < 2 && (c.l === -1 || c.l === lane) && x > c.x - 8 && x < c.x + c.w + 8) test(c.y);
  return best;
}
function moverUnder(x, lane, y) { for (const m of LV.movers) if ((m.l === -1 || m.l === lane) && x > m.x - 8 && x < m.x + m.w + 8 && Math.abs(m.y - y) < 2) return m; return null; }

/* ====================== اللاعب ====================== */
function hurtPlayer(dmg, dir) {
  if (P.inv > 0 || P.star > 0 || state !== 'play') return;
  P.hp -= dmg; P.inv = SAVE.comfy ? 140 : 100; P.vy = -8; P.vx = (dir || -P.f) * (SAVE.comfy ? 4 : 5.5); P.on = false; P.hurtT = 20; shake = 8; hitstop = 5; flash = .5;
  sfx(180, .25, 'sawtooth', .05, -120); if (P.hold) { P.hold.held = false; P.hold = null; }
  hudDirty = true; if (P.hp <= 0) die();
}
function die() { LV.stats.deaths++; SAVE.lives = Math.max(0, SAVE.lives - 1); hudDirty = true; save(); setState('dying'); dyingT = 36; }
function respawn() {
  if (SAVE.lives <= 0) { gameOver(); return; }
  const cp = [...LV.cps].reverse().find(c => c.on) || LV.cps[0];
  LV.inSecret = false; if (LV.water && !LV.mask) LV.o2 = o2Max(); resetPlayer(cp.x, GROUND); P.hp = maxHp(); P.inv = 120; fade = 1; setState('play'); hudDirty = true;
  if (LV.boss && LV.boss.hp > 0 && LV.boss.hp < LV.boss.max) { LV.boss.hp = Math.min(LV.boss.max, LV.boss.hp + 1); }
  for (const e of LV.enemies) if (e.held) e.held = false;
  toast('حاول مرة أخرى! أنت أقوى الآن.', 1600);
}
function fallRespawn() {
  sfx(150, .4, 'sawtooth', .05, -100); P.hp--; hudDirty = true; if (P.hold) { P.hold.held = false; P.hold = null; } LV.parts.push(); puff(P.x, GROUND, P.lane, LV.th.pit.water ? '#9ae8e8' : '#9a6bff', 10, 3);
  if (P.hp <= 0) { die(); return; }
  const cp = [...LV.cps].reverse().find(c => c.on) || LV.cps[0]; let nx = P.x - 120;
  while (nx > cp.x && (isVoid(nx) || isVoid(nx - 40) || isVoid(nx + 40))) nx -= 20;
  if (nx < cp.x) nx = cp.x; const lane = P.lane;
  resetPlayer(nx, GROUND); P.lane = lane; P.lv = lane; P.hp = Math.max(1, LV.stats ? P.hp : 1); P.hp = P.hp; P.inv = 100;
}
function updatePlayer() {
  const S = SAVE.suit, ice = iceOn();
  // الحركة (تناظرية من العصا أو لوحة المفاتيح)
  let mv = axisX !== null ? axisX : ((keys.R || pq.R) ? 1 : 0) - ((keys.L || pq.L) ? 1 : 0); if (P.frozen > 0) mv = 0;
  const sp = LV.water ? 3.5 : 4.5, acc = ice ? .07 : (LV.def.ice ? .2 : .3);
  const dir = Math.abs(mv) > .05 ? Math.sign(mv) : 0;
  if (P.hurtT > 0) P.hurtT--;
  if (P.hurtT <= 8) P.vx += (mv * sp - P.vx) * (P.on ? acc : (LV.water ? .09 : (ice ? .05 : .18)));
  if (dir && P.aimT <= 0) P.f = dir; if (dir) P.run += Math.abs(mv) * .32; else P.run *= .8;
  if (!dir && !ice && Math.abs(P.vx) < .2) P.vx = 0;
  if (P.aimT > 0) P.aimT--;
  // تبديل المسار
  if (!LV.water) { const toBack = press('U') || (press('LT') && P.lane === 0), toFront = press('D') || (press('LT') && P.lane === 1);
  if (toBack && P.lane === 0) switchLane(1); else if (toFront && P.lane === 1) switchLane(0); }
  P.lv += (P.lane - P.lv) * .25; if (Math.abs(P.lane - P.lv) < .02) P.lv = P.lane;
  if (P.inv > 0) P.inv--;
  if (LV.water) swimStep(); else {
  // القفز
  if (P.on) { P.coy = 8; P.dj = false; P.air = 0; P.combo = 0; } else { P.coy--; P.air++; }
  if (press('J')) P.jb = 8; if (P.jb > 0) P.jb--;
  if (P.jb > 0 && P.coy > 0) { P.vy = SAVE.suit.boots ? -16.2 : -13.5; P.on = false; P.coy = 0; P.jb = 0; P.jh = 5; P.ride = null; sfx(380, .14, 'square', .035, 260); puff(P.x, P.y, P.lane, '#e8e0d0', 3, 1.2); }
  else if (P.jb > 0 && !P.on && P.coy <= 0 && S.frog && !P.dj && P.air > 5) { P.vy = -11.5; P.dj = true; P.jb = 0; P.jh = 4; sfx(560, .16, 'square', .035, 380); for (let i = 0; i < 6; i++) LV.parts.push({ x: P.x + (Math.random() - .5) * 16, y: P.y - 6, vx: (Math.random() - .5) * 2, vy: 1 + Math.random(), lane: P.lane, c: '#9af09a', life: 22, r: 2, g: 0 }); }
  if (P.on && Math.abs(P.vx) > 3 && t % 7 === 0) puff(P.x - P.f * 10, P.y, P.lane, LV.def.ice ? '#ffffff' : '#d8d0c0', 1, 1);
  P.glide = false;
  if (!P.on && P.vy > 1 && keys.J && S.cloak) { P.vy = Math.min(P.vy, 1.2); P.glide = true; }
  else if (P.jh > 0) P.jh--; else if (!keys.J && P.vy < -4) P.vy += 1;
  P.vy = Math.min(P.vy + .62, 14);
  }
  // مركبة متحركة
  if (P.ride) { P.x += P.ride.dx; }
  // أفقي
  const px0 = P.x; P.x += P.vx;
  const minX = LV.inSecret ? LV.sec.rx0 - 60 : LV.bossOn ? LV.def.arenaX : 20, maxX0 = LV.inSecret ? LV.sec.rx1 + 60 : LV.width - 20; if (P.x < minX) { P.x = minX; P.vx = 0; } if (P.x > maxX0) { P.x = maxX0; P.vx = 0; }
  for (const s of solidsList()) { if (P.y > s.top + 2 && P.y - 46 < s.bot) { const hw = 13; if (P.x + hw > s.x0 && P.x - hw < s.x1) { if (px0 <= (s.x0 + s.x1) / 2) P.x = s.x0 - hw; else P.x = s.x1 + hw; P.vx = 0; } } }
  pushCrates(px0);
  // عمودي
  const py = P.y, vy0 = P.vy; P.y += P.vy; P.on = false; P.ride = null;
  if (P.vy >= 0) {
    const sy = surfaceY(P.x, P.lane, py, P.y, null);
    if (sy !== null) { P.y = sy; if (P.vy > 6) { puff(P.x, P.y, P.lane, '#d8d0c0', 4, 1.6); sfx(120, .06, 'triangle', .03); } P.vy = 0; P.on = true; P.ride = moverUnder(P.x, P.lane, sy); }
  }
  if (P.y > H + 90) fallRespawn();
  // نطّاط
  for (const b of LV.bouncers) if (b.l === P.lane && Math.abs(P.x - b.x) < 24 && (P.vy > 2 || (P.on && vy0 > 2)) && P.y >= GROUND - 6 && P.y < GROUND + 20) { P.vy = -19; P.on = false; P.dj = false; P.coy = 0; b.sq = 12; sfx(300, .25, 'sine', .06, 500); puff(b.x, GROUND, b.l, '#ff9a8a', 6, 2); }
  // شوك
  for (const s of LV.spikes) if (s.l === P.lane && P.x > s.x - 6 && P.x < s.x + s.w + 6 && P.y > GROUND - 14 && P.y <= GROUND + 4) hurtPlayer(1, -P.f);
  // أسلحة وتفاعل
  if (P.wcd > 0) P.wcd--;
  if (P.star > 0) { P.star--; if (t % 4 === 0) puff(P.x + (Math.random() - .5) * 20, P.y - 20 - Math.random() * 30, P.lane, ['#ffe34a', '#7affc3', '#ff7ab8', '#7ab8ff'][t % 4 === 0 ? (t >> 2) & 3 : 0], 1, 1); }
  if (press('ST') && SAVE.star > 0 && P.star <= 0) { SAVE.star--; P.star = 480; sfx(900, .4, 'triangle', .06, 600); jingle([784, 988, 1175, 1568], .06); hudDirty = true; save(); }
  if (press('SH') && SAVE.lolly) openShop();
  if (press('Q')) cycleWeapon();
  if (press('F')) useWeapon();
  if (press('A')) doAction();
}
function swimStep() {
  P.coy = 0; P.dj = false; P.air = 0; P.glide = false; if (P.stk > 0) P.stk--;
  if (press('J')) { P.vy = Math.min(P.vy, 0) - 4.2; if (P.vy < -5.6) P.vy = -5.6; P.on = false; P.stk = 14; sfx(300, .14, 'sine', .035, 220); for (let i = 0; i < 3; i++) LV.parts.push({ x: P.x + (Math.random() - .5) * 14, y: P.y - 30, vx: (Math.random() - .5) * .6, vy: .4 + Math.random() * .5, lane: 0, c: 'rgba(230,250,255,.85)', life: 30, r: 2, g: -.012 }); }
  else if (press('U')) { P.vy -= 1.1; P.on = false; } else if (press('D')) P.vy += 1.2;
  P.vy += .14; P.vy *= .955; P.vy = clamp(P.vy, -6, 2.6);
  for (const c of LV.cur) if (P.x > c.x0 && P.x < c.x1 && pcy() > c.y0 && pcy() < c.y1) { P.vx += c.vx; P.vy += c.vy; if (c.vy < 0) P.on = false; }
  if (P.y < 205) { P.y = 205; if (P.vy < 0) P.vy = 0; }
  if (t % 22 === 0 && !P.on) LV.parts.push({ x: P.x + P.f * 6, y: P.y - 40, vx: 0, vy: -.4, lane: 0, c: 'rgba(230,250,255,.7)', life: 40, r: 1, g: -.01 });
}
function updateWater() {
  const mx = o2Max();
  if (!LV.mask) {
    LV.o2 = Math.max(0, LV.o2 - 1);
    if (LV.o2 === Math.floor(mx * .25)) toast('الأوكسجين قليل! اسبح نحو فقاعة كبيرة', 1800);
    if (LV.o2 <= 0 && P.inv <= 0) { hurtPlayer(1, 0); toast('اختنقت! ابحث عن فقاعة هواء', 1400); }
  }
  for (const v of LV.vents) { v.t--; if (Math.abs(v.x - P.x) < 520) { if (v.t % 14 === 0) LV.parts.push({ x: v.x + (Math.random() - .5) * 8, y: GROUND - 8, vx: 0, vy: -1.4, lane: 0, c: 'rgba(220,245,255,.7)', life: 40, r: 1, g: -.01 }); if (v.t <= 0) { v.t = 230; LV.bubs.push({ x: v.x, y: GROUND - 24, vy: -.75, ph: Math.random() * 6 }); } } }
  for (const b of LV.bubs) { b.y += b.vy; b.x += Math.sin(t * .06 + b.ph) * .45; if (b.y < 200) b.dead = true; else if (!LV.mask && LV.o2 < mx * .92 && Math.abs(b.x - P.x) < 24 && Math.abs(b.y - pcy()) < 32) { b.dead = true; LV.o2 = Math.min(mx, LV.o2 + 600); sfx(700, .16, 'sine', .05, 500); puff(b.x, b.y, 0, '#e8fbff', 10, 2); popup(b.x, b.y - 20, 'هواء!', '#9af0ff'); } }
  LV.bubs = LV.bubs.filter(b => !b.dead);
}
function switchLane(l) {
  P.lane = l; sfx(420, .09, 'triangle', .05, l ? 200 : -200);
  if (!P.on && !P.laneBoost) { P.vy = Math.min(P.vy, -5); P.laneBoost = true; puff(P.x, P.y - 20, l, '#fff', 6, 2); }
  if (P.on) P.laneBoost = false;
}
function weaponsList() { const l = []; if (SAVE.wp.sling) l.push('sling'); if (SAVE.wp.bomb) l.push('bomb'); if (SAVE.wp.boom) l.push('boom'); return l; }
function cycleWeapon() { const l = weaponsList(); if (l.length < 2) { toast(l.length ? 'سلاح واحد فقط حتى الآن' : 'لا تملك أسلحة بعد', 1200); return; } P.wsel = l[(l.indexOf(P.wsel) + 1) % l.length]; sfx(600, .06, 'square', .03); hudDirty = true; }
function useWeapon() {
  if (!P.wsel) { toast('لا تملك سلاحًا بعد! كلّم مارا في الغابة.', 1500); return; }
  if (P.wcd > 0 || state !== 'play') return; P.aimT = 10;
  const f = P.f;
  if (P.wsel === 'sling') { LV.projs.push({ type: 'pebble', x: P.x + f * 22, y: P.y - 32, vx: f * 11, vy: 0, g: .03, lane: P.lane, t: 0 }); P.wcd = 16; sfx(700, .07, 'square', .03, -300); }
  else if (P.wsel === 'bomb') { if (SAVE.bombs <= 0) { toast('نفدت القنابل!', 1200); P.wcd = 20; return; } SAVE.bombs--; LV.projs.push({ type: 'bomb', x: P.x + f * 18, y: P.y - 40, vx: f * 4.5 + P.vx * .3, vy: -7, g: .4, lane: P.lane, t: 0 }); P.wcd = 26; hudDirty = true; sfx(300, .1, 'triangle', .04, 100); }
  else if (P.wsel === 'boom') { if (LV.projs.some(p => p.type === 'boom')) return; LV.projs.push({ type: 'boom', x: P.x + f * 14, y: P.y - 34, dir: f, lane: P.lane, ph: 'out', d: 0, hits: new Set(), t: 0 }); P.wcd = 10; sfx(500, .1, 'sawtooth', .03, 200); }
}
/* الإمساك / التفاعل */
function grabTarget() { for (const e of LV.enemies) if (grabbable(e) && !e.thrown && e.lane === P.lane && Math.abs(e.x - P.x) < 58 && Math.abs(e.y - P.y) < 40 && P.on) return e; return null; }
function interactTarget() {
  const c = []; const nearL = (x, l, r) => l === P.lane && Math.abs(P.x - x) < r && P.on;
  LV.chests.forEach(o => { if (!o.open && nearL(o.x, o.l, 46)) c.push({ k: 'chest', o, d: Math.abs(P.x - o.x) }); });
  LV.levers.forEach(o => { if (nearL(o.x, o.l, 46)) c.push({ k: 'lever', o, d: Math.abs(P.x - o.x) }); });
  LV.doors.forEach(o => { if (o.locked && P.lane >= 0 && Math.abs(P.x - (o.x + 9)) < 52 && P.on) c.push({ k: 'lock', o, d: Math.abs(P.x - o.x) }); });
  LV.signs.forEach(o => { if (nearL(o.x, o.l, 46)) c.push({ k: 'sign', o, d: Math.abs(P.x - o.x) + 8 }); });
  if (LV.sec) { if (!LV.inSecret && nearL(LV.sec.x, LV.sec.l, 50)) c.push({ k: 'secdoor', o: { x: LV.sec.x, l: LV.sec.l }, d: Math.abs(P.x - LV.sec.x) - 6 }); if (LV.inSecret && nearL(LV.sec.ex, 0, 50)) c.push({ k: 'secdoor', o: { x: LV.sec.ex, l: 0 }, d: Math.abs(P.x - LV.sec.ex) - 6 }); }
  if (LV.def.npc && nearL(LV.def.npc.x, LV.def.npc.l, 70)) c.push({ k: 'npc', o: LV.def.npc, d: Math.abs(P.x - LV.def.npc.x) });
  if (LV.def.lolly && !SAVE.lolly && nearL(LV.def.lolly.x, LV.def.lolly.l, 70)) c.push({ k: 'lolly', o: LV.def.lolly, d: Math.abs(P.x - LV.def.lolly.x) });
  c.sort((a, b) => a.d - b.d); return c[0] || null;
}
function doAction() {
  if (P.hold) { const e = P.hold; P.hold = null; e.held = false; e.thrown = true; e.vx = P.f * 9; e.vy = -1.5; e.stT = 60; e.lane = P.lane; e.x = P.x + P.f * 22; e.y = P.y - 34; P.aimT = 10; sfx(240, .14, 'sawtooth', .045, 200); return; }
  const g2 = grabTarget(); if (g2) { g2.held = true; P.hold = g2; sfx(500, .1, 'triangle', .05, 150); return; }
  const it = interactTarget(); if (!it) return;
  if (it.k === 'chest') openChest(it.o);
  else if (it.k === 'lever') { it.o.on = !it.o.on; sfx(it.o.on ? 520 : 380, .12, 'square', .05); puff(it.o.x, GROUND - 10, it.o.l, '#7affc3', 5, 1.5); toast(it.o.on ? 'تم تحريك المقبض!' : 'أُعيد المقبض', 1200); LV.idle = 0; }
  else if (it.k === 'lock') { const d = it.o; if (LV.keysHave[d.key]) { d.locked = false; d.open = true; jingle([523, 659, 784, 1047], .07); toast('فُتح الباب المقفل!', 1800); LV.idle = 0; } else toast('الباب مقفل. تحتاج مفتاحًا.', 1600); }
  else if (it.k === 'secdoor') toggleSecret();
  else if (it.k === 'sign') say([it.o.text], 'لافتة');
  else if (it.k === 'npc') talkNpc();
  else if (it.k === 'lolly') talkLolly();
}
function pushCrates(px0) {
  for (const c of LV.crates) {
    if (c.lost > 0 || c.l !== P.lane) continue;
    if (P.y > c.y - 30 && P.y - 44 < c.y && Math.abs(P.x - c.x) < 16 + 13) {
      const side = (px0 <= c.x) ? -1 : 1;
      if (Math.sign(P.vx) === -side && P.on) { c.vx = P.vx * .75; }
      P.x = c.x + side * (16 + 13); P.vx *= .6;
    }
  }
}
function updateCrates() {
  for (const c of LV.crates) {
    if (c.lost > 0) { c.lost--; if (c.lost === 0) { c.x = c.x0; c.y = GROUND; c.vx = 0; c.vy = 0; puff(c.x, c.y - 16, c.l, '#d8a868', 8, 2); } continue; }
    const px = c.x; c.x += c.vx; c.vx *= LV.def.ice ? .96 : .72; if (Math.abs(c.vx) < .05) c.vx = 0;
    for (const s of solidsList()) if (c.y > s.top + 2 && c.x + 16 > s.x0 && c.x - 16 < s.x1) { c.x = px; c.vx = 0; }
    const py = c.y; c.vy = Math.min(c.vy + .6, 12); c.y += c.vy; const sy = surfaceY(c.x, c.l, py, c.y, c); if (sy !== null) { c.y = sy; c.vy = 0; }
    if (c.y > H + 40) { c.lost = 70; sfx(200, .2, 'sawtooth', .03, -100); }
  }
}
function toggleSecret() {
  const S = LV.sec; sfx(300, .3, 'triangle', .05, 500); fade = 1; releaseAll();
  if (!LV.inSecret) { LV.inSecret = true; resetPlayerAt(S.rx0 + 90, 0); toast('🗝️ الغرفة السرية! الكنز بانتظارك.', 2200); }
  else { LV.inSecret = false; resetPlayerAt(S.x, S.l); }
  cam = LV.inSecret ? S.rx0 - 100 : clamp(P.x - W * .45, 0, LV.width - W); LV.comp.x = P.x; LV.idle = 0;
}
function resetPlayerAt(x, lane) { P.x = x; P.y = GROUND; P.vx = 0; P.vy = 0; P.lane = lane; P.lv = lane; P.on = true; P.inv = Math.max(P.inv, 30); }
function openChest(o) {
  o.open = true; sfx(200, .15, 'square', .05, 200); puff(o.x, GROUND - 20, o.l, '#ffe27a', 16, 3.5); LV.idle = 0;
  const g2 = o.give;
  const have = { cloak: SAVE.suit.cloak, helmet: SAVE.suit.helmet, frog: SAVE.suit.frog, fur: SAVE.suit.fur, sling: SAVE.wp.sling, boom: SAVE.wp.boom };
  if (g2 === 'bomb') { const first = !SAVE.wp.bomb; SAVE.wp.bomb = true; SAVE.bombs = Math.min(9, SAVE.bombs + 5); if (first) P.wsel = P.wsel || 'bomb'; itemGet('القنابل', 'خمس قنابل! اضغط Q لاختيارها ثم C لرميها. تكسر الجدران المتشققة وتؤذي الوحوش.', ICONS.bomb); }
  else if (have[g2]) { for (let i = 0; i < 6; i++) LV.pick.push({ t: 'coin', x: o.x, y: GROUND - 30, vx: (Math.random() - .5) * 5, vy: -6 - Math.random() * 3, l: o.l, life: 600 }); toast('امتلكته مسبقًا — خذ عملات!', 1600); }
  else if (g2 === 'cloak') { SAVE.suit.cloak = true; itemGet('عباءة الريش', 'اضغط القفز مطوّلًا أثناء السقوط للتحليق عبر الفجوات!', ICONS.cloak); }
  else if (g2 === 'helmet') { SAVE.suit.helmet = true; itemGet('خوذة المنجم', 'مصباح قوي يُضيء الكهوف المظلمة.', ICONS.helmet); }
  else if (g2 === 'frog') { SAVE.suit.frog = true; itemGet('حذاء الضفدع', 'قفزة ثانية في الهواء! اضغط القفز مرتين.', ICONS.frog); }
  else if (g2 === 'fur') { SAVE.suit.fur = true; itemGet('معطف الفرو', 'يمنحك ثباتًا على الجليد الزلق.', ICONS.fur); }
  else if (g2 === 'boom') { SAVE.wp.boom = true; P.wsel = P.wsel || 'boom'; itemGet('الزمرانغ', 'يطير في المسارين ويعود إليك، ويجمع العملات من بعيد. اضغط Q للتبديل ثم C.', ICONS.boom); }
  else if (g2 === 'mask') { LV.mask = true; hudDirty = true; itemGet('قناع الأوكسجين', 'تنفّس بلا حدود حتى نهاية هذه المرحلة! سيختفي القناع عند الخروج.', ICONS.mask); }
  else if (g2 === 'secret') { SAVE.secret[LV.i] = 1; SAVE.star = Math.min(9, SAVE.star + 1); SAVE.wallet += 30; LV.stats.secretFound = true; itemGet('كنز الغرفة السرية', 'نجمة سحرية وثلاثون عملة! اضغط 1 لاستخدام النجمة.', ICONS.star); }
  else if (g2 === 'sling') { SAVE.wp.sling = true; P.wsel = P.wsel || 'sling'; itemGet('المقلاع', 'اضغط C لإطلاق الحصى.', ICONS.sling); }
  save();
}
function itemGet(name, desc, icon) {
  jingle([392, 523, 659, 784, 1047], .1, 'triangle', .06); hudDirty = true;
  const url = (() => { const [c, x] = mk(icon.width * 4, icon.height * 4); x.imageSmoothingEnabled = false; x.drawImage(icon, 0, 0, c.width, c.height); return c.toDataURL(); })();
  say(['<div style="text-align:center"><img src="' + url + '" style="image-rendering:pixelated;height:3.2em"><br><b>حصلت على: ' + name + '</b><br>' + desc + '</div>'], 'غنيمة');
}

/* ====================== الإسقاطات والأسلحة ====================== */
function hitSwitchesAt(x, y, lane, anyLane, r) {
  for (const s of LV.switches) if (!s.on && (anyLane || s.l === lane) && Math.abs(s.x - x) < r && Math.abs((s.y) - y) < r + 20) { s.on = true; sfx(800, .3, 'triangle', .06, 600); puff(s.x, s.y, s.l, '#ffe27a', 12, 3); toast('نجحت الإصابة! الجسر يظهر…', 2000); LV.idle = 0; return true; }
  for (const l of LV.levers) if (l.l === lane || anyLane) if (Math.abs(l.x - x) < r && Math.abs(GROUND - 20 - y) < r + 14 && l.hit) { l.on = !l.on; return true; }
  return false;
}
function explode(x, y, lane) {
  shake = Math.max(shake, 12); sfx(80, .45, 'sawtooth', .08, -30); flash = .35;
  for (let i = 0; i < 26; i++) LV.parts.push({ x, y, vx: (Math.random() - .5) * 9, vy: -Math.random() * 6, lane, c: ['#ffe27a', '#ff8a3a', '#e0443c', '#fff'][i % 4], life: 22 + Math.random() * 18, r: 2, g: .12 });
  for (const e of LV.enemies) if (!e.dead && e.lane === lane && Math.hypot(e.x - x, (e.y - 16) - y) < 96) hitEnemy(e, 3, 'bomb');
  const b = LV.boss; if (b && b.hp > 0 && b.lane === lane && Math.hypot(b.x - x, (b.y - 40) - y) < 130) bossHit(b, 'bomb');
  for (const br of LV.breakables) if (!br.dead && Math.abs(br.x + 11 - x) < 100) { br.dead = true; for (let i = 0; i < 18; i++) LV.parts.push({ x: br.x + 11, y: GROUND - Math.random() * br.h, vx: (Math.random() - .5) * 6, vy: -Math.random() * 5, lane: 0, c: LV.def.theme === 'frost' ? '#bcdcf8' : '#6a68a0', life: 50, r: 3, g: .25 }); toast('الجدار انهار!', 1600); LV.idle = 0; }
  hitSwitchesAt(x, y, lane, false, 70);
}
function updateProjs() {
  for (const p of LV.projs) {
    p.t++;
    if (p.enemy) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g;
      if (p.lane === P.lane && Math.abs(p.x - P.x) < (p.type === 'wave' ? 14 : 16) && Math.abs(p.y - pcy()) < (p.type === 'wave' ? 24 : 26)) { hurtPlayer(1, Math.sign(p.vx) || 1); p.dead = true; puff(p.x, p.y, p.lane, '#fff', 6, 2); }
      if ((p.type !== 'wave' && p.y > GROUND) || p.t > (p.type === 'wave' ? 150 : 200)) { p.dead = true; if (p.y > GROUND - 4) puff(p.x, GROUND, p.lane, '#fff', 4, 1.5); }
      for (const s of solidsList()) if (p.y > s.top && p.x > s.x0 && p.x < s.x1) p.dead = true;
      continue;
    }
    if (p.type === 'pebble') {
      p.x += p.vx; p.y += p.vy; p.vy += p.g;
      for (const e of LV.enemies) if (!e.dead && !e.held && e.lane === p.lane && Math.abs(e.x - p.x) < 26 && Math.abs((e.y - (e.t === 'bat' || e.t === 'wisp' ? 18 : 16)) - p.y) < 28) { if (hitEnemy(e, 1, 'proj')) { p.dead = true; break; } }
      if (LV.boss && LV.boss.hp > 0 && LV.boss.lane === p.lane && Math.abs(LV.boss.x - p.x) < 60 && Math.abs((LV.boss.y - 40) - p.y) < 60) { p.dead = true; sfx(900, .05, 'square', .03); puff(p.x, p.y, p.lane, '#fff', 3, 1.5); }
      if (hitSwitchesAt(p.x, p.y, p.lane, false, 24)) p.dead = true;
      for (const s of solidsList()) if (p.y > s.top && p.x > s.x0 && p.x < s.x1) { p.dead = true; puff(p.x, p.y, p.lane, '#fff', 3, 1.5); }
      if (p.t > 55 || p.x < cam - 60 || p.x > cam + W + 60) p.dead = true;
    } else if (p.type === 'bomb') {
      p.x += p.vx; p.y += p.vy; p.vy += p.g;
      if (p.y >= GROUND - 4 && !isVoid(p.x)) { p.y = GROUND - 4; p.vy *= -.4; p.vx *= .6; if (Math.abs(p.vy) < 1) p.vy = 0; }
      for (const pl of LV.plats) if ((pl.l === -1 || pl.l === p.lane) && p.x > pl.x && p.x < pl.x + pl.w && p.vy > 0 && Math.abs(p.y - pl.y) < 9) { p.y = pl.y - 4; p.vy *= -.4; p.vx *= .6; }
      for (const s of solidsList()) if (p.y > s.top && p.x > s.x0 - 4 && p.x < s.x1 + 4) { p.vx *= -.3; p.x += p.vx * 2; }
      if (p.y > H + 40) p.dead = true;
      let hit = false; for (const e of LV.enemies) if (!e.dead && !e.held && e.lane === p.lane && Math.abs(e.x - p.x) < 26 && Math.abs((e.y - 16) - p.y) < 30) hit = true;
      if (p.t > 70 || hit) { p.dead = true; explode(p.x, p.y, p.lane); }
    } else if (p.type === 'boom') {
      const out = p.ph === 'out';
      if (out) { p.x += p.dir * 8; p.d += 8; if (p.d >= 230) { p.ph = 'back'; p.hits.clear(); } for (const s of solidsList()) if (p.y > s.top && p.x > s.x0 && p.x < s.x1) { p.ph = 'back'; p.hits.clear(); } }
      else { const dx = P.x - p.x, dy = pcy() - p.y, d = Math.hypot(dx, dy) || 1; p.x += dx / d * 9.5; p.y += dy / d * 9.5; if (d < 18) { p.dead = true; sfx(700, .06, 'triangle', .03); } }
      if (p.t > 180) p.dead = true;
      for (const e of LV.enemies) if (!e.dead && !e.held && !p.hits.has(e) && Math.abs(e.x - p.x) < 30 && Math.abs((e.y - 18) - p.y) < 40) { p.hits.add(e); hitEnemy(e, 1, 'boom'); }
      const b = LV.boss; if (b && b.hp > 0 && !p.hits.has(b) && Math.abs(b.x - p.x) < 70 && Math.abs((b.y - 50) - p.y) < 80) { p.hits.add(b); bossHit(b, 'boom'); }
      hitSwitchesAt(p.x, p.y, p.lane, true, 26);
      for (const c of LV.coins) if (!c.got && Math.abs(c.x - p.x) < 34 && Math.abs(c.y - p.y) < 40) collectCoin(c);
      for (const g2 of LV.pick) if (g2.t === 'coin' && Math.abs(g2.x - p.x) < 34 && Math.abs(g2.y - p.y) < 40) { g2.life = 0; addCoin(1); }
    }
  }
  LV.projs = LV.projs.filter(p => !p.dead);
}

/* ====================== الجمع والألغاز ====================== */
function bank(kind) { LV.cnt[kind] = (LV.cnt[kind] || 0) + 1; const key = LV.i + kind; if (LV.cnt[kind] > (SAVE.best[key] || 0)) { SAVE.best[key] = LV.cnt[kind]; SAVE.wallet++; SAVE.earned++; if (SAVE.earned % 100 === 0) oneUp(true); } }
function oneUp(free) { if (SAVE.lives < maxLives()) { SAVE.lives++; jingle([523, 659, 784, 1047, 1319], .08, 'triangle', .07); toast('+1 روح', 2200); popup(P.x, P.y - 80, '+1 UP', '#7affc3'); } else if (free) { SAVE.wallet += 20; toast('+20 عملة', 1800); } hudDirty = true; }
function addCoin(n, kind) { LV.stats.coins += n; for (let i = 0; i < n; i++) bank(kind || 'd'); hudDirty = true; LV.comboT = 30; LV.comboN = Math.min(8, (LV.comboN || 0) + 1); sfx(880 + LV.comboN * 60, .08, 'square', .03); LV.idle = 0; }
function collectCoin(c) { c.got = true; addCoin(1, 's'); puff(c.x, c.y, c.l, '#ffe27a', 4, 1.5); }
function updatePickups() {
  if (SAVE.magnet) { for (const c of LV.coins) if (!c.got && c.l === P.lane) { const dx = P.x - c.x, dy = pcy() - c.y, d = Math.hypot(dx, dy); if (d < 150 && d > 1) { c.x += dx / d * 5; c.y += dy / d * 5; } } for (const g2 of LV.pick) if (g2.t === 'coin') { const dx = P.x - g2.x, dy = pcy() - g2.y, d = Math.hypot(dx, dy); if (d < 160 && d > 1) { g2.x += dx / d * 6; g2.y += dy / d * 6; g2.vy = 0; g2.life = Math.max(g2.life, 60); } } }
  for (const c of LV.coins) if (!c.got && c.l === P.lane && Math.abs(c.x - P.x) < 22 && Math.abs(c.y - pcy()) < 34) collectCoin(c);
  for (const g2 of LV.gems) if (!g2.got && g2.l === P.lane && Math.abs(g2.x - P.x) < 26 && Math.abs(g2.y - pcy()) < 38) { g2.got = true; LV.stats.gems++; hudDirty = true; jingle([659, 784, 988, 1319], .08, 'triangle', .06); toast('جوهرة الشمس! ' + LV.stats.gems + ' / 3', 2000); puff(g2.x, g2.y, g2.l, '#ffffff', 16, 3.5); LV.idle = 0; }
  for (const b of LV.berries) if (!b.got && b.l === P.lane && Math.abs(b.x - P.x) < 26 && Math.abs(b.y - pcy()) < 38) { b.got = true; LV.berryCount++; hudDirty = true; sfx(880, .14, 'triangle', .055, 400); puff(b.x, b.y, b.l, '#ffe27a', 12, 3); toast('توت الشمس ' + LV.berryCount + ' / 5', 1500); LV.idle = 0; }
  for (const k of LV.keys) if (!k.got && k.l === P.lane && Math.abs(k.x - P.x) < 26 && Math.abs(k.y - pcy()) < 38) { k.got = true; LV.keysHave[k.id] = true; jingle([784, 988, 1175], .08); toast('وجدت المفتاح!', 2000); LV.idle = 0; }
  for (const g2 of LV.pick) {
    g2.life--; g2.x += g2.vx; g2.y += g2.vy; g2.vy += .35; if (g2.y >= GROUND - 6) { g2.y = GROUND - 6; g2.vy *= -.4; g2.vx *= .8; if (Math.abs(g2.vy) < .8) g2.vy = 0; }
    if (Math.abs(g2.x - P.x) < 24 && Math.abs(g2.y - pcy()) < 34 && (g2.l === P.lane || g2.life < 500)) {
      g2.life = 0;
      if (g2.t === 'coin') addCoin(1); else if (g2.t === 'heart') { P.hp = Math.min(maxHp(), P.hp + 1); hudDirty = true; jingle([659, 784], .07); popup(P.x, P.y - 70, '+♥', '#ff6a8a'); } else if (g2.t === 'bomb') { SAVE.bombs = Math.min(9, SAVE.bombs + 1); hudDirty = true; sfx(660, .1); popup(P.x, P.y - 70, '+💣', '#fff'); }
    }
  }
  LV.pick = LV.pick.filter(g2 => g2.life > 0);
}
function updatePuzzles() {
  for (const m of LV.movers) { const nx = m.x0 + Math.sin(t * m.spd) * m.range; m.dx = nx - m.x; m.x = nx; }
  for (const pl of LV.plates) {
    let on = false;
    if (P.lane === pl.l && Math.abs(P.x - pl.x) < 24 && P.y >= GROUND - 3 && P.on) on = true;
    for (const c of LV.crates) if (c.lost <= 0 && c.l === pl.l && Math.abs(c.x - pl.x) < 26 && c.y >= GROUND - 2) on = true;
    for (const e of LV.enemies) if (!e.dead && e.lane === pl.l && Math.abs(e.x - pl.x) < 20 && e.y >= GROUND - 2) on = true;
    if (on && !pl.on) { sfx(300, .12, 'square', .05, 200); puff(pl.x, GROUND, pl.l, '#ffc83d', 5, 1.5); toast('اللوحة مضغوطة!', 900); LV.idle = 0; }
    pl.on = on; pl.down += ((on ? 1 : 0) - pl.down) * .3;
  }
  for (const d of LV.doors) {
    if (d.gate) { d.open = LV.accepted && LV.berryCount >= 5; if (d.open && !LV.gateOpen) { LV.gateOpen = true; sfx(300, .7, 'sawtooth', .05, 200); shake = 10; toast('اكتمل الحدث! البوابة الحجرية انفتحت', 3000); hudDirty = true; } }
    else if (!d.locked) { let o = d.open; if (d.key) o = true; for (const l of LV.levers) if (l.target === d.id && l.on) o = true; for (const p of LV.plates) if (p.target === d.id && p.on) o = true; if (!d.key) d.open = o; }
    const was = d.anim; d.anim += ((d.open ? 1 : 0) - d.anim) * .05; if (d.open && d.anim > .98) d.anim = 1; if (!d.open && d.anim < .02) d.anim = 0;
    if (Math.abs(d.anim - was) > .004 && t % 5 === 0) puff(d.x + 9, GROUND, 0, '#a9a6c4', 1, 1.2);
  }
  for (const b of LV.bridges) { for (const s of LV.switches) if (s.target === b.id && s.on) b.open = true; b.anim += ((b.open ? 1 : 0) - b.anim) * .04; if (b.open && b.anim > .985) b.anim = 1; }
  for (const b of LV.bouncers) if (b.sq > 0) b.sq--;
  for (const c of LV.cps) if (!c.on && P.x > c.x) { c.on = true; toast('نقطة حفظ!', 1400); jingle([523, 784], .08); puff(c.x, GROUND - 60, 0, '#7affc3', 12, 2.5); }
  for (const s of LV.signs) if (!s.seen && s.l === P.lane && Math.abs(P.x - s.x) < 70 && P.on) { s.seen = true; toast(s.text, 2400); }
}

/* ====================== NPC (مارا) ====================== */
function talkNpc() {
  const first = !SAVE.wp.sling;
  if (LV.berryCount >= 5) { LV.accepted = true; say(['أحسنت يا روا! جمعت كل التوت.', 'البوابة الحجرية انفتحت. اذهب واهزم ملك الطين!'], 'مارا', () => hudDirty = true); }
  else if (!LV.accepted) {
    say(['مرحبًا يا عزيزي روا، أيها المحارب الشجاع! أعتذر عن إزعاجك، لكن حدث أمر جلل في مملكتنا…',
      'في ليلة مقمرة تسلّل ملك الطين من أعماق المستنقع وخطف أميرتنا الصغيرة، وحملها إلى قلعته خلف البوابة الحجرية في آخر الغابة.',
      'كانت الأميرة تحب هذه الغابة؛ تغنّي للعصافير وتسقي الأزهار. ومنذ غيابها ذبلت الألوان وتبعثر توت الشمس الذي كان يُضيء الدروب.',
      'لا أحد في المملكة يجرؤ على مواجهته… إلا أنت يا روا. أنت أملنا الأخير.',
      'اجمع خمس حبات من توت الشمس لتنفتح البوابة الحجرية. بعضها مخبّأ في المسار الخلفي، فاضغط زر ⇅ للانتقال إليه.',
      'وخذ هذا المقلاع هديةً مني، اضغط C لإطلاق الحصى. حظًا سعيدًا يا صديقي!'], 'مارا', () => { LV.accepted = true; if (first) { SAVE.wp.sling = true; P.wsel = P.wsel || 'sling'; save(); itemGet('المقلاع', 'اضغط C لإطلاق الحصى على الوحوش البعيدة.', ICONS.sling); } hudDirty = true; toast('مهمة جديدة: اجمع 5 حبات توت', 2500); sfx(660, .15, 'triangle', .05); });
  } else say(['ما زال ينقصك ' + (5 - LV.berryCount) + ' حبات. ابحث في المسارين: الأمامي والخلفي!'], 'مارا');
}

/* ====================== لولي والمتجر ====================== */
const SHOP = [
  { id: 'life', icon: 'life', name: 'روح إضافية', price: 110, can: () => SAVE.lives < maxLives(), buy: () => { SAVE.lives++; } , note: () => '×' + SAVE.lives },
  { id: 'star', icon: 'star', name: 'نجمة سحرية', price: 20, can: () => SAVE.star < 5, buy: () => { SAVE.star++; }, note: () => 'لديك ' + SAVE.star },
  { id: 'heart', icon: 'heart', name: 'قلوب كاملة', price: 60, can: () => P.hp < maxHp(), buy: () => { P.hp = maxHp(); } },
  { id: 'bomb', icon: 'bomb', name: 'قنابل ×5', price: 25, can: () => SAVE.wp.bomb && SAVE.bombs < 9, buy: () => { SAVE.bombs = Math.min(9, SAVE.bombs + 5); }, note: () => SAVE.wp.bomb ? 'لديك ' + SAVE.bombs : 'تحتاج القنابل أولًا' },
  { id: 'magnet', icon: 'magnet', name: 'مغناطيس العملات', price: 10, can: () => !SAVE.magnet, buy: () => { SAVE.magnet = true; }, note: () => SAVE.magnet ? 'مُشترى' : '' }
];
function buyItem(id) {
  const it = SHOP.find(x => x.id === id); if (!it || !it.can() || SAVE.wallet < it.price) { sfx(150, .15, 'square', .04); return false; }
  SAVE.wallet -= it.price; it.buy(); save(); hudDirty = true; jingle([660, 880], .06); return true;
}
function talkLolly() {
  if (SAVE.lolly) { openShop(); return; }
  const n = LV.def.lolly;
  say(['مرحبًا يا صديقي! أنا لولي.', 'سمعتُ عنك من مارا يا روا، وأودّ مرافقتك في مغامرتك. معي بعض الأشياء التي يمكنها مساعدتك.'], 'لولي', () => {
    SAVE.lolly = true; save(); hudDirty = true; sfx(880, .2, 'triangle', .06, 300); jingle([784, 988, 1319], .07);
    for (let i = 0; i < 18; i++) LV.parts.push({ x: n.x + (Math.random() - .5) * 20, y: GROUND - Math.random() * 60, vx: (Math.random() - .5) * 3, vy: -Math.random() * 3, lane: n.l, c: ['#ff7ab8', '#ffe27a', '#fff'][i % 3], life: 40 + Math.random() * 20, r: 2, g: -.02 });
    toast('لولي ترافقك الآن — صورتها في الزاوية', 3200);
  });
}
function gameOver() {
  setState('over'); releaseAll();
  showMenu('<h2>انتهت الأرواح</h2><p class="hint">سقط روا هذه المرة… لكن المغامرة تبدأ من جديد، وسجلّ نجومك وأرقامك القياسية محفوظ.</p><div class="row col"><button id="rt">↻ ابدأ المغامرة من جديد</button><button id="mn" class="sec">☰ القائمة</button></div>');
  $('rt').onclick = () => { hideMenu(); resetRun(); startLevel(0); };
  $('mn').onclick = () => { resetRun(); startLevel(0); titleMenu(); };
}
function openShop() { if (state !== 'play') return; setState('shop'); releaseAll(); renderShop(); }
function closeShop() { hideMenu(); setState('play'); hudDirty = true; }

/* ====================== الفخاخ ====================== */
const tspPhase = s => { const per = s.per || 180, p = (t + (s.ph || 0)) % per; return p < per - 90 ? 0 : p < per - 50 ? 1 : 2; }; // 0 مخفي، 1 إنذار، 2 بارز
function landY(x, lane) { const y = surfaceY(x, lane, -200, 2000, null); return y === null ? GROUND : y; }
function updateHazards() {
  for (const s of LV.tsp) { s.st = tspPhase(s); if (s.st === 2 && s.l === P.lane && P.x > s.x - 4 && P.x < s.x + s.w + 4 && P.y > GROUND - 16 && P.y <= GROUND + 4) hurtPlayer(1, -P.f); }
  for (const s of LV.fires) {
    s.st = tspPhase(s);
    if (s.st === 2 && t % 3 === 0) LV.parts.push({ x: s.x + s.w / 2 + (Math.random() - .5) * s.w, y: GROUND - 10, vx: (Math.random() - .5) * .6, vy: -2.5 - Math.random() * 2, lane: s.l, c: ['#ff5a1a', '#ffb02a', '#ffe27a'][t % 3], life: 22, r: 3, g: 0 });
    if (s.st === 2 && s.l === P.lane && P.x > s.x - 10 && P.x < s.x + s.w + 10 && P.y > GROUND - 100 && P.y <= GROUND + 4) hurtPlayer(1, -P.f);
  }
  for (const s of LV.saws) {
    s.x += s.dir * s.spd; if (s.x >= s.x1) { s.x = s.x1; s.dir = -1; } if (s.x <= s.x0) { s.x = s.x0; s.dir = 1; } s.rot += .35;
    if (t % 5 === 0) LV.parts.push({ x: s.x, y: GROUND - 6, vx: (Math.random() - .5) * 2, vy: -1 - Math.random() * 1.5, lane: s.l, c: '#ffe27a', life: 10, r: 1 });
    if (s.l === P.lane && Math.abs(P.x - s.x) < 20 && P.y > GROUND - 32 && P.y <= GROUND + 4) hurtPlayer(1, Math.sign(P.x - s.x) || 1);
  }
  for (const c of LV.crumble) {
    if (c.st === 0) { if (P.on && Math.abs(P.y - c.y) < 1 && (c.l === -1 || c.l === P.lane) && P.x > c.x - 8 && P.x < c.x + c.w + 8) { c.st = 1; c.t = 0; sfx(200, .1, 'square', .03); } }
    else if (c.st === 1) { c.t++; if (c.t % 8 === 0) puff(c.x + Math.random() * c.w, c.y, c.l < 0 ? 0 : c.l, '#c8b8a0', 2, 1); if (c.t > 40) { c.st = 2; c.t = 0; sfx(100, .3, 'sawtooth', .04, -40); } }
    else { c.t++; if (c.t > 260) { c.st = 0; c.t = 0; } }
  }
  if (!LV.bossDead) for (const z of LV.rz) {
    if (P.x > z.x0 && P.x < z.x1) { z.t++; if (z.t >= z.every && LV.rocks.length < 3) { z.t = 0; const x = clamp(P.x + P.vx * 12 + (Math.random() - .5) * 90, z.x0, z.x1); LV.rocks.push({ x, l: P.lane, y: 60, vy: 0, w: 55, ly: landY(x, P.lane), st: 0 }); sfx(90, .3, 'sawtooth', .025, -20); } }
    else z.t = Math.min(z.t, z.every - 70);
  }
  for (const r of LV.rocks) {
    if (r.st === 0) { r.w--; if (r.w <= 0) r.st = 1; }
    else if (r.st === 1) {
      r.vy = Math.min(r.vy + .6, 13); const py = r.y; r.y += r.vy;
      if (r.l === P.lane && Math.abs(r.x - P.x) < 18 && r.y > P.y - 46 && r.y - 26 < P.y) { hurtPlayer(1, Math.sign(P.x - r.x) || 1); r.st = 2; r.w = 0; puff(r.x, r.y, r.l, '#b8b0c8', 8, 3); }
      else if (r.y >= r.ly) { r.y = r.ly; r.st = 2; r.w = 0; shake = Math.max(shake, 4); sfx(80, .25, 'sawtooth', .04, -30); puff(r.x, r.ly - 4, r.l, '#b8b0c8', 10, 3); }
    } else r.w = 1;
  }
  LV.rocks = LV.rocks.filter(r => r.st < 2);
}

/* ====================== الزعماء ====================== */
function bossHit(b, src) {
  if (b.hp <= 0 || b.inv > 0) return false;
  if (b.type === 2 && !(b.st === 'crash' || src === 'boom' || src === 'bomb' || src === 'throw')) return false;
  b.hp--; b.inv = 50; b.flash = 22; b.hurtSt = true; shake = 12; hitstop = 5; hudDirty = true; sfx(140, .3, 'sawtooth', .06, -80); puff(b.x, b.y - 60, b.lane, '#ffb04a', 18, 4);
  for (let i = 0; i < 4; i++) LV.pick.push({ t: 'coin', x: b.x, y: b.y - 60, vx: (Math.random() - .5) * 7, vy: -6 - Math.random() * 3, l: b.lane, life: 700 });
  if (b.hp <= 0) { b.dying = 1; sfx(80, 1.2, 'sawtooth', .08, -30); } else if (b.type === 1) { b.st = 'stun'; b.stT = 0; }
  return true;
}
function bossLoop() {
  const D = LV.def;
  if (!LV.bossOn && D.boss && P.x > D.arenaX + 120 && (!D.gate || LV.gateOpen)) {
    LV.bossOn = true; hudDirty = true; shake = 14; sfx(90, 1, 'sawtooth', .07, -30);
    if (D.boss === 1) LV.boss = { ph2: false, alt: 0, type: 1, ice: !!D.ice_boss, x: LV.width - 250, y: GROUND, lane: 0, lv: 0, hp: D.bossHp || 5, max: D.bossHp || 5, st: 'walk', stT: 0, t: 0, f: -1, dying: 0, flash: 0, inv: 0, dir: -1 };
    else LV.boss = { type: 2, x: P.x, y: -90, ph2: false, alt: 0, lane: 0, lv: 0, hp: 6, max: 6, st: 'enter', stT: 0, t: 0, f: -1, dying: 0, flash: 0, inv: 0, bolts: [] };
    musicCfg = { song: D.finale ? 'bossFinal' : D.ice_boss ? 'bossIce' : D.boss === 2 ? 'bossBat' : 'bossMud' };
    toast(D.finale ? 'ملك الطين الأخير! الأرض مفخخة والسقف يتساقط — اقفز على رأسه عند الجدار!' : D.ice_boss ? 'ملك الجليد! اقفز على رأسه عندما يرتطم بالجدار، وانتبه للجليد المتساقط!' : D.boss === 1 ? 'ملك الطين! اقفز على رأسه عندما يرتطم بالجدار!' : 'ملك الخفافيش! تجنّب الصواعق واضرب حين يرتطم بالأرض!', 4200);
  }
  const b = LV.boss; if (!b) return;
  b.t++; b.lv += (b.lane - b.lv) * .12; if (Math.abs(b.lane - b.lv) < .02) b.lv = b.lane; if (b.flash > 0) b.flash--; if (b.inv > 0) b.inv--;
  const minX = D.arenaX + 90, maxX = LV.width - 90, S = spd();
  if (b.hp <= 0) {
    b.dying++; if (b.dying % 6 === 0) puff(b.x + (Math.random() - .5) * 90, b.y - 20 - Math.random() * 80, b.lane, '#ffb04a', 6, 4);
    if (b.dying === 90 && !LV.bossDead) { LV.bossDead = true; if (D.finale) { LV.princess.caged = false; sfx(700, .5, 'triangle', .06, 500); } else LV.portal = { x: LV.width - 180, l: 0 }; jingle([523, 659, 784, 1047, 1319], .1, 'triangle', .07); toast(D.finale ? 'هزمته! حرّر الأميرة — اقترب منها.' : 'هزمته! البوابة ظهرت — ادخلها للنجاة.', 4000); if (D.boss === 1 && !D.finale && !D.ice_boss) say(['آه… لقد هزمتني يا روا!', 'لكن الأميرة ليست هنا… إنها محبوسة في قلعتي البعيدة. هناك سنتواجه من جديد!'], 'ملك الطين'); for (let i = 0; i < 14; i++) LV.pick.push({ t: 'coin', x: b.x, y: b.y - 60, vx: (Math.random() - .5) * 8, vy: -7 - Math.random() * 4, l: 0, life: 800 }); }
    return;
  }
  if (!b.ph2 && b.hp <= Math.ceil(b.max / 2) && b.hp > 0) { b.ph2 = true; flash = .9; shake = 16; hitstop = 8; b.inv = 60; b.st = b.type === 1 ? 'walk' : 'hover'; b.stT = 0; sfx(70, 1.2, 'sawtooth', .09, -20); toast(b.type === 1 ? (b.ice ? 'ملك الجليد غاضب! احذر قفزاته وموجاته!' : 'ملك الطين غاضب! احذر قفزاته وموجاته!') : 'ملك الخفافيش يشحن طاقته! احذر العاصفة الدائرية!', 3500); puff(b.x, b.y - 60, b.lane, '#ff3a2a', 30, 5); }
  if (b.type === 1) {
    const dir = Math.sign(P.x - b.x) || 1; const fast = (b.hp <= 2 ? 1.2 : 1) * (b.ph2 ? 1.15 : 1);
    if (b.st === 'walk') { b.f = dir; b.x += dir * 1.3 * S; b.stT++; if (b.stT === 1 && b.lane !== P.lane) b.lane = P.lane; if (b.stT > (b.ph2 ? 90 : 130)) { b.lane = P.lane; b.alt++; if (b.ph2 && b.alt % 2 === 0) { b.st = 'leap'; b.stT = 0; b.sx = b.x; b.tx = clamp(P.x, minX, maxX); sfx(300, .4, 'square', .05, 400); } else { b.st = 'tele'; b.stT = 0; } } }
    else if (b.st === 'leap') { b.stT++; const k = Math.min(1, b.stT / 56); b.x = lerp(b.sx, b.tx, k * k * (3 - 2 * k)); b.y = GROUND - Math.sin(k * Math.PI) * 230; b.f = Math.sign(b.tx - b.sx) || b.f; if (b.stT === 56) { b.y = GROUND; shake = 18; hitstop = 5; sfx(60, .6, 'sawtooth', .09, -20); puff(b.x, GROUND - 10, b.lane, '#d8c8a8', 20, 5); for (const d2 of [-1, 1]) LV.projs.push({ type: 'wave', x: b.x + d2 * 40, y: GROUND - 10, vx: d2 * 4.2, vy: 0, g: 0, lane: b.lane, enemy: true, t: 0 }); if (b.lane === P.lane && Math.abs(b.x - P.x) < 70 && P.y > GROUND - 40) hurtPlayer(1, Math.sign(P.x - b.x) || 1); b.st = 'stun'; b.stT = 0; b.short = true; } }
    else if (b.st === 'tele') { b.stT++; b.f = dir; if (b.stT === 1) sfx(500, .3, 'square', .05, 300); if (b.stT > 42) { b.st = 'dash'; b.stT = 0; b.dir = dir; sfx(150, .5, 'sawtooth', .06, 100); } }
    else if (b.st === 'dash') { b.x += b.dir * 4.6 * fast * S; b.f = b.dir; b.stT++; if (b.stT % 5 === 0) puff(b.x - b.dir * 40, b.y - 4, b.lane, '#d8c8a8', 2, 1.5); if (b.x <= minX || b.x >= maxX) { b.x = clamp(b.x, minX, maxX); b.st = 'stun'; b.stT = 0; shake = 14; hitstop = 4; sfx(90, .4, 'sawtooth', .07, -30); puff(b.x, b.y - 40, b.lane, '#fff', 14, 3); } if (b.stT > 140) { b.st = 'walk'; b.stT = 0; } }
    else if (b.st === 'stun') { b.stT++; if (b.stT > (b.short ? 70 : 120)) { b.st = 'walk'; b.stT = 0; b.short = false; } }
    b.x = clamp(b.x, minX, maxX);
    if (b.hp <= 3 && b.t % 340 === 0) { const m = makeEnemy('beetle', minX + 100 + Math.random() * 600, Math.random() < .5 ? 0 : 1, minX, maxX); m.y = -40; m.fall = true; LV.enemies.push(m); }
    if (b.lane === P.lane && Math.abs(b.x - P.x) < 66) {
      if (P.vy > 0 && P.y < b.y - 58 && P.y > b.y - 125) { if (bossHit(b, 'stomp')) { P.vy = -13; P.on = false; P.dj = false; } }
      else if (b.st !== 'stun' && P.y > b.y - 90 && P.y <= b.y + 5) hurtPlayer(1, Math.sign(P.x - b.x));
    }
  } else {
    const S2 = S;
    if (b.st === 'enter') { b.y += 3; if (b.y >= 215) { b.y = 215; b.st = 'hover'; b.stT = 0; } }
    else if (b.st === 'hover') {
      b.stT++; b.x += clamp(P.x - b.x, -2.6, 2.6) * S2; b.lane = P.lane; b.f = Math.sign(P.x - b.x) || b.f; b.y = 215 + Math.sin(b.t * .06) * 10;
      if (b.hp <= 3 && b.stT === 1 && LV.enemies.filter(e => e.t === 'wisp' && !e.dead).length < 2) { for (let k = 0; k < 2; k++) { const w = makeEnemy('wisp', b.x + (k ? 160 : -160), k ? 1 : 0); w.hy = GROUND - 120; w.y = w.hy; LV.enemies.push(w); } toast('استدعى أرواحًا!', 1600); }
      if (b.stT > (b.ph2 ? 80 : 110)) { b.st = 'bolt'; b.stT = 0; const xs = b.ph2 ? [P.x - 340, P.x - 170, P.x, P.x + 170, P.x + 340] : [P.x - 170, P.x, P.x + 170]; b.bolts = xs.map((x, i) => ({ x: clamp(x, minX, maxX), l: b.ph2 ? (i % 2 ? 1 - P.lane : P.lane) : (i === 1 ? P.lane : (Math.random() < .5 ? 0 : 1)), hit: 0 })); }
    }
    else if (b.st === 'bolt') {
      b.stT++; b.y = 215 + Math.sin(b.t * .1) * 6;
      if (b.stT === 70) { sfx(120, .4, 'sawtooth', .08, -60); flash = .8; shake = 10; for (const bo of b.bolts) { bo.hit = 14; if (bo.l === P.lane && Math.abs(bo.x - P.x) < 28) hurtPlayer(1, Math.sign(P.x - bo.x) || 1); puff(bo.x, GROUND, bo.l, '#ffe34a', 10, 4); } }
      if (b.stT > 100) { if (b.ph2) { b.st = 'nova'; b.stT = 0; sfx(200, .6, 'sawtooth', .06, 500); } else { b.st = 'dive'; b.stT = 0; b.tx = clamp(P.x, minX, maxX); b.lane = P.lane; b.x = clamp(P.x + (Math.random() < .5 ? -320 : 320), minX, maxX); b.y = 170; } }
    }
    else if (b.st === 'nova') {
      b.stT++; b.y = 215 + Math.sin(b.t * .3) * 4; b.f = Math.sign(P.x - b.x) || b.f;
      if (b.stT === 40 || b.stT === 70) { const off = b.stT === 70 ? Math.PI / 10 : 0; for (let i = 0; i < 10; i++) { const a = off + i / 10 * Math.PI * 2; LV.projs.push({ type: 'spit', x: b.x, y: b.y - 40, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, g: 0, lane: b.lane, enemy: true, t: 0 }); } sfx(500, .3, 'sawtooth', .05, -300); shake = 6; }
      if (b.stT > 100) { b.st = 'dive'; b.stT = 0; b.tx = clamp(P.x, minX, maxX); b.lane = P.lane; b.x = clamp(P.x + (Math.random() < .5 ? -320 : 320), minX, maxX); b.y = 170; }
    }
    else if (b.st === 'dive') {
      b.stT++; b.f = Math.sign(b.tx - b.x) || 1;
      if (b.stT > 34) { const dx = b.tx - b.x, dy = GROUND - b.y, d = Math.hypot(dx, dy) || 1, v = (b.ph2 ? 11 : 9) * S2; b.x += dx / d * v; b.y += dy / d * v; if (b.y >= GROUND - 2) { b.y = GROUND; b.st = 'crash'; b.stT = 0; shake = 14; hitstop = 4; sfx(90, .4, 'sawtooth', .07, -30); puff(b.x, GROUND - 10, b.lane, '#fff', 16, 4); } }
      if (b.lane === P.lane && Math.abs(b.x - P.x) < 50 && Math.abs((b.y - 40) - pcy()) < 56) hurtPlayer(1, Math.sign(P.x - b.x));
    }
    else if (b.st === 'crash') { b.stT++; if (b.stT > 120) { b.st = 'rise'; b.stT = 0; } if (b.lane === P.lane && Math.abs(b.x - P.x) < 62 && P.vy > 0 && P.y < b.y - 40 && P.y > b.y - 120) { if (bossHit(b, 'stomp')) { P.vy = -13; P.on = false; } } }
    else if (b.st === 'rise') { b.y -= 4; if (b.y <= 215) { b.y = 215; b.st = 'hover'; b.stT = 0; } }
    for (const bo of b.bolts) if (bo.hit > 0) bo.hit--;
  }
}

/* ====================== الحلقة الرئيسية للتحديث ====================== */
function update() {
  t++; pollGamepad();
  if (state === 'play' && hitstop > 0) { hitstop--; return; }
  pq = Object.assign({}, Q); for (const k in Q) delete Q[k];
  if (state === 'dialog') { if (press('A') || press('J')) nextLine(); return; }
  if (state === 'pause') { if (press('P')) resumeGame(); return; }
  if (state === 'dying') { dyingT--; fade = clamp(1 - dyingT / 36, 0, 1); if (dyingT <= 0) respawn(); return; }
  if (state === 'done') { doneT++; const last = LV.i + 1 >= LEVELS.length; if (!last) { if (press('A') || press('J')) { if (doneT > 40) doneAdv = true; } fade = clamp((doneT - 190) / 40, 0, 1); if (doneT > 230 || doneAdv) advanceLevel(); } return; }
  if (state !== 'play') return;
  if (press('P')) { pauseGame(); return; }
  if (hitstop > 0) { hitstop--; return; }
  LV.stats.time++; LV.idle++; if (LV.bannerT > 0) LV.bannerT--;
  if (fade > 0) fade = Math.max(0, fade - .04);
  if (LV.def.ice && !SAVE.suit.fur) {
    if (P.frozen > 0) { pq = {}; P.frozen--; P.idle = 0; P.inv = Math.max(P.inv, 2); if (P.frozen === 0) { puff(P.x, P.y - 20, P.lane, '#cfefff', 14, 3); sfx(900, .15, 'triangle', .05, 300); toast('ذاب الجليد! تحرّك ولا تقف طويلًا.', 1600); } }
    else if (P.on && Math.abs(P.x - (P.px === undefined ? P.x : P.px)) < .05) { P.idle = (P.idle || 0) + 1; if (P.idle === 120) toast('البرد قارس! تحرّك وإلا ستتجمّد…', 1600); if (P.idle % 20 === 0 && P.idle > 100) puff(P.x + P.f * 8, P.y - 38, P.lane, '#e8faff', 2, 1); if (P.idle >= 180) { P.frozen = 120; P.idle = 0; sfx(1100, .3, 'triangle', .05, -700); shake = 5; toast('تجمّد روا! معطف الفرو يمنع هذا.', 1800); } }
    else P.idle = 0;
    P.px = P.x;
  } else { P.idle = 0; P.frozen = 0; }
  if (LV.water) updateWater(); updatePuzzles(); updateCrates(); updatePlayer(); updateHazards();
  for (const e of LV.enemies) { if (e.fall) { e.vy += .5; e.y += e.vy; if (e.y >= GROUND) { e.y = GROUND; e.vy = 0; e.fall = false; } e.lv += (e.lane - e.lv) * .15; continue; } updateEnemy(e); }
  LV.enemies = LV.enemies.filter(e => !e.dead);
  if (P.hold) { const e = P.hold; e.x = P.x; e.y = P.y - 58; e.lane = P.lane; e.lv = P.lv; }
  updateProjs(); updatePickups(); bossLoop();
  if (LV.princess && LV.bossDead && !LV.princess.done && state === 'play' && Math.abs(P.x - LV.princess.x) < 120) startFinale();
  // الوصول إلى البوابة
  if (LV.portal && Math.abs(P.x - LV.portal.x) < 34 && (!LV.def.boss || LV.bossDead)) finishLevel();
  for (const p of LV.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g === undefined ? .15 : p.g; p.life--; } LV.parts = LV.parts.filter(p => p.life > 0);
  for (const p of LV.pops) { p.y -= .6; p.life--; } LV.pops = LV.pops.filter(p => p.life > 0);
  if (LV.comboT > 0) LV.comboT--; else LV.comboN = 0;
  if (shake > 0) shake *= .85; if (flash > 0) flash = Math.max(0, flash - .04);
  // تقدّم وتلميح
  if (P.x > LV.maxX + 40) { LV.maxX = P.x; LV.idle = Math.min(LV.idle, 200); }
  updateCompanion();
  const target = LV.inSecret ? clamp(P.x + P.f * 60 - W * .45, LV.sec.rx0 - 100, LV.sec.rx1 + 100 - W) : clamp(P.x + P.f * 60 - W * .45, 0, LV.width - W);
  cam += (target - cam) * .1;
  updateHud();
}
function hintTarget() {
  const D = LV.def;
  if (D.npc && !LV.accepted) return { x: D.npc.x, l: D.npc.l };
  const nb = LV.berries.filter(b => !b.got); if (LV.accepted && nb.length && D.berries) { nb.sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x)); return { x: nb[0].x, l: nb[0].l }; }
  const c = LV.chests.find(c => !c.open && !(D.theme === 'forest' && c.give === 'cloak' && !LV.levers[0].on)); if (c && D.theme !== 'forest' && c.x > P.x - 80) return { x: c.x, l: c.l };
  for (const l of LV.levers) if (!l.on && l.x > P.x - 100) return { x: l.x, l: l.l };
  for (const p of LV.plates) if (!p.on && LV.crates[0]) return { x: LV.crates[0].x, l: LV.crates[0].l };
  for (const s of LV.switches) if (!s.on) return { x: s.x, l: s.l };
  for (const k of LV.keys) if (!k.got && LV.breakables.every(b => b.dead)) return { x: k.x, l: k.l };
  const br = LV.breakables.find(b => !b.dead); if (br && br.x > P.x - 60) return { x: br.x, l: 0 };
  if (D.boss && !LV.bossDead) return { x: D.boss === 1 ? (D.arenaX + 300) : (D.arenaX + 300), l: 0 };
  if (LV.portal) return { x: LV.portal.x, l: 0 };
  return { x: P.x + 400, l: 0 };
}
function updateCompanion() {
  const c = LV.comp; let tx = P.x - P.f * 34, ty = P.y - 78 + Math.sin(t * .06) * 6, hintOn = LV.idle > 620;
  if (hintOn) { const h = hintTarget(); LV.hint = h; const dx = h.x - P.x, k = clamp(dx, -140, 140); tx = P.x + k; ty = P.y - 90 + Math.sin(t * .15) * 10; if (t % 70 === 0) toast('نوري يدلّك على الطريق ✨', 1200); }
  else LV.hint = null;
  c.x += (tx - c.x) * (hintOn ? .06 : .09); c.y += (ty - c.y) * .09;
}

function startFinale() {
  const pr = LV.princess; pr.done = true; releaseAll(); pr.friends = true;
  say([['الأميرة', 'روا! كنتُ واثقة أنك ستأتي… شكرًا لك أيها المحارب الشجاع!'], ['روا', 'أنتِ بخير يا أميرة؟ لقد انتهى كل شيء، ملك الطين لن يؤذي أحدًا بعد اليوم.'],
    ['مارا', 'كنتُ أعلم أنك ستفعلها يا روا! رأيتُ الشجاعة في عينيك منذ أول لقاء.'], ['لولي', 'وأنا سعيدة لأني رافقتك في كل خطوة، يا صديقي!'],
    ['الأميرة', 'هيا نعد إلى المملكة معًا… الاحتفال بانتظارنا!']], 'الأميرة', () => { jingle([523, 659, 784, 1047, 1319, 1568], .12, 'triangle', .07); finishLevel(); });
}

/* ====================== نهاية المرحلة ====================== */
function finishLevel() {
  if (state !== 'play') return; setState('done'); doneT = 0;
  const s = LV.stats, i = LV.i, st = 1 + (s.gems >= 3 ? 1 : 0) + (s.coins >= Math.ceil(s.placed * .7) ? 1 : 0);
  const secs = Math.floor(s.time / 60), par = LEVELS[i].par || 150; s.secs = secs; s.par = par; s.medal = secs <= par ? 3 : secs <= par * 1.4 ? 2 : 1;
  s.newBest = !SAVE.bestTime[i] || secs < SAVE.bestTime[i]; if (s.newBest) SAVE.bestTime[i] = secs; SAVE.medal[i] = Math.max(SAVE.medal[i] || 0, s.medal);
  if (s.gems >= 3 && !SAVE.gemLv[i]) { SAVE.gemLv[i] = 1; s.heartUp = true; P.hp = maxHp(); hudDirty = true; }
  s.stars = st; SAVE.stars[i] = Math.max(SAVE.stars[i] || 0, st); SAVE.unlocked = Math.max(SAVE.unlocked, Math.min(LEVELS.length, i + 2)); save();
  jingle([523, 659, 784, 1047, 784, 1047, 1319], .1, 'triangle', .07); showDone();
}
