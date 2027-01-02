// Round rules for Tag and Hot Potato. Runs in the browser now and on the multiplayer server later.
import { step, makePlayer, buzz, mark, rayDist, trainBump, useMap, inGrass, mow, setCut, M, T, TICK } from './sim.js';
import { botInput, brain, flood, nearest, nav, useNav, SKILL } from './bots.js';
export const RULES = { reach: 2.1, stun: .5, noBack: 1.6, tagTime: 120, tagHeat: 14, fuse: [17, 24], fuseMin: 11, gap: 2.6, count: 3, hide: 4, rest: 3, spot: 2.6, campR: 4, campT: 9, warn: 3, chase: 6, credit: 8 }; // campR, campT: this many seconds within this distance and the floor throws you off (warn: seconds of glow before it). chase: no heat while the bomb is this close. credit: a fly's nudge or light counts as help for this long
// hide: seconds before a hider is revealed, rest: seconds to be able to hide again, spot: how far counts as moving on
export const FUSES = [0, 10, 15, 20, 30, 45];
// surprise rounds: one twist per round
export const TWISTS = { low: ['Low gravity', 'Jump high and float down'], twins: ['Two bombs', 'Both blow up at the same time'], dark: ['Lights out', 'Listen for the ticking'], tiny: ['Tiny toys', 'You shrank. Everything is huge'], jumpy: ['Jumpy bomb', 'Halfway through, it jumps to someone else'] };
export const EMOTES = ['HA HA!', 'HI!', 'DANCE!', 'NYAH NYAH!'], ROUNDS = [1, 3, 5], PTS = [5, 3, 2, 1], LOW = .45, TINY = .55;
// several rounds with points: the most points at the end wins
export class Series {
  constructor({ rounds = 1, twist = false, mix = true, mode }) { Object.assign(this, { mix: mix !== false, been: [], of: ROUNDS.includes(+rounds) ? +rounds : 1, on: !!twist, mode, n: 0, bag: [], P: {} }); }
  // every twist comes up once before any comes back
  next(count) { this.n++; if (!this.on) return ''; const can = k => this.mode === 'potato' ? k !== 'twins' || count > 3 : ['low', 'dark', 'tiny'].includes(k);
    if (!this.bag.some(can)) { const last = this.last; this.bag = Object.keys(TWISTS).filter(k => k !== last); } const l = this.bag.filter(can), t = l[Math.random() * l.length | 0]; this.bag = this.bag.filter(k => k !== t); return this.last = t; }
  // where to play. Round one: the picked map, or the one with the most votes. After that a map nobody has seen this match (the next most voted first), or the same one all match
  place(ids, pick, votes = {}) {
    if (this.been.length && !this.mix) return this.been[0]; if (this.been.length >= ids.length) this.been = [this.been.at(-1)];
    const l = ids.filter(k => !this.been.includes(k)), top = Math.max(0, ...l.map(k => votes[k] || 0)), best = top && top >= (votes.random || 0) ? l.filter(k => votes[k] === top) : l, m = !this.been.length && ids.includes(pick) ? pick : best[Math.random() * best.length | 0]; this.been.push(m); return m;
  }
  of1(sid) { return this.P[sid] ??= { pts: 0, wins: 0, rank: 9 }; }
  score(players) { for (const o of players) { const q = this.of1(o.sid); q.add = PTS[o.rank - 1] || 0; q.pts += q.add; q.wins += o.rank === 1 ? 1 : 0; q.rank = o.rank; } return this.rows(players); }
  // best first; equal points: more round wins, then the better last round
  rows(players) { return players.map(o => { const q = this.of1(o.sid); return { id: o.id, name: o.name, color: o.color, pts: q.pts, add: q.add || 0, wins: q.wins, rank: q.rank }; }).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.rank - b.rank); }
  lead(players) { const r = this.rows(players); return r[0].pts && (!r[1] || r[0].pts > r[1].pts || r[0].wins > r[1].wins) ? r[0].id : -1; }
  get done() { return this.n >= this.of; }
}
const hold = () => ({ it: -1, last: -1, lastT: 0, stun: 0 });
export class Match {
  // the first bomb (or whoever is it), and the second one in a two-bomb round
  get it() { return this.H[0].it; } set it(v) { this.H[0].it = v; } get it2() { return this.H[1].it; } get stun() { return this.H[0].stun; } set stun(v) { this.H[0].stun = v; } get stun2() { return this.H[1].stun; }
  constructor({ mode, players, twist = '', emo = true, skill = 'normal', fly = {}, map = 'bedroom', hide = true, hot = true, glow = {}, fuse = 0 }) {
    this.fuseSet = FUSES.includes(fuse) ? fuse : 0; // seconds picked by the host, or 0 for a surprise
    this.hide = hide !== false; this.hotOn = hot !== false; this.outs = this.backs = 0; this.safe = -1; this.glow = { red: glow.red !== false, gold: glow.gold !== false }; // the holder in red, everyone the holder can pass to in yellow
    this.cut = {}; this.H = [hold(), hold()]; this.twist = TWISTS[twist] ? twist : ''; this.emo = emo !== false; this.queue = []; this.later = [];
    this.map = map; useMap(map, 0); useNav();
    this.fly = { buzz: fly.buzz !== false, spot: fly.spot !== false, back: fly.back !== false }; // what the host lets flies do
    Object.assign(this, { mode, skill: SKILL[skill], time: 0, phase: 'count', t: RULES.count, fuse: 0, fuseMax: 1, left: RULES.tagTime, ev: [], fl: null, flT: 0, hist: [], lag: {} });
    const spots = nav().n.filter(n => n[1] === 0 && Math.hypot(n[0], n[2]) > 3 && !(M.train && Math.abs(Math.hypot(n[0] - M.train.x, n[2] - M.train.z) - M.train.r) < 1.4) && !(M.holes || []).some(h => Math.hypot(h[0] - n[0], h[1] - n[2]) < 2.5)), used = [];
    this.spots = spots;
    this.players = players.map((q, id) => { let best = spots[0], bd = -1; for (let i = 0; i < 30; i++) { const s = spots[Math.random() * spots.length | 0], d = used.length ? Math.min(...used.map(u => Math.hypot(u[0] - s[0], u[2] - s[2]))) : 9; if (d > bd && Math.hypot(s[0], s[2]) < 19) { bd = d; best = s; } }
      used.push(best); const p = makePlayer(best[0], best[1], best[2]); p.face = Math.atan2(-p.x, -p.z); if (this.twist === 'low') p.g = LOW; if (this.twist === 'tiny') p.k = TINY; return { ...q, id, p, alive: true, itTime: 0, rank: 0, brain: brain(), want: '', hide: 0, bare: false, camp: 0, hot: 0, cx: best[0], cy: best[1], cz: best[2], help: {}, st: { pass: 0, boom: 0, back: 0, hold: 0, close: 99 }, ax: best[0], ay: best[1], az: best[2] }; });
  }
  get waiting() { return this.phase !== 'play'; }
  itPlayer() { return this.players[this.it] || null; }
  holders() { return this.H.filter(h => h.it >= 0).map(h => this.players[h.it]); }
  threat(p) { let b = null, bd = 1e9; for (const o of this.holders()) { const d = Math.hypot(o.p.x - p.x, o.p.y - p.y, o.p.z - p.z); if (d < bd) { bd = d; b = o; } } return b; }
  canTag(o, by) { const h = this.H[by && by.id === this.it2 ? 1 : 0]; return o.alive && !o.p.it && !(o.id === h.last && h.lastT > 0); }
  // people and bots can laugh, wave, dance and tease; bots nearby sometimes answer
  emote(id, e) { const o = this.players[id]; if (!this.emo || !o || !EMOTES[e] || this.time < (o.emoT || 0)) return false; o.emoT = this.time + 1.2; this.queue.push({ k: 'emo', who: id, e }); if (!o.bot) for (const q of this.players) if (q.bot && !q.p.it && Math.random() < .5 && Math.hypot(q.p.x - o.p.x, q.p.z - o.p.z) < 9) this.later.push({ at: this.time + .6 + Math.random() * .8, id: q.id, e: [1, 1, 2, 0][e] }); return true; }
  itFlood() { if (!this.fl || this.time - this.flT > .2) { const [i, j] = this.holders(); if (!i) return { D: new Float32Array(nav().n.length).fill(1e6) }; this.fl = flood(nearest(i.p)); if (j) { const D = flood(nearest(j.p)).D; this.fl.D.forEach((d, k) => { if (D[k] < d) this.fl.D[k] = D[k]; }); } this.flT = this.time; } return this.fl; }
  held(o, h) { o.st.hold = Math.max(o.st.hold, this.time - h.at); }
  give(o, from, n = from && from.id === this.it2 ? 1 : 0, kind = from ? 'pass' : 'start') {
    const h = this.H[n], old = this.players[h.it]; if (old) { old.p.it = false; old.p.heat = 0; this.held(old, h); if (kind === 'pass') { old.st.pass++; if (this.mode === 'potato') old.st.close = Math.min(old.st.close, this.fuse); } } h.at = this.time; h.last = from ? from.id : -1; h.lastT = from ? RULES.noBack : 0;
    h.it = o.id; o.p.it = true; o.p.heat = 0; h.stun = RULES.stun; this.fl = null; o.brain.path = []; o.brain.think = 0; this.since = 0; this.ev.push({ k: kind, to: o.id, from: from?.id, n }); if (kind === 'pass' && from.bot && Math.random() < .3) this.later.push({ at: this.time + .5, id: from.id, e: Math.random() < .5 ? 0 : 3 });
  }
  begin() {
    const live = this.players.filter(o => o.alive); this.phase = 'play';
    if (this.mode === 'potato') { const [a, b] = RULES.fuse, f = this.fuseSet || Math.max(RULES.fuseMin, (a + Math.random() * (b - a)) * (.62 + .38 * live.length / this.players.length)); this.fuse = this.fuseMax = f; }
    const ok = live.length > 2 ? live.filter(o => o.id !== this.safe) : live, a = ok[Math.random() * ok.length | 0]; this.leapt = false; this.safe = -1; this.give(a); if (this.twist === 'twins' && live.length > 3) { const l = live.filter(o => o !== a); this.give(l[Math.random() * l.length | 0], null, 1); }
  }
  boom() {
    const all = this.holders(), live = this.players.filter(q => q.alive), rest = live.filter(q => !all.includes(q)), flies = this.players.filter(q => !q.alive && !q.came); let hero = null; this.outs++; for (const h of this.H) if (h.it >= 0) this.held(this.players[h.it], h); this.H = [hold(), hold()]; this.fl = null;
    for (const o of all) { const p = o.p; o.alive = false; o.out = this.outs; o.st.boom++; for (const f of flies) { const t = o.help[f.id]; if (t !== undefined && this.time - t < RULES.credit && (!hero || t > hero.t)) hero = { f, t }; } o.help = {}; p.it = false; p.heat = 0;
    for (const q of rest) { const x = q.p.x - p.x, z = q.p.z - p.z, d = Math.hypot(x, q.p.y - p.y, z), h = Math.hypot(x, z) || 1; if (d < 5) { q.p.vx += x / h * 13; q.p.vz += z / h * 13; q.p.vy = 8; q.p.ground = false; } }
    this.ev.push({ k: 'boom', who: o.id, x: p.x, y: p.y, z: p.z }); p.mode = 'fly'; p.y += .4; p.vy = 6; p.marked = 0; }
    if (rest.length === 1) this.end(); else { this.phase = 'gap'; this.t = RULES.gap; if (hero && this.fly.back && this.backs < Math.max(1, Math.floor(this.players.length / 3))) this.revive(hero.f, rest); }
  }
  // a fly that helped to blow someone up gets its toy back: once per player, and only a few times per round so rounds still end
  revive(o, rest) {
    let best = this.spots[0], bd = -1; for (let i = 0; i < 30; i++) { const s = this.spots[Math.random() * this.spots.length | 0], d = Math.min(...rest.map(q => Math.hypot(q.p.x - s[0], q.p.z - s[2]))); if (d > bd && Math.hypot(s[0], s[2]) < 19) { bd = d; best = s; } }
    const p = makePlayer(...best), { g, k } = o.p; Object.assign(o.p, p, { g, k, face: Math.atan2(-p.x, -p.z) }); o.alive = true; o.came = true; o.camp = o.hide = 0; o.bare = false; o.brain = brain(); o.st.back++; this.backs++; this.safe = o.id; this.ev.push({ k: 'back', who: o.id });
  }
  end() {
    this.phase = 'over'; const all = this.holders();
    if (this.mode === 'tag') { const s = [...this.players].sort((a, b) => a.itTime - b.itTime); s.forEach((o, k) => o.rank = k && o.itTime - s[k - 1].itTime < .05 ? s[k - 1].rank : k + 1); }
    if (this.mode === 'potato') { const l = [...this.players].sort((a, b) => (b.alive ? 1e9 : b.out) - (a.alive ? 1e9 : a.out)); l.forEach((o, k) => o.rank = k && !o.alive && !l[k - 1].alive && o.out === l[k - 1].out ? l[k - 1].rank : k + 1); } else for (const h of this.H) if (h.it >= 0) this.held(this.players[h.it], h);
    for (const i of all) { i.p.it = false; i.p.heat = 0; } this.H = [hold(), hold()]; this.ev.push({ k: 'over' }); for (const o of this.players) if (o.bot && o.rank === 1) this.later.push({ at: this.time + .5, id: o.id, e: 2 });
  }
  trick(o, w) { const rest = this.players.filter(q => q.alive).map(q => q.p); if (o.p.mode !== 'fly' || this.phase === 'over' || o.p.dazed || !this.fly[w === 'buzz' ? 'buzz' : 'spot']) return null;
    if (w === 'buzz') { if (o.p.buzzCd) return null; const was = rest.map(q => q.vx + q.vz * 7 + q.vy * 3), n = buzz(o.p, rest), hit = this.players.filter(q => q.alive && q.p.vx + q.p.vz * 7 + q.p.vy * 3 !== was[rest.indexOf(q.p)]); for (const q of hit) { q.help[o.id] = this.time; if (q.bare || q.hot) { const x = q.p.x - o.p.x, z = q.p.z - o.p.z, d = Math.hypot(x, z) || 1; q.p.vx += x / d * 8; q.p.vz += z / d * 8; q.p.vy = 8; q.p.lock = .35; } } // someone camping flies right off
      this.ev.push({ k: 'buzz', who: o.id, hit: hit.map(q => q.id) }); return n; }
    if (o.p.markCd) return null; const h = mark(o.p, rest), q = this.players.find(q => q.p === h); if (q) q.help[o.id] = this.time; this.ev.push({ k: 'mark', who: o.id, hit: q?.id }); return h; }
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
    for (const o of this.players) { if (o === i || !this.canTag(o, i)) continue; const q = this.seen(o, i), x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, d = Math.hypot(x, z); if (d >= bd || Math.abs(y) > 1.5) continue;
      const front = (x * Math.sin(p.face) + z * Math.cos(p.face)) / (d || 1), aim = (x * Math.sin(p.aim) + z * Math.cos(p.aim)) / (d || 1); if (d > .8 && Math.max(front, aim) < .3) continue;
      const l = Math.hypot(x, y, z) || 1; if (rayDist({ x: p.x, y: p.y + .6, z: p.z }, { x: x / l, y: y / l, z: z / l }, l, 0) < l - .01) continue; best = o; bd = d; bx = x / (d || 1); bz = z / (d || 1); }
    if (!best) return; const h = p.heat; p.swing = 0; this.give(best, i); if (this.mode === 'potato') best.p.heat = h; best.p.vx += bx * 7; best.p.vz += bz * 7; best.p.vy = Math.max(best.p.vy, 5); best.p.ground = false;
  }
  // staying around one place makes the floor hot. First it glows, then it throws you towards the middle. Going straight back is quicker to heat up again
  camp(o) { const p = o.p; if (!this.hotOn || !o.alive || p.it) { o.camp = o.hot = 0; o.cx = p.x; o.cy = p.y; o.cz = p.z; return; } if (this.phase !== 'play') return;
    const near = Math.hypot(p.x - o.cx, p.z - o.cz) < RULES.campR && Math.abs(p.y - o.cy) < 3, t = this.threat(p), run = t && Math.hypot(t.p.x - p.x, t.p.y - p.y, t.p.z - p.z) < RULES.chase;
    if (near) { if (!run) o.camp += TICK; } else if ((o.camp = Math.max(0, o.camp - TICK * 1.2)) === 0) { o.cx = p.x; o.cy = p.y; o.cz = p.z; }
    if (o.camp >= RULES.campT) { let x = -p.x, z = -p.z, d = Math.hypot(x, z); if (d < 4) { const a = Math.random() * 6.283; x = Math.sin(a); z = Math.cos(a); d = 1; } p.vx = x / d * 11; p.vz = z / d * 11; p.vy = 13; p.ground = false; p.sliding = false; p.held = true; p.coyote = 0; p.lock = .6; o.camp = 4; this.ev.push({ k: 'hot', who: o.id }); }
    o.hot = near ? Math.max(0, Math.min(1, (o.camp - RULES.campT + RULES.warn) / RULES.warn)) : 0; }
  // nobody can hide for long: too long in the grass or in one spot and everyone can see you, until you have been on the move
  watch(o) { const p = o.p; this.camp(o); if (!this.hide || !o.alive || p.it) { o.hide = 0; o.bare = false; o.ax = p.x; o.ay = p.y; o.az = p.z; return; }
    const grass = inGrass(p), moved = Math.hypot(p.x - o.ax, p.z - o.az) > RULES.spot || Math.abs(p.y - o.ay) > 2; if (moved) { o.ax = p.x; o.ay = p.y; o.az = p.z; o.still = 0; } else o.still = (o.still || 0) + TICK;
    if (grass || o.still > .6) o.hide = Math.min(RULES.hide, o.hide + TICK); else o.hide = Math.max(0, o.hide - TICK * RULES.hide / RULES.rest); if (o.hide >= RULES.hide) o.bare = true; else if (!o.hide) o.bare = false; }
  // inputs: { playerId: input, or a list of 0 to 2 inputs when a connection is uneven } for real people; bots fill in their own
  step(inputs) {
    this.ev = []; this.time += TICK; useMap(this.map, this.time); setCut(this.cut); if (useNav() !== this.navWas) { this.navWas = nav(); this.fl = null; } for (const h of this.H) { h.lastT = Math.max(0, h.lastT - TICK); h.stun = Math.max(0, h.stun - TICK); }
    if (this.later.length) this.later = this.later.filter(l => l.at > this.time || (this.emote(l.id, l.e), false)); if (this.queue.length) { this.ev.push(...this.queue); this.queue = []; }
    if (this.phase === 'count' || this.phase === 'gap') { this.t -= TICK; if (this.t <= 0) this.begin(); }
    const still = { x: 0, z: 0, y: 0, jump: false };
    for (const o of this.players) { const frozen = this.phase === 'count' || (o.p.it && this.H[o.id === this.it2 ? 1 : 0].stun > 0) || (this.phase === 'over' && o.bot);
      const inp = o.bot ? (frozen ? still : botInput(this, o)) : inputs[o.id] || still; let ev = ''; for (const i of Array.isArray(inp) ? inp : [inp]) { step(o.p, frozen ? still : i); ev ||= o.p.ev; } o.p.ev = ev; if (o.want) { this.trick(o, o.want); o.want = ''; } }
    for (const o of this.players) { const s = o.p.swing > 0; if (s && !o.swung && o.alive) { const c = mow(o.p, this.time); if (c.length) this.ev.push({ k: 'cut', who: o.id, c, t: this.time }); } o.swung = s; if (this.phase === 'play' || this.phase === 'gap') this.watch(o); }
    if (this.phase !== 'count') for (const o of this.players) if (trainBump(o.p, this.time)) this.ev.push({ k: 'bump', who: o.id });
    this.hist.push(this.players.map(o => ({ x: o.p.x, y: o.p.y, z: o.p.z }))); if (this.hist.length > 20) this.hist.shift();
    if (this.phase === 'play' || this.phase === 'gap') for (const o of this.players) if (o.alive && o.p.swing > 0) this.swat(o);
    if (this.phase !== 'play') return this.ev;
    const all = this.holders(), i = all[0]; for (const o of all) o.itTime += TICK; this.since += TICK;
    if (this.mode === 'potato') { this.fuse -= TICK; const h = Math.min(1, 1 - this.fuse / this.fuseMax); for (const o of all) o.p.heat = h; if (this.fuse <= 0) { this.boom(); return this.ev; }
      if (this.twist === 'jumpy' && !this.leapt && h >= .5) { this.leapt = true; const l = this.players.filter(q => q.alive && !q.p.it), o = l[Math.random() * l.length | 0]; this.give(o, i, 0, 'leap'); o.p.heat = h; return this.ev; } }
    else { i.p.heat = Math.min(.8, this.since / RULES.tagHeat); this.left -= TICK; if (this.left <= 0) { this.end(); return this.ev; } }
    for (const o of all) if (o.p.it && !this.H[o.id === this.it2 ? 1 : 0].stun && o.p.swing > 0) this.strike(o);
    return this.ev;
  }
}
