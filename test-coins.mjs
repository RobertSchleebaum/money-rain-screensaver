// node test-coins.mjs : physics checks without graphics
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const m = { exports: {} }; new Function('module', readFileSync(new URL('./coins.js', import.meta.url), 'utf8'))(m); const CoinSim = m.exports
const R = .27, H = .034; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
let bad = 0; const check = (n, ok, v = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, v); if (!ok) bad++ }
const flat = { ground: () => 0, slope: () => [0, 0], boxes: [] }
const run = (s, t) => { for (let i = 0; i < t / s.STEP; i++) s.step() }
{ const s = CoinSim(R, H, flat), c = s.add(0, 2, 0, [0, 1, 0], [0, 0, 0]); let low = 9, up = 0, hit = false; for (let i = 0; i < 700; i++) { s.step(); low = Math.min(low, c.y); if (c.touch) hit = true; if (hit) up = Math.max(up, c.vy) }
  check('flat drop bounces, then sleeps on its face', up > .5 && c.asleep && Math.abs(c.y - H) < .01, `rebound ${up.toFixed(2)} y ${c.y.toFixed(3)}`) }
{ const s = CoinSim(R, H, flat), c = s.add(0, R, 0, [0, 0, 1], [0, 0, -8]); c.vx = 8 * R; run(s, 1); check('rolls on its edge', c.x > 1 && Math.abs(c.az) > .7, `went ${c.x.toFixed(2)}`); run(s, 25); check('rolling coin finally lies down', c.asleep && Math.abs(c.ay) > .98, `ay ${c.ay.toFixed(2)} x ${c.x.toFixed(2)}`) }
{ const s = CoinSim(R, H, flat), a = s.add(0, H, 0, [0, 1, 0], [0, 0, 0]), b = s.add(-1.2, H, 0, [0, 1, 0], [0, 0, 0]); run(s, 1); s.wake(b); b.vx = 3; run(s, 1.5); check('sliding coin knocks a resting one', a.x > .1 && a.x - b.x > 2 * R - .02, `a ${a.x.toFixed(2)} b ${b.x.toFixed(2)}`) }
{ const s = CoinSim(R, H, flat), n = 8; for (let i = 0; i < n; i++) s.add(0, H + i * .1, 0, [0, 1, 0], [0, 0, 0]); run(s, 4); const ys = s.coins.map(c => c.y).sort((a, b) => a - b); check('stack of 8 stands', s.coins.every(c => c.asleep) && Math.abs(ys[n - 1] - H * (2 * n - 1)) < .05, `top ${ys[n - 1].toFixed(3)} ideal ${(H * (2 * n - 1)).toFixed(3)}`) }
{ const box = { x: 0, y: .15, z: 0, r: 1, u: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: [.85, .15, .385] }, s = CoinSim(R, H, { ...flat, boxes: [box] }), c = s.add(0, 2, 0, [0, 1, 0], [.5, 0, 0]); run(s, 5); check('lands on a cash bundle', c.y > .28, `y ${c.y.toFixed(2)}`) }
{ const hill = { ground: (x, z) => 2 * Math.exp(-(x * x + z * z) / 9), slope: (x, z) => { const g = 2 * Math.exp(-(x * x + z * z) / 9); return [-2 * x / 9 * g, -2 * z / 9 * g] }, boxes: [] }
  const s = CoinSim(R, H, hill); for (let i = 0; i < 400; i++) { const cl = i % 15, a = cl * 2.4, r = .5 + cl * .25, x = Math.cos(a) * r + (rnd() - .5) * .9, z = Math.sin(a) * r + (rnd() - .5) * .9; s.add(x, hill.ground(x, z) + .1 + Math.floor(i / 15) * .09, z, [0, 1, 0], [0, 0, 0]) }
  let t = performance.now(); run(s, 2.2); const settle = performance.now() - t; run(s, 8)
  const deep = s.coins.filter(c => c.y < hill.ground(c.x, c.z) - .05).length, nan = s.coins.some(c => !Number.isFinite(c.x + c.y + c.z + c.qw)), far = Math.max(...s.coins.map(c => Math.hypot(c.x, c.z)))
  check('400 coins on a hill settle', !nan && deep === 0 && s.awake < 12 && far < 15, `awake ${s.awake} under ground ${deep} farthest ${far.toFixed(1)} first 2.2 s took ${settle.toFixed(0)} ms`)
  s.blast(0, 2, 0, rnd); let worst = 0, sum = 0, n = 0, peak = 0; for (let i = 0; i < 180; i++) { t = performance.now(); s.step(); s.step(); s.step(); const d = performance.now() - t; worst = Math.max(worst, d); sum += d; n++; peak = Math.max(peak, s.awake) }
  check('blast is affordable per frame', sum / n < 6, `mean ${(sum / n).toFixed(1)} ms worst ${worst.toFixed(1)} ms, ${peak} coins awake`); run(s, 12); check('everything calms down again', s.awake < 12, `awake ${s.awake}`) }
process.exit(bad ? 1 : 0)
