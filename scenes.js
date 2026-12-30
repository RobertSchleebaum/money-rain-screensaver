"use strict";
/* BACKGROUNDS, names in lang.js. All of them are ours: modelled or painted here in code, no photos, nothing to license.
   The skies (aurora, sunset, space, ocean, city, blossom) are small shaders on a dome round the camera, see SKY.
   What stands behind the pile: "studio" = black; "cat" = a golden lucky cat with a waving paw.
   Everything is modelled here in code; each scene is built the first time it is chosen. Which currency a scene shows: SCENE_MONEY in index.html. */
const SCENES = {
  studio: { back: 0x030403, fog: 0x050705, haze: .03 },
  cat: { fog: 0x100404, haze: .026, build: () => buildLuckyCat(), cat: [0, -5.6, 2.9], back: 0x090202 },
  aurora: { back: 0x0a1a20, fog: 0x0a1a20, haze: .024, floor: 0x16262a, rim: 0x6fe0b0, build: () => buildSky("aurora") },
  sunset: { back: 0x5a2a1c, fog: 0x5a2a1c, haze: .022, floor: 0x3a2018, rim: 0xff9a60, light: 0xffc890, build: () => buildSky("sunset") },
  space: { back: 0x06060e, fog: 0x06060e, haze: .024, floor: 0x14141e, rim: 0x8a90ff, build: () => buildSky("space") },
  ocean: { back: 0x06303e, fog: 0x06303e, haze: .026, floor: 0x123038, rim: 0x60d8f0, light: 0xe0f4e0, build: () => buildSky("ocean") },
  city: { back: 0x10101c, fog: 0x10101c, haze: .026, floor: 0x181820, rim: 0xff80c0, build: () => buildSky("city") },
  blossom: { back: 0x6a4250, fog: 0x6a4250, haze: .020, floor: 0x3c2a30, rim: 0xffc0d8, light: 0xffe4d0, build: () => buildSky("blossom") },
  own: { back: 0x030403, fog: 0x050705, haze: .022, floor: 0x1c2417, build: () => buildOwn() },      // the user's own picture, see mybackground.js; its colours are set there
};
// ---- skies ---- a = angle round the camera (0 = straight ahead), h = height above the horizon (about 0 to .35 is in view). Each ends in the fog colour at h = 0, so floor and sky meet without a seam.
const SKY = {
  aurora: `vec3 c = mix(uFog, vec3(.003, .008, .028), smoothstep(0., .3, h)); c += stars(d, 90., .982) * smoothstep(.03, .14, h);
    for (int i = 0; i < 3; i++) { float k = float(i), y = .09 + .05 * k + .035 * sin(a * (2.6 + k) + uTime * .07 + k * 2.) + .03 * fbm(vec2(a * 3. + k * 7., uTime * .03)); float u = h - y;
      float ray = .45 + .55 * fbm(vec2(a * 34. + k * 9. + sin(uTime * .1) * 1.5, uTime * .12)); float g = smoothstep(-.012, .012, u) * exp(-max(u, 0.) * (9. + 3. * k)) * ray; c += g * mix(vec3(.05, .62, .34), vec3(.36, .12, .62), smoothstep(0., .16, u)) * (.62 - .13 * k); }
    float t = .028 + .018 * fbm(vec2(a * 5., 2.)) + .020 * (1. - abs(fract(a * 23.) * 2. - 1.)) * hash(vec2(floor(a * 23.), 1.)); return mix(c, uFog * .35, smoothstep(.003, -.003, h - t) * smoothstep(-.02, .012, h));`,
  sunset: `vec3 c = mix(vec3(.62, .20, .07), vec3(.34, .07, .13), smoothstep(.02, .15, h)); c = mix(c, vec3(.05, .025, .11), smoothstep(.10, .38, h)); vec2 s = vec2(a - .30, h - .085); float r = length(s);
    c += vec3(1., .36, .10) * exp(-r * 7.) * .8; c = mix(c, vec3(1.7, .82, .30), smoothstep(.053, .050, r)); float n = fbm(vec2(a * 3.2 + uTime * .006, h * 26.)), m = smoothstep(.48, .78, n) * smoothstep(.02, .08, h); c = mix(c, vec3(.42, .13, .12) + vec3(.7, .26, .08) * exp(-r * 4.), m * .75);
    return mix(uFog, c, smoothstep(0., .035, h));`,
  space: `vec3 c = vec3(.003, .003, .009) + stars(d, 70., .975) + stars(d.zxy, 150., .985) * .7; vec2 q = vec2(a * 2.2, h * 4.); float n = fbm(q + fbm(q * 1.7 + uTime * .008) * 1.4), m = fbm(q * 2.3 + 9.); c += vec3(.26, .06, .34) * pow(n, 3.) * 1.5 + vec3(.03, .20, .34) * pow(m, 3.) * 1.2;
    vec2 p = vec2(a + .36, h - .17) / .085; float r = length(p); if (r < 1.) { vec3 N = vec3(p, sqrt(1. - r * r)); float l = max(0., dot(N, normalize(vec3(.75, .45, .35)))), b = fbm(vec2(p.x * .8 + uTime * .01, p.y * 5. + fbm(p * 3.) * .8)); c = mix(vec3(.62, .30, .12), vec3(.80, .60, .36), b) * l + vec3(.10, .16, .34) * pow(r, 6.) * l; }
    vec2 g = vec2(p.x * .94 + p.y * .34, (p.y * .94 - p.x * .34) * 4.2); float w = length(g); if (w > 1.35 && w < 2.2 && (r > 1. || g.y < 0.)) c = mix(c, vec3(.62, .48, .32), (.35 + .4 * noise(vec2(w * 26., 3.))) * smoothstep(1.35, 1.42, w) * smoothstep(2.2, 2.05, w));
    return mix(uFog, c, smoothstep(0., .05, h));`,
  ocean: `vec3 c = mix(uFog, vec3(.012, .22, .30), smoothstep(0., .4, h)); float x = a * 5. + h * 1.2, ray = fbm(vec2(x * 2.2 + uTime * .05, uTime * .04)) * fbm(vec2(x * 5. - uTime * .07, 4.)); c += vec3(.10, .52, .52) * ray * smoothstep(-.02, .32, h) * 1.5;
    for (int i = 0; i < 3; i++) { float k = float(i), z = 14. + 9. * k; vec2 p = vec2(a * z + .25 * sin(uTime * .5 + k + h * 20.), h * z - uTime * (.22 + .1 * k)), id = floor(p), f = fract(p) - .5; float s = hash(id + k * 17.); if (s > .80) { vec2 o = f - (vec2(hash(id + 3.), hash(id + 5.)) - .5) * .6; float R = .03 + .07 * fract(s * 31.), r = length(o); c += vec3(.25, .62, .66) * (smoothstep(.02, 0., abs(r - R)) * .5 + smoothstep(R * .4, 0., length(o - vec2(-R, R) * .4)) * .6) * smoothstep(.01, .06, h); } }
    return c;`,
  city: `vec3 c = mix(vec3(.10, .035, .09), vec3(.006, .009, .03), smoothstep(0., .26, h)); c += stars(d, 90., .990) * smoothstep(.14, .25, h) * .6;
    for (int i = 0; i < 3; i++) { float k = float(i), z = 15. + 7. * (2. - k), x = a * z + k * 37.3, id = floor(x), f = fract(x), H = (.055 + .13 * pow(hash(vec2(id, k + 1.)), 1.6)) * (1.1 - .22 * k); H += step(.72, hash(vec2(id, 8.))) * step(.35, f) * step(f, .65) * .016;
      if (h < H && f > .04 && f < .96) { vec2 g = vec2(f * 9., h * z * 11.), w = floor(g), q = fract(g); float on = step(.60, hash(w + id * 13.7 + k * 5.)), slow = step(.5, hash(w * 1.7 + id + floor(uTime * .04 + hash(w + id) * 9.))); vec3 l = mix(vec3(1., .62, .26), vec3(.40, .72, 1.), step(.82, hash(vec2(id, 4. + k))));
        c = vec3(.010, .011, .022) * (1. + .6 * (2. - k)); c += l * on * (.35 + .65 * slow) * step(.22, q.x) * step(q.x, .78) * step(.28, q.y) * step(q.y, .74) * (.22 + .14 * k); } }
    return mix(uFog, c, smoothstep(0., .018, h));`,
  blossom: `vec3 c = mix(vec3(.58, .28, .30), vec3(.30, .24, .44), smoothstep(.02, .32, h)); c += vec3(.5, .26, .12) * exp(-length(vec2(a + .2, (h - .08) * 1.5)) * 4.5); c = mix(c, vec3(.72, .48, .50), smoothstep(.45, .8, fbm(vec2(a * 2.6 + uTime * .008, h * 13.))) * .5 * smoothstep(.02, .1, h));
    for (int i = 0; i < 3; i++) { float k = float(i), y = .10 - .028 * k + .022 * sin(a * (3. + k * 1.7) + k * 2.) + .012 * fbm(vec2(a * 9., k)); c = mix(c, mix(vec3(.36, .22, .34), vec3(.44, .17, .24), k / 2.) + .10 * vec3(1., .5, .6) * noise(vec2(a * 90., h * 160.)) * k, smoothstep(.003, -.003, h - y)); }
    for (int i = 0; i < 4; i++) { float k = float(i), z = 9. + 6. * k, s; vec2 p = vec2(a * z + uTime * (.16 + .04 * k) + .4 * sin(uTime * .4 + h * 9. + k), h * z + uTime * (.26 + .05 * k)), id = floor(p), f = fract(p) - .5; s = hash(id + k * 11.); if (s > .62) { float t = uTime * (s - .3) * 2. + s * 40.; mat2 m = mat2(cos(t), sin(t), -sin(t), cos(t)); vec2 o = m * (f - (vec2(hash(id + 2.), hash(id + 6.)) - .5) * .6); o.y *= 1.7 + .9 * sin(t * 1.3); c = mix(c, vec3(.95, .56, .66), smoothstep(.085, .06, length(o)) * .85); } }
    return mix(uFog, c, smoothstep(0., .03, h));`,
};
// Seen from up here the real horizon lies near the top of the picture. So under a sky the floor ends softly behind the pile (uEdge), and the sky begins there (uDip).
const uDip = { value: 0 }, uEdge = { value: 0 };
floorMat.onBeforeCompile = s => { s.uniforms.uEdge = uEdge; s.vertexShader = "varying vec2 vFloor;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vFloor = position.xz;");
  s.fragmentShader = "varying vec2 vFloor; uniform float uEdge;\n" + s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = 1. - uEdge * smoothstep(13., 25., length(vFloor));\n#include <opaque_fragment>"); };
function buildSky(kind) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uFog: { value: scene.fog.color }, uDip },
    vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }",
    fragmentShader: `varying vec3 vD; uniform float uTime, uDip; uniform vec3 uFog;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
      float fbm(vec2 p) { float s = 0., k = .5; for (int i = 0; i < 4; i++) { s += k * noise(p); p = p * 2.03 + 7.1; k *= .5; } return s / .94; }
      vec3 stars(vec3 d, float n, float few) { vec2 p = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1., 1.))) * n, i = floor(p); float s = hash(i); if (s < few) return vec3(0.); vec2 o = fract(p) - .5 - (vec2(hash(i + 4.), hash(i + 8.)) - .5) * .5; float t = .7 + .3 * sin(uTime * (.5 + s) + s * 600.); return mix(vec3(1., .82, .62), vec3(.7, .85, 1.), hash(i + 2.)) * smoothstep(.16, .02, length(o)) * t * hash(i + 6.) * 1.3; }
      vec3 sky(vec3 d, float a, float h) { ${SKY[kind]} }
      void main() { vec3 d = normalize(vD); float h = d.y + uDip; gl_FragColor = vec4(h < 0. ? uFog : max(vec3(0.), sky(d, atan(d.x, -d.z), h)), 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -1; const g = new THREE.Group(); g.add(m); return g;
}
const built = {}, sceneList = () => Object.keys(SCENES).filter(k => k !== "own" || OWN), openSky = k => !!SKY[k] || k === "own";
let sceneNow = "";

// ---- the lucky cat: a smooth blend of rounded shapes, turned into one skin ("surface nets") ----
const S = { ball: (p, c, r) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], k = Math.hypot(x / r[0], y / r[1], z / r[2]), q = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return q < 1e-9 ? -Math.min(...r) : k * (k - 1) / q; },
  limb: (p, a, b, r0, r1) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = Math.max(0, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2))); return Math.hypot(v[0] - u[0] * t, v[1] - u[1] * t, v[2] - u[2] * t) - (r0 + (r1 - r0) * t); },
  join: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; } };
function skin(f, lo, hi, step) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1), [X, Y, Z] = n, at = (i, j, k) => i + X * (j + Y * k), v = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), P = [], I = [];
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) v[at(i, j, k)] = f([lo[0] + i * step, lo[1] + j * step, lo[2] + k * step]);
  const C = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2]), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) { const w = C.map(c => v[at(i + c[0], j + c[1], k + c[2])]); let s = [0, 0, 0], m = 0;
    for (const [a, b] of E) if (w[a] < 0 !== w[b] < 0) { const t = w[a] / (w[a] - w[b]); for (let q = 0; q < 3; q++) s[q] += C[a][q] + (C[b][q] - C[a][q]) * t; m++; }
    if (m) { id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + s[0] / m) * step, lo[1] + (j + s[1] / m) * step, lo[2] + (k + s[2] / m) * step); } }
  const quad = (a, b, c, d, flip) => flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d);
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const a = v[at(i, j, k)] < 0;
    if (a !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
    if (a !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a);
    if (a !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a); }
  const N = [], e = .01; for (let i = 0; i < P.length; i += 3) { const q = [P[i], P[i + 1], P[i + 2]], d = [0, 1, 2].map(a => { const u = q.slice(), w = q.slice(); u[a] += e; w[a] -= e; return f(u) - f(w); }), l = Math.hypot(...d) || 1; N.push(d[0] / l, d[1] / l, d[2] / l); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const WAVE = { every: 2.3, swing: .42 };                          // seconds per wave, how far the paw tips (radians)
function buildLuckyCat() {
  const g = new THREE.Group(), cat = new THREE.Group(), { ball, limb, join } = S, both = (p) => [Math.abs(p[0]), p[1], p[2]];
  const gold = new THREE.MeshStandardMaterial({ color: 0xffb83e, metalness: 1, roughness: .24, envMapIntensity: 2.3, emissive: 0x5a3004, emissiveIntensity: .38 });
  const paint = (c, r = .25, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 1.6, emissive: c, emissiveIntensity: e }), red = paint(0xb3120e, .35, .22), black = paint(0x0b0706, .08);
  const add = (geo, mat, to = cat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); return m; };
  const blob = (x, y, z, rx, ry, rz, mat, to) => { const m = add(new THREE.SphereGeometry(1, 36, 24), mat, to); m.position.set(x, y, z); m.scale.set(rx, ry, rz); return m; };
  add(skin(p => { const q = both(p); let d = ball(p, [0, 1.75, 0], [1.72, 1.95, 1.42]); d = join(d, ball(p, [0, 2.95, .12], [1.28, 1.15, 1.12]), .5); d = join(d, ball(q, [1.28, .92, .62], [.82, .95, 1.12]), .3); d = join(d, limb(q, [.95, .36, 1.2], [.98, .34, 1.78], .42, .40), .18);
    let h = ball(p, [0, 4.72, .12], [1.78, 1.38, 1.36]); h = join(h, ball(q, [.8, 4.32, .72], [.78, .62, .72]), .4); h = join(h, ball(q, [.24, 4.30, 1.42], [.34, .27, .26]), .16); h = join(h, limb(q, [1.05, 5.55, .1], [1.36, 6.62, .02], .52, .10), .26); d = join(d, h, .22);
    d = join(d, limb(p, [1.32, 3.0, .55], [1.28, 2.25, 1.35], .46, .40), .22); d = join(d, limb(p, [1.28, 2.25, 1.35], [.86, 2.05, 1.72], .40, .41), .1); d = join(d, limb(p, [1.1, .5, -1.1], [1.9, 1.5, -1.2], .34, .26), .3); return Math.max(d, -p[1]); }, [-2.7, -.15, -1.9], [2.7, 6.95, 2.5], .075), gold);
  // the raised right paw calls money in; it turns about the shoulder
  const arm = new THREE.Group(); arm.position.set(-1.42, 2.95, .42); cat.add(arm);
  add(skin(p => { let d = limb(p, [.1, -.1, 0], [-.62, 1.0, .3], .50, .42); d = join(d, limb(p, [-.62, 1.0, .3], [-.72, 2.25, .42], .42, .44), .15); d = join(d, ball(p, [-.72, 2.62, .66], [.52, .48, .56]), .2); for (const x of [-.3, 0, .3]) d = join(d, ball(p, [-.72 + x, 2.66, 1.12], [.19, .25, .2]), .07); return d; }, [-1.5, -.8, -.7], [.8, 3.3, 1.5], .055), gold, arm);
  blob(-.72, 2.36, 1.06, .2, .14, .09, red, arm);
  for (const s of [-1, 1]) {
    const ear = blob(s * 1.2, 5.92, .36, .27, .52, .16, red); ear.rotation.z = -s * .28; ear.rotation.x = -.12;
    blob(s * .64, 4.92, 1.29, .25, .33, .13, black).rotation.y = s * .42; blob(s * .60, 5.04, 1.42, .065, .08, .03, paint(0xffffff, .2, .8));
    const smile = add(new THREE.TorusGeometry(.19, .032, 10, 24, Math.PI), black); smile.position.set(s * .19, 4.30, 1.66); smile.rotation.set(-.15, s * .25, Math.PI);
    for (const [y, t] of [[4.42, .10], [4.26, -.03], [4.10, -.16]]) { const w = add(new THREE.CylinderGeometry(.018, .008, 1.0, 8), black); w.position.set(s * 1.28, y, 1.12); w.rotation.set(0, s * .55, 0); w.rotateZ(Math.PI / 2 + s * t); }
  }
  blob(0, 4.52, 1.62, .13, .085, .09, red);
  const collar = add(new THREE.TorusGeometry(1.2, .15, 18, 72), red); collar.position.set(0, 3.52, .16); collar.rotation.x = Math.PI / 2 + .16; collar.scale.set(1.0, .92, 1.25);
  blob(0, 3.22, 1.42, .29, .29, .27, gold); const slot = add(new THREE.BoxGeometry(.3, .035, .06), black); slot.position.set(0, 3.13, 1.68);
  // the oval gold plate: "bring in wealth and treasure"
  const plateArt = (bg, line) => canvas(256, 420, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = line; c.lineWidth = 11; c.beginPath(); c.ellipse(w / 2, h / 2, w * .43, h * .455, 0, 0, TAU); c.stroke(); c.textAlign = "center"; c.textBaseline = "middle"; c.font = `bold 84px ${SERIF}`; [..."招财进宝"].forEach((t, i) => c.fillText(t, w / 2, h * (.18 + i * .213))); });
  const plateTex = tex(plateArt("#ffc044", "#7a4206"), true), plateBump = tex(plateArt("#fff", "#000"));      // all gold: the characters are cut into the metal
  const oval = new THREE.CylinderGeometry(1, 1, .09, 64); oval.rotateX(Math.PI / 2); const face = new THREE.MeshStandardMaterial({ map: plateTex, bumpMap: plateBump, bumpScale: 3, metalness: .9, roughness: .27, envMapIntensity: 2.4, emissive: 0xffffff, emissiveMap: plateTex, emissiveIntensity: .13 }), plate = add(oval, [gold, face, face]); { const p = oval.attributes.position, n = oval.attributes.normal, u = oval.attributes.uv; for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) > .5) u.setXY(i, p.getX(i) / 2 + .5, p.getY(i) / 2 + .5); }
  plate.scale.set(.68, 1.08, 1); plate.position.set(.12, 1.72, 1.74); plate.rotation.set(-.10, 0, -.10);
  cat.scale.setScalar(1.28); cat.position.set(0, -.05, -5.6); g.add(cat);
  g.userData.run = t => { const u = t / WAVE.every * TAU; arm.rotation.x = .10 + WAVE.swing * (Math.sin(u) + .22 * Math.sin(2 * u)); };
  return g;
}

function runScene(t) {
  const want = sceneList().includes(CFG.scene) ? CFG.scene : "studio", d = SCENES[want];
  if (want !== sceneNow) { if (built[sceneNow]) built[sceneNow].visible = false; sceneNow = want; for (const k in built) built[k].visible = false; uEdge.value = openSky(want) ? 1 : 0; floorMat.transparent = openSky(want); floorMat.needsUpdate = true; if (d.build && !built[want]) scene.add(built[want] = d.build()); if (built[want]) built[want].visible = true;
    scene.background.setHex(d.back); scene.fog.color.setHex(d.fog); scene.fog.density = d.haze; floorMat.color.setHex(d.floor || 0x1c2417); key.color.setHex(d.light || 0xffdca6); rim.color.setHex(d.rim || 0x7fb0c8); strapS.color.setHex(d.strap || 0xffffff); strapE.color.setHex(d.strap || 0xffffff); const c = d.cat || [0, 0, 0]; U.uCat.value.set(c[0], c[1], c[2]); }
  uDip.value = camera.position.y / (Math.hypot(camera.position.x, camera.position.z) + 19);
  const g = built[want]; if (g && g.userData.run) g.userData.run(t);
}
function setScene(s) { const had = sceneMoney(); CFG.scene = s; changed(had !== sceneMoney()); fillPanel(); }
