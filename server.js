// Local version for testing on your own computer: npm start, then open http://localhost:3000
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { WebSocketServer } from 'ws';
import { setNav } from './public/bots.js'; import { DatabaseSync } from 'node:sqlite'; import { RoomCore } from './worker/room.js'; import { BoardCore, isId } from './worker/board.js'; import { MAP_IDS } from './public/maps.js';
const root = new URL('./public/', import.meta.url).pathname; for (const id of MAP_IDS) setNav(id, JSON.parse(fs.readFileSync(root + `nav/${id}.json`)));
const type = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, rooms = new Map(), lag = +process.env.LAG || 0, jit = +process.env.JITTER || 0;
const db = new DatabaseSync(':memory:'), board = new BoardCore((s, ...v) => db.prepare(s).all(...v)); // the local leaderboard is empty again after a restart
const srv = http.createServer((q, r) => { if (q.url === '/stats') { let b = ''; q.on('data', c => b += c); q.on('end', () => { let id; try { id = JSON.parse(b).id; } catch {} if (q.method !== 'POST' || !isId(id)) { r.writeHead(400); return r.end(); } r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(board.top(id))); }); return; }
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
new WebSocketServer({ server: srv, path: '/live', maxPayload: 4096 }).on('connection', (ws, q) => {
  const s = new URL(q.url, 'http://x').searchParams, code = s.get('room') || '', key = s.get('key') || ''; if (!/^[A-Z]{4}$/.test(code) || !/^[0-9a-f]{24}$/.test(key)) return ws.close();
  if (!rooms.has(code)) { const c = new RoomCore(code, () => performance.now()); c.onRound = l => board.save(l); rooms.set(code, c); } const room = rooms.get(code), line = () => { let at = 0; return f => { if (!lag && !jit) return f(); const t = performance.now(); at = Math.max(at, t + lag / 2 + Math.random() ** 3 * jit); setTimeout(f, at - t); }; }, later = line(), back = line();
  const conn = { send: t => back(() => ws.readyState === 1 && ws.send(t)), close: () => back(() => ws.close()) }, u = room.join(conn, { key, name: s.get('name'), toy: s.get('toy'), me: s.get('me'), create: s.get('create') === '1' }); if (!u) return conn.close();
  ws.on('message', b => later(() => { const t = b.toString(); if (t === '{"k":"bye"}') { room.leave(u, conn, true); return ws.close(); } room.msg(u, t); })); ws.on('close', () => room.leave(u, conn)); ws.on('error', () => {});
});
srv.listen(process.env.PORT || 3000, () => console.log('Toybox Tag on http://localhost:' + (process.env.PORT || 3000)));
