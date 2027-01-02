// A short message to the developer when someone starts playing. Knows nothing about Cloudflare or Node: post(text) sends it.
import { MAPS } from '../public/maps.js';
const MODE = { potato: 'Hot Bomb', tag: 'Tag', free: 'Free play' }, safe = s => String(s).replace(/[\\`*_~|<>@#[\]():]/g, '\\$&'), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const what = (mode, map) => `${MODE[mode]}, ${MAPS[map]?.name || 'Random map'}`;
export const online = ({ names, bots, mode, map, rounds }) => `**Multiplayer** started: ${names.map(safe).join(', ')} (${many(names.length, 'player')}${bots ? `, ${many(bots, 'bot')}` : ''})\n${what(mode, map)}, ${many(rounds, 'round')}`;
export function visit(d, clean) { if (d?.mode !== 'visit') return null; const n = typeof d.name === 'string' && d.name.trim() ? clean(d.name) : 'Someone'; return `**Visit:** ${safe(n)} opened ${/^[A-Z]{4}$/.test(d.room) ? 'an invite to room ' + d.room : 'the game'}`; }
// what a browser sends is never trusted: anything odd gives null
export function solo(d, clean) { if (!d || !Object.hasOwn(MODE, d.mode)) return null; const n = typeof d.name === 'string' && d.name.trim() ? clean(d.name) : 'Someone', map = Object.hasOwn(MAPS, d.map) ? d.map : ''; return `**Single player** started: ${safe(n)}\n${what(d.mode, map)}`; }
// in 10 minutes at most 10 visits, 10 single player games and 15 matches, so nobody can flood the channel and visits never hide a game
const MOST = { visit: 10, solo: 10, match: 15 };
export class Teller {
  constructor(post, clock = () => Date.now()) { this.post = post; this.clock = clock; this.sent = []; }
  async say(text, kind = 'match') { const t = this.clock(); this.sent = this.sent.filter(s => t - s.t < 6e5); if (!text || !(this.sent.filter(s => s.kind === kind).length < MOST[kind])) return false; this.sent.push({ t, kind }); await this.post(text); return true; }
}
// Discord: without a link saved in the settings nothing is sent
export async function discord(url, text) { if (!/^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\//.test(url || '')) return; const r = await fetch(url.trim(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Toybox Tag', content: text, allowed_mentions: { parse: [] } }) }); if (!r.ok) console.error('Discord said', r.status); }
