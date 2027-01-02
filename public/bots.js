// Computer players. They walk a map of spots (nav.json) whose links were each tested in the real movement code.
import { hitBox, rayDist, T, M, level } from './sim.js';
export const SKILL = { easy: { speed: .74, think: 34, slip: 60, hit: .05 }, normal: { speed: .88, think: 20, slip: 25, hit: .1 }, hard: { speed: 1, think: 12, slip: 5, hit: .22 } };
// One route map per place. The bathtub has several, one for each water height, and its spots ride up and down with the water.
const ALL = {}; let N = null; export const nav = () => N;
export const hasNav = id => !!ALL[id];
export function setNav(id, list) { ALL[id] = list.map(j => ({ lv: j.lv ?? null, n: j.n, y: j.n.map(a => a[1]), e: j.e.map(l => { const o = []; for (let i = 0; i < l.length; i += 3) o.push([l[i], l[i + 1], l[i + 2]]); return o; }) })); }
export function useNav() { const l = ALL[M.id]; if (!l) return N = null; if (l.length === 1) return N = l[0]; let b = l[0]; for (const q of l) if (Math.abs(q.lv - level) < Math.abs(b.lv - level) - (q === N ? -.1 : .1)) b = q; for (let i = 0; i < b.n.length; i++) if (b.n[i][3]) b.n[i][1] = b.y[i] + Math.max(b.n[i][3] === 2 ? -b.n[i][4] : -9, level - b.lv); return N = b; }
const NO = { x: 0, z: 0, y: 0, jump: false };
// Steer along one link. kind: 0 walk, 1 jump now, 2 jump at the wall or edge, 3 wall kick, 4 climb between two walls
export function drive(p, kind, bx, by, bz, st) {
  st.t++; let dx = bx - p.x, dz = bz - p.z; const d = Math.hypot(dx, dz) || 1e-6; dx /= d; dz /= d;
  let m = Math.min(1, d / (p.ground ? .4 : 1.1)), jump = false;
  if (kind) {
    const into = p.vx * dx + p.vz * dz;
    if (p.ground) { jump = p.held && st.air ? false : kind === 1 || p.y < by - .4 || kind === 2 ? (kind === 1 || (st.t > 5 && into < 2.5)) : false; st.air = 0; }
    else { st.air = 1; jump = p.vy > 0 && p.held; if (p.coyote && !p.held && kind === 2) jump = true;
      if (kind >= 3 && p.wallT && !p.lock && p.y < by - .05) { const fresh = !p.kicks || p.wx !== p.lx || p.wz !== p.lz; if (kind === 4 ? fresh : p.vy < 2.5 && p.kicks < 3) jump = !p.held; } }
    if (kind === 4 && p.kicks && p.y < by + .15 && !p.ground) { dx = p.lx; dz = p.lz; m = 1; }
  }
  return { x: dx * m, z: dz * m, y: 0, jump };
}
export function nearest(p) { let b = 0, bd = 1e9; const n = N.n; for (let i = 0; i < n.length; i++) { const dy = p.y - n[i][1], d = Math.hypot(p.x - n[i][0], p.z - n[i][2]) + (dy < -.5 ? -dy * 4 : dy * (p.ground ? 3 : .6)); if (d < bd) { bd = d; b = i; } } return b; }
// travel time in ticks from one spot to every other spot
export function flood(src, avoid) {
  const L = N.n.length, D = new Float32Array(L).fill(1e6), par = new Int16Array(L).fill(-1), pk = new Uint8Array(L), q = [[src]]; D[src] = 0;
  for (let c = 0; c < q.length && c < 1500; c++) { const l = q[c]; if (!l) continue; for (const a of l) { if (D[a] !== c) continue;
    for (const [b, k, t] of N.e[a]) { let w = c + t + (k > 2 ? 12 : 0); if (avoid && Math.hypot(N.n[b][0] - avoid.x, N.n[b][2] - avoid.z) < 3.2 && Math.abs(N.n[b][1] - avoid.y) < 3) w += 160; if (w < D[b]) { D[b] = w; par[b] = a; pk[b] = k; (q[w] ??= []).push(b); } } } }
  return { D, par, pk, src };
}
function route(f, to) { const r = []; let g = 0; while (to !== f.src && to >= 0 && g++ < 400) { r.push([to, f.pk[to]]); to = f.par[to]; } return r.reverse(); }
function clear(p, n) { if (p.wet) return false; if (Math.abs(n[1] - p.y) > .3) return false; const d = Math.hypot(n[0] - p.x, n[2] - p.z), s = Math.ceil(d / .45); for (let i = 1; i <= s; i++) { const x = p.x + (n[0] - p.x) * i / s, z = p.z + (n[2] - p.z) * i / s; if (hitBox(p, x, n[1] + .02, z) || !hitBox(p, x, n[1] - .2, z)) return false; } return true; }
function follow(b, p) {
  let leg = b.path[0]; if (!leg) return NO; let n = N.n[leg[0]];
  const near = Math.hypot(n[0] - p.x, n[2] - p.z), next = b.path[1];
  if (p.ground && Math.abs(p.y - n[1]) < .55 && near < (next && next[1] ? .55 : .8)) { b.path.shift(); b.st = { t: 0 }; leg = b.path[0]; if (!leg) return NO; n = N.n[leg[0]]; }
  if (!leg[1] && p.ground) { let k = 0; while (k < 5 && b.path[k + 1] && !b.path[k + 1][1] && clear(p, N.n[b.path[k + 1][0]])) k++; if (k) { b.path.splice(0, k); n = N.n[b.path[0][0]]; b.st.t = 0; } }
  if (b.st.t > (b.path[0][1] === 4 ? 260 : p.wet ? 170 : 110) || near > 14 && (b.path[0][1] || !clear(p, n))) { b.path = []; b.think = 0; b.stuck++; return NO; }
  return drive(p, b.path[0][1], n[0], n[1], n[2], b.st);
}
export const brain = () => ({ path: [], st: { t: 0 }, think: 0, rest: 60 + Math.random() * 90, stuck: 0, tgt: null, trick: 200, slot: Math.random() * 6 });
export function botInput(m, me) {
  const p = me.p, b = me.brain, sk = m.skill; if (p.mode === 'fly') return flyInput(m, me);
  const it = p.it ? me : m.threat(p); if (b.nav !== N) { b.nav = N; b.path = []; b.think = 0; } let out = NO; const settled = p.ground || !b.path.length; b.think--;
  if (it === me) {
    const ok = m.players.filter(o => o.alive && o !== me && m.canTag(o, me)); if (!ok.length) return NO;
    if (b.think <= 0 && settled) { b.think = sk.think * .6; const f = flood(nearest(p)); let bd = 1e9; for (const o of ok) { const c = f.D[nearest(o.p)] + (o === b.tgt ? -25 : 0) + Math.hypot(o.p.x - p.x, o.p.y - p.y, o.p.z - p.z) * 2; if (c < bd) { bd = c; b.tgt = o; } } b.path = route(f, nearest(b.tgt.p)); b.st = { t: 0 }; }
    const o = b.tgt && ok.includes(b.tgt) ? b.tgt : ok[0], dx = o.p.x - p.x, dz = o.p.z - p.z, d = Math.hypot(dx, dz), dy = o.p.y - p.y;
    if (d < 7 && Math.abs(dy) < 2.2 && (p.ground || !b.path[0]?.[1]) && rayDist({ x: p.x, y: p.y + .6, z: p.z }, { x: dx / (d || 1), y: 0, z: dz / (d || 1) }, d, .1) >= d - .01) {
      const lead = Math.min(.35, d / 14), x = dx + o.p.vx * lead, z = dz + o.p.vz * lead, l = Math.hypot(x, z) || 1; b.path = []; out = { x: x / l, z: z / l, y: 0, jump: p.ground ? dy > .7 && d < 3 : p.vy > 0 && p.held };
    } else out = follow(b, p);
    if (d < 1.8 && Math.abs(dy) < 1.3 && !p.hitCd && Math.random() < sk.hit) out = { ...out, hit: true, aim: Math.atan2(dx, dz) };
  } else {
    const f = m.itFlood(), here = nearest(p), danger = it && !m.waiting ? f.D[here] : 1e6;
    if (danger < 85) {
      if (b.think <= 0 && settled || !b.path.length && p.ground) { b.think = sk.think * 1.6; const g = flood(here, it.p); let bs = -1e9, bi = here;
        for (let i = 0; i < g.D.length; i++) if (g.D[i] < 190) { const s = Math.min(f.D[i], 330) + .6 * Math.min(120, f.D[i] - g.D[i]) - .35 * g.D[i] + Math.random() * sk.slip * 2; if (s > bs) { bs = s; bi = i; } }
        b.path = route(g, bi); b.st = { t: 0 }; }
      out = follow(b, p);
    } else { if (b.path.length) out = follow(b, p); else if ((--b.rest < 0 || me.hot > .1) && p.ground) { b.rest = 40 + Math.random() * 130; const g = flood(here), c = []; g.D.forEach((d, i) => { if (d > (me.hot ? 75 : 30) && d < 200 && f.D[i] > 150) c.push(i); }); if (c.length) b.path = route(g, c[Math.random() * c.length | 0]); b.st = { t: 0 }; } }
  }
  if (it !== me && !p.hitCd && !m.waiting) for (const f of m.players) if (f.p.mode === 'fly' && !f.p.dazed && Math.hypot(f.p.x - p.x, f.p.z - p.z) < 1.9 && Math.abs(f.p.y - p.y - .5) < 1.6 && Math.random() < sk.hit * .3) out = { ...out, hit: true, aim: Math.atan2(f.p.x - p.x, f.p.z - p.z) };
  const air = !p.ground && b.path[0]?.[1], s = air ? 1 : sk.speed; return { ...out, x: out.x * s, z: out.z * s };
}
function flyInput(m, me) {
  const p = me.p, b = me.brain, live = m.players.filter(o => o.alive); if (!live.length) return NO;
  if (!b.tgt?.alive || b.trick <= 0) { b.tgt = live[Math.random() * live.length | 0]; if (b.trick <= 0) b.trick = 360 + Math.random() * 420; }
  const a = m.time * .9 + b.slot, close = b.trick < 100 && m.fly.buzz, r = close ? 0 : 4, t = b.tgt.p; b.trick--;
  let x = t.x + Math.cos(a) * r - p.x, y = t.y + (close ? .7 : 3.2 + Math.sin(a * 1.7)) - p.y, z = t.z + Math.sin(a) * r - p.z; const l = Math.hypot(x, y, z) || 1;
  if (close && l < 1.8) { me.want = 'buzz'; b.trick = 0; } else if (b.trick === 150 && Math.random() < .5) me.want = 'mark';
  if (Math.hypot(p.vx, p.vz) < 1 && l > 5) y += 5; const k = Math.min(1, l / 3) / (Math.hypot(x, y, z) || 1); return { x: x * k, y: y * k, z: z * k, jump: false };
}
