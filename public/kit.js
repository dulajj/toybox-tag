// Small helpers shared by the room, the toys and the effects.
export function makeKit(THREE) {
  const mats = new Map();
  const mat = (c, o = {}) => { const k = c + JSON.stringify(o, (n, v) => v?.isTexture ? v.uuid : v); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .72, ...o })); return mats.get(k); };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.castShadow = true; return e; };
  const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  // a box with rounded edges and proper picture mapping on each side
  function roundBox(w, h, d, r = .12, k = 2) {
    const L = [w, h, d]; r = Math.min(r, w / 2.02, h / 2.02, d / 2.02); const n = 2 * k + 1, g = new THREE.BoxGeometry(w, h, d, n, n, n), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, at = (i, s) => i <= k ? r * i / k : s - r * (n - i) / k;
    for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], q = [], o = []; let l = 0; for (let a = 0; a < 3; a++) { const p = at(Math.round((v[a] / L[a] + .5) * n), L[a]) - L[a] / 2, c = Math.max(-L[a] / 2 + r, Math.min(L[a] / 2 - r, p)); q[a] = c; o[a] = p - c; l += o[a] * o[a]; } l = Math.sqrt(l) || 1; P.setXYZ(i, q[0] + o[0] / l * r, q[1] + o[1] / l * r, q[2] + o[2] / l * r); N.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); }
    const per = P.count / 6, ud = [d, d, w, w, w, w], vd = [h, h, d, d, h, h]; for (let i = 0; i < P.count; i++) { const f = Math.floor(i / per); U.setXY(i, at(Math.round(U.getX(i) * n), ud[f]) / ud[f], at(Math.round(U.getY(i) * n), vd[f]) / vd[f]); } return g;
  }
  // squash many parts into one mesh with colours baked in
  function bake(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), A = { position: [], normal: [], color: [] };
    root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const c = o.material.color, a = g.attributes.position.array, l = new Float32Array(a.length); for (let i = 0; i < l.length; i += 3) { l[i] = c.r; l[i + 1] = c.g; l[i + 2] = c.b; } A.position.push(a); A.normal.push(g.attributes.normal.array); A.color.push(l); });
    const g = new THREE.BufferGeometry(); for (const k in A) { const r = new Float32Array(A[k].reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of A[k]) { r.set(x, i); i += x.length; } g.setAttribute(k, new THREE.BufferAttribute(r, 3)); } return g;
  }
  return { mat, mesh, tex, roundBox, bake };
}
// shared by every map. dark: how bright hand-made surfaces are in a dark round, cut: loose cloth closer than this is not drawn (it would block the view),
// swim: up to 8 swimmers as x, y, z, on. The water is clear around them
export const view = { dark: { value: 1 }, cut: { value: 0 }, swim: { value: new Float32Array(32) } };
export const loose = h => { h.uniforms.cutK = view.cut; h.fragmentShader = 'uniform float cutK;\n' + h.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(vViewPosition.z<cutK) discard;'); };
