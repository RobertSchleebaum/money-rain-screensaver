// Photographs the pile in every background for the CPU version, and notes where the camera stood. Run: python3 build.py && node cpu/make.mjs && python3 build.py
import { createRequire } from "module"; import { readFileSync, writeFileSync } from "fs"; import { fileURLToPath } from "url";
const { chromium } = createRequire(import.meta.url)("playwright"), at = p => fileURLToPath(new URL(p, import.meta.url)), version = readFileSync(at("../VERSION"), "utf8").trim();
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 2400, height: 1004 } }); p.on("pageerror", e => console.log("ERR", e.message));
await p.goto("file://" + at(`../dist/money-rain-${version}/money-rain.html`) + "?seed=7&t=36&scale=1"); await p.waitForFunction("window.__ready"); const out = {};
for (const s of await p.evaluate("CHOICES.scene.filter(s => s !== 'own')")) {
  const m = await p.evaluate(s => { CFG.care = 0; CFG.scene = s; deal(3000); for (let i = 0; i < 400; i++) sim.step(); showCoins(); notes.geometry = instanced(noteBase, noteList.map(([a, b, c]) => [a, [b[0], b[1], 0, 0], c]).filter((_, i) => i % 7 < 6)); document.getElementById("ui").style.display = "none"; for (let i = 0; i < 3; i++) frame3d(36);      // every note lies still
    return new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements.map(v => +v.toFixed(5)); }, s);
  await p.waitForTimeout(150); await p.evaluate("frame3d(36)"); await p.screenshot({ path: at(`pictures/${s}.jpg`), type: "jpeg", quality: 80 }); out[s] = m; }
writeFileSync(at("cameras.json"), JSON.stringify(out) + "\n"); await b.close(); console.log(Object.keys(out).length, "pictures");
