// The five toys. They all share one skeleton, so every toy runs, climbs, hits and dances the same way.
export const TOYS = [['robot', 'Robot'], ['bear', 'Bear'], ['dino', 'Dino'], ['soldier', 'Soldier'], ['duck', 'Duck']];
export function makeToys(THREE, { mat, mesh, roundBox, bake }, scene) {
  const V = (g, c, x, y, z, s, r) => { const e = mesh(g, mat(c), x, y, z); if (s) e.scale.set(...s); if (r) e.rotation.set(...r); return e; };
  const ball = (c, r, x, y, z, s, q, n = 20) => V(new THREE.SphereGeometry(r, n, n * .7 | 0), c, x, y, z, s, q), cap = (c, r, l, x, y, z, q) => V(new THREE.CapsuleGeometry(r, l, 4, 12), c, x, y, z, 0, q);
  const box = (c, w, h, d, r, x, y, z, q) => V(roundBox(w, h, d, r, 2), c, x, y, z, 0, q), cyl = (c, a, b, h, x, y, z, q) => V(new THREE.CylinderGeometry(a, b, h, 18), c, x, y, z, 0, q), cone = (c, r, h, x, y, z, q) => V(new THREE.ConeGeometry(r, h, 10), c, x, y, z, 0, q);
  const shade = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(k < 0 ? '#000' : '#fff'), Math.abs(k)).getHexString(), INK = '#1f1a1c', CREAM = '#fff0d2', GOLD = '#f5b82e', STEEL = '#d5dadf';
  const eyes = (h, x, y, z, r = .05) => { for (const s of [-1, 1]) h.add(ball('#ffffff', r, s * x, y, z), ball(INK, r * .6, s * x * .95, y, z + r * .62)); };
  const make = {
    robot(c, b, h, L) {
      b.add(box(c, .52, .44, .4, .1, 0, .5, 0), box(CREAM, .3, .2, .06, .025, 0, .52, .2), ball('#d8412f', .035, -.07, .52, .235), ball(GOLD, .035, .07, .52, .235), cyl(STEEL, .12, .14, .06, 0, .74, 0));
      h.add(box(STEEL, .46, .32, .38, .12, 0, .17, 0), box(INK, .37, .19, .06, .028, 0, .18, .18), ball('#fff7d0', .05, -.09, .19, .205), ball('#fff7d0', .05, .09, .19, .205), cyl(STEEL, .012, .012, .14, 0, .39, 0), ball(c, .05, 0, .47, 0)); for (const s of [-1, 1]) h.add(cyl(c, .06, .06, .05, s * .25, .17, 0, [0, 0, Math.PI / 2]));
      for (const a of [L.la, L.ra]) a.add(cap(STEEL, .045, .2, 0, -.12, 0), ball(c, .08, 0, -.26, 0), ball(c, .07, 0, 0, 0)); for (const l of [L.ll, L.rl]) l.add(cap(STEEL, .055, .13, 0, -.09, 0), box(c, .18, .11, .27, .045, 0, -.25, .04)); return [.35, .3];
    },
    bear(c, b, h, L) {
      const d = shade(c, -.18), m = shade(c, .72); b.add(ball(c, .3, 0, .49, 0, [1, 1.02, .9], 0, 36), ball(m, .2, 0, .46, .155, [1, 1.1, .68], 0, 36)); for (const s of [-1, 1]) b.add(cone('#d8412f', .08, .13, s * .075, .74, .23, [0, 0, s * Math.PI / 2])); b.add(ball('#d8412f', .04, 0, .74, .25));
      h.add(ball(c, .27, 0, .2, 0, [1.06, .95, .95]), ball(m, .13, 0, .12, .2, [1.15, .85, .8]), ball(INK, .042, 0, .17, .305, [1.3, .9, .8]), ball(INK, .034, -.1, .25, .225), ball(INK, .034, .1, .25, .225)); for (const s of [-1, 1]) h.add(ball(c, .1, s * .2, .4, -.02, [1, 1, .6]), ball(m, .06, s * .2, .4, .035, [1, 1, .5]));
      for (const a of [L.la, L.ra]) a.add(cap(c, .085, .13, 0, -.1, 0), ball(m, .06, 0, -.21, .04)); for (const l of [L.ll, L.rl]) l.add(cap(c, .1, .08, 0, -.1, 0), ball(d, .11, 0, -.23, .05, [1, .7, 1.25])); return [1, 0];
    },
    dino(c, b, h, L) {
      const y = '#ffe08a', s1 = '#ff8a3c'; b.add(ball(c, .28, 0, .48, 0, [1, 1.08, .95]), ball(y, .19, 0, .45, .145, [1, 1.2, .72], 0, 36), ball(c, .17, 0, .36, -.24, [.9, .85, 1.1]), ball(c, .115, 0, .3, -.42, [.9, .9, 1.2]), ball(c, .07, 0, .29, -.57, [.8, .8, 1.4])); for (const [z, u, r] of [[-.2, .72, .075], [-.36, .5, .06], [-.5, .41, .045]]) b.add(cone(s1, r, r * 2, 0, u, z, [-.55, 0, 0]));
      h.add(ball(c, .22, 0, .19, -.02, [1, .95, 1]), box(c, .3, .19, .3, .085, 0, .13, .19), ball(y, .13, 0, .065, .2, [1.05, .4, 1.1])); for (const s of [-1, 1]) h.add(ball(c, .085, s * .11, .33, .07), ball('#ffffff', .06, s * .115, .34, .115), ball(INK, .034, s * .112, .345, .16), ball(INK, .014, s * .05, .19, .335)); for (const [z, u] of [[.0, .44], [-.13, .4], [-.22, .28]]) h.add(cone(s1, .065, .13, 0, u, z, [z * 3, 0, 0])); for (const x of [-.08, 0, .08]) h.add(cone('#ffffff', .02, .045, x, .035, .33, [Math.PI, 0, 0]));
      for (const a of [L.la, L.ra]) a.add(cap(c, .05, .12, 0, -.08, .03), ball(c, .06, 0, -.18, .05)); for (const l of [L.ll, L.rl]) { l.add(ball(c, .115, 0, -.06, 0, [.9, 1.25, 1]), box(c, .18, .1, .26, .045, 0, -.25, .05)); for (const x of [-.055, 0, .055]) l.add(ball('#ffffff', .024, x, -.275, .175)); } return [.5, 0];
    },
    soldier(c, b, h, L) {
      const N = '#26314f', S = '#ffd2ac'; b.add(box(c, .46, .42, .32, .09, 0, .53, 0), box(N, .44, .16, .31, .06, 0, .32, 0), box('#ffffff', .07, .52, .02, .008, 0, .54, .163, [0, 0, .75]), box('#ffffff', .07, .52, .02, .008, 0, .54, .166, [0, 0, -.75]), box(INK, .47, .06, .33, .02, 0, .37, 0), box(GOLD, .1, .08, .03, .012, 0, .37, .17)); for (const s of [-1, 1]) b.add(cyl(GOLD, .1, .12, .05, s * .25, .73, 0));
      h.add(ball(S, .19, 0, .13, 0), ball('#ff9c86', .035, -.11, .09, .14), ball('#ff9c86', .035, .11, .09, .14), ball(S, .03, 0, .12, .19), cyl(INK, .185, .175, .34, 0, .39, 0), cyl(GOLD, .19, .19, .04, 0, .25, 0), box(INK, .24, .03, .12, .012, 0, .235, .17), ball(GOLD, .055, 0, .4, .17, [1, 1.1, .5]), ball(c, .06, 0, .6, .04, [1, 1.3, 1]), ball(INK, .026, -.07, .16, .172), ball(INK, .026, .07, .16, .172), cap(INK, .018, .05, -.04, .07, .185, [0, 0, 1.35]), cap(INK, .018, .05, .04, .07, .185, [0, 0, -1.35]));
      for (const a of [L.la, L.ra]) a.add(cap(c, .065, .16, 0, -.1, 0), cyl(GOLD, .07, .07, .03, 0, -.2, 0), ball('#ffffff', .07, 0, -.25, 0)); for (const l of [L.ll, L.rl]) l.add(cap(N, .075, .1, 0, -.08, 0), box(INK, .16, .13, .25, .05, 0, -.24, .03)); return [.45, .05];
    },
    duck(c, b, h, L) {
      const O = '#ff8a1f', d = shade(c, -.12), m = shade(c, .45); b.add(ball(c, .33, 0, .46, -.02, [.95, .85, 1.1]), ball(m, .21, 0, .42, .18, [1, .95, .85], 0, 36), cone(c, .13, .26, 0, .6, -.36, [-.9, 0, 0]));
      h.add(ball(c, .235, 0, .19, .02), ball(O, .12, 0, .12, .25, [1.15, .32, 1.05]), ball(shade(O, -.15), .11, 0, .085, .23, [1, .28, 1]), cone(c, .05, .14, 0, .44, -.02, [-.5, 0, 0]), cone(c, .04, .11, .05, .42, -.03, [-.6, 0, -.5])); eyes(h, .105, .25, .19, .052);
      for (const [a, s] of [[L.la, -1], [L.ra, 1]]) a.add(ball(d, .15, s * .01, -.12, -.02, [.42, 1.15, .85])); for (const l of [L.ll, L.rl]) l.add(cyl(O, .035, .035, .2, 0, -.12, 0), ball(O, .12, 0, -.27, .07, [.95, .28, 1.3])); return [.24, 0];
    }
  };
  const cache = {};
  function parts(kind, color) {
    return cache[kind + color] ??= (() => { const g = new THREE.Group(), at = (x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); return o; }, wide = kind === 'duck' ? .3 : .31, o = { at: {} };
      const p = { head: at(0, .74, 0), key: at(0, .56, kind === 'robot' ? -.2 : kind === 'soldier' ? -.16 : kind === 'duck' ? -.31 : -.25), la: at(-wide, .64, 0), ra: at(wide, .64, 0), ll: at(-.13, .31, 0), rl: at(.13, .31, 0) };
      const [rough, metal] = make[kind](color, g, p.head, p); p.key.add(cyl(GOLD, .025, .025, .16, 0, 0, -.07, [Math.PI / 2, 0, 0])); for (const s of [-1, 1]) p.key.add(V(new THREE.TorusGeometry(.075, .026, 8, 16), GOLD, s * .09, 0, -.16)); if (kind === 'duck' || kind === 'dino') p.key.position.y = .66;
      for (const k in p) { o.at[k] = p[k].position.clone(); p[k].position.set(0, 0, 0); o[k] = bake(p[k]); } o.b = bake(g); o.rough = rough; o.metal = metal; return o; })();
  }
  return function toyView(color, kind) {
    if (!make[kind]) kind = 'robot'; const b = parts(kind, color), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: b.rough, metalness: b.metal, emissive: '#ff3300', emissiveIntensity: 0 }), g = new THREE.Group(), q = {};
    const body = q.b = new THREE.Mesh(b.b, m); body.castShadow = true; g.add(body); for (const k in b.at) { const e = q[k] = new THREE.Mesh(b[k], m); e.castShadow = true; e.position.copy(b.at[k]); body.add(e); } scene.add(g); return { g, parts: q, m, kind, ph: 0, sq: 0, tilt: 0, hit: 0 };
  };
}
