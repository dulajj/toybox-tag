// Toybox Tag: room layout + movement rules. No graphics and no browser APIs in here,
// so the multiplayer server can run this exact file later.
export const TICK = 1 / 60;
export const ROOM = { x: 25, z: 20, h: 22 };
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
export const boxes = [];
let ox = 0, oz = 0; // shifts each group of furniture to its wall
const at = (x, z) => { ox = x; oz = z; };
// x,z = centre, y = bottom. look = { c: colour, t: texture, r: rounded, hide }
function box(x, y, z, w, h, d, c, look = {}) {
  x += ox; z += oz;
  boxes.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, c, ...look });
}
const span = (x0, x1, y0, y1, z0, z1, c, look) => box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, look);
const { x: X, z: Z, h: H } = ROOM, inv = { hide: 1 };
span(-X, X, -2, 0, -Z, Z, '', inv); span(-X, X, H, H + 2, -Z, Z, '', inv);
span(-X - 2, -X, 0, H, -Z, Z, '', inv); span(X, X + 2, 0, H, -Z, Z, '', inv);
span(-X, X, 0, H, -Z - 2, -Z, '', inv); span(-X, X, 0, H, Z, Z + 2, '', inv);
const wood = '#b9713a', dark = '#8a4f28', cream = '#f4e6cb', red = '#d8412f', blue = '#2c6fb7', yel = '#f5b82e', grn = '#3f9a55';
// bed
at(-5, -4);
for (const x of [-19.3, -9.7]) for (const z of [-14.6, 5.3]) box(x, 0, z, 1, 2.3, 1, dark);
span(-20, -9, 2.3, 3.4, -15.2, 6, wood); span(-19.8, -9.2, 3.4, 5.4, -15.1, 5.8, '#fff8ea', { r: .3 });
span(-19.95, -9.05, 3.6, 5.6, -7, 5.9, red, { r: .3, t: 'quilt' });
span(-18.6, -10.4, 5.4, 6.4, -14.6, -10.6, '#ffffff', { r: .45 });
span(-20, -9, 0, 9, -16, -15.2, wood); box(-15.8, 5.6, 1, 3.4, 1.6, 3.4, yel, { r: .5 });
// books stepping up to the bed
span(-8.6, -5.2, 0, .9, -4, 0, blue, { t: 'book' }); span(-8.6, -5.6, .9, 1.7, -3.8, -.4, yel, { t: 'book' });
span(-8.6, -6.4, 1.7, 3.5, -3.6, -1, grn, { t: 'book' });
// window sill
span(-20, -18.4, 9, 9.4, -8, 3, cream);
at(0, -4);
// desk with open drawers
span(-6, 10, 7.8, 8.4, -16, -9, wood); span(-6, -5.3, 0, 7.8, -16, -9.4, dark);
span(5, 10, 0, 7.8, -16, -9.6, wood);
[[.3, 2.1, -5.8], [2.5, 4.2, -7.2], [4.6, 6.3, -8.5]].forEach(([a, b, z]) => span(5.3, 9.7, a, b, -9.6, z, cream, { knob: 1 }));
span(-1.2, 4.2, 9.2, 12.3, -12.7, -12.1, '#22252b', { t: 'screen' }); span(.6, 2.4, 8.4, 8.7, -13.4, -11.8, '#3a3f49'); span(1.2, 1.8, 8.7, 9.4, -13, -12.7, '#3a3f49');
span(5, 8.4, 8.4, 9.3, -15.6, -12.8, red, { t: 'book' }); span(5.2, 8, 9.3, 10.3, -15.5, -13, blue, { t: 'book' });
span(-.6, 3.2, 8.4, 8.65, -11.6, -10, cream, { t: 'keys' });
box(-4, 8.4, -12, 1.6, 2, 1.6, grn, { cup: 1 });
// chair
span(-4, 1, 4.2, 4.9, -8, -3.4, blue, { r: .2 }); span(-4, 1, 6, 10, -3.9, -3.4, blue, { r: .2 });
for (const x of [-3.7, .7]) { box(x, 0, -7.7, .5, 4.2, .5, dark); box(x, 0, -3.7, .5, 6, .5, dark); }
// wall shelf
span(-8, 6, 13.6, 14, -16, -13.2, wood); box(-6.5, 14, -14.8, 1.6, 1.6, 1.6, yel, { t: 'B' }); box(3.8, 14, -14.8, 2, 2, 2, red, { t: 'A' });
// wardrobe
at(5, 0);
span(14, 20, 0, 15, -11, -1, '#3b8c92', { t: 'doors' });
// bookcase (the gap beside the wardrobe is a wall-jump chute)
span(15.6, 20, 0, 17, 2, 2.4, wood); span(15.6, 20, 0, 17, 13.6, 14, wood); span(19.7, 20, 0, 17, 2.4, 13.6, dark);
for (let i = 0; i < 6; i++) span(15.6, 19.7, i * 3.32, i * 3.32 + .4, 2.4, 13.6, wood);
const bc = [red, blue, yel, grn, cream, '#7a4ea3', '#e97b2e'];
[[0, 9], [1, 5], [2, 8], [3, 6], [4, 9]].forEach(([s, n]) => { let z = s % 2 ? 6.2 : 2.6;
  for (let i = 0; i < n; i++) { const w = .55 + (i * 7 + s * 3) % 4 * .12, h = 2 + (i * 5 + s) % 4 * .22;
    span(17.2, 19.6, s * 3.32 + .4, s * 3.32 + .4 + h, z, z + w - .04, bc[(i * 3 + s) % 7], { t: 'spine' }); z += w; } });
// ledges up the front of the bookcase
span(14, 15.6, 8.5, 8.8, 3, 5.2, yel); span(14, 15.6, 11.85, 12.15, 9, 11.2, yel); span(14, 15.6, 15.1, 15.4, 3, 5.2, yel);
at(0, 3);
// two standing books: practice wall jumps between them
span(-6.6, -5.7, 0, 8, 8.6, 13, blue, { t: 'book2' }); span(-2.9, -2, 0, 8, 8.6, 13, red, { t: 'book2' });
// toy chest
at(-5, 4);
span(-19, -11.6, 0, .4, 8.6, 15, dark); span(-19, -18.5, .4, 4, 8.6, 15, yel); span(-12.1, -11.6, .4, 4, 8.6, 15, yel);
span(-18.5, -12.1, .4, 4, 8.6, 9.1, yel); span(-18.5, -12.1, .4, 4, 14.5, 15, yel); box(-17, .4, 13, 2, 2, 2, red, { t: 'C' });
box(-10.2, 0, 11, 2, 2, 2, grn, { t: 'D' });
// cardboard tunnel
at(0, 4);
span(3, 11, 3.8, 4, 8, 13.4, '#c99a62', { t: 'card' }); span(3, 11, 0, 3.8, 8, 8.2, '#c99a62', { t: 'card' }); span(3, 11, 0, 3.8, 13.2, 13.4, '#c99a62', { t: 'card' });
// blocks on the rug
at(0, 0);
box(5, 0, 1, 2, 2, 2, red, { t: 'T' }); box(7.1, 0, 1.2, 2, 2, 2, blue, { t: 'O' }); box(9.2, 0, .9, 2, 2, 2, yel, { t: 'Y' });
box(6.1, 2, 1.1, 2, 2, 2, grn, { t: 'S' }); box(8.2, 2, 1, 2, 2, 2, cream, { t: 'E' }); box(7.1, 4, 1.05, 2, 2, 2, red, { t: 'G' });
box(-9, 0, 4.2, 2, 2, 2, blue, { t: 'K' });

// stool
span(-13.5, -9.5, 4, 4.5, 6, 10, yel, { r: .2 }); for (const x of [-13.1, -9.9]) for (const z of [6.4, 9.6]) box(x, 0, z, .45, 4, .45, dark);
// dollhouse, open at the front, with a way up inside
const pink = '#ef8fa8', wht = '#fff4dc';
span(13.6, 13.9, 0, 12.6, -19.6, -14.4, pink); span(22.1, 22.4, 0, 12.6, -19.6, -14.4, pink); span(13.9, 22.1, 0, 12.6, -19.9, -19.6, pink);
span(13.9, 19.7, 4, 4.3, -19.6, -14.4, wht); span(16.3, 22.1, 8.3, 8.6, -19.6, -14.4, wht); span(13.4, 19.7, 12.6, 12.9, -19.9, -14, red);
span(20, 22.1, 0, 2.1, -19.6, -17, yel); span(13.9, 16, 4.3, 6.4, -19.6, -17, blue, { r: .1 }); span(20, 22.1, 8.6, 10.7, -19.6, -17, grn);
// board games
span(13.4, 19, 0, 1.3, 13.8, 19, '#7a4ea3', { t: 'book' }); span(14, 18.6, 1.3, 2.5, 14.4, 18.8, '#e97b2e', { t: 'book' }); span(14.6, 17.6, 2.5, 4.4, 15.4, 18.4, '#26a09a', { t: 'book' });
// loose blocks
box(-5.6, 0, -6, 2, 2, 2, '#e97b2e', { t: 'P' }); box(14.5, 0, -7.5, 2, 2, 2, grn, { t: 'D' }); box(15.4, 0, 6, 2, 2, 2, red, { t: 'A' });

export const SPAWN = { x: 0, y: 0, z: 5 };
export const stars = [[-19.5, .9, -12], [-19.5, 1.1, 15.5], [-6.15, 8.8, 13.8], [1.5, 9.2, -19.2], [-1, 14.8, -18.6], [-24.2, 10.2, -9], [22, 15.8, -6], [22.5, 17.9, 8]];
export const dummies = [[7, 0, 14.6, '#8e5bd0'], [-18, 0, -6, '#35a55b'], [22.6, 15, -3, '#f08a24']];

const SIZE = { toy: [.36, 1.15], fly: [.22, .4] };
export function makePlayer(x, y, z) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, face: Math.PI, mode: 'toy', ground: false, coyote: 0, buf: 0, held: false,
    wx: 0, wz: 0, wallT: 0, sliding: false, lx: 0, lz: 0, kicks: 0, lock: 0, buzzCd: 0, markCd: 0, marked: 0, it: false, heat: 0, swing: 0, hitCd: 0, aim: 0, dazed: 0, ev: '' };
}
export function hitBox(p, x, y, z, skip = 0) {
  const [r, h] = SIZE[p.mode], e = 1e-4;
  for (const b of boxes) if (x + r > b.x0 + e && x - r < b.x1 - e && z + r > b.z0 + e && z - r < b.z1 - e && y + h > b.y0 + e && y + skip < b.y1 - e) return b;
  return null;
}
function slideXZ(p, ax, d) {
  const [r] = SIZE[p.mode], z = ax === 'z'; let b, hit = 0; p[ax] += d;
  for (let i = 0; i < 6 && (b = hitBox(p, p.x, p.y, p.z)); i++) {
    if (p.mode === 'toy' && (p.ground || p.vy < 3) && b.y1 - p.y <= T.step && !hitBox(p, p.x, b.y1, p.z)) { p.y = b.y1; continue; }
    p[ax] = d > 0 ? (z ? b.z0 : b.x0) - r : (z ? b.z1 : b.x1) + r; hit = d > 0 ? 1 : -1;
  }
  if (hit) p['v' + ax] = 0;
  return hit;
}
function moveY(p, d) {
  const [, h] = SIZE[p.mode]; let b, hit = 0; p.y += d;
  for (let i = 0; i < 6 && (b = hitBox(p, p.x, p.y, p.z)); i++) { p.y = d > 0 ? b.y0 - h : b.y1; hit = d > 0 ? 1 : -1; }
  if (hit) p.vy = 0;
  return hit;
}
const toward = (v, t, m) => v < t ? Math.min(t, v + m) : Math.max(t, v - m);
// input: { x, z: wanted direction in the world (length 0..1), y: fly up/down, jump, hit, aim: camera direction }
export function step(p, inp, dt = TICK) {
  p.ev = '';
  for (const k of ['buzzCd', 'markCd', 'marked', 'lock', 'swing', 'hitCd', 'dazed', 'wallT', 'coyote', 'buf']) p[k] = Math.max(0, p[k] - dt);
  if (p.mode === 'fly') {
    if (p.dazed) inp = { x: 0, y: -.35, z: 0 }; // swatted: tumbles away and can't steer for a moment
    const s = T.fly, k = 1 - Math.exp(-(p.dazed ? 1.5 : T.flyAccel) * dt);
    p.vx += (inp.x * s - p.vx) * k; p.vz += (inp.z * s - p.vz) * k; p.vy += (inp.y * s - p.vy) * k;
    slideXZ(p, 'x', p.vx * dt); slideXZ(p, 'z', p.vz * dt); moveY(p, p.vy * dt);
    if (inp.x || inp.z) p.face = Math.atan2(inp.x, inp.z);
    return;
  }
  // heat (0..1) is the potato getting hotter: faster and springier, but slidey
  const H = p.heat, boost = p.it ? T.itSpeed + T.heatSpeed * H : 1, grip = 1 - T.heatSlip * H;
  const mv = Math.hypot(inp.x, inp.z), sp = T.run * boost;
  if (inp.hit && !p.hitCd) { p.hitCd = T.hitCd; p.swing = T.swing; p.aim = Number.isFinite(inp.aim) ? inp.aim : p.face; if (mv <= .1) p.face = p.aim; }
  let a = p.ground ? (mv > .1 ? T.groundAccel : T.friction) * grip : (mv > .1 ? T.airAccel : 6);
  if (p.lock) a = 0;
  const tx = inp.x * sp, tz = inp.z * sp, dx = tx - p.vx, dz = tz - p.vz, dl = Math.hypot(dx, dz), m = Math.min(1, a * dt / (dl || 1));
  p.vx += dx * m; p.vz += dz * m;
  if (inp.jump && !p.held) p.buf = T.buffer;
  if (!inp.jump && p.held && p.vy > 0 && !p.lock) p.vy *= T.cutJump;
  p.held = !!inp.jump;
  if (p.buf && (p.ground || p.coyote)) { p.vy = T.jump * (1 + T.heatJump * H); p.ground = false; p.coyote = p.buf = 0; p.ev = 'jump'; }
  else if (p.buf && p.wallT) {
    const same = p.kicks && p.lx === p.wx && p.lz === p.wz; p.kicks = same ? p.kicks + 1 : 1; p.lx = p.wx; p.lz = p.wz;
    p.vx = p.wx * T.kickOut + (p.wx ? 0 : p.vx * .8); p.vz = p.wz * T.kickOut + (p.wz ? 0 : p.vz * .8);
    p.vy = T.kickUp * Math.max(.2, 1 - T.kickFade * (p.kicks - 1)); // same wall gets weaker, so use two walls to climb
    p.face = Math.atan2(p.vx, p.vz); p.lock = T.kickLock; p.wallT = p.buf = 0; p.ev = 'kick';
  }
  p.vy = Math.max(-T.maxFall, p.vy - T.gravity * dt);
  if (p.sliding && p.vy < -T.slideFall) p.vy = -T.slideFall;
  const was = p.ground, fall = p.vy;
  slideXZ(p, 'x', p.vx * dt); slideXZ(p, 'z', p.vz * dt);
  p.ground = moveY(p, p.vy * dt) < 0;
  if (p.ground) { p.kicks = 0; p.wallT = 0; if (!was && fall < -7) p.ev = 'land'; } else if (was && p.vy <= 0) p.coyote = T.coyote;
  p.sliding = false;
  if (!p.ground) { let best = -2;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (hitBox(p, p.x - nx * .16, p.y + .1, p.z - nz * .16, .4)) {
      const into = -(inp.x * nx + inp.z * nz); if (into > best && !(p.lock && nx === p.lx && nz === p.lz)) { best = into; p.wx = nx; p.wz = nz; p.wallT = .1; } }
    p.sliding = best > .3 && p.vy < 0;
  }
  if (mv > .1 && !p.lock) { let d = Math.atan2(inp.x, inp.z) - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += d * Math.min(1, dt * 14); }
}
// The toy train circles the rug. Its place depends only on the round's clock, so everyone sees it in the same spot.
export const TRAIN = { x: 3, z: 2.4, r: 8.2, cars: 4, gap: 1.3, speed: 4.5 };
export function trainCar(t, i) { const a = (t * TRAIN.speed - i * TRAIN.gap) / TRAIN.r; return { x: TRAIN.x + Math.cos(a) * TRAIN.r, z: TRAIN.z + Math.sin(a) * TRAIN.r, face: Math.atan2(-Math.sin(a), Math.cos(a)) }; }
export function trainBump(p, t) { // running into it bounces you up and off the track
  if (p.mode !== 'toy' || p.y > .75 || p.vy > 1) return false;
  for (let i = 0; i < TRAIN.cars; i++) { const c = trainCar(t, i); if (Math.hypot(p.x - c.x, p.z - c.z) > .74) continue; const x = p.x - TRAIN.x, z = p.z - TRAIN.z, d = Math.hypot(x, z) || 1, s = d > TRAIN.r ? 1 : -1; p.vx += x / d * s * 5; p.vz += z / d * s * 5; p.vy = 9.5; p.ground = false; p.coyote = 0; return true; } return false; }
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
