// Copies the game to dist/ and puts its code in a folder named after what's inside it.
// A page always asks for the exact code it was made with, so an old page can never mix with new code.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = path.join(import.meta.dirname, '..'), from = path.join(root, 'public'), to = path.join(root, 'dist');
fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true });
const code = fs.readdirSync(from).filter(f => f.endsWith('.js')).sort(), h = createHash('sha256'); for (const f of code) h.update(f).update(fs.readFileSync(path.join(from, f)));
const dir = 'v-' + h.digest('hex').slice(0, 10); fs.mkdirSync(path.join(to, dir)); for (const f of code) fs.renameSync(path.join(to, f), path.join(to, dir, f));
let page = fs.readFileSync(path.join(from, 'index.html'), 'utf8'), n = 0; page = page.replace(/from '\.\/([\w-]+\.js)'/g, (_, f) => { n++; if (!code.includes(f)) throw new Error('missing ' + f); return `from './${dir}/${f}'`; }); if (n < 8) throw new Error('imports not found');
fs.writeFileSync(path.join(to, 'index.html'), page); fs.appendFileSync(path.join(to, '_headers'), `\n/${dir}/*\n  Cache-Control: public, max-age=31536000, immutable\n`); console.log('stamped', dir, n, 'imports');
