// ===================================================================== CASH BOMBS
"use strict";
// Loaded by index.html between the scene and the lens; shares its top-level names (scene, sim, heap, U, ...).
// A small strapped stack of cash: thrown in, sticks, a light blinks faster and faster, the stack swells and bursts. No fire.
// Paper dust and flying gold coins are small CPU pools; the flying notes are a closed-form function of time in the vertex shader.
const BOMB = { fly: .75, fuse: .6, burn: .45, hold: .2 };        // seconds; hold = time between throws while the button is down
const bombMoney = () => enabled[(bombRnd() * enabled.length) | 0];      // the volcano's notes come from the currencies ticked in Settings
const bombRnd = mulberry32((SEED * 31337 + 11) | 0), br = (a, b) => a + (b - a) * bombRnd();
const NOISE3 = /* glsl */`
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
float fbm3(vec3 p) { return n3(p) * .55 + n3(p * 2.1 + 7.) * .28 + n3(p * 4.3 + 3.) * .17; }
`;

// ---- paper dust ----
const PUFFS = 170, puffs = [];
const puffGeo = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(2, 2); puffGeo.index = p.index; puffGeo.setAttribute("position", p.attributes.position); }
const dyn = (g, k, n, cap) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
const puffP = dyn(puffGeo, "iP", 4, PUFFS), puffQ = dyn(puffGeo, "iQ", 4, PUFFS);
const puffShader = (depthOnly) => new THREE.ShaderMaterial({ transparent: true, depthWrite: depthOnly, colorWrite: !depthOnly, uniforms: { uLit: { value: 0 } },
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 iP, iQ; varying vec2 vU; varying vec4 vQ; varying float vH;
    void main() { vU = position.xy; vQ = iQ; vec4 c = viewMatrix * vec4(iP.xyz, 1.); vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
      c.xyz += vec3(position.xy * iP.w, iP.w * .35); vH = dot(position.xy, up.xy) * iP.w + iP.y; gl_Position = projectionMatrix * c; }`,
  fragmentShader: NOISE3 + `varying vec2 vU; varying vec4 vQ; varying float vH; uniform float uLit;   // vQ: unused, opacity, seed, age
    void main() { float r = length(vU); if (r > 1.) discard; vec3 n = vec3(vU, sqrt(1. - r * r));
      vec3 q = n * 1.7 + vec3(vQ.z * 41., vQ.z * 17. - vQ.w * 1.3, vQ.w * .5); float f = fbm3(q), g = fbm3(q * 2.3 + f * 2.);
      float d = smoothstep(.02, .42, (1. - r) * 1.15 + (f - .5) * 1.5 - .12) * smoothstep(1., .8, r), a = d * vQ.y * smoothstep(-.25, .5, vH);
      ${depthOnly ? "if (a < .55) discard; gl_FragColor = vec4(1.);" : `
      float sun = .3 + .7 * clamp(dot(n, normalize(vec3(-.45, .8, .25))), 0., 1.);
      vec3 smoke = vec3(.34, .31, .24) * sun * (.45 + g) + vec3(1., .93, .8) * uLit * .35 * (.4 + g);
      gl_FragColor = vec4(smoke * a, a);`} }` });
const puffMat = puffShader(false), puffMesh = new THREE.Mesh(puffGeo, puffMat), puffDepth = new THREE.Mesh(puffGeo, puffShader(true));
puffMesh.renderOrder = 5; puffDepth.renderOrder = 9;           // the depth-only copy tells the lens where the dust is, so it is focused like a solid thing
for (const m of [puffMesh, puffDepth]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
function puff(x, y, z, vx, vy, vz, o) { if (puffs.length >= PUFFS) puffs.shift(); puffs.push({ x, y, z, vx, vy, vz, age: 0, seed: bombRnd(), ...o }); }

// ---- flying gold coins: lighter cousins of the coins in coins.js. They spin, bounce on the pile, lie flat, then sink into it ----
const CHIPS = 4000, chips = [];
const chipBase = new THREE.LatheGeometry([[0, -.03], [.86, -.03], [.9, -.05], [1, -.045], [1, .045], [.9, .05], [.86, .03], [0, .03]].map(p => new THREE.Vector2(p[0] * CR, p[1] * CR * 2.6)), 24);
{ const p = chipBase.attributes.position, u = chipBase.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / CR / 2 + .5, p.getZ(i) / CR / 2 + .5); }
const chipGeo = new THREE.InstancedBufferGeometry(); chipGeo.index = chipBase.index; for (const k in chipBase.attributes) chipGeo.setAttribute(k, chipBase.attributes[k]);
const chP = dyn(chipGeo, "iPos", 4, CHIPS), chQ = dyn(chipGeo, "iRot", 4, CHIPS);
const chipMat = patch(coinMat.clone(), "chip", COIN_MOTION.replace("attribute vec3 iPos", "attribute vec4 iPos").replace("iPos + turn(iRot, p)", "iPos.xyz + turn(iRot, p * iPos.w)"), "coinAt(position, normal, mPos, mNrm);");
chipMat.envMapIntensity = 2.6; chipMat.emissive.set(0x6b3d06); chipMat.emissiveIntensity = .55; chipMat.roughness = .2;      // the key light is a narrow cone: outside it they would be nearly black
const chipMesh = new THREE.Mesh(chipGeo, chipMat); chipMesh.frustumCulled = false; chipMesh.visible = false; chipMesh.receiveShadow = true; scene.add(chipMesh);
function coinSpray(p, n, speed, wide) { for (n *= CFG.bits; n > bombRnd() && chips.length < CHIPS; n--) { const a = br(0, TAU), h = wide * Math.sqrt(bombRnd()), l = Math.hypot(h, 1), v = speed * br(.45, 1), t = br(0, TAU);
  chips.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * h / l * v, vy: v / l, vz: Math.sin(a) * h / l * v, ax: Math.cos(t), az: Math.sin(t), turn: br(0, TAU), spin: br(7, 20) * (bombRnd() < .5 ? -1 : 1), size: br(.5, .85), rest: 0, stay: br(1.5, 4), flat: 0 }); } }
function runChips(dt) {
  for (let i = chips.length; i--;) { const c = chips[i];
    if (c.rest) { c.rest += dt; if (c.rest > c.stay + 1) { chips[i] = chips[chips.length - 1]; chips.pop(); continue; } c.y = heap(c.x, c.z) + .13 - .6 * Math.max(0, c.rest - c.stay); c.turn += (c.flat - c.turn) * (1 - Math.exp(-dt * 12)); continue; }
    c.vy -= 9.5 * dt; const d = Math.exp(-.22 * dt); c.vx *= d; c.vz *= d; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.turn += c.spin * dt;
    if (c.y < 5) { const h = heap(c.x, c.z) + .13; if (c.y < h) { c.y = h; if (c.vy > -1.6) { c.rest = .001; c.flat = Math.round(c.turn / Math.PI) * Math.PI; [c.sx, c.sz] = slope(c.x, c.z); } else { c.vy *= -br(.25, .45); c.vx *= .6; c.vz *= .6; c.spin *= .6; } } } }
  for (let i = 0; i < chips.length; i++) { const c = chips[i], s = Math.sin(c.turn / 2), w = Math.cos(c.turn / 2), x = c.ax * s, z = c.az * s; chP.setXYZW(i, c.x, c.y, c.z, c.size * ramp(2, 4, Math.hypot(c.x - U.uEye.value.x, c.y - U.uEye.value.y, c.z - U.uEye.value.z)));
    if (!c.rest) { chQ.setXYZW(i, x, 0, z, w); continue; }
    const k = Math.min(1, c.rest * 6), n = Math.hypot(c.sx * k, 1, c.sz * k), W = Math.sqrt((1 + 1 / n) / 2), X = -c.sz * k / n / (2 * W), Z = c.sx * k / n / (2 * W);      // lean with the slope: turns "up" onto its normal
    chQ.setXYZW(i, W * x + X * w, Z * x - X * z, W * z + Z * w, W * w - X * x - Z * z); }
  chipGeo.instanceCount = chips.length; chipMesh.visible = chips.length > 0; chP.needsUpdate = chQ.needsUpdate = true;
}

// ---- the bomb itself ----
const SIZE = 1.15, TOWER = 1, THICK = .068;                      // one gold coin, hardly larger than those in the pile (a stack: SIZE 1.1, TOWER 11, light .07)
const towerMat = coinMat.clone(); towerMat.envMapIntensity = 2.2; towerMat.emissive.set(0x6b3d06); towerMat.emissiveIntensity = .4;
const LIFT = .36;                                             // it sticks in the pile on its edge, so the notes don't hide it
function makeBomb() {
  const g = new THREE.Group(), stack = new THREE.InstancedMesh(coinBase, towerMat, TOWER), o = new THREE.Object3D();
  for (let i = 0; i < TOWER; i++) { o.position.set(br(-.016, .016), (i + .5) * THICK, br(-.016, .016)); o.rotation.y = br(0, TAU); o.updateMatrix(); stack.setMatrixAt(i, o.matrix); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(.05, 24, 16), new THREE.MeshStandardMaterial({ color: 0x5a0a08, roughness: .2, emissive: 0xff2a14, emissiveIntensity: 0 })); led.position.set(0, TOWER * THICK, 0);
  for (const m of [stack, led]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  g.scale.setScalar(SIZE); g.visible = false; scene.add(g); return { g, stack, led, live: false };
}
const bombs = Array.from({ length: 10 }, makeBomb);
const flash = new THREE.PointLight(0xfff0d8, 0, 14, 1.8); scene.add(flash);

// ---- whole notes in flight, from bombs and eruptions. Each has its own start; its landing spot and time are worked out at launch ----
const SCRAPS = 2600, FLIGHT = .95 / 2.3; let nextScrap = 0, lastScrap = -99;
const SCRAP_MOTION = MOTION + `
attribute vec4 iO;   // start x,y,z, start time.   Here iA = direction, speed; iB = slope, height of the undisturbed pile, landing time
uniform float uTall[${ROWS}], uSoft[${ROWS}];
void scrapAt(vec3 p, out vec3 pos, out vec3 nrm) { float t = uTime - iO.w;
  if (t < 0. || t > iB.w + 3.4) { pos = vec3(0., -60., 0.); nrm = vec3(0., 1., 0.); return; }
  int kind = int(iC.z + .5); p.z *= uTall[kind]; vec2 tilt; float land = iB.z - lowAt(iO.xz + iA.xz * iA.w * ${FLIGHT.toFixed(5)}, tilt);      // rides along when the pile sinks or grows
  float q = 1. - exp(-2.3 * t), fall = t - (1. - exp(-1.3 * t)) / 1.3, w = 1.6 + 2.2 * iC.x, s = max(iB.w - t, 0.), e = s * s / (s + 1.1), air = smoothstep(0., 1.5, s);
  pos = iO.xyz + iA.xyz * iA.w * q * ${FLIGHT.toFixed(5)}; pos.y = mix(land, max(pos.y - fall * (1.15 + .6 * iC.y), land), smoothstep(0., .5, s)); pos.xz += vec2(sin(e * w), cos(e * w * .8) - 1.) * .3 * air * q;
  pos.y -= .7 * smoothstep(iB.w + 2.2, iB.w + 3.4, t);           // buried by newer money
  mat3 M = restBasis(iB.xy + tilt) * rotAxis(normalize(vec3(iC.x - .5, .25, iC.y - .5)), (1. - q) * 9. * (iC.y + .4) * air + e * w * .7) * rotAxis(vec3(0., 0., 1.), .6 * sin(e * w * 1.6) * air);
  float c = iC.w * .6 + .45 * sin(t * 6. + iC.x * 20.) * air; c *= uSoft[kind]; c = abs(c) < .001 ? .001 : c; float z = smoothstep(0., .08, t);
  vec3 l = vec3(sin(c * p.x) / c, (1. - cos(c * p.x)) / c, p.z); pos += M * l * z * clearLens(pos, smoothstep(0., .5, s)); nrm = M * vec3(-sin(c * p.x), cos(c * p.x), 0.); }`;
const low = (x, z, drop = PILE.drop, crater = PILE.crater) => drop * PILE.h * mound(x, z) + crater * Math.exp(-(x * x + z * z) / .6);   // same as lowAt in the shader
function flyNote(x, y, z, dx, dy, dz, speed, kind, delay = 0) {
  const g = scraps.geometry.attributes, i = nextScrap, l = Math.hypot(dx, dy, dz), f = speed * FLIGHT / l, X = x + dx * f, Z = z + dz * f, s = slope(X, Z), a = bombRnd(), b = bombRnd(); nextScrap = (i + 1) % SCRAPS;
  const d = low(X, Z), t1 = [low(X + .25, Z) - low(X - .25, Z), low(X, Z + .25) - low(X, Z - .25)], base = heap(X, Z) + d + .14 + .06 * b, land = base - low(X, Z, sinkTo, craterTo); let t = .5;
  for (; t < 9; t += .025) if (y + dy * f * (1 - Math.exp(-2.3 * t)) - (t - (1 - Math.exp(-1.3 * t)) / 1.3) * (1.15 + .6 * b) <= land) break;
  g.iO.setXYZW(i, x, y, z, time + delay); g.iA.setXYZW(i, dx / l, dy / l, dz / l, speed); g.iB.setXYZW(i, s[0] + t1[0] * 2, s[1] + t1[1] * 2, base, t); g.iC.setXYZW(i, a, b, kind, br(-.7, .7));
  g.iO.needsUpdate = g.iA.needsUpdate = g.iB.needsUpdate = g.iC.needsUpdate = true; lastScrap = time;
}
const oneOf = (a) => a[(bombRnd() * a.length) | 0];
let blasts = 0; function addBlast(x, z, falloff) { U.uBlast.value[blasts++ % 16].set(x, falloff, z, time); }
const scrapMat = patch(new THREE.MeshStandardMaterial({ map: atlasTex, roughness: .8, side: THREE.DoubleSide, envMapIntensity: .5 }), "scrap", SCRAP_MOTION + "\nvarying vec2 vF, vB;", "scrapAt(position, mPos, mNrm);", (s) => {
  s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
    vec2 cell = vec2(${(SW / AW).toFixed(6)}, ${(SH / AH).toFixed(6)}); float y0 = 1. - (iC.z * ${(SH + GUT * 2).toFixed(1)} + ${(GUT + SH).toFixed(1)}) / ${AH.toFixed(1)};
    vF = vec2(${(GUT / AW).toFixed(6)}, y0) + uv * cell; vB = vec2(${((SW + GUT * 3) / AW).toFixed(6)}, y0) + vec2(1. - uv.x, uv.y) * cell;`);
  s.fragmentShader = "varying vec2 vF, vB;\n" + s.fragmentShader
    .replace("#include <map_fragment>", "diffuseColor.rgb *= pow(texture2D(map, gl_FrontFacing ? vF : vB).rgb, vec3(1.35));");
});
const scraps = addMoving(noteBase, scrapMat, "scrap", SCRAP_MOTION, "scrapAt(position, mPos, mNrm);"); scraps.visible = false;
{ const g = new THREE.InstancedBufferGeometry(); g.index = noteBase.index; for (const k in noteBase.attributes) g.setAttribute(k, noteBase.attributes[k]); for (const k of ["iA", "iB", "iC", "iO"]) dyn(g, k, 4, SCRAPS); g.instanceCount = SCRAPS; scraps.geometry = g; }
const clearScraps = () => { const o = scraps.geometry.attributes.iO; for (let i = 0; i < SCRAPS; i++) o.setW(i, -999); o.needsUpdate = true; }; clearScraps();

// ---- the pile: bombs wear it down; left alone it grows, opens a crater, rumbles and erupts ----
const VOLCANO = { tall: 1.3, secs: 45, rumble: 4.5, erupt: 7, after: .35, quiet: 3 };   // tall: extra height; secs: from normal to full height; after: how low an eruption leaves it
const SHOWER = 340, LAP = 1000; let sinkTo = 0, craterTo = 0, shaped = 0, phase = "grow", phaseAt = 0, quiet = 0, showerAt = -99, spurt = 0, coinSpurt = 0, buryIn = 0, shower = null, reserve = [], pullBack = 0;
const ramp = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// Shower notes use the normal falling-note motion with a very long period; a new start time makes one sink away and fall again on its own spot.
const startAt = (t) => 1 - (((t % LAP) + LAP) % LAP) / LAP; let starts = [];
function dealShower() {
  const list = []; starts = []; for (let i = 0; i < SHOWER * CFG.falling * CFG.pile; i++) { const [a, sx, sz] = spotOn(.10 + rnd() * .08, .4, .12); starts.push(time - 30 - rnd() * 900); list.push([a, [sx, sz, startAt(starts[i]), LAP], [rnd(), rnd(), row(), (rnd() - .4) * .5]]); }
  if (!shower) shower = addMoving(noteBase, noteMat, "note", NOTE_MOTION, "noteAt(position, mPos, mNrm);"); else shower.geometry.dispose(); shower.geometry = instanced(noteBase, list);
}
function rainMore() { showerAt = time; const B = shower.geometry.attributes.iB; starts.forEach((t, i) => { if (time - t > 23) { starts[i] = time + 6 + br(0, 20); B.setZ(i, startAt(starts[i])); } }); B.needsUpdate = true; }   // only notes already at rest
function setShape(drop, crater) {                              // notes follow in the shader; coins at rest, bundles and ground follow here
  const up = (x, z) => low(x, z) - low(x, z, drop, crater);
  for (const c of sim.coins) if (c.asleep && !c.sink) c.y += up(c.x, c.z);
  let n = 0; for (const m of bundles) { const a = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const b = boxes[n++], u = up(b.x, b.z); b.y += u; a[i * 16 + 13] += u; } m.instanceMatrix.needsUpdate = true; }
  PILE.drop = U.uPile.value.w = drop; PILE.crater = U.uCrater.value = crater; showCoins(); if (Math.abs(drop + crater * .6 - shaped) > .012) { shapeGround(); shaped = drop + crater * .6; }
}
function enter(p) { phase = p; phaseAt = time; spurt = coinSpurt = 0; if (p === "grow") quiet = 0; }
function fountain(n, slow, wide) { const y = heap(0, 0) + .35; for (let i = 0; i < n; i++) { const a = br(0, TAU), flow = bombRnd() < .25, h = flow ? br(.8, 1.4) : wide * Math.sqrt(br(.02, 1)); flyNote(br(-.25, .25), y, br(-.25, .25), Math.cos(a) * h, 1, Math.sin(a) * h, (flow ? br(7, 13) : br(11, 17)) * slow, oneOf(bombMoney()), i * .004); } }
function fountainCoin(v) { let c; while ((c = reserve.shift()) && !c.sink); if (!c) return; const a = br(0, TAU), h = br(.3, 2.6); sim.place(c, .3 * Math.cos(a), heap(0, 0) + .5, .3 * Math.sin(a), [Math.cos(a), 0, Math.sin(a)], [br(-14, 14), br(-6, 6), br(-14, 14)]); c.vx = Math.cos(a) * h; c.vz = Math.sin(a) * h; c.vy = v * br(.8, 1.05); }
function dust(n, v, op) { const y = heap(0, 0) + .3; for (let i = 0; i < n; i++) { const a = br(0, TAU), h = br(0, .5) * v; puff(br(-.3, .3), y, br(-.3, .3), Math.cos(a) * h, v * br(.6, 1.1), Math.sin(a) * h, { s0: .25, s1: br(.6, 1.1), grow: 3, life: br(.9, 1.9), drag: 2.4, rise: .2, op }); } }
function erupt() { enter("erupt"); shake = 1; boomAt = time; boomPos.set(0, heap(0, 0) + .6, 0); addBlast(0, 0, .75); sim.blast(0, heap(0, 0), 0, bombRnd); sinkTo = -PILE.drop > 0 ? PILE.drop : 0; fountain(170, 1, 1.25); coinSpray(bv.set(0, heap(0, 0) + .4, 0), 330, 14, 1.1); dust(26, 7, .4); for (let i = 0; i < 14; i++) fountainCoin(9); }
function dentPile() { quiet = 0; if (phase === "rumble") erupt(); else if (phase === "grow") sinkTo = Math.min(.8, sinkTo + .08 + .10 * Math.max(0, -sinkTo)); }     // a bomb in a volcano about to blow sets it off
function runPile(dt) {
  const since = time - phaseAt; quiet += dt; coinRush = 1;
  if (phase === "grow") {
    if (quiet > VOLCANO.quiet && !bombs.some(b => b.live)) {
      const beat = CFG.eruptions > 0 && sinkTo < 0 ? Math.sin(Math.PI * time / 6.5) ** 4 : .375, step = dt * VOLCANO.tall / VOLCANO.secs * (.15 + 2.27 * beat), goal = CFG.eruptions > 0 ? -VOLCANO.tall : 0;
      if (sinkTo > 0) sinkTo = Math.max(0, sinkTo - step * 1.7); else if (goal) sinkTo = Math.max(goal, sinkTo - step * CFG.eruptions); else sinkTo = Math.min(0, sinkTo + step * 3);
      if (sinkTo !== goal || sinkTo < 0) { coinRush = 2; if (time - showerAt > 28) rainMore(); }
      if (sinkTo < -.3 && reserve.length < 120 && (buryIn -= dt) < 0) { buryIn = .12; const c = oneOf(sim.coins); if (c && c.asleep && !c.sink) { sim.bury(c); reserve.push(c); } }     // swallowed now, thrown out later
      if (goal && sinkTo < -.1 && beat > .5) shake = Math.max(shake, .35 * beat * -sinkTo / VOLCANO.tall);      // it grows in heaves
      if (goal && PILE.drop < goal + .01) enter("rumble");
    }
    craterTo = .85 * ramp(.35, .9, -PILE.drop);
  } else if (phase === "rumble" && !CFG.eruptions) enter("grow");      // switched off just before it blew
  else if (phase === "rumble") { const u = since / VOLCANO.rumble; shake = Math.max(shake, .3 + .45 * u); craterTo = .95; if ((spurt -= dt) < 0) { spurt = .55 - .3 * u; fountain(5 + 9 * u, .45 + .25 * u, .45); dust(3, 3, .3); fountainCoin(5); coinSpray(bv.set(0, heap(0, 0) + .4, 0), 6 + 14 * u, 7, .4); } if (u >= 1) erupt(); }
  else { const u = since / VOLCANO.erupt, power = 1 - ramp(.6, 1, u); shake = Math.max(shake, .6 * power); sinkTo = -VOLCANO.tall + (VOLCANO.after + VOLCANO.tall) * ramp(0, 1, u); craterTo = 1.05;
    for (spurt += dt * 135 * power; spurt > 1; spurt--) fountain(1, .6 + .4 * power, 1.25); for (coinSpurt += dt * 15 * power; coinSpurt > 1; coinSpurt--) { fountainCoin(9); dust(1, 6, .32); } coinSpray(bv.set(0, heap(0, 0) + .4, 0), 400 * dt * power, 8 + 6 * power, 1.1); if (u >= 1) enter("grow"); }
  pullBack += ((phase === "grow" ? ramp(.1, .9, -PILE.drop) : 1) - pullBack) * (1 - Math.exp(-dt * .7));
  const go = (a, b, k) => Math.abs(b - a) < .0004 ? b : a + (b - a) * (1 - Math.exp(-dt * k)), d = go(PILE.drop, sinkTo, 3), c = go(PILE.crater, craterTo, 1.2); if (d !== PILE.drop || c !== PILE.crater) setShape(d, c);
}

// ---- throwing ----
let shake = 0, boomAt = -99, recent = 0, side = 1, held = false, heldIn = 0; const boomPos = new THREE.Vector3(), bv = new THREE.Vector3(), bq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function throwBomb(x, z) {
  let b = bombs.find(b => !b.live); if (!b) { b = bombs.reduce((a, c) => c.t > a.t ? c : a); explode(b); }      // all in use: the oldest goes off early
  const s = slope(x, z); side = -side; b.to = new THREE.Vector3(x, heap(x, z) + LIFT, z); quiet = 0;
  b.q = new THREE.Quaternion().setFromUnitVectors(UP, bv.set(camera.position.x - x, 0, camera.position.z - z).normalize().multiplyScalar(1.5).add(new THREE.Vector3(-s[0] * .3 + br(-.4, .4), 1, -s[1] * .3)).normalize()).multiply(bq.setFromAxisAngle(UP, br(-.5, .5)));
  b.from = new THREE.Vector3(side * br(1.6, 3), -1.9, -4.2).applyMatrix4(camera.matrixWorld); b.axis = new THREE.Vector3(br(.5, 1), br(-.3, .3), side * br(.3, .8)).normalize(); b.spin = br(6, 10);
  b.live = true; b.t = b.blink = 0; b.stuck = false; b.g.visible = true; return b;
}
function groundAt(x, y, p) {                                   // screen position (-1..1, y up) to a place on the pile or floor
  ray.setFromCamera(ptr.set(x, y), camera); p.copy(ray.ray.origin); const d = ray.ray.direction; let i = 0; for (; i < 520 && p.z > -10 && p.y > heap(p.x, p.z); i++) p.addScaledVector(d, .08);
  if (p.y > heap(p.x, p.z) + .1 && d.y > -.02) p.copy(ray.ray.origin).addScaledVector(d, (1 - ray.ray.origin.z) / d.z);      // the sky: drop it straight below
  return p;
}
function tossAt(x, y) {
  const p = groundAt(x, y, new THREE.Vector3()); return throwBomb(Math.max(-12, Math.min(12, p.x)), Math.max(-10, Math.min(8, p.z)));
}
function bombUnder(x, y) { return bombs.find(b => b.live && b.stuck && (bv.copy(b.g.position).project(camera), Math.hypot((bv.x - x) * camera.aspect, bv.y - y) < .10)); }
function press() { const b = bombUnder(mouse.x, -mouse.y); if (b) explode(b); else tossAt(mouse.x, -mouse.y); held = true; heldIn = .35; }
for (const k of ["pointerup", "pointercancel", "blur"]) addEventListener(k, () => { held = false; });
addEventListener("keydown", e => { if (keyOf(e) === "b" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest("#panel"))) press(); });
addEventListener("keyup", e => { if (keyOf(e) === "b") held = false; });

function explode(b) {
  b.live = false; b.g.visible = false; const p = b.to; boomAt = time; boomPos.copy(p).y += .9; shake = Math.min(1, shake + .65); recent++; dentPile(); addBlast(p.x, p.z, .55); sim.blast(p.x, p.y, p.z, bombRnd);
  for (let i = 0; i < 14; i++) { const a = br(0, TAU), u = br(0, 1), h = Math.sqrt(1 - u * u), v = br(2, 7); puff(p.x, p.y + .3, p.z, Math.cos(a) * h * v, u * v, Math.sin(a) * h * v, { s0: .2, s1: br(.5, .95), grow: 6, life: br(.6, 1.4), drag: 4.2, rise: .15, op: .42 }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + br(-.2, .2), v = br(8, 11); puff(p.x, p.y + .15, p.z, Math.cos(a) * v, .4, Math.sin(a) * v, { s0: .2, s1: br(.45, .8), grow: 4, life: br(.7, 1.2), drag: 3.6, rise: .1, op: .3 }); }
  coinSpray({ x: p.x, y: p.y + .4, z: p.z }, Math.max(110, 330 - 28 * recent), 11.5, 1.5);      // it bursts into coins; the notes that fly are the pile's own
  for (const o of bombs) if (o.live && o.stuck && o.to.distanceTo(p) < 1.9) o.t = Math.max(o.t, BOMB.fly + BOMB.fuse + BOMB.burn - br(.07, .2));      // chain reaction
}
function resetBombs() { for (const b of bombs) { b.live = false; b.g.visible = false; } puffs.length = chips.length = 0; boomAt = lastScrap = -99; for (const b of U.uBlast.value) b.w = -99; clearScraps(); sinkTo = craterTo = shaped = 0; reserve = []; pullBack = 0; showerAt = -99; enter("grow"); dealShower(); }   // the pile was dealt anew
function runBombs(dt) {
  if (!shower) { dealShower(); enter("grow"); } recent *= Math.exp(-dt * .7);
  if (held && (heldIn -= dt) <= 0) { heldIn = BOMB.hold; tossAt(mouse.x + br(-.03, .03), -mouse.y + br(-.03, .03)); }
  runPile(dt); const since = time - boomAt;
  for (const b of bombs) { if (!b.live) continue; b.t += dt; b.to.y = heap(b.to.x, b.to.z) + LIFT; const u = Math.min(1, b.t / BOMB.fly), left = 1 - u, lit = b.t - BOMB.fly;
    b.g.position.lerpVectors(b.from, b.to, u); b.g.position.y += 4 * 1.5 * u * left; b.g.quaternion.setFromAxisAngle(b.axis, b.spin * left).multiply(b.q);
    if (u < 1) b.g.scale.setScalar(SIZE);
    else { if (!b.stuck) { b.stuck = true; shake = Math.max(shake, .12); }
      const j = Math.exp(-lit * 7) * Math.cos(lit * 26), burn = Math.max(0, lit - BOMB.fuse) / BOMB.burn, swell = burn * burn * (.12 + .04 * Math.sin(lit * 46));
      b.g.scale.set(SIZE * (1 + .16 * j + swell), SIZE * (1 - .34 * j + swell * 1.6), SIZE * (1 + .16 * j + swell)); if (lit >= BOMB.fuse + BOMB.burn) { explode(b); continue; } }
    b.blink += dt * (4 + 14 * Math.min(1, b.t / (BOMB.fly + BOMB.fuse + BOMB.burn)) ** 2); b.led.material.emissiveIntensity = b.blink % 1 < .45 ? 7 : .15; }
  flash.intensity = since < 1 ? 50 * Math.exp(-since * 9) : 0; flash.position.copy(boomPos); puffMat.uniforms.uLit.value = since < 1 ? Math.exp(-since * 9) : 0; scraps.visible = time - lastScrap < 13; shake *= Math.exp(-dt * 3.4);
  for (let i = puffs.length; i--;) { const p = puffs[i]; if ((p.age += dt) > p.life) { puffs.splice(i, 1); continue; } const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.rise * dt * 2; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; bv.set(p.x, p.y, p.z); p.far = bv.distanceToSquared(camera.position); }
  puffs.sort((a, b) => b.far - a.far);
  puffs.forEach((p, i) => { const u = p.age / p.life, s = p.s0 + (p.s1 - p.s0) * (1 - Math.exp(-p.grow * p.age)) + p.age * .12; puffP.setXYZW(i, p.x, Math.max(p.y, heap(p.x, p.z) + s * .3), p.z, s); puffQ.setXYZW(i, 0, p.op * Math.min(1, p.age * 30) * (1 - u) ** 1.2, p.seed, p.age); });
  puffGeo.instanceCount = puffs.length; puffMesh.visible = puffDepth.visible = puffs.length > 0; puffP.needsUpdate = puffQ.needsUpdate = true;
  runChips(dt);
}
function bombCamera() {                                        // shakes with the bursts; the focus stays on the pile (following bombs blurred everything else)
  if (shake < .004) return; const k = shake * shake * .022; camera.rotation.x += k * Math.sin(time * 61); camera.rotation.y += k * Math.sin(time * 53 + 1); camera.rotation.z += k * .8 * Math.sin(time * 47 + 2);
}

// Draw everything once into the real frame buffer at load, so the first burst does not stutter while the graphics card prepares it.
function warmUp() {
  const all = [twNotes, twCoins, twDust, chipMesh, puffMesh, puffDepth, scraps, ...bombs.map(b => b.g)], was = all.map(m => [m.visible, m.geometry && m.geometry.instanceCount]);
  all.forEach(m => { m.visible = true; if (m.geometry && m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = Math.max(1, Math.min(m.geometry.instanceCount, 1e4)); });
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera); renderer.getContext().finish();
  all.forEach((m, i) => { m.visible = was[i][0]; if (was[i][1] !== undefined) m.geometry.instanceCount = was[i][1]; });
}
