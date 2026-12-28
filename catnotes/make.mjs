// Draws the lucky cat notes into ../notes/cat/ and the world money into ../notes/world/. Run: python3 build.py, then node catnotes/make.mjs, then python3 build.py again
import { createRequire } from "module"; import { readFileSync, writeFileSync, mkdirSync } from "fs"; import { fileURLToPath } from "url";
const { chromium } = createRequire(import.meta.url)("playwright"), at = p => fileURLToPath(new URL(p, import.meta.url));
const version = readFileSync(at("../VERSION"), "utf8").trim();
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"] }), p = await (await b.newContext({ viewport: { width: 800, height: 400 }, bypassCSP: true })).newPage(); p.on("pageerror", e => console.log("ERR", e.message));
await p.goto("file://" + at(`../dist/money-rain-${version}/money-rain.html`) + "?seed=7&t=20"); await p.waitForFunction("window.__ready"); await p.evaluate("CFG.scene='cat';frame3d(20)"); await p.addScriptTag({ path: at("art.js") });
const save = (dir, set) => { mkdirSync(at(`../notes/${dir}`), { recursive: true }); for (const k in set) writeFileSync(at(`../notes/${dir}/${k}.${set[k].startsWith("data:image/png") ? "png" : "jpg"}`), Buffer.from(set[k].split(",")[1], "base64")); return Object.keys(set).length; };
const what = process.argv[2] || "all"; let n = 0;      // node catnotes/make.mjs [cat | world]
if (what !== "world") n += save("cat", await p.evaluate("makeCatNotes()"));
if (what !== "cat") { const { icon, ...set } = await p.evaluate("makeCatNotes(true)"); n += save("world", set); writeFileSync(at("../release/icon.png"), Buffer.from(icon.split(",")[1], "base64")); }
console.log(n, "images, errors:", await p.evaluate("__errs.length")); await b.close();
