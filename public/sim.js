// Toybox Tag: room layout + movement rules. No graphics and no browser APIs in here,
// so the multiplayer server can run this exact file later.
import { MAPS } from './maps.js';
export const TICK = 1 / 60;
export const T = { // tune the feel here
  run: 8, groundAccel: 70, airAccel: 32, friction: 60,
  gravity: 30, jump: 12, cutJump: 0.5, maxFall: 24,
  kickOut: 8.5, kickUp: 12.2, kickFade: 0.25, kickLock: 0.16, slideFall: 3,
  coyote: 0.1, buffer: 0.13, step: 0.45,
  itSpeed: 1.27, heatSpeed: .3, heatJump: .14, heatSlip: .8,
  swing: .22, hitCd: .6, // how long a hit stays live, and the wait before the next one
  fly: 11, flyAccel: 5,
  swatPush: 19, dazed: 1.1,
  buzzRange: 3.2, buzzPush: 11, buzzCd: 1.5, markRange: 14, markTime: 3, markCd: 6
};
// The map in play. useMap() is called before every step, so rooms with different maps can share one server.
export let M = MAPS.bedroom, boxes = M.boxes, ROOM = M.room, clock = 0, level = -9;
export const lab = { quiet: false, level: null }; // for the tool that maps routes for bots
export function useMap(id, t) { M = MAPS[id] || MAPS.bedroom; boxes = M.boxes; ROOM = M.room; clock = t; if (!M.water) { level = -9; return; } level = lab.level ?? waterAt(M.water, t).y; for (const b of boxes) if (b.f !== undefined) { const d = Math.max(0, level - M.drafts[b.f]); b.y0 = b.r0 + d; b.y1 = b.r1 + d; } }
export function waterAt(w, t) { let u = t - w.wait; if (u < 0) return { y: 0, on: 'dry' }; u %= w.rise + w.full + w.drain + w.dry; const e = k => k * k * (3 - 2 * k); if (u < w.rise) return { y: w.high * e(u / w.rise), on: 'rise' }; u -= w.rise; if (u < w.full) return { y: w.high, on: 'full' }; u -= w.full; if (u < w.drain) return { y: w.high * (1 - e(u / w.drain)), on: 'drain' }; return { y: 0, on: 'dry' }; }
export const padAt = (d, t) => { if (d.always) return { on: true, heat: 0 }; const u = ((t - d.off) % d.period + d.period) % d.period; return { on: u < d.on, heat: Math.max(0, 1 - (d.period - u) / 1.6) }; }; // heat: 0..1 warning just before it fires
export const bubbleAt = (m, t) => Math.floor(t / 7) % m.bubbles.length;
// Tall grass: a hit cuts it, one square at a time, and it grows back. cut: { square: time it was cut }, kept by each round.
export const GROW = 15; export let cut = {}; export const setCut = c => { cut = c || {}; };
export const square = (x, z) => Math.floor(x + ROOM.x) + Math.floor(z + ROOM.z) * ROOM.x * 2;
const patch = (x, z) => !!M.grass && M.grass.some(g => x > g[0] && x < g[1] && z > g[2] && z < g[3]);
export const inGrass = p => p.y < .8 && patch(p.x, p.z) && !(clock - cut[square(p.x, p.z)] < GROW - 1);
export function mow(p, t) { // squares cut by one swing: a fan in front of the toy
  const out = []; if (!M.grass || p.y > 1.2) return out; const a = p.aim, f = p.face;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = Math.floor(p.x) + i + .5, z = Math.floor(p.z) + j + .5; if (!patch(x, z)) continue; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; if (d > 2.9 || d > .95 && Math.max(dx * Math.sin(a) + dz * Math.cos(a), dx * Math.sin(f) + dz * Math.cos(f)) / d < .25) continue; const q = square(x, z); if (!(t - cut[q] < GROW - 1)) out.push(q); cut[q] = Math.round(t * 10) / 10; } return out; }

const SIZE = { toy: [.36, 1.15], fly: [.22, .4] };
export function makePlayer(x, y, z) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, face: Math.PI, mode: 'toy', ground: false, coyote: 0, buf: 0, held: false,
    wx: 0, wz: 0, wallT: 0, sliding: false, lx: 0, lz: 0, kicks: 0, lock: 0, buzzCd: 0, markCd: 0, marked: 0, it: false, heat: 0, swing: 0, hitCd: 0, aim: 0, dazed: 0, tele: 0, hops: 0, spray: 0, wet: false, ev: '', g: 1, k: 1 }; // g: gravity, k: size (surprise rounds change them)
}
export function hitBox(p, x, y, z, skip = 0) {
  const K = p.k || 1, r = SIZE[p.mode][0] * K, h = SIZE[p.mode][1] * K, e = 1e-4;
  for (const b of boxes) if (x + r > b.x0 + e && x - r < b.x1 - e && z + r > b.z0 + e && z - r < b.z1 - e && y + h > b.y0 + e && y + skip < b.y1 - e) return b;
  return null;
}
function slideXZ(p, ax, d) {
  const r = SIZE[p.mode][0] * (p.k || 1), z = ax === 'z'; let b, hit = 0; p[ax] += d;
  for (let i = 0; i < 6 && (b = hitBox(p, p.x, p.y, p.z)); i++) {
    if (p.mode === 'toy' && (p.ground || p.vy < 3) && b.y1 - p.y <= T.step && !hitBox(p, p.x, b.y1, p.z)) { p.y = b.y1; continue; }
    p[ax] = d > 0 ? (z ? b.z0 : b.x0) - r : (z ? b.z1 : b.x1) + r; hit = d > 0 ? 1 : -1;
  }
  if (hit) p['v' + ax] = 0;
  return hit;
}
function moveY(p, d) {
  const h = SIZE[p.mode][1] * (p.k || 1); let b, hit = 0; p.y += d;
  for (let i = 0; i < 6 && (b = hitBox(p, p.x, p.y, p.z)); i++) { p.y = d > 0 ? b.y0 - h : b.y1; hit = d > 0 ? 1 : -1; }
  if (hit) p.vy = 0;
  return hit;
}
const toward = (v, t, m) => v < t ? Math.min(t, v + m) : Math.max(t, v - m);
// input: { x, z: wanted direction in the world (length 0..1), y: fly up/down, jump, hit, aim: camera direction }
export function step(p, inp, dt = TICK) {
  p.ev = '';
  for (const k of ['buzzCd', 'markCd', 'marked', 'lock', 'swing', 'hitCd', 'dazed', 'tele', 'spray', 'wallT', 'coyote', 'buf']) p[k] = Math.max(0, p[k] - dt);
  if (p.mode === 'fly') {
    if (p.dazed) inp = { x: 0, y: -.35, z: 0 }; // swatted: tumbles away and can't steer for a moment
    const s = T.fly, k = 1 - Math.exp(-(p.dazed ? 1.5 : T.flyAccel) * dt);
    p.vx += (inp.x * s - p.vx) * k; p.vz += (inp.z * s - p.vz) * k; p.vy += (inp.y * s - p.vy) * k;
    slideXZ(p, 'x', p.vx * dt); slideXZ(p, 'z', p.vz * dt); moveY(p, p.vy * dt);
    if (inp.x || inp.z) p.face = Math.atan2(inp.x, inp.z);
    return;
  }
  // heat (0..1) is the potato getting hotter: faster and springier, but slidey
  const H = p.heat, boost = p.it ? T.itSpeed + T.heatSpeed * H : 1, slip = p.ground && slick(p), grip = (1 - T.heatSlip * H) * (slip ? .1 : 1), deep = level - p.y; p.wet = deep > .45 && inWater(p);
  const mv = Math.hypot(inp.x, inp.z), sp = T.run * boost * (p.wet ? (deep > .7 ? .66 : .82) : slip ? 1.12 : 1);
  if (inp.hit && !p.hitCd) { p.hitCd = T.hitCd; p.swing = T.swing; p.aim = Number.isFinite(inp.aim) ? inp.aim : p.face; if (mv <= .1) p.face = p.aim; }
  let a = p.ground ? (mv > .1 ? T.groundAccel : T.friction) * grip : (mv > .1 ? T.airAccel : 6);
  if (p.lock) a = 0;
  const tx = inp.x * sp, tz = inp.z * sp, dx = tx - p.vx, dz = tz - p.vz, dl = Math.hypot(dx, dz), m = Math.min(1, a * dt / (dl || 1));
  p.vx += dx * m; p.vz += dz * m;
  if (inp.jump && !p.held) p.buf = T.buffer;
  if (!inp.jump && p.held && p.vy > 0 && !p.lock) p.vy *= T.cutJump;
  p.held = !!inp.jump;
  if (p.buf && (p.ground || p.coyote)) { p.vy = T.jump * (1 + T.heatJump * H) * (p.wet ? .9 : 1); p.ground = false; p.coyote = p.buf = 0; p.ev = 'jump'; }
  else if (p.buf && p.wallT) {
    const same = p.kicks && p.lx === p.wx && p.lz === p.wz; p.kicks = same ? p.kicks + 1 : 1; p.lx = p.wx; p.lz = p.wz;
    p.vx = p.wx * T.kickOut + (p.wx ? 0 : p.vx * .8); p.vz = p.wz * T.kickOut + (p.wz ? 0 : p.vz * .8);
    p.vy = T.kickUp * Math.max(.2, 1 - T.kickFade * (p.kicks - 1)); // same wall gets weaker, so use two walls to climb
    p.face = Math.atan2(p.vx, p.vz); p.lock = T.kickLock; p.wallT = p.buf = 0; p.ev = 'kick';
  }
  const float = p.wet && deep > .7 && p.vy < 4; // swimming: bob at chest height
  if (float) p.vy += ((deep - .75) * 7 - p.vy) * Math.min(1, dt * 7); else p.vy = Math.max(-T.maxFall, p.vy - T.gravity * (p.g || 1) * dt);
  if (p.sliding && p.vy < -T.slideFall) p.vy = -T.slideFall;
  const was = p.ground, fall = p.vy;
  slideXZ(p, 'x', p.vx * dt); slideXZ(p, 'z', p.vz * dt);
  p.ground = moveY(p, p.vy * dt) < 0 || float && Math.abs(level - .75 - p.y) < .35;
  if (p.ground) { p.kicks = 0; p.wallT = 0; if (!was && fall < -7) p.ev = 'land'; } else if (was && p.vy <= 0) p.coyote = T.coyote;
  p.sliding = false;
  if (!p.ground) { let best = -2;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (hitBox(p, p.x - nx * .16, p.y + .1, p.z - nz * .16, .4)) {
      const into = -(inp.x * nx + inp.z * nz); if (into > best && !(p.lock && nx === p.lx && nz === p.lz)) { best = into; p.wx = nx; p.wz = nz; p.wallT = .1; } }
    p.sliding = best > .3 && p.vy < 0;
  }
  if (!lab.quiet) gadgets(p, inp, dt);
  if (mv > .1 && !p.lock) { let d = Math.atan2(inp.x, inp.z) - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += d * Math.min(1, dt * 14); }
}
const inWater = p => { const w = M.water; return !!w && p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1; };
function slick(p) { if (M.slick) for (const s of M.slick) if (Math.abs(p.y - s.y) < .15 && Math.hypot(p.x - s.x, p.z - s.z) < s.r) return true; if (M.slickFloat !== undefined) for (const b of boxes) if (b.f === M.slickFloat && Math.abs(p.y - b.y1) < .1 && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return true; return false; }
// the working parts of each map. They depend only on the round's clock, so every player sees the same thing
function gadgets(p, inp, dt) {
  if (M.pads) for (const d of M.pads) if (p.ground && Math.abs(p.y - d.y) < .3 && Math.hypot(p.x - d.x, p.z - d.z) < d.r && padAt(d, clock).on) { p.vy = d.held && inp.jump ? d.held : d.v; if (d.vx !== undefined) { p.vx = d.vx; p.vz = d.vz; p.lock = d.lock; } p.ground = false; p.coyote = p.buf = 0; p.held = true; p.kicks = 0; p.lx = p.lz = 0; p.ev = d.kind; if (!d.lock) p.lock = .12; return; }
  if (M.holes && p.ground && !p.tele && p.y < .1) for (let i = 0; i < M.holes.length; i++) if (Math.hypot(p.x - M.holes[i][0], p.z - M.holes[i][1]) < .95) { const n = M.holes.length, h = M.holes[(i + 1 + p.hops++ % (n - 1)) % n], l = Math.hypot(h[0], h[1]); p.x = h[0]; p.z = h[1]; p.y = .05; p.vx = -h[0] / l * 5; p.vz = -h[1] / l * 5; p.vy = 12; p.lock = .3; p.ground = false; p.held = true; p.coyote = 0; p.tele = 1.4; p.ev = 'hole'; return; }
  const s = M.sprinkler; if (s && !p.spray && p.y < 1.8) { const x = p.x - s.x, z = p.z - s.z, d = Math.hypot(x, z), a = clock * s.w; if (d > .9 && d < s.len) for (const o of [0, Math.PI]) { const c = Math.cos(a + o), n = Math.sin(a + o); if (x * c + z * n > 0 && Math.abs(x * n - z * c) < .5) { p.vx += -n * 9 + c * 4; p.vz += c * 9 + n * 4; p.vy = 7.5; p.lock = .25; p.ground = false; p.coyote = 0; p.spray = .9; p.ev = 'spray'; return; } } }
  if (M.water && inWater(p)) { const w = waterAt(M.water, clock).on;
    if (level > 1.6) { const b = M.bubbles[bubbleAt(M, clock)]; if (Math.hypot(p.x - b[0], p.z - b[1]) < 1.5 && p.y < level + 3.4) { if (p.vy < 6) p.ev = 'bubble'; p.vy = Math.max(p.vy, 9.5); p.ground = false; p.kicks = 0; } }
    if (w === 'drain' && p.wet) { const x = M.drain.x - p.x, z = M.drain.z - p.z, d = Math.hypot(x, z) || 1, k = 13 * Math.min(1, d / 3) * dt; p.vx += (x / d * .9 - z / d * .55) * k; p.vz += (z / d * .9 + x / d * .55) * k; } }
}
// The bedroom's toy train circles the rug. Its place depends only on the round's clock too.
export function trainCar(t, i) { const T = M.train, a = (t * T.speed - i * T.gap) / T.r; return { x: T.x + Math.cos(a) * T.r, z: T.z + Math.sin(a) * T.r, face: Math.atan2(-Math.sin(a), Math.cos(a)) }; }
export function trainBump(p, t) { // running into it bounces you up and off the track
  const T = M.train; if (!T || p.mode !== 'toy' || p.y > .75 || p.vy > 1) return false;
  for (let i = 0; i < T.cars; i++) { const c = trainCar(t, i); if (Math.hypot(p.x - c.x, p.z - c.z) > .74) continue; const x = p.x - T.x, z = p.z - T.z, d = Math.hypot(x, z) || 1, s = d > T.r ? 1 : -1; p.vx += x / d * s * 5; p.vz += z / d * s * 5; p.vy = 9.5; p.ground = false; p.coyote = 0; return true; } return false; }
// fly tricks
export function buzz(fly, others) {
  if (fly.buzzCd) return 0; fly.buzzCd = T.buzzCd; let n = 0;
  for (const o of others) { const x = o.x - fly.x, y = o.y + .6 - fly.y, z = o.z - fly.z, d = Math.hypot(x, y, z);
    if (o.mode === 'toy' && d < T.buzzRange) { const h = Math.hypot(x, z) || 1; o.vx += x / h * T.buzzPush; o.vz += z / h * T.buzzPush; o.vy = 5; o.ground = false; n++; } }
  return n;
}
export function mark(fly, others) {
  if (fly.markCd) return null; let best = null, bd = T.markRange;
  for (const o of others) { const d = Math.hypot(o.x - fly.x, o.y - fly.y, o.z - fly.z); if (o.mode === 'toy' && d < bd) { bd = d; best = o; } }
  if (best) { best.marked = T.markTime; fly.markCd = T.markCd; }
  return best;
}
// distance along a ray before it meets furniture (camera)
export function rayDist(o, d, max, pad = .2) {
  let best = max;
  for (const b of boxes) { let t0 = 0, t1 = best;
    for (const k of ['x', 'y', 'z']) { const lo = b[k + '0'] - pad, hi = b[k + '1'] + pad;
      if (Math.abs(d[k]) < 1e-8) { if (o[k] < lo || o[k] > hi) { t1 = -1; break; } continue; }
      let a = (lo - o[k]) / d[k], c = (hi - o[k]) / d[k]; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) break; }
    if (t0 <= t1 && t0 > 0) best = t0; }
  return best;
}
