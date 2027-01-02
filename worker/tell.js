// A short message to the developer when someone starts playing. Knows nothing about Cloudflare or Node: post(text) sends it.
import { MAPS } from '../public/maps.js';
const MODE = { potato: 'Hot Bomb', tag: 'Tag', free: 'Free play' }, safe = s => String(s).replace(/[\\`*_~|<>@#[\]():]/g, '\\$&'), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const what = (mode, map) => `${MODE[mode]}, ${MAPS[map]?.name || 'Random map'}`;
export const online = ({ names, bots, mode, map, rounds }) => `**Multiplayer** started: ${names.map(safe).join(', ')} (${many(names.length, 'player')}${bots ? `, ${many(bots, 'bot')}` : ''})\n${what(mode, map)}, ${many(rounds, 'round')}`;
// what a browser sends is never trusted: anything odd gives null
export function solo(d, clean) { if (!d || !Object.hasOwn(MODE, d.mode)) return null; const n = typeof d.name === 'string' && d.name.trim() ? clean(d.name) : 'Someone', map = Object.hasOwn(MAPS, d.map) ? d.map : ''; return `**Single player** started: ${safe(n)}\n${what(d.mode, map)}`; }
// at most 15 messages in 10 minutes, and single player can only use 10 of them, so nobody can flood the channel
export class Teller {
  constructor(post, clock = () => Date.now()) { this.post = post; this.clock = clock; this.sent = []; }
  async say(text, isSolo) { const t = this.clock(); this.sent = this.sent.filter(s => t - s.t < 6e5); if (!text || this.sent.length >= 15 || isSolo && this.sent.filter(s => s.solo).length >= 10) return false; this.sent.push({ t, solo: !!isSolo }); await this.post(text); return true; }
}
// Discord: without a link saved in the settings nothing is sent
export async function discord(url, text) { if (!/^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\//.test(url || '')) return; const r = await fetch(url.trim(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Toybox Tag', content: text, allowed_mentions: { parse: [] } }) }); if (!r.ok) console.error('Discord said', r.status); }
