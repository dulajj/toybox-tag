// One room: lobby, players and the running round. Knows nothing about Cloudflare or Node;
// worker/index.js and server.js both feed it connections.
import { TICK } from '../public/sim.js';
import { Match, Series, FUSES, ROUNDS } from '../public/match.js';
import { brain } from '../public/bots.js';
import { MAP_IDS } from '../public/maps.js';
import { isId } from './board.js';
export const MAX = 8, SNAP = 3, COLORS = ['#d8412f', '#2f7fd6', '#35a55b', '#f2c230', '#8e5bd0', '#f08a24', '#26b0aa', '#ec6fa6'];
const BOTS = ['Pip', 'Cog', 'Bolt', 'Dot', 'Zip', 'Tock', 'Mimi'], IDLE = { x: 0, y: 0, z: 0, jump: false };
const TOYS = ['sprocket', 'pirate', 'knight', 'diver', 'magician', 'dancer'], toyOf = t => TOYS.includes(t) ? t : 'sprocket';
const num = v => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0, r2 = v => Math.round(v * 100) / 100;
export const cleanName = s => (typeof s === 'string' ? s : '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 12) || 'Toy';
export class RoomCore {
  constructor(code, clock = () => Date.now()) { this.code = code; this.clock = clock; this.mem = new Map(); this.host = null; this.cfg = { mode: 'potato', bots: 2, skill: 'normal', buzz: true, spot: true, map: 'bedroom', pick: 'host', hide: true, red: true, gold: true, pov: false, fuse: 0, rounds: 5, twist: true, emo: true, hot: true, back: true }; this.onStart = null; this.onRound = null; // called with everyone's numbers after each round
     this.m = null; this.ser = null; this.rid = 0; this.n = 0; this.tmr = null; this.idle = null; this.uid = 0; }
  // conn: { send(text), close() }. Returns the member, or null if refused.
  join(conn, { key, name, create, toy, me, dev }) {
    let u = this.mem.get(key); const say = o => conn.send(JSON.stringify(o));
    if (!u) { if (create && this.mem.size) { say({ k: 'no', why: 'taken' }); return null; } if (!create && !this.mem.size) { say({ k: 'no', why: 'none' }); return null; } if (this.mem.size >= MAX) { say({ k: 'no', why: 'full' }); return null; }
      const used = [...this.mem.values()].map(q => q.color); u = { key, uid: ++this.uid, name: cleanName(name), toy: toyOf(toy), color: COLORS.find(c => !used.includes(c)), pid: -1 }; this.mem.set(key, u); this.host ??= key;
    } else if (u.conn && u.conn !== conn) u.conn.close();
    u.me = isId(me) ? me : ''; u.dev = dev === '1'; Object.assign(u, { conn, q: [], ack: 0, seen: this.clock(), quiet: 0, bank: 0, rtt: 80, view: 100 }); const o = this.m?.players[u.pid]; if (o) o.bot = false;
    this.idle ??= setInterval(() => this.sweep(), 5000); this.lobby(); if (this.m) { this.go(u); if (this.last) say(this.last); } return u;
  }
  leave(u, conn, forGood) { if (u.conn !== conn) return; u.conn = null; u.gone = this.clock(); const o = this.m?.players[u.pid]; if (o && o.bot === false) { o.bot = true; o.brain = brain(); }
    if (forGood) this.mem.delete(u.key); if (this.host === u.key) this.rehost(); if (![...this.mem.values()].some(q => q.conn)) this.stop(); this.lobby(); }
  rehost() { this.host = [...this.mem.values()].find(q => q.conn)?.key ?? null; }
  sweep() { const t = this.clock(); for (const u of [...this.mem.values()]) { if (u.conn && t - u.seen > 20000) { const c = u.conn; c.close(); this.leave(u, c); } if (!u.conn && t - u.gone > 60000) { this.mem.delete(u.key); this.lobby(); } }
    if (!this.mem.size) { clearInterval(this.idle); this.idle = null; this.host = null; } }
  all(o) { const s = JSON.stringify(o); for (const u of this.mem.values()) u.conn?.send(s); }
  lobby() { for (const u of this.mem.values()) u.conn?.send(JSON.stringify({ k: 'room', code: this.code, cfg: this.cfg, you: u.uid, host: this.mem.get(this.host)?.uid, live: !!this.m, votes: this.votes(), mine: u.vote || null, who: [...this.mem.values()].map(q => ({ id: q.uid, name: q.name, color: q.color, on: !!q.conn })) })); }
  votes() { const v = {}; for (const u of this.mem.values()) if (u.conn && u.vote) v[u.vote] = (v[u.vote] || 0) + 1; return v; }
  // host's pick or the most votes; ties, "random" and no votes are settled by chance
  chooseMap() { const any = l => l[Math.random() * l.length | 0]; let m = this.cfg.map; if (this.cfg.pick === 'vote') { const v = this.votes(), top = Math.max(0, ...Object.values(v)); m = top ? any(Object.keys(v).filter(k => v[k] === top)) : 'random'; } return MAP_IDS.includes(m) ? m : any(MAP_IDS); }
  msg(u, text) {
    if (text.length > 1500) return; let d; try { d = JSON.parse(text); } catch { return; } if (!d || typeof d !== 'object') return; u.seen = this.clock();
    if (d.k === 'i' && Array.isArray(d.a) && Number.isInteger(d.s)) { if (d.g !== u.g) return; u.quiet = 0; d.a.slice(0, 12).forEach((v, i) => { const s = d.s + i; if (!Array.isArray(v) || s <= (u.q.at(-1)?.s ?? u.ack)) return; let x = num(v[0]), y = num(v[1]), z = num(v[2]); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } u.q.push({ s, x, y, z, jump: !!v[3], hit: !!v[4], aim: Number.isFinite(v[5]) ? v[5] : 0 }); }); return; }
    if (d.k === 'p') { u.conn?.send(JSON.stringify({ k: 'p', t: d.t })); if (d.r > 0) u.rtt = Math.min(400, d.r); if (d.d > 0) u.view = Math.min(200, d.d); return; }
    if (d.k === 'trick' && this.m && this.m.players[u.pid]) { if (d.w === 'buzz' || d.w === 'mark') this.m.players[u.pid].want = d.w; return; }
    if (d.k === 'emo') { this.m?.emote(u.pid, d.e); return; }
    if (d.k === 'toy') { u.toy = toyOf(d.toy); return this.lobby(); }
    if (d.k === 'vote') { u.vote = MAP_IDS.includes(d.map) || d.map === 'random' ? d.map : null; return this.lobby(); }
    if (d.k === 'name') { u.name = cleanName(d.name); return this.lobby(); }
    if (u.key !== this.host) return;
    if (d.k === 'end') { if (this.m) { this.stop(); this.all({ k: 'fin' }); this.lobby(); } return; }
    if (this.m && (this.m.phase !== 'over' || !this.ser.done)) return;
    if (d.k === 'set') { const c = d.cfg || {}; if (['potato', 'tag'].includes(c.mode)) this.cfg.mode = c.mode; if ([0, 2, 4, 6].includes(c.bots)) this.cfg.bots = c.bots; if (['easy', 'normal', 'hard'].includes(c.skill)) this.cfg.skill = c.skill; if (MAP_IDS.includes(c.map) || c.map === 'random') this.cfg.map = c.map; if (ROUNDS.includes(c.rounds)) this.cfg.rounds = c.rounds; if (FUSES.includes(c.fuse)) this.cfg.fuse = c.fuse; if (['host', 'vote'].includes(c.pick)) this.cfg.pick = c.pick; for (const k of ['buzz', 'spot', 'hide', 'red', 'gold', 'pov', 'twist', 'emo', 'hot', 'back']) if (typeof c[k] === 'boolean') this.cfg[k] = c[k]; this.lobby(); }
    if (d.k === 'start') this.start();
  }
  start() { this.ser = new Series(this.cfg); this.plan = null; this.round(); if (!this.m) return; const on = [...this.mem.values()].filter(u => u.pid >= 0); if (!on.some(u => u.dev)) this.onStart?.({ names: on.map(u => u.name), bots: this.m.players.length - on.length, mode: this.m.mode, map: this.m.map, rounds: this.ser.of }); } // the developer's own games stay quiet
  // one round of the match. plan: the map and twist already shown on the scoreboard
  round() {
    const on = [...this.mem.values()].filter(u => u.conn), bots = Math.min(this.cfg.bots, MAX - on.length); if (on.length + bots < 2) { const was = this.m; this.stop(); if (was) { this.all({ k: 'fin' }); this.lobby(); } return; }
    const used = on.map(u => u.color), free = COLORS.filter(c => !used.includes(c)); for (const u of this.mem.values()) u.pid = -1;
    this.pov = !!this.cfg.pov; const plan = this.plan || { map: this.chooseMap(), twist: this.ser.next(on.length + bots) }; this.plan = this.last = null; this.over = 0; this.rid++; if (plan.twist === 'twins' && on.length + bots < 4) plan.twist = '';
    this.m = new Match({ map: plan.map, twist: plan.twist, emo: this.cfg.emo, mode: this.cfg.mode, skill: this.cfg.skill, fly: this.cfg, hide: this.cfg.hide, hot: this.cfg.hot, glow: this.cfg, fuse: this.cfg.fuse, players: [...on.map(u => ({ sid: 'u' + u.uid, name: u.name, color: u.color, toy: u.toy, bot: false })), ...Array.from({ length: bots }, (_, i) => ({ sid: 'b' + i, name: BOTS[i], color: free[i] || '#999999', toy: TOYS[(i + on.length) % TOYS.length], bot: true }))] });
    this.n = 0; this.pend = []; this.evs = {}; on.forEach((u, i) => { u.pid = i; u.q = []; u.ack = 0; u.bank = 0; u.quiet = 0; }); for (const u of on) this.go(u); this.lobby();
    clearInterval(this.tmr); let last = this.clock(), acc = 0; this.tmr = setInterval(() => { const t = this.clock(); acc += Math.min(250, t - last) / 1000; last = t; while (acc >= TICK && this.m) { acc -= TICK; this.tick(); } }, 1000 / 60);
  }
  stop() { clearInterval(this.tmr); this.tmr = null; this.m = this.ser = this.plan = this.last = null; }
  // g marks this session's inputs, so late ones from before a reconnect or an earlier round are ignored
  go(u) { u.g = (u.g || 0) + 1; u.q = []; u.ack = 0; u.conn?.send(JSON.stringify({ k: 'go', g: u.g, r: this.rid, n: this.ser.n, of: this.ser.of, twist: this.m.twist, emo: this.m.emo, lead: this.ser.lead(this.m.players), pts: this.m.players.map(o => this.ser.of1(o.sid).pts), mode: this.m.mode, map: this.m.map, fly: this.m.fly, hide: this.m.hide, hot: this.m.hotOn, glow: this.m.glow, pov: this.pov, cut: Object.fromEntries(Object.entries(this.m.cut).filter(([, t]) => this.m.time - t < 15)), id: u.pid, players: this.m.players.map(o => ({ name: o.name, color: o.color, toy: o.toy, bot: o.bot })), s: this.snap(u) })); }
  tick() {
    const m = this.m, inp = {}; this.n++;
    for (const u of this.mem.values()) { if (u.pid < 0 || !u.conn) continue; m.lag[u.pid] = Math.min(19, Math.round((u.rtt + u.view) / 1000 * 60));
      // Each input moves its player exactly once, so an uneven connection never pulls them back. When inputs arrive late in a
      // bunch, the player catches up two at a time, but only on ticks they missed: nobody can move faster than real time.
      u.bank = Math.min(24, u.bank + 1); while (u.q.length > 24) { const d = u.q.shift(); u.ack = d.s; if (d.jump) u.q[0].jump = true; if (d.hit) { u.q[0].hit = true; u.q[0].aim = d.aim; } }
      const l = []; while (u.q.length && u.bank > 0 && l.length < (u.q.length > 1 || l.length ? 2 : 1)) { const d = u.q.shift(); u.ack = d.s; u.bank--; l.push(d); }
      if (!l.length && ++u.quiet > 24) { u.bank = 0; l.push(IDLE); } inp[u.pid] = l; }
    this.pend.push(...m.step(inp)); for (const o of m.players) if (o.p.ev) this.evs[o.id] = o.p.ev;
    if (this.n % SNAP === 0) { for (const u of this.mem.values()) u.conn?.send(JSON.stringify({ k: 's', ...this.snap(u) })); this.pend = []; this.evs = {}; }
    if (m.phase !== 'over') return; this.over++;
    if (this.over === 1) { const s = this.ser, rows = s.score(m.players), n = s.n; if (!s.done) this.plan = { map: this.chooseMap(), twist: s.next(m.players.length) }; this.last = { k: 'score', n, of: s.of, rows, next: this.plan }; s.n = n; this.all(this.last); this.report(rows); }
    if (this.ser.done ? this.over > 200 : this.over > 570) { if (this.ser.done) { this.stop(); this.lobby(); } else { this.ser.n++; this.round(); } }
  }
  // only rounds with two or more real people count, so nobody can climb the board by beating bots alone
  report(rows) {
    const done = this.ser.done, top = rows[0]?.id, seen = new Set(), l = []; for (const u of this.mem.values()) { const o = this.m.players[u.pid]; if (!o || !u.conn || o.bot || !u.me || seen.has(u.me)) continue; seen.add(u.me); const s = o.st, r = rows.find(q => q.id === o.id);
      l.push({ id: u.me, name: u.name, won: o.rank === 1 ? 1 : 0, pts: r?.add || 0, pass: s.pass, boom: s.boom, back: s.back, hold: r2(s.hold), close: r2(s.close), game: done ? 1 : 0, cup: done && o.id === top ? 1 : 0 }); }
    if (l.length > 1) this.onRound?.(l);
  }
  snap(u) { const m = this.m, o = m.players[u.pid];
    return { n: this.n, ph: m.phase, t: r2(m.t), it: m.it, i2: m.it2, st: m.stun, s2: m.stun2, l: r2(m.left), a: u.ack, h: o ? r2(o.hide) : 0, me: o && !o.bot ? o.p : null, E: this.pend, R: m.phase === 'over' ? m.players.map(q => q.rank) : undefined,
      P: m.players.map(q => { const p = q.p; return [r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), r2(p.face), (p.mode === 'fly' ? 1 : 0) | (p.ground ? 2 : 0) | (p.sliding ? 4 : 0) | (q.alive ? 8 : 0) | (p.marked > 0 ? 16 : 0) | (p.swing > 0 ? 32 : 0) | (p.dazed > 0 ? 64 : 0) | (q.bare ? 128 : 0), r2(p.heat), Math.round(q.itTime * 10) / 10, this.evs[q.id] || 0, Math.ceil(q.hot * 9)]; }) }; }
}
