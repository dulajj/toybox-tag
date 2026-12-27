// Cheap good looks: soft shading stored once per map in a small 3D grid, and one mesh instead of hundreds.
export function makeLook(THREE, low) {
  const blank = new THREE.Data3DTexture(new Uint8Array([255]), 1, 1, 1); blank.format = THREE.RedFormat; blank.needsUpdate = true;
  const U = { aoT: { value: blank }, aoA: { value: new THREE.Vector3() }, aoS: { value: new THREE.Vector3(1, 1, 1) }, aoK: { value: new THREE.Color('#fff') }, calm: { value: new THREE.Vector4(1, 1, 0, 0) }, calmC: { value: new THREE.Color('#fff') }, edgeC: { value: new THREE.Color('#fff') } };
  const POP = { pop: 1, key: 'pop' }; // toys, flies, the bomb and stars keep their full colour
  // every surface asks the grid how open the space in front of it is
  function dress(m, more) {
    if (!m || m.userData.look || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial)) return m; m.userData.look = 1; const old = m.onBeforeCompile, pop = more?.pop, key = 'look ' + (more?.key || '') + m.customProgramCacheKey(); // never share a program with surfaces that skip this
    m.onBeforeCompile = (h, r) => { old.call(m, h, r); Object.assign(h.uniforms, U, more?.uniforms);
      h.vertexShader = 'varying vec3 vLw; varying vec3 vLn;\n' + h.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); vec3 n=objectNormal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
        #endif
        vLw=(modelMatrix*q).xyz; vLn=mat3(modelMatrix)*n; }`);
      h.fragmentShader = 'uniform vec4 calm; uniform vec3 calmC; uniform highp sampler3D aoT; uniform vec3 aoA; uniform vec3 aoS; uniform vec3 aoK; varying vec3 vLw; varying vec3 vLn;\n' + h.fragmentShader.replace('#include <aomap_fragment>', `
        { float o=texture(aoT,(vLw+normalize(vLn)*.8-aoA)/aoS).r; ${pop ? 'o=mix(o,1.,.55);' : ''} vec3 k=mix(aoK,vec3(1.),o); reflectedLight.indirectDiffuse*=k;
        #ifdef LAMBERT
          totalEmissiveRadiance*=k;
        #else
          reflectedLight.indirectSpecular*=o; reflectedLight.directDiffuse*=.8+.2*o;
        #endif
        }`).replace('#include <opaque_fragment>', pop ? '#include <opaque_fragment>' : `{ float l=dot(outgoingLight,vec3(.3,.56,.14)), far=smoothstep(7.,30.,length(vViewPosition)); outgoingLight=mix(calmC*l,outgoingLight,calm.x-calm.z*far)*calm.y; }
#include <opaque_fragment>`); more?.shader?.(h); };
    m.customProgramCacheKey = () => key; return m;
  }
  const dressAll = (root, more) => root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) dress(m, more); });
  // how open is every spot of the map? 1 = wide open, 0 = a tight corner
  function shade(M) {
    const s = low ? 1.25 : .8, { x: X, z: Z, h: H } = M.room, top = M.outdoor ? 20 : H, nx = Math.ceil(2 * X / s), ny = Math.ceil(top / s), nz = Math.ceil(2 * Z / s), n = nx * ny * nz, S = new Float32Array(n), at = (i, j, k) => i + nx * (j + ny * k), sx = 2 * X / nx, sy = top / ny, sz = 2 * Z / nz;
    for (const b of M.boxes) { if (b.f !== undefined || b.y1 <= 0 || b.x1 <= -X || b.x0 >= X || b.z1 <= -Z || b.z0 >= Z || b.y0 >= top || b.tramp) continue; const c = (v, l) => Math.max(0, Math.min(l - 1, Math.floor(v)));
      for (let i = c((b.x0 + X) / sx, nx); i <= c((b.x1 + X) / sx - .001, nx); i++) for (let j = c(b.y0 / sy, ny); j <= c(b.y1 / sy - .001, ny); j++) for (let k = c((b.z0 + Z) / sz, nz); k <= c((b.z1 + Z) / sz - .001, nz); k++) {
        const o = (a, d, p, q) => Math.max(0, Math.min(d, q) - Math.max(a, p)) / (d - a), f = o(i * sx - X, (i + 1) * sx - X, b.x0, b.x1) * o(j * sy, (j + 1) * sy, b.y0, b.y1) * o(k * sz - Z, (k + 1) * sz - Z, b.z0, b.z1); S[at(i, j, k)] = Math.min(1, S[at(i, j, k)] + f * 1.3); } }
    const D = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (a || b || c) D.push([a, b, c, Math.hypot(a, b, c), b > 0 ? 1.6 : b < 0 ? .5 : 1]); const W = D.reduce((q, d) => q + d[4], 0), far = 6.5, out = new Float32Array(n);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let v = 0; for (const [a, b, c, l, w] of D) { let T = 1, r = 0, x = i, y = j, z = k, u = 0; const L = l * s; for (;;) { x += a; y += b; z += c; u += L; if (u > far) { r += T; break; } if (y < 0 || !M.outdoor && (x < 0 || z < 0 || x >= nx || z >= nz || y >= ny)) { r += T * u / far * .9; break; } if (x < 0 || z < 0 || x >= nx || z >= nz || y >= ny) { r += T; break; } const q = S[x + nx * (y + ny * z)]; if (q) { r += T * q * u / far * .7; T *= 1 - q; if (T < .03) break; } } v += r * w; } out[at(i, j, k)] = v / W; }
    // spots inside furniture borrow from their neighbours, so surfaces don't get black edges
    const px = new Uint8Array(n); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let v = out[at(i, j, k)]; if (S[at(i, j, k)] > .5) { let t = 0, c = 0; for (const [a, b, d] of D) { const x = i + a, y = j + b, z = k + d; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz || S[at(x, y, z)] > .5) continue; t += out[at(x, y, z)]; c++; } if (c) v = t / c; } px[at(i, j, k)] = 255 * Math.max(0, Math.min(1, (v - .22) / .56)); }
    const t = new THREE.Data3DTexture(px, nx, ny, nz); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { t, A: new THREE.Vector3(-X, 0, -Z), S: new THREE.Vector3(2 * X, top, 2 * Z) };
  }
  const use = (g, tint, c) => { U.calm.value.set(c.sat, c.bright, c.far, 0); U.calmC.value.set(c.tone); U.edgeC.value.set(c.edge); U.aoT.value = g.t; U.aoA.value.copy(g.A); U.aoS.value.copy(g.S); U.aoK.value.set(tint); };
  // glue everything that never moves into a few big meshes
  function freeze(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), B = new Map(), gone = [], white = new THREE.Color(1, 1, 1);
    const visit = o => { if (o.userData.live) return; for (const c of o.children) visit(c); if (!o.isMesh || o.isInstancedMesh || o.geometry.isInstancedBufferGeometry || o.renderOrder) return; const ms = [].concat(o.material); if (ms.some(m => m.transparent || m.isShaderMaterial || m.polygonOffset || m.vertexColors && m.map)) return; gone.push(o);
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color, I = g.index, mt = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(mt), v = new THREE.Vector3();
      const groups = Array.isArray(o.material) ? g.groups : [{ start: 0, count: I ? I.count : P.count, materialIndex: 0 }];
      for (const q of groups) { const m = ms[q.materialIndex] || ms[0], plain = m.isMeshStandardMaterial && !m.userData.keep && !m.map && !m.emissive.getHex(), k = [plain ? `p${m.metalness > .5 ? 1 : m.metalness ? .3 : 0}:${Math.round(m.roughness * 5)}:${m.side}` : m.uuid, o.castShadow, o.receiveShadow].join(); let b = B.get(k); if (!b) B.set(k, b = { m, plain, cast: o.castShadow, recv: o.receiveShadow, order: o.renderOrder, P: [], N: [], T: [], C: [], I: [], n: 0 });
        const map = new Map(), c = plain ? m.color : white; for (let i = q.start; i < q.start + q.count; i++) { const a = I ? I.getX(i) : i; let e = map.get(a); if (e === undefined) { map.set(a, e = b.n++); v.fromBufferAttribute(P, a).applyMatrix4(mt); b.P.push(v.x, v.y, v.z); v.fromBufferAttribute(N, a).applyMatrix3(nm).normalize(); b.N.push(v.x, v.y, v.z); if (T) b.T.push(T.getX(a), T.getY(a)); else b.T.push(0, 0); if (plain) m.vertexColors && C ? b.C.push(C.getX(a), C.getY(a), C.getZ(a)) : b.C.push(c.r, c.g, c.b); } b.I.push(e); } } };
    visit(root); for (const o of gone) { o.removeFromParent(); }
    for (const b of B.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); if (!b.plain) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.T, 2)); else g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3)); g.setIndex(b.I);
      const m = b.plain ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: b.m.roughness, metalness: b.m.metalness, side: b.m.side }) : b.m, o = new THREE.Mesh(g, m); o.castShadow = b.cast; o.receiveShadow = b.recv; root.add(o); }
    return B.size;
  }
  return { U, POP, dress, dressAll, shade, use, freeze, low };
}
