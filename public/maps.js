// Every map's layout and its working parts. No graphics here: the server runs this file too.
// A box is a solid block. look: c colour, t texture, r rounded, f floats on water, hide drawn by the map itself.
function kit(X, Z, H) {
  const boxes = []; let ox = 0, oz = 0; const at = (x, z) => { ox = x; oz = z; };
  const box = (x, y, z, w, h, d, c, look = {}) => { x += ox; z += oz; boxes.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, c, ...look }); };
  const span = (x0, x1, y0, y1, z0, z1, c, look) => box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, look), inv = { hide: 1 };
  span(-X, X, -2, 0, -Z, Z, '', inv); span(-X, X, H, H + 2, -Z, Z, '', inv); span(-X - 2, -X, -2, H + 2, -Z - 2, Z + 2, '', inv); span(X, X + 2, -2, H + 2, -Z - 2, Z + 2, '', inv); span(-X, X, -2, H + 2, -Z - 2, -Z, '', inv); span(-X, X, -2, H + 2, Z, Z + 2, '', inv);
  return { boxes, box, span, at, inv };
}
const wood = '#b9713a', dark = '#8a4f28', cream = '#f4e6cb', red = '#d8412f', blue = '#2c6fb7', yel = '#f5b82e', grn = '#3f9a55';
const steps = (span, list, c, look) => list.forEach(b => span(...b, c, look));

function bedroom() {
  const { boxes, box, span, at } = kit(25, 20, 22);
// bed
at(-5, -4);
for (const x of [-19.3, -9.7]) for (const z of [-14.6, 5.3]) box(x, 0, z, 1, 2.3, 1, dark);
span(-20, -9, 2.3, 3.4, -15.2, 6, wood); span(-19.8, -9.2, 3.4, 5.4, -15.1, 5.8, '#fff8ea', { r: .3 });
span(-19.95, -9.05, 3.6, 5.6, -7, 5.9, red, { r: .3, t: 'quilt' });
span(-18.6, -10.4, 5.4, 6.4, -14.6, -10.6, '#ffffff', { r: .45 });
span(-20, -9, 0, 9, -16, -15.2, wood); box(-15.8, 5.6, 1, 3.4, 1.6, 3.4, yel, { r: .5 });
// books stepping up to the bed
span(-8.6, -5.2, 0, .9, -4, 0, blue, { t: 'book' }); span(-8.6, -5.6, .9, 1.7, -3.8, -.4, yel, { t: 'book' });
span(-8.6, -6.4, 1.7, 3.5, -3.6, -1, grn, { t: 'book' });
// window sill
span(-20, -18.4, 9, 9.4, -8, 3, cream);
at(0, -4);
// desk with open drawers
span(-6, 10, 7.8, 8.4, -16, -9, wood); span(-6, -5.3, 0, 7.8, -16, -9.4, dark);
span(5, 10, 0, 7.8, -16, -9.6, wood);
[[.3, 2.1, -5.8], [2.5, 4.2, -7.2], [4.6, 6.3, -8.5]].forEach(([a, b, z]) => span(5.3, 9.7, a, b, -9.6, z, cream, { knob: 1 }));
span(-1.2, 4.2, 9.2, 12.3, -12.7, -12.1, '#22252b', { t: 'screen' }); span(.6, 2.4, 8.4, 8.7, -13.4, -11.8, '#3a3f49'); span(1.2, 1.8, 8.7, 9.4, -13, -12.7, '#3a3f49');
span(5, 8.4, 8.4, 9.3, -15.6, -12.8, red, { t: 'book' }); span(5.2, 8, 9.3, 10.3, -15.5, -13, blue, { t: 'book' });
span(-.6, 3.2, 8.4, 8.65, -11.6, -10, cream, { t: 'keys' });
box(-4, 8.4, -12, 1.6, 2, 1.6, grn, { cup: 1 });
// chair
span(-4, 1, 4.2, 4.9, -8, -3.4, blue, { r: .2 }); span(-4, 1, 6, 10, -3.9, -3.4, blue, { r: .2 });
for (const x of [-3.7, .7]) { box(x, 0, -7.7, .5, 4.2, .5, dark); box(x, 0, -3.7, .5, 6, .5, dark); }
// wall shelf
span(-8, 6, 13.6, 14, -16, -13.2, wood); box(-6.5, 14, -14.8, 1.6, 1.6, 1.6, yel, { t: 'B' }); box(3.8, 14, -14.8, 2, 2, 2, red, { t: 'A' });
// wardrobe
at(5, 0);
span(14, 20, 0, 15, -11, -1, '#3b8c92', { t: 'doors' });
// bookcase (the gap beside the wardrobe is a wall-jump chute)
span(15.6, 20, 0, 17, 2, 2.4, wood); span(15.6, 20, 0, 17, 13.6, 14, wood); span(19.7, 20, 0, 17, 2.4, 13.6, dark);
for (let i = 0; i < 6; i++) span(15.6, 19.7, i * 3.32, i * 3.32 + .4, 2.4, 13.6, wood);
const bc = [red, blue, yel, grn, cream, '#7a4ea3', '#e97b2e'];
[[0, 9], [1, 5], [2, 8], [3, 6], [4, 9]].forEach(([s, n]) => { let z = s % 2 ? 6.2 : 2.6;
  for (let i = 0; i < n; i++) { const w = .55 + (i * 7 + s * 3) % 4 * .12, h = 2 + (i * 5 + s) % 4 * .22;
    span(17.2, 19.6, s * 3.32 + .4, s * 3.32 + .4 + h, z, z + w - .04, bc[(i * 3 + s) % 7], { t: 'spine' }); z += w; } });
// ledges up the front of the bookcase
span(14, 15.6, 8.5, 8.8, 3, 5.2, yel); span(14, 15.6, 11.85, 12.15, 9, 11.2, yel); span(14, 15.6, 15.1, 15.4, 3, 5.2, yel);
at(0, 3);
// two standing books: practice wall jumps between them
span(-6.6, -5.7, 0, 8, 8.6, 13, blue, { t: 'book2' }); span(-2.9, -2, 0, 8, 8.6, 13, red, { t: 'book2' });
// toy chest
at(-5, 4);
span(-19, -11.6, 0, .4, 8.6, 15, dark); span(-19, -18.5, .4, 4, 8.6, 15, yel); span(-12.1, -11.6, .4, 4, 8.6, 15, yel);
span(-18.5, -12.1, .4, 4, 8.6, 9.1, yel); span(-18.5, -12.1, .4, 4, 14.5, 15, yel); box(-17, .4, 13, 2, 2, 2, red, { t: 'C' });
box(-10.2, 0, 11, 2, 2, 2, grn, { t: 'D' });
// cardboard tunnel
at(0, 4);
span(3, 11, 3.8, 4, 8, 13.4, '#c99a62', { t: 'card' }); span(3, 11, 0, 3.8, 8, 8.2, '#c99a62', { t: 'card' }); span(3, 11, 0, 3.8, 13.2, 13.4, '#c99a62', { t: 'card' });
// blocks on the rug
at(0, 0);
box(5, 0, 1, 2, 2, 2, red, { t: 'T' }); box(7.1, 0, 1.2, 2, 2, 2, blue, { t: 'O' }); box(9.2, 0, .9, 2, 2, 2, yel, { t: 'Y' });
box(6.1, 2, 1.1, 2, 2, 2, grn, { t: 'S' }); box(8.2, 2, 1, 2, 2, 2, cream, { t: 'E' }); box(7.1, 4, 1.05, 2, 2, 2, red, { t: 'G' });
box(-9, 0, 4.2, 2, 2, 2, blue, { t: 'K' });

// stool
span(-13.5, -9.5, 4, 4.5, 6, 10, yel, { r: .2 }); for (const x of [-13.1, -9.9]) for (const z of [6.4, 9.6]) box(x, 0, z, .45, 4, .45, dark);
// dollhouse, open at the front, with a way up inside
const pink = '#ef8fa8', wht = '#fff4dc';
span(13.6, 13.9, 0, 12.6, -19.6, -14.4, pink); span(22.1, 22.4, 0, 12.6, -19.6, -14.4, pink); span(13.9, 22.1, 0, 12.6, -19.9, -19.6, pink);
span(13.9, 19.7, 4, 4.3, -19.6, -14.4, wht); span(16.3, 22.1, 8.3, 8.6, -19.6, -14.4, wht); span(13.4, 19.7, 12.6, 12.9, -19.9, -14, red);
span(20, 22.1, 0, 2.1, -19.6, -17, yel); span(13.9, 16, 4.3, 6.4, -19.6, -17, blue, { r: .1 }); span(20, 22.1, 8.6, 10.7, -19.6, -17, grn);
// board games
span(13.4, 19, 0, 1.3, 13.8, 19, '#7a4ea3', { t: 'book' }); span(14, 18.6, 1.3, 2.5, 14.4, 18.8, '#e97b2e', { t: 'book' }); span(14.6, 17.6, 2.5, 4.4, 15.4, 18.4, '#26a09a', { t: 'book' });
// loose blocks
box(-5.6, 0, -6, 2, 2, 2, '#e97b2e', { t: 'P' }); box(14.5, 0, -7.5, 2, 2, 2, grn, { t: 'D' }); box(15.4, 0, 6, 2, 2, 2, red, { t: 'A' });
  return { name: 'Bedroom', room: { x: 25, z: 20, h: 22 }, boxes, spawn: [0, 0, 5], podium: [1, 0, 4.7], train: { x: 3, z: 2.4, r: 8.2, cars: 4, gap: 1.3, speed: 4.5 },
    stars: [[-19.5, .9, -12], [-19.5, 1.1, 15.5], [-6.15, 8.8, 13.8], [1.5, 9.2, -19.2], [-1, 14.8, -18.6], [-24.2, 10.2, -9], [22, 15.8, -6], [22.5, 17.9, 8]],
    dummies: [[7, 0, 14.6, '#8e5bd0'], [-18, 0, -6, '#35a55b'], [22.6, 15, -3, '#f08a24']] };
}

function kitchen() {
  const { boxes, box, span, at } = kit(26, 18, 26), cab = '#e9e2cf', top = '#b9713a', st = '#cfd6dc', S = { t: 'steel' };
  // back counter, left part, with open drawers as steps
  span(-26, -8, 0, 7.4, -18, -11.8, cab); span(-26, -8, 7.4, 8, -18, -11.2, top);
  for (const [a, b, z] of [[.4, 2.1, -6.2], [2.5, 4.2, -7.8], [4.6, 6.2, -9.4]]) span(-22, -16.4, a, b, -11.8, z, cream, { knob: 1 });
  // stove
  span(-8, 2, 0, 7.6, -18, -11.4, '#3a4150', { t: 'oven' }); span(-8, 2, 7.6, 8, -18, -11.2, '#2a2f3a');
  // right counter with a sink you can drop into, and the dishwasher standing open
  span(2, 5, 0, 8, -18, -11.2, cab, { t: 'counter' }); span(12, 17, 0, 8, -18, -11.2, cab, { t: 'counter' }); span(5, 12, 0, 5.4, -18, -11.8, cab); span(5, 12, 5.4, 8, -18, -17, cab, { t: 'counter' }); span(5, 12, 5.4, 8, -12.2, -11.2, cab, { t: 'counter' });
  span(5.6, 11.4, 5.4, 6.2, -16.4, -13.2, st, S); span(8.1, 8.9, 8, 11, -17.7, -16.9, st, S); span(8.1, 8.9, 10.2, 11, -16.9, -14.4, st, S);
  span(12.4, 16.6, .3, .8, -11.2, -5.6, st, S); span(12.6, 16.4, .8, 2.8, -11.2, -8.2, st, { t: 'rack' }); span(12.6, 16.4, 2.8, 5, -11.2, -9.6, st, { t: 'rack' }); span(12.6, 16.4, 5, 6.6, -11.2, -10.4, st, { t: 'rack' });
  // fridge
  span(17, 26, 0, 19, -18, -9.4, '#d9524a', { t: 'fridge', r: .5 });
  // things on the counter: toaster, bread box, jars, cookbooks
  box(14.6, 8, -14.6, 3.8, 2.4, 2.4, st, { t: 'toaster', hide: 1 }); span(-25.4, -21.6, 8, 10, -17.4, -14.2, '#f0c36a', { r: .5 }); box(-19.6, 8, -16.2, 1.8, 2.2, 1.8, red, { t: 'jar' }); box(-17.2, 8, -16.2, 1.8, 3, 1.8, grn, { t: 'jar' }); span(-14.4, -10.4, 8, 8.9, -16.8, -13.6, blue, { t: 'book' }); span(-14, -10.8, 8.9, 9.8, -16.6, -13.9, yel, { t: 'book' });
  // upper shelves, one each side of the stove
  span(-24, -9, 14, 14.5, -18, -14.2, top); span(3, 16, 14, 14.5, -18, -14.2, top); [[-22, 2.2, red], [-19.4, 1.6, yel], [-16.6, 2.6, blue], [-12, 1.8, grn], [5, 2, yel], [7.6, 1.5, red]].forEach(([x, h, c]) => box(x, 14.5, -16.4, 1.7, h, 1.7, c, { t: 'jar' })); box(13.6, 14.5, -16.4, 3, 3, 1.4, '#7a4ea3', { t: 'cereal' });
  // island: run underneath, along its shelf, or over the top
  span(-8, 8, 6.6, 7.2, 0, 8, top); span(-8, -7.2, 0, 6.6, .4, 7.6, cab); span(7.2, 8, 0, 6.6, .4, 7.6, cab); span(-7.2, 7.2, 2.3, 2.7, 1, 7, top); box(-3.6, 2.7, 4, 3, 1.7, 3, red, { t: 'pot' }); box(3.4, 2.7, 3.4, 2, 1.8, 2, blue, { t: 'pot' });
  span(-6.8, -1.8, 7.2, 7.5, 2, 6, '#d9a066'); box(4.6, 7.2, 4, 3.6, 1.5, 3.6, '#f7d9e3', { t: 'cake' }); box(4.6, 8.7, 4, 2.3, 1.3, 2.3, '#fff6ea', { t: 'cake' }); box(.4, 7.2, 2, 1.5, 1.7, 1.5, grn, { t: 'jar' });
  for (const x of [-5, 0, 5]) { box(x, 4, 10.6, 2.8, .5, 2.8, red, { r: .2 }); for (const a of [-1.05, 1.05]) for (const b of [-1.05, 1.05]) box(x + a, 0, 10.6 + b, .3, 4, .3, dark); }
  box(-10.4, 0, 2.4, 2.4, 2, 2.4, yel, { t: 'crate' }); box(-9.6, 0, 5.6, 2, 4.2, 2.6, '#2f8f6b', { t: 'cereal' });
  // pantry steps on the left wall
  for (let i = 0; i < 6; i++) span(-26, -22, i * 2.1 + 1.7, i * 2.1 + 2.1, -5 + i * 2.2, 10.4, top); span(-26, -22, 0, 12.6, 10.4, 11, dark); for (const [i, z, c, h] of [[0, 4, red, 1.3], [0, 7, yel, 1.5], [1, 6.4, blue, 1.4], [2, 8.4, grn, 1.5], [3, 9, red, 1.2]]) box(-24.4, i * 2.1 + 2.1, z, 1.4, h, 1.4, c, { t: 'can' });
  // right side: bin and broom cupboard make a wall-jump gap
  span(20.6, 26, 0, 6.4, 2, 7.6, '#6b7784', { t: 'bin', r: .3 }); span(20, 26, 0, 13, 10.4, 18, cab, { t: 'doorsx' }); span(23, 26, 8.2, 8.6, 8.7, 10.4, top); span(20, 22.6, 10.4, 10.8, 8.7, 10.4, top);
  // cereal box lying open: a tunnel
  span(8.6, 16.6, 3.4, 3.7, 11.6, 16.2, '#e97b2e'); span(8.6, 16.6, 0, 3.4, 11.6, 11.8, '#e97b2e'); span(8.6, 16.6, 0, 3.4, 16, 16.2, '#e97b2e');
  // spilled milk carton
  box(-16.6, 0, 9.6, 5, 2.4, 2.4, '#ffffff', { t: 'milk' }); box(-9, 0, 14.4, 4.4, 1, 3, blue, { t: 'book' }); box(-9.2, 1, 14.4, 3.6, .9, 2.6, red, { t: 'book' });
  const burner = (x, z, off) => ({ kind: 'burner', x, y: 8, z, r: 1.15, v: 21.5, period: 6, on: .55, off });
  return { name: 'Kitchen', room: { x: 26, z: 18, h: 26 }, boxes, spawn: [-3, 0, 13.4], podium: [-15, 0, -3.4],
    pads: [burner(-5.6, -16, 0), burner(-.4, -12.9, 1.5), burner(-.4, -16, 3), burner(-5.6, -12.9, 4.5), { kind: 'toaster', x: 14.6, y: 10.4, z: -14.6, r: 1.6, v: 20, vx: -9.6, vz: 12.4, lock: 1.25, period: 7, on: .4, off: 2 }],
    slick: [{ x: -14, y: 0, z: 4.6, r: 4.6 }, { x: 11.5, y: 0, z: -1.4, r: 3 }],
    stars: [[0, 3.6, 4], [-24, 13.6, 8.4], [21, 20, -13], [8.5, 7.1, -14.8], [-15, 15.6, -16], [4.6, 10.9, 4], [12.6, 1, 13.9], [23, 14, 14]],
    dummies: [[-3, 7.5, 4, '#8e5bd0'], [10, 0, 14, '#35a55b'], [22, 13, 13, '#f08a24']] };
}

function tub() {
  const { boxes, box, span, inv } = kit(24, 15, 24), W = '#f4f9fb', tile = '#bfe3ea';
  // the tub: thick walls with a rim wide enough to run on
  const G = { t: 'enamel', r: .6 }; span(-24, 24, 0, 7.6, -15, -12.2, W, G); span(-24, 24, 0, 7.6, 12.2, 15, W, G); span(-24, -20.6, 0, 7.6, -12.2, 12.2, W, G); span(20.6, 24, 0, 7.6, -12.2, 12.2, W, G);
  // soap dishes and grab steps on the inner walls
  for (const [x, z, s] of [[-14, -12.2, 1], [6, 12.2, -1]]) [[0, 2], [3.6, 4], [7.2, 5.9]].forEach(([d, y]) => { const w = 3; span(x + d, x + d + w, y - .4, y, s > 0 ? z : z - 2.2, s > 0 ? z + 2.2 : z, tile, { r: .15 }); });
  // washcloth steps at the far end
  span(16.4, 20.6, 0, 1.9, -4, 5, '#ef8fa8', { r: .4 }); span(17.8, 20.6, 1.9, 3.8, -3.4, 4.4, '#f7c948', { r: .4 }); span(19, 20.6, 3.8, 5.8, -2.8, 3.8, '#6fb7e0', { r: .4 });
  // bath tray: a bridge across the middle
  span(-3, 1.6, 7.6, 8.1, -13.6, 13.6, top0); box(-1.8, 8.1, -6, 1.8, 1.9, 1.8, '#f0c36a', { t: 'jar' }); box(0, 8.1, 5.6, 2.4, 1, 2.4, '#ffffff', { r: .4 }); box(-1.6, 8.1, 8.8, 1.4, 2.6, 1.4, '#7a4ea3', { t: 'bottle' });
  // tap and handles on the left end
  span(-24, -22.6, 7.6, 12, -.8, .8, '#d7dde2', { t: 'steel', hide: 1 }); span(-22.6, -17.6, 10.9, 12, -.8, .8, '#d7dde2', { t: 'steel', hide: 1 }); for (const z of [-3.6, 3.6]) box(-22.4, 7.6, z, 1.6, 1.8, 1.6, '#d7dde2', { hide: 1, tap: 1 });
  // bottles, a cup and folded towels on the rim
  [[-9, -13.7, 4.4, '#35a55b'], [-6.4, -13.7, 3.2, '#ec6fa6'], [9, -13.7, 2.1, '#f08a24'], [11.6, -13.7, 4.2, '#2f7fd6'], [14.2, -13.7, 6.2, '#8e5bd0']].forEach(([x, z, h, c]) => box(x, 7.6, z, 1.9, h, 1.9, c, { t: 'bottle' })); span(16, 21, 7.6, 9.2, 12.4, 14.8, '#ffffff', { r: .5 }); span(16.4, 20.6, 9.2, 10.8, 12.5, 14.7, '#ef8fa8', { r: .5 }); span(21.4, 23.8, 7.6, 9.4, -9, -5, '#f7c948', { r: .5 }); box(-17, 7.6, 13.6, 2, 2.2, 2, '#6fd3ff', { t: 'cup' });
  // toys that float up with the water. f: which toy, r0: where it rests on the tub floor
  const F = (f, list) => list.forEach(([x0, x1, y0, y1, z0, z1]) => span(x0, x1, y0, y1, z0, z1, '', { hide: 1, f }));
  F(0, [[-12.6, -7.6, 0, 2.3, -4.4, .2], [-9.6, -7.2, 2.3, 4.4, -3.3, -.9]]); F(1, [[3.6, 9.2, 0, 1.4, 1.6, 5.4]]); F(2, [[7.4, 12.6, 0, 1.4, -8.6, -5]]); F(3, [[-5.4, -2.2, 0, 1.1, 5.6, 8]]); F(4, [[-15.6, -9.4, 0, 1.6, 4.6, 7.8], [-13.6, -11.2, 1.6, 3.2, 5.2, 7.2]]); F(5, [[-1.6, 3.6, 0, 1.7, -7.4, -5.6]]); F(6, [[12.2, 14.4, 0, 1.2, 6.4, 8.6]]);
  return { name: 'Bathtub', room: { x: 24, z: 15, h: 24 }, boxes, spawn: [4, 0, -1.6], podium: [-.7, 8.1, 0],
    water: { x0: -20.6, x1: 20.6, z0: -12.2, z1: 12.2, high: 5.4, wait: 9, rise: 17, full: 12, drain: 9, dry: 9 }, drafts: [.9, .7, .7, .5, .8, .8, .6], drain: { x: 11, z: -.6 },
    bubbles: [[-5.4, -9.4], [-16, 0], [13.6, 2.6], [2.4, 9.4]], slickFloat: 3,
    slick: [{ x: 21.6, y: 7.6, z: 2, r: 3 }],
    stars: [[-1.2, 9.2, 0], [-19, 13, 0], [14.2, 14.9, -13.7], [18.5, 11.8, 13.6], [-10, 5.6, -2], [-6.4, 11.9, -13.7], [19.8, 6.8, .6], [8, 1, 10.8]],
    dummies: [[-1.2, 8.1, -9, '#8e5bd0'], [-14, 0, 9.6, '#35a55b'], [18, 10.8, 13.4, '#f08a24']] };
}
const top0 = '#b9713a';

function yard() {
  const { boxes, box, span } = kit(30, 22, 36), stone = '#a9a59b', clay = '#c96f45', lawn = '#ffffff';
  // picnic table and benches
  span(-15, -3, 6.4, 7, -8, -1.6, wood); span(-15, -3, 3.3, 3.8, -11.4, -9.6, wood); span(-15, -3, 3.3, 3.8, 0, 1.8, wood); for (const x of [-13.8, -4.8]) { span(x, x + .6, 0, 6.4, -6.6, -3, dark); span(x, x + .6, 0, 3.3, -11, -10, dark); span(x, x + .6, 0, 3.3, .4, 1.4, dark); }
  box(-9, 3.8, .9, 2, 1.6, 1.6, blue, { t: 'crate' }); box(-12.4, 7, -5, 2.6, 1.8, 3.4, red, { t: 'crate' }); box(-6.4, 7, -3.6, 1.4, 2, 1.4, '#6fd3ff', { t: 'cup' }); box(-8.8, 7, -5.8, 2, 1.5, 2, grn, { r: .7 });
  // flower pots stepping up along the back fence
  [[-27, 2, 3.4], [-23.6, 3.9, 3.4], [-20.2, 5.8, 3.4], [-16.6, 7.8, 3.6]].forEach(([x, h, w]) => box(x, 0, -19.6, w, h, w, clay, { t: 'flower' })); span(-14.4, -2, 7.4, 7.9, -21.6, -18.6, wood); span(-14.2, -13.4, 0, 7.4, -21, -19.2, dark); span(-3, -2.2, 0, 7.4, -21, -19.2, dark); box(-10, 7.9, -20, 2.2, 1.8, 2.2, clay, { t: 'flower' }); box(-5, 7.9, -20, 2, 2.4, 2, blue, { t: 'flower' });
  // tree with planks winding up to the treehouse
  span(17.6, 21.4, 0, 33.5, -14.8, -11, '#7a5230', { t: 'bark' }); const pl = [[14.6, 17.6, -11.8, -8.8], [17.8, 21, -11, -8], [21.4, 24.4, -12, -8.8], [21.4, 24.4, -15.4, -12.4], [18.6, 21.4, -17.8, -14.8], [14.6, 17.6, -17.6, -14.6], [14.6, 17.6, -14.2, -11.8]]; pl.forEach(([a, b, c, d], i) => span(a, b, 1.7 + i * 2, 2.1 + i * 2, c, d, wood));
  span(12, 26, 16.1, 16.6, -20, -14.8, wood); span(12, 17.6, 16.1, 16.6, -11, -6.6, wood); span(21.4, 26, 16.1, 16.6, -14.8, -6.6, wood); span(17.6, 21.4, 16.1, 16.6, -11, -6.6, wood); span(12, 26, 16.6, 18, -20.2, -19.8, dark); span(25.8, 26.2, 16.6, 18, -20, -6.6, dark); span(12, 26, 16.6, 18, -6.8, -6.4, dark); box(23.6, 16.6, -17.6, 2.4, 2, 2.4, yel, { t: 'crate' });
  // dog house
  span(-29, -28.6, 0, 4.4, 9, 17, blue); span(-28.6, -21.4, 0, 4.4, 9, 9.4, blue); span(-28.6, -21.4, 0, 4.4, 16.6, 17, blue); span(-29.6, -21, 4.4, 5, 8.4, 17.6, red); span(-28, -22.6, 5, 6.4, 10.6, 15.4, red); span(-20.6, -18.6, 0, 2.2, 9.4, 12, wood, { t: 'crate' });
  // sandbox and castle
  for (const [a, b, c, d] of [[12, 27, 6.8, 7.6], [12, 27, 18.4, 19.2], [12, 12.8, 7.6, 18.4], [26.2, 27, 7.6, 18.4]]) span(a, b, 0, 1.1, c, d, wood); const sand = '#ecc98a', C = { t: 'sand' }; span(17, 24, 0, 2.6, 11, 16.6, sand, C); for (const [x, z, h] of [[17.6, 11.6, 4.6], [23.4, 11.6, 6.6], [17.6, 16, 6], [23.4, 16, 4.4]]) box(x, 0, z, 2.3, h, 2.3, sand, C); box(20.5, 2.6, 13.8, 2.6, 5.4, 2.6, sand, C); box(14.6, 0, 16, 2.2, 1.9, 2.2, red, { t: 'bucket' });
  // stepping stones, watering can, bricks
  span(-1.6, 8, 0, .4, -17, -12.6, stone, { r: .15 }); span(1.4, 7, .4, 2.4, -16.6, -13, stone, { r: .15 }); span(3.2, 6.8, 2.4, 4.4, -16.4, -13.2, stone, { r: .15 }); box(-18, 0, 1, 3, 2.8, 2.4, '#5aa9a0', { t: 'can2' }); box(-22, 0, -1.4, 2.4, 1.4, 1.4, clay, { t: 'brick' }); box(-22, 1.4, -1.4, 1.2, 1.4, 1.4, clay, { t: 'brick' });
  // trampoline frame
  span(-1.6, 6.8, 0, 1.5, 9.4, 17.8, '#2b3350', { hide: 1, tramp: 1 });
  return { name: 'Backyard', room: { x: 30, z: 22, h: 36 }, boxes, spawn: [6, 0, 4.6], podium: [9.6, 0, 5.4], outdoor: 1,
    pads: [{ kind: 'tramp', x: 2.6, y: 1.5, z: 13.6, r: 3.5, v: 16.5, held: 21, always: 1 }],
    holes: [[-26, -8], [10.4, -19], [27, 1.6], [-10, 17.6]], sprinkler: { x: 4, z: -5, len: 12.5, w: .85 },
    grass: [[-27, -17, -16, -8.6], [8.6, 16, -5.6, 2.6], [-17.4, -11.6, 9, 20], [-1, 9, 18.6, 21.6]],
    stars: [[-9, 8.2, -4], [-10, 10.8, -20], [23.6, 19.8, -17.6], [20.5, 9.2, 13.8], [-25, 1, 13], [2.6, 9.4, 13.6], [5, 5.5, -14.8], [-22, 1.2, -12]],
    dummies: [[-20, 0, -13, '#8e5bd0'], [-25, 0, 12, '#35a55b'], [20, 16.6, -8, '#f08a24']] };
}

export const MAPS = { bedroom: bedroom(), kitchen: kitchen(), tub: tub(), yard: yard() };
export const MAP_IDS = Object.keys(MAPS);
for (const id of MAP_IDS) { MAPS[id].id = id; for (const b of MAPS[id].boxes) if (b.f !== undefined) { b.r0 = b.y0; b.r1 = b.y1; } }
