// Player numbers and the leaderboard. Knows nothing about Cloudflare or Node: sql(query, ...values) gives back rows.
// Each browser has its own secret id. You only ever see people you have played with, and never anyone's id.
const WEEK = 7 * 864e5, MON = 4 * 864e5; // weeks start on Monday (UTC)
export const isId = s => typeof s === 'string' && /^[0-9a-f]{24}$/.test(s);
export class BoardCore {
  constructor(sql, clock = () => Date.now()) { this.sql = sql; this.clock = clock;
    sql('CREATE TABLE IF NOT EXISTS score (id TEXT, wk INTEGER, name TEXT, rounds INTEGER, wins INTEGER, games INTEGER, cups INTEGER, pts INTEGER, pass INTEGER, boom INTEGER, back INTEGER, hold REAL, close REAL, PRIMARY KEY (id, wk))');
    sql('CREATE TABLE IF NOT EXISTS pal (a TEXT, b TEXT, PRIMARY KEY (a, b))'); }
  week() { return Math.floor((this.clock() - MON) / WEEK) + 1; }
  // one finished round. rows: [{ id, name, won, pts, pass, boom, back, hold, close, game, cup }]
  save(rows) {
    for (const r of rows) for (const wk of [0, this.week()]) this.sql(`INSERT INTO score VALUES (?,?,?,1,?,?,?,?,?,?,?,?,?) ON CONFLICT (id, wk) DO UPDATE SET name=excluded.name, rounds=rounds+1, wins=wins+excluded.wins, games=games+excluded.games, cups=cups+excluded.cups, pts=pts+excluded.pts, pass=pass+excluded.pass, boom=boom+excluded.boom, back=back+excluded.back, hold=max(hold,excluded.hold), close=min(close,excluded.close)`, r.id, wk, r.name, r.won, r.game, r.cup, r.pts, r.pass, r.boom, r.back, r.hold, r.close);
    for (const a of rows) for (const b of rows) if (a !== b) this.sql('INSERT OR IGNORE INTO pal VALUES (?,?)', a.id, b.id);
  }
  top(id) {
    const get = wk => this.sql('SELECT * FROM score WHERE wk=? AND (id=? OR id IN (SELECT b FROM pal WHERE a=?)) ORDER BY pts DESC, wins DESC, rounds ASC LIMIT 50', wk, id, id).map(({ id: who, wk: _, ...r }) => ({ ...r, me: who === id }));
    return { week: get(this.week()), all: get(0) };
  }
}
