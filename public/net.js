// Browser side of online play: connection, your own instant movement, and smooth motion for everyone else.
import { step, TICK } from './sim.js';
// Other players are drawn slightly in the past so their motion has no gaps: 80 ms on a steady connection, up to 190 on a bumpy one.
const hex = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
const store = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} return null; };
// your own secret id for the leaderboard: stays in this browser
export const mine = () => { let v = ''; try { v = localStorage.getItem('toytag-id') || ''; if (!/^[0-9a-f]{24}$/.test(v)) localStorage.setItem('toytag-id', v = hex()); } catch {} return v; };
// the developer's own browsers: open the game once with ?dev=1 and games from there send no message (?dev=0 undoes it)
export const isDev = () => { try { return localStorage.getItem('toytag-dev') === '1'; } catch { return false; } };
export class Net {
  constructor(on) { this.on = on; this.key = store('tt-key') || hex(); this.me = mine(); store('tt-key', this.key); this.err = { x: 0, y: 0, z: 0 }; this.ping = 0; this.wipe(); }
  wipe() { this.seq = 0; this.pend = []; this.out = []; this.snaps = []; this.off = null; this.m = null; this.jit = .03; this.delay = .1; }
  open(room, name, create) {
    this.shut(); this.room = room; this.name = name; this.want = true; const q = new URLSearchParams({ room, key: this.key, me: this.me, dev: isDev() ? 1 : 0, name, toy: this.toy || 'sprocket', create: create ? 1 : 0 });
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live?${q}`);
    ws.onmessage = e => { if (this.ws === ws) this.got(JSON.parse(e.data)); };
    ws.onopen = () => { clearInterval(this.beat); const b = () => this.send({ k: 'p', t: performance.now(), r: Math.round(this.ping), d: Math.round(this.delay * 1000) }); b(); this.beat = setInterval(b, 2000); };
    ws.onclose = () => { if (this.ws !== ws) return; clearInterval(this.beat); this.ws = null; if (!this.want) return; if (!this.inRoom) { this.want = false; return this.on('no', { why: 'net' }); } this.tries = (this.tries || 0) + 1; if (this.tries > 12) { this.want = false; this.inRoom = false; return this.on('no', { why: 'lost' }); } this.on('retry'); setTimeout(() => this.want && !this.ws && this.open(this.room, this.name), Math.min(4000, 400 * this.tries)); };
  }
  shut() { const w = this.ws; this.ws = null; clearInterval(this.beat); try { w?.close(); } catch {} }
  leave() { this.want = false; this.inRoom = false; this.send({ k: 'bye' }); this.shut(); this.wipe(); }
  send(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  got(d) {
    if (d.k === 'p') { const r = performance.now() - d.t; this.ping = this.ping ? this.ping * .7 + r * .3 : r; return; }
    if (d.k === 'no') { this.want = false; this.inRoom = false; return this.on('no', d); }
    if (d.k === 'room') { this.inRoom = true; this.tries = 0; this.info = d; return this.on('room', d); }
    if (d.k === 'go') { this.wipe(); this.id = d.id; this.g = d.g; this.on('go', d); this.snap(d.s, true); return; }
    if (d.k === 'score' || d.k === 'fin') return this.on(d.k, d);
    if (d.k === 's' && this.m) this.snap(d);
  }
  // take in the server's truth
  snap(s, first) {
    const m = this.m, t = s.n * TICK, off = t - performance.now() / 1000; if (this.off !== null) this.jit = Math.max(Math.min(.12, this.off - off), this.jit * .993); this.off = this.off === null || Math.abs(off - this.off) > .4 ? off : this.off + (off - this.off) * .06;
    this.snaps.push(s); if (this.snaps.length > 30) this.snaps.shift(); Object.assign(m, { phase: s.ph, t: s.t, it: s.it, it2: s.i2 ?? -1, left: s.l, stun: s.st, stun2: s.s2 || 0 });
    s.P.forEach((a, i) => { const o = m.players[i], p = o.p; o.alive = !!(a[7] & 8); o.itTime = a[9]; o.bare = !!(a[7] & 128); o.hot = (a[11] || 0) / 9; if (i === this.id) o.hide = s.h; if (s.R) o.rank = s.R[i]; p.it = i === s.it || i === s.i2; if (i !== this.id) { p.heat = a[8]; p.marked = a[7] & 16 ? 1 : 0; p.swing = a[7] & 32 ? .1 : 0; p.dazed = a[7] & 64 ? .1 : 0; if (a[10]) p.ev = a[10]; } });
    if (s.me) { const p = m.players[this.id].p, x = p.x, y = p.y, z = p.z, mode = p.mode; while (this.pend.length && this.pend[0].s <= s.a) this.pend.shift(); if (first) this.seq = s.a; Object.assign(p, s.me);
      let st = this.id === s.i2 ? s.s2 : s.st; for (const i of this.pend) { this.move(p, i, st); st -= TICK; } p.ev = '';
      const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = Math.hypot(dx, dy, dz); this.last = d; if (first || d > 3) this.err = { x: 0, y: 0, z: 0 }; else { this.err.x += dx; this.err.y += dy; this.err.z += dz; } this.on('fix', { dx, dy, dz, snap: first || d > 3, mode: mode !== p.mode }); }
    for (const e of s.E) this.on('ev', e); if (first) this.draw(true);
  }
  move(p, i, stun) { const m = this.m; step(p, m.phase === 'count' || ((m.it === this.id || m.it2 === this.id) && stun > 0) ? { x: 0, y: 0, z: 0, jump: false } : i); }
  // one tick of your own movement, shown at once and sent to the server
  tick(inp) {
    const m = this.m; if (!m) return; if (m.phase === 'count') m.t -= TICK; m.stun = Math.max(0, m.stun - TICK); m.stun2 = Math.max(0, (m.stun2 || 0) - TICK); if (this.id < 0 || !this.ws) return;
    const q = v => Math.round(v * 1000) / 1000, i = { s: ++this.seq, x: q(inp.x), y: q(inp.y), z: q(inp.z), jump: inp.jump, hit: !!inp.hit, aim: q(inp.aim || 0) }; this.pend.push(i); if (this.pend.length > 90) this.pend.shift(); this.out.push(i.hit ? [i.x, i.y, i.z, i.jump ? 1 : 0, 1, i.aim] : [i.x, i.y, i.z, i.jump ? 1 : 0]);
    if (this.out.length >= 3) { this.send({ k: 'i', g: this.g, s: i.s - this.out.length + 1, a: this.out }); this.out = []; } this.move(m.players[this.id].p, i, m.it2 === this.id ? m.stun2 : m.stun);
  }
  // place everyone else between two known moments
  draw() {
    const S = this.snaps, m = this.m; if (!S.length || !m) return; this.delay += (Math.max(.08, Math.min(.19, .07 + this.jit)) - this.delay) * .02; const n = (performance.now() / 1000 + this.off - this.delay) / TICK; let j = S.length - 1; while (j > 0 && S[j].n > n) j--; const a = S[j], b = S[j + 1] || a, k = b === a ? 0 : Math.max(0, Math.min(1, (n - a.n) / (b.n - a.n))), ex = b === a ? Math.max(0, Math.min(.12, (n - a.n) * TICK)) : 0;
    m.players.forEach((o, i) => { if (i === this.id) return; const A = a.P[i], B = b.P[i], p = o.p, L = c => A[c] + (B[c] - A[c]) * k, far = Math.hypot(A[0] - B[0], A[2] - B[2]) > 4, f = k > .5 ? B : A; p.x = far ? f[0] : L(0) + A[3] * ex; p.y = far ? f[1] : L(1); p.z = far ? f[2] : L(2) + A[5] * ex; p.vx = L(3); p.vy = L(4); p.vz = L(5); const d = B[6] - A[6]; p.face = A[6] + Math.atan2(Math.sin(d), Math.cos(d)) * k; p.mode = f[7] & 1 ? 'fly' : 'toy'; p.ground = !!(f[7] & 2); p.sliding = !!(f[7] & 4); });
  }
  fade(dt) { const k = Math.exp(-dt * 11); this.err.x *= k; this.err.y *= k; this.err.z *= k; }
}
