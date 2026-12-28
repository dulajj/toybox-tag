// Round rules for Tag and Hot Potato. Runs in the browser now and on the multiplayer server later.
import { step, makePlayer, buzz, mark, rayDist, trainBump, useMap, inGrass, mow, setCut, M, T, TICK } from './sim.js';
import { botInput, brain, flood, nearest, nav, useNav, SKILL } from './bots.js';
export const RULES = { reach: 2.1, stun: .5, noBack: 1.6, tagTime: 120, tagHeat: 14, fuse: [17, 24], fuseMin: 11, gap: 2.6, count: 3, hide: 4, rest: 3, spot: 2.6 }; // hide: seconds before a hider is revealed, rest: seconds to be able to hide again, spot: how far counts as moving on
export const FUSES = [0, 10, 15, 20, 30, 45];
export class Match {
  constructor({ mode, players, skill = 'normal', fly = {}, map = 'bedroom', hide = true, glow = {}, fuse = 0 }) {
    this.fuseSet = FUSES.includes(fuse) ? fuse : 0; // seconds picked by the host, or 0 for a surprise
    this.hide = hide !== false; this.glow = { red: glow.red !== false, gold: glow.gold !== false }; // the holder in red, everyone the holder can pass to in yellow
    this.cut = {};
    this.map = map; useMap(map, 0); useNav();
    this.fly = { buzz: fly.buzz !== false, spot: fly.spot !== false }; // what the host lets flies do
    Object.assign(this, { mode, skill: SKILL[skill], time: 0, phase: 'count', t: RULES.count, it: -1, last: -1, lastT: 0, stun: 0, fuse: 0, fuseMax: 1, left: RULES.tagTime, ev: [], fl: null, flT: 0, hist: [], lag: {} });
    const spots = nav().n.filter(n => n[1] === 0 && Math.hypot(n[0], n[2]) > 3 && !(M.train && Math.abs(Math.hypot(n[0] - M.train.x, n[2] - M.train.z) - M.train.r) < 1.4) && !(M.holes || []).some(h => Math.hypot(h[0] - n[0], h[1] - n[2]) < 2.5)), used = [];
    this.players = players.map((q, id) => { let best = spots[0], bd = -1; for (let i = 0; i < 30; i++) { const s = spots[Math.random() * spots.length | 0], d = used.length ? Math.min(...used.map(u => Math.hypot(u[0] - s[0], u[2] - s[2]))) : 9; if (d > bd && Math.hypot(s[0], s[2]) < 19) { bd = d; best = s; } }
      used.push(best); const p = makePlayer(best[0], best[1], best[2]); p.face = Math.atan2(-p.x, -p.z); return { ...q, id, p, alive: true, itTime: 0, rank: 0, brain: brain(), want: '', hide: 0, bare: false, ax: best[0], ay: best[1], az: best[2] }; });
  }
  get waiting() { return this.phase !== 'play'; }
  itPlayer() { return this.players[this.it] || null; }
  canTag(o) { return o.alive && !(o.id === this.last && this.lastT > 0); }
  itFlood() { if (!this.fl || this.time - this.flT > .2) { const i = this.itPlayer(); if (!i) return { D: new Float32Array(nav().n.length).fill(1e6) }; this.fl = flood(nearest(i.p)); this.flT = this.time; } return this.fl; }
  give(o, from) {
    const old = this.itPlayer(); if (old) { old.p.it = false; old.p.heat = 0; } this.last = from ? from.id : -1; this.lastT = from ? RULES.noBack : 0;
    this.it = o.id; o.p.it = true; o.p.heat = 0; this.stun = RULES.stun; this.fl = null; o.brain.path = []; o.brain.think = 0; this.since = 0; this.ev.push({ k: from ? 'pass' : 'start', to: o.id, from: from?.id });
  }
  begin() {
    const live = this.players.filter(o => o.alive); this.phase = 'play';
    if (this.mode === 'potato') { const [a, b] = RULES.fuse, f = this.fuseSet || Math.max(RULES.fuseMin, (a + Math.random() * (b - a)) * (.62 + .38 * live.length / this.players.length)); this.fuse = this.fuseMax = f; }
    this.give(live[Math.random() * live.length | 0]);
  }
  boom() {
    const o = this.itPlayer(), p = o.p, live = this.players.filter(q => q.alive); o.alive = false; o.rank = live.length; p.it = false; p.heat = 0; this.it = -1; this.fl = null;
    for (const q of live) if (q !== o) { const x = q.p.x - p.x, z = q.p.z - p.z, d = Math.hypot(x, q.p.y - p.y, z), h = Math.hypot(x, z) || 1; if (d < 5) { q.p.vx += x / h * 13; q.p.vz += z / h * 13; q.p.vy = 8; q.p.ground = false; } }
    this.ev.push({ k: 'boom', who: o.id, x: p.x, y: p.y, z: p.z }); p.mode = 'fly'; p.y += .4; p.vy = 6; p.marked = 0;
    if (live.length === 2) { live.find(q => q !== o).rank = 1; this.end(); } else { this.phase = 'gap'; this.t = RULES.gap; }
  }
  end() {
    this.phase = 'over'; const i = this.itPlayer();
    if (this.mode === 'tag') { const s = [...this.players].sort((a, b) => a.itTime - b.itTime); s.forEach((o, k) => o.rank = k && o.itTime - s[k - 1].itTime < .05 ? s[k - 1].rank : k + 1); }
    if (i) { i.p.it = false; i.p.heat = 0; } this.it = -1; this.ev.push({ k: 'over' });
  }
  trick(o, w) { const rest = this.players.filter(q => q.alive).map(q => q.p); if (o.p.mode !== 'fly' || this.phase === 'over' || o.p.dazed || !this.fly[w === 'buzz' ? 'buzz' : 'spot']) return null;
    if (w === 'buzz') { if (o.p.buzzCd) return null; const was = rest.map(q => q.vx + q.vz * 7 + q.vy * 3), n = buzz(o.p, rest); this.ev.push({ k: 'buzz', who: o.id, hit: this.players.filter(q => q.alive && q.p.vx + q.p.vz * 7 + q.p.vy * 3 !== was[rest.indexOf(q.p)]).map(q => q.id) }); return n; }
    if (o.p.markCd) return null; const h = mark(o.p, rest); this.ev.push({ k: 'mark', who: o.id, hit: this.players.find(q => q.p === h)?.id }); return h; }
  // where a player was a few ticks ago: a real person tags what they saw on their own screen
  seen(o, by) { const n = Math.min(this.lag[by.id] | 0, this.hist.length - 1); return n > 0 && !by.bot ? this.hist[this.hist.length - 1 - n][o.id] : o.p; }
  // is q close enough, in front of p, and not behind something?
  inFront(p, q, reach, tall) { const x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, d = Math.hypot(x, z); if (d >= reach || Math.abs(y) > tall) return false; const f = (a) => (x * Math.sin(a) + z * Math.cos(a)) / (d || 1); if (d > .8 && Math.max(f(p.face), f(p.aim)) < .3) return false; const l = Math.hypot(x, y, z) || 1; return rayDist({ x: p.x, y: p.y + .6, z: p.z }, { x: x / l, y: y / l, z: z / l }, l, 0) >= l - .01; }
  // any living toy can swat flies away, with or without the bomb
  swat(o) { for (const f of this.players) { if (f.p.mode !== 'fly' || f.p.dazed > T.dazed - .3) continue; const q = this.seen(f, o), p = o.p; if (!this.inFront(p, { x: q.x, y: q.y - .5, z: q.z }, 2.5, 1.9)) continue; const x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z), a = d > .3 ? Math.atan2(x, z) : p.aim;
    f.p.vx = Math.sin(a) * T.swatPush; f.p.vz = Math.cos(a) * T.swatPush; f.p.vy = 6; f.p.dazed = T.dazed; f.p.buzzCd = Math.max(f.p.buzzCd, 2); this.ev.push({ k: 'swat', who: o.id, to: f.id }); } }
  // whoever holds the bomb (or is it) lands a hit on the nearest toy in front of them; anyone else's hits do nothing
  strike(i) {
    const p = i.p; let best = null, bd = RULES.reach, bx = 0, bz = 0;
    for (const o of this.players) { if (o === i || !this.canTag(o)) continue; const q = this.seen(o, i), x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, d = Math.hypot(x, z); if (d >= bd || Math.abs(y) > 1.5) continue;
      const front = (x * Math.sin(p.face) + z * Math.cos(p.face)) / (d || 1), aim = (x * Math.sin(p.aim) + z * Math.cos(p.aim)) / (d || 1); if (d > .8 && Math.max(front, aim) < .3) continue;
      const l = Math.hypot(x, y, z) || 1; if (rayDist({ x: p.x, y: p.y + .6, z: p.z }, { x: x / l, y: y / l, z: z / l }, l, 0) < l - .01) continue; best = o; bd = d; bx = x / (d || 1); bz = z / (d || 1); }
    if (!best) return; const h = p.heat; p.swing = 0; this.give(best, i); if (this.mode === 'potato') best.p.heat = h; best.p.vx += bx * 7; best.p.vz += bz * 7; best.p.vy = Math.max(best.p.vy, 5); best.p.ground = false;
  }
  // nobody can hide for long: too long in the grass or in one spot and everyone can see you, until you have been on the move
  watch(o) { const p = o.p; if (!this.hide || !o.alive || o.id === this.it) { o.hide = 0; o.bare = false; o.ax = p.x; o.ay = p.y; o.az = p.z; return; }
    const grass = inGrass(p), moved = Math.hypot(p.x - o.ax, p.z - o.az) > RULES.spot || Math.abs(p.y - o.ay) > 2; if (moved) { o.ax = p.x; o.ay = p.y; o.az = p.z; o.still = 0; } else o.still = (o.still || 0) + TICK;
    if (grass || o.still > .6) o.hide = Math.min(RULES.hide, o.hide + TICK); else o.hide = Math.max(0, o.hide - TICK * RULES.hide / RULES.rest); if (o.hide >= RULES.hide) o.bare = true; else if (!o.hide) o.bare = false; }
  // inputs: { playerId: input, or a list of 0 to 2 inputs when a connection is uneven } for real people; bots fill in their own
  step(inputs) {
    this.ev = []; this.time += TICK; useMap(this.map, this.time); setCut(this.cut); if (useNav() !== this.navWas) { this.navWas = nav(); this.fl = null; } this.lastT = Math.max(0, this.lastT - TICK); this.stun = Math.max(0, this.stun - TICK);
    if (this.phase === 'count' || this.phase === 'gap') { this.t -= TICK; if (this.t <= 0) this.begin(); }
    const still = { x: 0, z: 0, y: 0, jump: false };
    for (const o of this.players) { const frozen = this.phase === 'count' || (o.id === this.it && this.stun > 0) || (this.phase === 'over' && o.bot);
      const inp = o.bot ? (frozen ? still : botInput(this, o)) : inputs[o.id] || still; let ev = ''; for (const i of Array.isArray(inp) ? inp : [inp]) { step(o.p, frozen ? still : i); ev ||= o.p.ev; } o.p.ev = ev; if (o.want) { this.trick(o, o.want); o.want = ''; } }
    for (const o of this.players) { const s = o.p.swing > 0; if (s && !o.swung && o.alive) { const c = mow(o.p, this.time); if (c.length) this.ev.push({ k: 'cut', who: o.id, c, t: this.time }); } o.swung = s; if (this.phase === 'play' || this.phase === 'gap') this.watch(o); }
    if (this.phase !== 'count') for (const o of this.players) if (trainBump(o.p, this.time)) this.ev.push({ k: 'bump', who: o.id });
    this.hist.push(this.players.map(o => ({ x: o.p.x, y: o.p.y, z: o.p.z }))); if (this.hist.length > 20) this.hist.shift();
    if (this.phase === 'play' || this.phase === 'gap') for (const o of this.players) if (o.alive && o.p.swing > 0) this.swat(o);
    if (this.phase !== 'play') return this.ev;
    const i = this.itPlayer(); i.itTime += TICK; this.since += TICK;
    if (this.mode === 'potato') { this.fuse -= TICK; i.p.heat = Math.min(1, 1 - this.fuse / this.fuseMax); if (this.fuse <= 0) { this.boom(); return this.ev; } }
    else { i.p.heat = Math.min(.8, this.since / RULES.tagHeat); this.left -= TICK; if (this.left <= 0) { this.end(); return this.ev; } }
    if (!this.stun && i.p.swing > 0) this.strike(i);
    return this.ev;
  }
}
