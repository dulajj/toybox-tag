// the fly: what a knocked-out toy comes back as. Slim body with a waist, faceted eyes, jointed legs, feelers, bristles and veined wings
export function makeFlies(THREE, { mat, mesh, bake }, scene, look) {
  const low = look.low, V3 = (x, y, z) => new THREE.Vector3(x, y, z), up = V3(0, 1, 0), GREEN = '#2f7f78', DEEP = '#1b3a44', GOLD = '#c9a43c', INK = '#1d1a20', EYE = '#b3221c';
  const ball = (g, c, r, x, y, z, s = [1, 1, 1], n = low ? 10 : 18) => { const e = mesh(new THREE.SphereGeometry(r, n, n * .7 | 0), mat(c), x, y, z); e.scale.set(...s); g.add(e); return e; };
  // a thin rod from a to b, thicker at the start
  const rod = (g, c, a, b, r0, r1, n = 5) => { const d = b.clone().sub(a), e = mesh(new THREE.CylinderGeometry(r1, r0, d.length(), n), mat(c)); e.position.copy(a).addScaledVector(d, .5); e.quaternion.setFromUnitVectors(up, d.normalize()); g.add(e); };
  let geo; const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .3 });
  function body() {
    const g = new THREE.Group();
    // chest: shiny, with dark stripes along the back
    ball(g, GREEN, .076, 0, .22, 0, [.9, .95, 1.25]); ball(g, DEEP, .05, 0, .262, -.075, [1, .7, .8]);
    for (const x of [-.034, -.012, .012, .034]) { const t = mesh(new THREE.TorusGeometry(.08, .0045, 4, 14, 1.9), mat(DEEP), x, .222 - Math.abs(x) * .12, 0); t.rotation.set(0, Math.PI / 2, 0); t.rotation.order = 'YXZ'; t.rotateZ(.62); g.add(t); }
    // tail: a narrow waist, then rings that get smaller and droop
    ball(g, INK, .03, 0, .213, -.1, [1, 1, 1.3]);
    [[.043, -.13, .211], [.054, -.172, .206], [.057, -.218, .197], [.05, -.264, .184], [.037, -.306, .169], [.02, -.338, .155]].forEach(([r, z, y], i) => { ball(g, i % 2 ? GREEN : DEEP, r, 0, y, z, [1, .9, .8]); if (i && i < 5) { const t = mesh(new THREE.TorusGeometry(r * .9, .0055, 4, low ? 12 : 20), mat(GOLD), 0, y + .004, z + .021); t.scale.y = .88; t.rotation.x = -.25; g.add(t); } });
    // head: big faceted eyes, a pale face, feelers and a mouth
    rod(g, INK, V3(0, .222, .08), V3(0, .222, .12), .022, .02); ball(g, DEEP, .05, 0, .222, .137, [1.05, 1.05, .8]);
    for (const s of [-1, 1]) {
      const f = new THREE.IcosahedronGeometry(.056, low ? 2 : 4); f.computeVertexNormals(); /* flat facets */ const e = mesh(f, mat(EYE), s * .043, .235, .143); e.scale.set(.78, 1.16, .92); e.rotation.y = s * .35; g.add(e); ball(g, '#ffd9d0', .009, s * .062, .27, .183, [1, 1, .6], 8);
      rod(g, INK, V3(s * .011, .232, .176), V3(s * .02, .216, .203), .007, .009); rod(g, INK, V3(s * .018, .222, .198), V3(s * .05, .243, .236), .003, .001, 3); rod(g, INK, V3(s * .034, .232, .216), V3(s * .036, .252, .23), .0018, .0008, 3);
    }
    ball(g, '#d9cfa8', .022, 0, .216, .17, [.7, 1.5, .6]); for (const [x, z] of [[-.008, .136], [.008, .136], [0, .15]]) ball(g, GOLD, .005, x, .279, z, [1, 1, 1], 6);
    rod(g, INK, V3(0, .19, .165), V3(0, .152, .18), .012, .009); ball(g, '#7d4a44', .017, 0, .146, .184, [1.25, .6, 1.1], 10);
    // six thin legs, each with a thigh, a shin and a foot with two claws
    for (const s of [-1, 1]) for (const [z, kx, ky, kz, ax, ay, az, fx, fy, fz] of [[.05, .1, .2, .115, .085, .105, .15, .08, .075, .19], [.0, .145, .205, .005, .165, .1, -.01, .185, .06, .012], [-.045, .125, .215, -.11, .135, .115, -.19, .145, .07, -.225]]) {
      const h = V3(s * .035, .16, z), k = V3(s * kx, ky, kz), a = V3(s * ax, ay, az), f = V3(s * fx, fy, fz); rod(g, INK, h, k, .0125, .0085); ball(g, INK, .01, k.x, k.y, k.z, [1, 1, 1], 6); rod(g, INK, k, a, .0075, .005); rod(g, INK, a, f, .0052, .004);
      for (const q of [-1, 1]) rod(g, INK, f, V3(f.x + q * .008, f.y - .01, f.z + .008), .003, .001, 3); if (!low) for (let i = 1; i < 4; i++) { const b = k.clone().lerp(a, i / 4); rod(g, INK, b, V3(b.x + s * .014, b.y - .006, b.z - .01), .0018, .0006, 3); }
    }
    // little balancing knobs behind the wings, and bristles
    for (const s of [-1, 1]) { rod(g, GOLD, V3(s * .055, .235, -.06), V3(s * .095, .222, -.09), .004, .003, 4); ball(g, '#f2e3a8', .011, s * .098, .22, -.092, [1, 1, 1], 8); }
    if (!low) for (const [x, y, z] of [[.03, .29, .05], [.055, .272, .03], [.028, .302, .0], [.058, .28, -.02], [.03, .295, -.05], [.022, .288, -.1], [.045, .243, -.165], [.048, .235, -.21], [.04, .22, -.255], [.026, .196, -.29]]) for (const s of [-1, 1]) rod(g, INK, V3(s * x * .85, y - .02, z), V3(s * x * 1.35, y + .022, z - .04), .0024, .0006, 3);
    return bake(g);
  }
  // one clear wing with dark veins, drawn once
  const vein = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 224; const g = c.getContext('2d'); g.beginPath(); g.moveTo(6, 92); g.bezierCurveTo(120, 20, 330, 4, 440, 40); g.bezierCurveTo(520, 70, 520, 130, 450, 165); g.bezierCurveTo(340, 225, 190, 225, 110, 168); g.bezierCurveTo(70, 140, 40, 125, 6, 108); g.closePath();
    const f = g.createLinearGradient(0, 0, 420, 224); f.addColorStop(0, '#e9fbffb0'); f.addColorStop(.45, '#cfeef280'); f.addColorStop(.7, '#e6d8f588'); f.addColorStop(1, '#f7f1cf80'); g.fillStyle = f; g.fill(); g.save(); g.clip(); g.strokeStyle = '#2b3038d0'; g.lineCap = 'round';
    const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(...p.slice(2)); g.stroke(); }; L(5, 6, 98, 130, 50, 300, 30, 440, 44); L(4, 6, 98, 160, 70, 320, 60, 494, 88); L(4, 20, 100, 170, 98, 330, 104, 500, 122); L(3.5, 30, 102, 150, 130, 300, 160, 440, 168); L(3, 40, 106, 110, 150, 170, 190, 230, 212); L(3, 200, 88, 205, 105, 200, 120, 190, 134); L(3, 330, 100, 345, 125, 340, 145, 330, 163);
    g.restore(); g.lineWidth = 6; g.strokeStyle = '#2b3038'; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const glass = new THREE.MeshBasicMaterial({ map: vein, transparent: true, side: 2, depthWrite: false }), haze = new THREE.MeshBasicMaterial({ map: vein, transparent: true, opacity: .22, side: 2, depthWrite: false }), WG = [-1, 1].map(s => { const w = new THREE.PlaneGeometry(.4, .175); w.translate(.2, .015, 0); w.rotateX(-Math.PI / 2); if (s < 0) w.scale(-1, 1, 1); return w; });
  return function flyView() {
    const g = new THREE.Group(), b = new THREE.Mesh(geo ??= body(), look.dress(skin.clone(), look.POP)); b.castShadow = true; g.add(b);
    // two faint copies make the beating wings look blurred
    const wings = [-1, 1].map((s, i) => { const p = new THREE.Group(); p.add(new THREE.Mesh(WG[i], glass)); for (const a of low ? [] : [-.42, .42]) { const e = new THREE.Mesh(WG[i], haze); e.rotation.z = a; p.add(e); } p.position.set(s * .045, .285, -.01); p.rotation.order = 'YXZ'; p.rotation.y = s * .5; g.add(p); return p; });
    g.scale.setScalar(1.45); g.visible = false; scene.add(g); return { g, wings };
  };
}
