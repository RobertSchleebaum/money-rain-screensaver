// node test-release.mjs [folder for pictures] : checks the finished public file in a real browser
import { createRequire } from "module"; import { readFileSync, mkdirSync } from "fs"; import { fileURLToPath } from "url";
const { chromium } = createRequire(import.meta.url)("playwright"), at = p => fileURLToPath(new URL(p, import.meta.url));
const version = readFileSync(at("VERSION"), "utf8").trim(), url = "file://" + at(`dist/money-rain-${version}/money-rain.html`), shots = process.argv[2]; if (shots) mkdirSync(shots, { recursive: true });
let bad = 0; const check = (n, ok, v = "") => { console.log(ok ? "ok  " : "FAIL", n, v); if (!ok) bad++; };
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"] });
async function open(query = "", { locale = "en-US", saved, w = 1280, h = 720, init } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale }), p = await c.newPage(); p.errs = []; p.net = [];
  p.on("pageerror", e => p.errs.push(e.message)); p.on("request", r => { if (!/^(data|blob):/.test(r.url()) && r.url().split("?")[0] !== url) p.net.push(r.url()); });
  if (saved !== undefined) await p.addInitScript(s => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem("money", s); } }, saved); if (init) await p.addInitScript(init);
  await p.goto(url + query); await p.waitForFunction("window.__ready", null, { timeout: 60000 }); p.all = async () => [...p.errs, ...await p.evaluate("__errs")]; return p; }

await Promise.all([
(async () => {
{ const p = await open("?seed=7&t=60"); const scenes = await p.evaluate("CHOICES.scene"), kinds = await p.evaluate("PICKS.map(d => d.id)");
  check("only our own notes", await p.evaluate("NOTES.every(d => d.ours || d.id === 'cat' || d.id === 'lux') && Object.keys(SCANS).every(k => /^(world|cat|badge)/.test(k))"), kinds.length + " currencies");
  check("every background has a name and exists", await p.evaluate("CHOICES.scene.length === Object.keys(SCENES).length && CHOICES.scene.every(k => SCENES[k] && WORDS.includes(k))"), scenes.length);
  for (const s of scenes) { await p.evaluate(s => { setScene(s); return new Promise(r => setTimeout(r, 250)); }, s); await p.evaluate("frame3d(60)"); const e = await p.all(); check("background " + s, !e.length, e[0] || ""); if (shots) await p.screenshot({ path: `${shots}/scene-${s}.png` }); }
  check("no network requests", !p.net.length, p.net[0] || ""); await p.context().close(); }
})(),
(async () => {
{ const p = await open("?seed=7&t=60"), langs = await p.evaluate("Object.keys(LANGS)");
  check("no word missing in any language", await p.evaluate("Object.values(LANGS).every(l => l.length === WORDS.length + 1 && l.every(w => w.trim()))"), langs.length + " languages"); await p.keyboard.press("s");
  for (const l of langs) { await p.selectOption("#lang", l); const r = await p.evaluate(() => { const o = []; for (const e of document.querySelectorAll("#panel button, #panel span, #panel h2, #panel p, #panel label")) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") o.push(e.textContent); const P = document.getElementById("panel"); if (P.scrollWidth > P.clientWidth) o.push("panel"); return { o, lang: document.documentElement.lang, dir: document.getElementById("ui").dir, names: [...document.querySelectorAll("#money span")].map(e => e.textContent) }; });
    check("language " + l, !r.o.length && r.lang === l && r.dir === (l === "ar" ? "rtl" : "ltr") && r.names.every(Boolean) && new Set(r.names).size === r.names.length, r.o.join(" | ") || r.names.slice(0, 2).join(", ")); if (shots) { await p.setViewportSize({ width: 380, height: 1750 }); await p.locator("#ui").screenshot({ path: `${shots}/lang-${l}.png` }); await p.setViewportSize({ width: 1280, height: 720 }); } }
  await p.reload(); await p.waitForFunction("window.__ready"); check("language choice is remembered", await p.evaluate("CFG.lang") === langs.at(-1)); await p.context().close(); }
})(),
(async () => {
for (const [locale, want] of [["de-AT", "de"], ["zh-TW", "zh-Hant"], ["zh-CN", "zh-Hans"], ["pt-BR", "pt"], ["ar-EG", "ar"], ["fi-FI", "en"]]) { const p = await open("?t=5", { locale }); check("automatic language " + locale, await p.evaluate("langNow") === want, await p.title()); await p.context().close(); }
})(),
(async () => {
for (const [n, saved] of [["damaged", "{{{"], ["null", "null"], ["a list", "[1,2]"], ["hostile", JSON.stringify({ pile: 1e9, falling: "x", gold: -5, scene: "__proto__", mode: "constructor", lang: "toString", off: ["<img src=x onerror=alert(1)>", 5, null], evil: 1 }).replace("{", '{"__proto__":{"bits":99},')]]) {
  const p = await open("?t=5&count=1e99&scale=-4&seed=abc", { saved }), c = await p.evaluate("CFG"), e = await p.all(); check("saved settings: " + n, !e.length && c.pile <= 1.8 && c.falling === 1 && c.gold >= 0 && c.scene === "studio" && c.mode === "rain" && c.lang === "auto" && c.bits === 1 && !c.off.length && !("evil" in c), e[0] || ""); await p.context().close(); }
})(),
(async () => {
{ const p = await open("?t=5"); const r = await p.evaluate(async () => { const s = document.createElement("script"); s.textContent = "window.hacked = 1"; document.head.append(s); const d = document.createElement("div"); d.innerHTML = "<img src=x onerror='window.hacked = 2'>"; document.body.append(d); let net = "blocked"; try { await fetch("https://example.com/"); net = "open"; } catch (e) { } const ev = await new Promise(r => setTimeout(() => { try { (0, eval)("1"); r("open"); } catch (e) { r("blocked"); } }, 50));      // in a task of its own: the test tool may bypass the ban inside its own call
    await new Promise(r => setTimeout(r, 300)); return { hacked: window.hacked, net, ev, debug: typeof window.__seek }; });
  check("injected code, eval and network are blocked", !r.hacked && r.net === "blocked" && r.ev === "blocked", JSON.stringify(r)); check("test handles are hidden", r.debug === "undefined"); await p.context().close(); }
})(),
(async () => {
{ const p = await open("?seed=7"); const key = (key, code) => p.evaluate(([key, code]) => { dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true })); dispatchEvent(new KeyboardEvent("keyup", { key, code, bubbles: true })); }, [key, code]).catch(e => check("key " + key, false, e.message));
  await p.evaluate("document.body.focus()"); await p.keyboard.press("n"); check("N: next background", await p.evaluate("CFG.scene") === "cat"); await p.evaluate(() => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "т", code: "KeyN", bubbles: true }))); check("shortcuts on a Russian keyboard", await p.evaluate("CFG.scene") === "deluxe"); await p.keyboard.press("Control+n").catch(() => { }); check("Ctrl+N is left to the browser", await p.evaluate("CFG.scene") === "deluxe");
  await p.keyboard.press("t"); await p.waitForTimeout(1500); check("T: tornado", await p.evaluate("CFG.mode") === "tornado"); await p.keyboard.press("t"); await p.keyboard.press("v"); await p.keyboard.press("b"); await p.mouse.click(640, 500); await p.waitForTimeout(3000); await p.keyboard.press("s"); await p.click("#reset"); await p.click("#done"); const e = await p.all(); check("everything pressed, no errors", !e.length, e[0] || ""); await p.context().close(); }
})(),
(async () => {
{ const p = await open("?t=5", { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { const c = g.call(this, k, o); if (k === "webgl2" && c) { const q = c.getParameter.bind(c); c.getParameter = v => v === c.MAX_TEXTURE_SIZE ? 4096 : q(v); } return c; }; } }); check("small graphics chips (4096 textures)", await p.evaluate("Math.max(atlas.width, atlas.height) <= 4096") && !(await p.all()).length, await p.evaluate("atlas.width + 'x' + atlas.height")); await p.context().close(); }
})(),
(async () => {
{ const c = await b.newContext({ locale: "de-DE" }), p = await c.newPage(); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return k.startsWith("webgl") ? null : g.call(this, k, o); }; }); await p.goto(url); check("no 3D graphics: says so in the user's language", (await p.textContent("body")).includes("Dieser Browser")); await c.close(); }
})()
]);
await b.close(); console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
