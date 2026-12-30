// Draws the Aurel notes into ../notes/aurel/. Run: node aurelnotes/make.mjs   then: python3 build.py
import { createRequire } from "module"; import { writeFileSync, mkdirSync } from "fs"; import { fileURLToPath } from "url";
const { chromium } = createRequire(import.meta.url)("playwright"), at = p => fileURLToPath(new URL(p, import.meta.url)); mkdirSync(at("../notes/aurel"), { recursive: true });
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"] }), p = await b.newPage(); p.on("pageerror", e => console.log("ERR", e.message)); await p.goto("file://" + at("notes.html"));
for (let i = 0; i < 5; i++) { const { n, sides } = await p.evaluate(i => ({ n: SET[i].n, sides: make(i) }), i); sides.forEach((s, k) => writeFileSync(at(`../notes/aurel/${n}-${k ? "back" : "front"}.jpg`), Buffer.from(s.split(",")[1], "base64"))); }
await b.close(); console.log("10 images");
