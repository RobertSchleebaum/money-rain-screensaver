"use strict";
/* Rigid-body coins: thin discs against the pile, the cash bundles and each other.
   Sequential impulses at a fixed step; coins at rest fall asleep and only wake when something hits them.
   No dependencies, so it also runs in node (see test-coins.mjs). */
function CoinSim(R, H, world) {            // radius, half thickness, { ground(x, z), slope(x, z), boxes }
  const STEP = 1 / 180, G = 9.5, VMAX = 9, BOUNCE = .38, MU = .32, SLOP = .004, ITER = 6;
  const IA = 2 / (R * R), IP = 1 / (R * R / 4 + H * H / 3), CELL = R * 2 + .02;   // inverse inertia per unit mass
  const coins = [], pool = []; let nc = 0, acc = 0, awake = 0, moved = true;

  function add(x, y, z, axis, spin) {
    const c = { x, y, z, qx: 0, qy: 0, qz: 0, qw: 1, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, ax: 0, ay: 1, az: 0, asleep: false, calm: 0, sink: 0, touch: 0 };
    place(c, x, y, z, axis, spin); coins.push(c); return c;
  }
  function place(c, x, y, z, axis, spin) {   // axis: which way the face points; spin: angular velocity
    const [ax, ay, az] = axis; let w = 1 + ay, qx = az, qz = -ax; if (w < 1e-4) { w = 0; qx = 1; qz = 0; } const l = Math.hypot(qx, qz, w);
    Object.assign(c, { x, y, z, qx: qx / l, qy: 0, qz: qz / l, qw: w / l, vx: 0, vy: 0, vz: 0, wx: spin[0], wy: spin[1], wz: spin[2], sink: 0 }); setAxis(c); wake(c);
  }
  function setAxis(c) { c.ax = 2 * (c.qx * c.qy - c.qw * c.qz); c.ay = 1 - 2 * (c.qx * c.qx + c.qz * c.qz); c.az = 2 * (c.qy * c.qz + c.qw * c.qx); }
  function wake(c) { c.asleep = false; c.calm = 0; }
  const near = (c, r, f) => { for (const o of coins) if (o !== c && Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) < r) f(o); };

  // ---- contacts ----
  function contact(a, b, px, py, pz, nx, ny, nz, depth) {     // normal points from b (or the world) towards a
    const k = pool[nc] || (pool[nc] = {}); nc++;
    k.a = a; k.b = b; k.nx = nx; k.ny = ny; k.nz = nz; k.jn = k.j1 = k.j2 = 0;
    k.rx = px - a.x; k.ry = py - a.y; k.rz = pz - a.z; if (b) { k.sx = px - b.x; k.sy = py - b.y; k.sz = pz - b.z; }
    if (Math.abs(nx) < .7) { const l = Math.hypot(ny, nz); k.tx = 0; k.ty = nz / l; k.tz = -ny / l; } else { const l = Math.hypot(nx, nz); k.tx = nz / l; k.ty = 0; k.tz = -nx / l; }
    k.ux = ny * k.tz - nz * k.ty; k.uy = nz * k.tx - nx * k.tz; k.uz = nx * k.ty - ny * k.tx;
    k.mn = 1 / mass(k, nx, ny, nz); k.m1 = 1 / mass(k, k.tx, k.ty, k.tz); k.m2 = 1 / mass(k, k.ux, k.uy, k.uz);
    const vn = rel(k, nx, ny, nz); k.goal = Math.max(Math.min(.8, Math.max(0, depth - SLOP) * 22), vn < -.7 ? -vn * BOUNCE : 0);
    a.touch++; if (b) b.touch++;
  }
  function inv(c, rx, ry, rz, dx, dy, dz) { const x = ry * dz - rz * dy, y = rz * dx - rx * dz, z = rx * dy - ry * dx, s = c.ax * x + c.ay * y + c.az * z; return 1 + IP * (x * x + y * y + z * z) + (IA - IP) * s * s; }
  function mass(k, dx, dy, dz) { return (k.a.asleep ? 0 : inv(k.a, k.rx, k.ry, k.rz, dx, dy, dz)) + (k.b && !k.b.asleep ? inv(k.b, k.sx, k.sy, k.sz, dx, dy, dz) : 0); }
  function rel(k, dx, dy, dz) {
    const a = k.a, b = k.b; let s = (a.vx + a.wy * k.rz - a.wz * k.ry) * dx + (a.vy + a.wz * k.rx - a.wx * k.rz) * dy + (a.vz + a.wx * k.ry - a.wy * k.rx) * dz;
    if (b) s -= (b.vx + b.wy * k.sz - b.wz * k.sy) * dx + (b.vy + b.wz * k.sx - b.wx * k.sz) * dy + (b.vz + b.wx * k.sy - b.wy * k.sx) * dz; return s;
  }
  function kick(c, rx, ry, rz, dx, dy, dz, j) {
    if (c.asleep) return; c.vx += dx * j; c.vy += dy * j; c.vz += dz * j;
    const x = (ry * dz - rz * dy) * j, y = (rz * dx - rx * dz) * j, z = (rx * dy - ry * dx) * j, s = (c.ax * x + c.ay * y + c.az * z) * (IA - IP);
    c.wx += x * IP + c.ax * s; c.wy += y * IP + c.ay * s; c.wz += z * IP + c.az * s;
  }
  function push(k, dx, dy, dz, j) { kick(k.a, k.rx, k.ry, k.rz, dx, dy, dz, j); if (k.b) kick(k.b, k.sx, k.sy, k.sz, dx, dy, dz, -j); }

  // Four points of the disc edge, starting with the exact lowest one along n, so it rolls smoothly.
  const P = new Float64Array(15);
  function edge(c, nx, ny, nz, rad = R) {
    const s = c.ax * nx + c.ay * ny + c.az * nz; let dx = c.ax * s - nx, dy = c.ay * s - ny, dz = c.az * s - nz, l = Math.hypot(dx, dy, dz);
    if (l < 1e-5) { if (Math.abs(c.ax) < .7) { dx = 0; dy = c.az; dz = -c.ay; } else { dx = c.az; dy = 0; dz = -c.ax; } l = Math.hypot(dx, dy, dz); }
    dx *= rad / l; dy *= rad / l; dz *= rad / l; const h = s > 0 ? -H : H, x = c.x + c.ax * h, y = c.y + c.ay * h, z = c.z + c.az * h;
    const ex = c.ay * dz - c.az * dy, ey = c.az * dx - c.ax * dz, ez = c.ax * dy - c.ay * dx;
    P[0] = x + dx; P[1] = y + dy; P[2] = z + dz; P[3] = x - dx; P[4] = y - dy; P[5] = z - dz; P[6] = x + ex; P[7] = y + ey; P[8] = z + ez; P[9] = x - ex; P[10] = y - ey; P[11] = z - ez;
  }
  function vsGround(c) {
    if (c.y - R - H > world.ground(c.x, c.z) + .6) return;
    const s = world.slope(c.x, c.z), l = Math.hypot(s[0], 1, s[1]), nx = -s[0] / l, ny = 1 / l, nz = -s[1] / l; edge(c, nx, ny, nz);
    for (let i = 0; i < 12; i += 3) { const d = (world.ground(P[i], P[i + 2]) - P[i + 1]) * ny; if (d > 0) contact(c, null, P[i], P[i + 1], P[i + 2], nx, ny, nz, d); }
  }
  function vsBox(c, b) {                                        // b: centre, three unit axes, half sizes
    const dx = c.x - b.x, dy = c.y - b.y, dz = c.z - b.z; if (dx * dx + dy * dy + dz * dz > (b.r + R) ** 2) return;
    let best = -1e9, n = null; const loc = [0, 0, 0];
    for (let i = 0; i < 3; i++) { const u = b.u[i], q = loc[i] = dx * u[0] + dy * u[1] + dz * u[2], e = Math.abs(q) - b.h[i]; if (e > best) { best = e; const s = Math.sign(q) || 1; n = [u[0] * s, u[1] * s, u[2] * s, b.h[i], i]; } }
    if (best > R + H) return; edge(c, n[0], n[1], n[2]);
    for (let i = 0; i < 12; i += 3) {
      const x = P[i] - b.x, y = P[i + 1] - b.y, z = P[i + 2] - b.z, d = n[3] - (x * n[0] + y * n[1] + z * n[2]); if (d <= 0 || d > n[3]) continue;
      let inside = true; for (let j = 0; j < 3; j++) if (j !== n[4]) { const u = b.u[j]; if (Math.abs(x * u[0] + y * u[1] + z * u[2]) > b.h[j]) inside = false; }
      if (inside) contact(c, null, P[i], P[i + 1], P[i + 2], n[0], n[1], n[2], d);
    }
  }
  function discPoints(a, b) {                                   // edge points of a that are inside disc b
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, s = dx * b.ax + dy * b.ay + dz * b.az < 0 ? -1 : 1, nx = b.ax * s, ny = b.ay * s, nz = b.az * s;
    edge(a, nx, ny, nz, R * .88); const t = dx * a.ax + dy * a.ay + dz * a.az; let ex = a.ax * t - dx, ey = a.ay * t - dy, ez = a.az * t - dz; const l = Math.hypot(ex, ey, ez) || 1;
    P[12] = a.x + ex / l * R; P[13] = a.y + ey / l * R; P[14] = a.z + ez / l * R;       // the point facing b's centre: edge-to-edge hits
    let hit = false;
    for (let i = 0; i < 15; i += 3) {
      const x = P[i] - b.x, y = P[i + 1] - b.y, z = P[i + 2] - b.z, q = x * nx + y * ny + z * nz, rx = x - nx * q, ry = y - ny * q, rz = z - nz * q, r = Math.hypot(rx, ry, rz);
      const face = H - q, side = R - r; if (side <= 0 || face <= 0 || q < -H) continue; hit = true;
      if (side < face && r > .01) add2(a, b, i, rx / r, ry / r, rz / r, side); else add2(a, b, i, nx, ny, nz, face);
    }
    return hit;
  }
  function add2(a, b, i, nx, ny, nz, d) { contact(a, b, P[i], P[i + 1], P[i + 2], nx, ny, nz, d); }
  function vsCoin(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; if (dx * dx + dy * dy + dz * dz > 4 * R * R + .01) return;
    // a hard enough knock wakes a sleeper; a gentle touch treats it as part of the pile
    const v = Math.hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz), before = nc;
    if (v > .45 && (a.asleep || b.asleep)) { const sa = a.asleep, sb = b.asleep; a.asleep = b.asleep = false; discPoints(a, b); discPoints(b, a); if (nc > before) { a.calm = sa ? 0 : a.calm; b.calm = sb ? 0 : b.calm; } else { a.asleep = sa; b.asleep = sb; } return; }
    discPoints(a, b); discPoints(b, a);
  }

  // ---- step ----
  const grid = new Map(), key = (i, j, k) => (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512);
  function step() {
    const dt = STEP; nc = 0; awake = 0; grid.clear();
    for (const c of coins) {
      if (c.sink > 0) { c.sink += dt; c.y -= dt * .35; moved = true; continue; }
      c.touch = 0; c.i = Math.floor(c.x / CELL); c.j = Math.floor(c.y / CELL); c.k = Math.floor(c.z / CELL);
      const h = key(c.i, c.j, c.k), g = grid.get(h); if (g) g.push(c); else grid.set(h, [c]);
      if (!c.asleep) { awake++; c.vy -= G * dt; const s = Math.hypot(c.vx, c.vy, c.vz); if (s > VMAX) { const f = VMAX / s; c.vx *= f; c.vy *= f; c.vz *= f; } }
    }
    if (!awake) return;
    for (const c of coins) {
      if (c.sink > 0 || c.asleep) continue; vsGround(c); for (const b of world.boxes) vsBox(c, b);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const g = grid.get(key(c.i + i, c.j + j, c.k + k)); if (g) for (const o of g) if (o !== c && (o.asleep || o.id > c.id)) vsCoin(c, o); }
    }
    for (let it = 0; it < ITER; it++) for (let i = 0; i < nc; i++) {
      const k = pool[i], n0 = k.jn; k.jn = Math.max(0, n0 + (k.goal - rel(k, k.nx, k.ny, k.nz)) * k.mn); push(k, k.nx, k.ny, k.nz, k.jn - n0);
      const m = MU * k.jn, a0 = k.j1, b0 = k.j2; k.j1 = Math.max(-m, Math.min(m, a0 - rel(k, k.tx, k.ty, k.tz) * k.m1)); push(k, k.tx, k.ty, k.tz, k.j1 - a0);
      k.j2 = Math.max(-m, Math.min(m, b0 - rel(k, k.ux, k.uy, k.uz) * k.m2)); push(k, k.ux, k.uy, k.uz, k.j2 - b0);
    }
    for (const c of coins) {
      if (c.asleep || c.sink > 0) continue; moved = true;
      const f = c.touch ? 1 - 1.6 * dt : 1 - .1 * dt; c.wx *= f; c.wy *= f; c.wz *= f; if (c.touch) { const g = 1 - .5 * dt; c.vx *= g; c.vz *= g; }
      const w = Math.hypot(c.wx, c.wy, c.wz); if (w > 40) { const g = 40 / w; c.wx *= g; c.wy *= g; c.wz *= g; }
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      const h = dt / 2, { qx, qy, qz, qw } = c; let x = qx + h * (c.wx * qw + c.wy * qz - c.wz * qy), y = qy + h * (c.wy * qw + c.wz * qx - c.wx * qz), z = qz + h * (c.wz * qw + c.wx * qy - c.wy * qx), q = qw - h * (c.wx * qx + c.wy * qy + c.wz * qz);
      const l = Math.hypot(x, y, z, q); c.qx = x / l; c.qy = y / l; c.qz = z / l; c.qw = q / l; setAxis(c);
      if (c.touch && c.vx * c.vx + c.vy * c.vy + c.vz * c.vz < .02 && w * w < .5) { c.calm += dt; if (c.calm > .35 && c.touch < 2) { c.wx += c.az * 2; c.wz -= c.ax * 2; c.calm = 0; }   // balanced on its edge: tip it
        else if (c.calm > .35) { c.asleep = true; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = 0; } } else c.calm = 0;
    }
  }
  return {
    coins, STEP, step, wake, place,
    add(...a) { const c = add(...a); c.id = coins.length; return c; },
    clear() { coins.length = 0; acc = 0; moved = true; },
    advance(dt) { acc = Math.min(acc + dt, STEP * 8); const end = performance.now() + 5;   // too much to do: slow motion, not dropped frames
      while (acc >= STEP) { step(); acc -= STEP; if (performance.now() > end) { acc = 0; break; } } },
    bury(c) { c.sink = 1e-3; c.asleep = true; near(c, R * 2.2, wake); },         // sinks out of sight before it is reused
    blast(x, y, z, rnd) { for (const c of coins) { const dx = c.x - x, dz = c.z - z, r2 = dx * dx + dz * dz, k = Math.exp(-r2 * .22); if (k < .04 || c.sink > 0 || c.y > y + 3) continue;
      const r = Math.sqrt(r2) + .3; wake(c); c.vy += k * (5 + 2.5 * rnd()); c.vx += dx / r * k * 3; c.vz += dz / r * k * 3; c.wx += (rnd() - .5) * 26 * k; c.wz += (rnd() - .5) * 26 * k; } },
    get awake() { return awake; }, get contacts() { return nc; },
    takeMoved() { const m = moved; moved = false; return m; },
  };
}
if (typeof module !== "undefined") module.exports = CoinSim;
