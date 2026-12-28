"use strict";
/* TORNADO: a second mode. Notes, coins and gold dust spiral in over the pile, climb a leaning funnel and are thrown out at the top.
   The path is a closed-form function of time in the vertex shader; real coins and flying coins near it are pushed on the CPU.
   It follows the mouse, and wanders on its own when nobody steers. */
Object.assign(U, { uTw: { value: new THREE.Vector4(0, 0, 0, 12) }, uTop: { value: new THREE.Vector2() } });      // foot x, z, power, height; where the top is
const TWIST = MOTION + /* glsl */`
uniform vec4 uTw; uniform vec2 uTop;
vec2 axisAt(float h) { return mix(uTw.xy, uTop, pow(h, 1.4)) + h * vec2(sin(uTime * 1.1 - h * 5.), cos(uTime * .8 - h * 4.)) * .7; }
float floorAt(vec2 p) { vec2 q = p / uPile.xy; return uPile.z * (1. - uPile.w) * exp(-dot(q, q)) + .16; }
// a: start, period, share of the power it needs, spread.  Radius ~ .5 + x * x, so the angle (speed / radius, summed) is an arctangent: fast at the neck, slow outside.
vec3 path(vec4 a, float top, out float ang, out float h, out float vis) {
  float u = fract(uTime / a.y + a.x), x = (u - .25) / .75, k = x < 0. ? 7. : 2.65; ang = a.w * 99. + a.x * 40. + 8.75 * a.y * atan(k * x) / k;
  float hh = pow(max(x, 0.), 1.25); h = hh * top; float R = (x < 0. ? .38 + 46. * x * x : .38 + 5.6 * pow(h, 1.75)) * (.55 + .8 * a.w) + 2.5 * smoothstep(.8, 1., u);
  vec2 c = axisAt(h), p = c + R * vec2(cos(ang), sin(ang)); vis = smoothstep(0., .06, u) * (1. - smoothstep(.9, 1., u)) * smoothstep(a.z, a.z + .12, uTw.z * 1.12);
  return vec3(p.x, mix(floorAt(p), floorAt(c), smoothstep(0., .08, h)) + uTw.w * h * (.45 + .55 * uTw.z) + .3 * a.w * smoothstep(-.33, 0., x), p.y); }
`;
const TW_NOTE = TWIST + /* glsl */`
uniform float uTall[${ROWS}], uSoft[${ROWS}];
void noteAt(vec3 p, out vec3 pos, out vec3 nrm) {
  float ang, h, vis; pos = path(iA, iB.x, ang, h, vis); int kind = int(iC.z + .5); p.z *= uTall[kind];
  vec3 N = vec3(cos(ang), 0., sin(ang)), T = normalize(vec3(-sin(ang), .25, cos(ang))); N = normalize(N - T * dot(N, T));
  float f = uTime * (2. + 3. * iC.x) + iC.y * 40., wild = iC.x > .6 ? uTime * (2. + 4. * iC.y) + iC.y * 20. : .9 * sin(f);
  mat3 M = mat3(T, N, cross(T, N)) * rotAxis(vec3(0., 1., 0.), (iC.y - .5) * 2.2 + .5 * sin(f * .6)) * rotAxis(vec3(1., 0., 0.), wild + iC.y * 1.5) * rotAxis(vec3(0., 0., 1.), .5 * sin(f * .8 + 2.));
  float c = (.35 + .5 * sin(f + 1.) + .25 * sin(uTime * 8. + iC.x * 30.)) * uSoft[kind]; c = abs(c) < .001 ? .001 : c;
  vec3 l = vec3(sin(c * p.x) / c, (1. - cos(c * p.x)) / c, p.z); pos += M * l * vis * iB.y * clearLens(pos, 1.); nrm = M * vec3(-sin(c * p.x), cos(c * p.x), 0.); }`;
const TW_COIN = TWIST + /* glsl */`
void coinAt(vec3 p, vec3 n0, out vec3 pos, out vec3 nrm) { float ang, h, vis; pos = path(iA, iB.x, ang, h, vis);
  mat3 M = rotAxis(normalize(vec3(iC.x - .5, .3, iC.y - .5)), uTime * (5. + 9. * iC.x) + iC.y * 40.); pos += M * p * vis * iB.y * clearLens(pos, 1.); nrm = M * n0; }`;

const TW = { notes: 1700, coins: 1100, dust: 9000, tall: 10.5 };
const twBase = new THREE.PlaneGeometry(NW, NH, 10, 2); twBase.rotateX(-Math.PI / 2);
const twNoteMat = noteMat.clone(); twNoteMat.customProgramCacheKey = () => "twnote"; twNoteMat.onBeforeCompile = s => { noteMat.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace(NOTE_MOTION, () => TW_NOTE); };
const twCoinMat = patch(chipMat.clone(), "twcoin", TW_COIN, "coinAt(position, normal, mPos, mNrm);");
const twNotes = addMoving(twBase, twNoteMat, "twnote", TW_NOTE, "noteAt(position, mPos, mNrm);"), twCoins = addMoving(chipBase, twCoinMat, "twcoin", TW_COIN, "coinAt(position, normal, mPos, mNrm);");
const twDust = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: window.__dust.material.uniforms.uPx },
  vertexShader: TWIST + "\nuniform float uPx; varying float a; void main() { float ang, h, vis; vec3 q = path(iA, iB.x, ang, h, vis); vec4 v = modelViewMatrix * vec4(q, 1.); a = vis * iB.y * (.5 + .5 * sin(uTime * 5. + iC.x * 90.)); gl_PointSize = uPx * (.02 + .04 * iC.y) / -v.z; gl_Position = projectionMatrix * v; }",
  fragmentShader: "varying float a; void main() { gl_FragColor = vec4(vec3(1., .74, .34) * a * smoothstep(.5, .05, length(gl_PointCoord - .5)), 1.); }" }));
twDust.frustumCulled = false; scene.add(twDust);
{ const n = TW.dust, r = mulberry32(99), g = twDust.geometry, A = [], B = [], C = []; for (let i = 0; i < n; i++) { A.push(r(), 3.5 + 5 * r(), r(), r()); B.push(1, .5 + .7 * r(), 0, 0); C.push(r(), r(), 0, 0); }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); [["iA", A], ["iB", B], ["iC", C]].forEach(([k, v]) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), 4))); }
const twLight = new THREE.PointLight(0xffd9a0, 0, 16, 1.4); scene.add(twLight);

const tw = { x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, power: 0, steerAt: -99, fling: 0, goal: new THREE.Vector3() };
let twFor = null;
function dealTwister() {
  const list = (n, f) => Array.from({ length: Math.round(n) }, f);
  const N = list(TW.notes * Math.min(1.6, CFG.falling ** .5), () => [[rnd(), 6 + 5 * rnd(), rnd(), rnd()], [.45 + .55 * Math.sqrt(rnd()), .75 + .25 * rnd(), 0, 0], [rnd(), rnd(), row(), 0]]);
  const K = list(TW.coins * CFG.gold, () => [[rnd(), 4 + 4 * rnd(), rnd(), rnd()], [.25 + .6 * rnd(), .8 + .35 * rnd(), 0, 0], [rnd(), rnd(), 0, 0]]);
  for (const [m, base, l] of [[twNotes, twBase, N], [twCoins, chipBase, K]]) { if (m.geometry !== base) m.geometry.dispose(); m.geometry = instanced(base, l); }
  twFor = noteList;
}
addEventListener("pointermove", () => { tw.steerAt = time; });
function runTwister(dt) {
  const want = CFG.mode === "tornado" ? 1 : 0; if (twFor !== noteList) dealTwister();
  if (want && tw.power === 0) { tw.x = tw.tx = 0; tw.z = tw.tz = 0; tw.vx = tw.vz = 0; }
  if (!want && tw.power > .6 && time - showerAt > 20) rainMore();                                  // what went up comes down again
  tw.power += Math.sign(want - tw.power) * Math.min(Math.abs(want - tw.power), dt / (want ? 4.5 : 3)); const P = ramp(0, 1, tw.power), on = P > .001;
  if (on) {
    if (time - tw.steerAt < 5) { groundAt(mouse.x, -mouse.y, tw.goal); } else tw.goal.set((U.uCat.value.z > 0 ? 7.5 : 4.2) * Math.sin(time * .21), 0, 1 + 2.6 * Math.sin(time * .33 + 1));
    const gx = Math.max(-11, Math.min(11, tw.goal.x)), gz = Math.max(U.uCat.value.z > 0 ? -.2 : -6, Math.min(4.5, tw.goal.z)), k = 7 * dt, d = Math.exp(-3.8 * dt);
    tw.vx = (tw.vx + (gx - tw.x) * k) * d; tw.vz = (tw.vz + (gz - tw.z) * k) * d; const v = Math.hypot(tw.vx, tw.vz), f = v > 9 ? 9 / v : 1; tw.x += tw.vx * f * dt; tw.z += tw.vz * f * dt;
    const lag = 1 - Math.exp(-dt * .75); tw.tx += (tw.x - tw.tx) * lag; tw.tz += (tw.z - tw.tz) * lag;      // the top trails behind the foot
    shake = Math.max(shake, .16 * P); quiet = Math.min(quiet, 1);
    // coins lying in the pile: a few are ripped loose, all loose ones near the foot are dragged round and up
    for (const c of sim.coins) { const dx = c.x - tw.x, dz = c.z - tw.z, r = Math.hypot(dx, dz) + .05; if (r > 2.4 || c.sink) continue; const g = P * ramp(2.4, .5, r);
      if (c.asleep) { if (sim.awake > 60 || bombRnd() > g * dt * 1.6) continue; sim.wake(c); c.vy += 3 + 3 * bombRnd(); c.wx += br(-9, 9); c.wz += br(-9, 9); }
      if (c.y > 5) continue; c.vx += (-dz / r * 26 - dx / r * 12) * g * dt; c.vz += (dx / r * 26 - dz / r * 12) * g * dt; c.vy += 11 * g * dt; }
    for (const c of chips) { if (c.rest || c.y > 9) continue; const dx = c.x - tw.x, dz = c.z - tw.z, r = Math.hypot(dx, dz) + .1; if (r > 4.5) continue; const g = P * ramp(4.5, 1, r); c.vx += (-dz / r * 30 - dx / r * 17) * g * dt; c.vz += (dx / r * 30 - dz / r * 17) * g * dt; c.vy += 14 * g * dt; }
    for (tw.fling += dt * 34 * P * CFG.bits; tw.fling > 1; tw.fling--) { if (chips.length >= CHIPS) continue; const a = br(0, TAU), h = br(.25, .8), r = .4 + 5.6 * h ** 1.75, v = br(4, 7), q = br(0, TAU), m = h ** 1.4;      // coins torn out of the wall of the funnel
      chips.push({ x: tw.x + (tw.tx - tw.x) * m + r * Math.cos(a), y: heap(tw.x, tw.z) + TW.tall * h, z: tw.z + (tw.tz - tw.z) * m + r * Math.sin(a), vx: -Math.sin(a) * v + Math.cos(a) * 2, vy: br(0, 2.5), vz: Math.cos(a) * v + Math.sin(a) * 2, ax: Math.cos(q), az: Math.sin(q), turn: q, spin: br(7, 20), size: br(.5, .85), rest: 0, stay: br(1.5, 4), flat: 0 }); }
  }
  twNotes.visible = twDust.visible = on; twCoins.visible = on && CFG.gold > 0; U.uTw.value.set(tw.x, tw.z, P, TW.tall); U.uTop.value.set(tw.tx, tw.tz);
  twLight.intensity = 34 * P; twLight.position.set(tw.x, heap(tw.x, tw.z) + 3.4, tw.z);
}
function setMode(m) { CFG.mode = m; tw.steerAt = -99; changed(false); fillPanel(); }
