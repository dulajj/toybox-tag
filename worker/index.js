// Toybox Tag on Cloudflare: static files plus one Durable Object per room.
import { DurableObject } from 'cloudflare:workers';
import bedroom from '../public/nav/bedroom.json';
import kitchen from '../public/nav/kitchen.json';
import tub from '../public/nav/tub.json';
import yard from '../public/nav/yard.json';
import { setNav } from '../public/bots.js';
import { RoomCore } from './room.js';
for (const [id, n] of Object.entries({ bedroom, kitchen, tub, yard })) setNav(id, n);
const HINTS = { a: 'apac', n: 'apac-ne', m: 'me' }; // for comparing server locations
const RATE = 60; // messages a second per player
export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (url.pathname === '/health') return Response.json({ ok: true });
    if (url.pathname !== '/live') return env.ASSETS.fetch(req);
    const q = url.searchParams; let origin = ''; try { origin = new URL(req.headers.get('Origin')).host; } catch {}
    if (req.headers.get('Upgrade') !== 'websocket' || !/^[A-Z]{4}$/.test(q.get('room') || '') || !/^[0-9a-f]{24}$/.test(q.get('key') || '')) return new Response('Bad request', { status: 400 });
    if (origin !== url.host) return new Response('Forbidden', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(q.get('room')), { locationHint: HINTS[q.get('at')] || 'apac-se' }).fetch(req); // Singapore side of Asia by default
  }
};
export class Room extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams, [client, ws] = Object.values(new WebSocketPair()); ws.accept(); this.core ??= new RoomCore(q.get('room'));
    const conn = { send: s => { try { ws.send(s); } catch {} }, close: () => { try { ws.close(1000, 'bye'); } catch {} } };
    const u = this.core.join(conn, { key: q.get('key'), name: q.get('name'), toy: q.get('toy'), create: q.get('create') === '1' });
    if (!u) { conn.close(); return new Response(null, { status: 101, webSocket: client }); }
    let budget = RATE * 2, at = Date.now(), done = false; const end = good => { if (!done) { done = true; this.core.leave(u, conn, good); } };
    ws.addEventListener('message', e => { const now = Date.now(); budget = Math.min(RATE * 2, budget + (now - at) / 1000 * RATE); at = now; if (typeof e.data !== 'string' || budget < 1) return; budget--; if (e.data === '{"k":"bye"}') { end(true); return conn.close(); } this.core.msg(u, e.data); });
    ws.addEventListener('close', () => { conn.close(); end(); }); ws.addEventListener('error', () => end());
    return new Response(null, { status: 101, webSocket: client });
  }
}
