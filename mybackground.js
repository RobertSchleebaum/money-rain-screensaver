"use strict";
/* MY BACKGROUND. One picture of the user's own, chosen in Settings and shown behind the pile (scene "own"). It is made smaller here
   and kept in this browser (local storage, entry "mybackground"). Nothing is sent anywhere. */
const OWN_KEY = "mybackground", ownOk = s => typeof s === "string" && s.length < 4e6 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s);
let OWN = ""; try { const s = localStorage.getItem(OWN_KEY); if (ownOk(s)) OWN = s; } catch (e) { /* storage blocked: none */ }
const own = { tMap: { value: null }, uAsp: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) } };
// Takes the picture into use: the texture, and quiet floor and haze colours that go with it.
async function loadOwn(src) {
  const im = new Image(); im.src = src; await im.decode(); const e = document.createElement("canvas"); e.width = e.height = 16; const c = e.getContext("2d", { willReadFrequently: true }); c.drawImage(im, 0, 0, 16, 16);
  const p = c.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < p.length; i++) if (i % 4 < 3) s[i % 4] += p[i] / 256;
  const hex = (f, add = 0) => s.reduce((n, v) => n * 256 + Math.min(255, Math.round(v * f + add)), 0), t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  if (own.tMap.value) own.tMap.value.dispose(); own.tMap.value = t; own.uAsp.value = im.width / im.height; Object.assign(SCENES.own, { back: hex(.4), fog: hex(.4), floor: hex(.22, 8), rim: hex(.5, 110) }); OWN = src; sceneNow = "";
}
async function shrinkOwn(file) {      // drawing it anew also drops hidden data such as the place a photo was taken
  if (!file || file.size > 6e7) throw new Error("size");
  const im = await createImageBitmap(file); if (Math.min(im.width, im.height) < 200) throw new Error("small"); const k = Math.min(1, 1920 / Math.max(im.width, im.height)), e = document.createElement("canvas"); e.width = Math.round(im.width * k); e.height = Math.round(im.height * k);
  const c = e.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, e.width, e.height); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, e.width, e.height); im.close(); return e.toDataURL("image/jpeg", .82);
}
// Fills the view above the floor (from LOW up), because the pile covers the rest; the middle of the picture is what shows. The final pass grades all colours; "undo" is its inverse, so the picture keeps its own. It drifts very slowly, so it does not wear an OLED screen.
function buildOwn() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { ...own, uTime: U.uTime }, vertexShader: "void main() { gl_Position = vec4(position.xy, .99999, 1.); }",
    fragmentShader: `uniform sampler2D tMap; uniform vec2 uRes; uniform float uAsp, uTime;
      vec3 undo(vec3 y) { vec3 a = 2.43 * y - 2.51, b = .59 * y - .03; return (-b - sqrt(max(vec3(0.), b * b - .56 * a * y))) / (2. * a) / 1.12; }
      void main() { const float LOW = .5; vec2 p = gl_FragCoord.xy / uRes; p.y = (p.y - LOW) / (1. - LOW); p -= .5; float r = uRes.x / uRes.y / (1. - LOW) / uAsp; p *= r > 1. ? vec2(1., 1. / r) : vec2(r, 1.); p = p / 1.08 + .03 * vec2(sin(uTime / 83.), sin(uTime / 59.)) + .5; gl_FragColor = vec4(undo(texture2D(tMap, clamp(p, .002, .998)).rgb * .8), 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -1; const g = new THREE.Group(); g.add(m); g.userData.run = () => own.uRes.value.set(rtScene.width, rtScene.height); return g;
}
function fillOwn() {
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, input = el("input", { type: "file", accept: "image/*", name: "myscene" }), say = el("p", { id: "ownsay" }); say.setAttribute("role", "status");
  input.onchange = async () => { const f = input.files[0]; if (!f) return; let src; const tell = k => { const p = document.getElementById("ownsay"); if (p) p.textContent = T(k); }; input.disabled = true;
    try { src = await shrinkOwn(f); } catch (e) { tell("ownbad"); input.disabled = false; input.value = ""; return; }
    try { if (!ownOk(src)) throw new Error("size"); localStorage.setItem(OWN_KEY, src); } catch (e) { tell("full"); input.disabled = false; input.value = ""; return; }
    await loadOwn(src); setScene("own"); };
  const kids = [el("label", { className: "file" }, input, el("span", { textContent: T("ownadd") }), el("small", { className: "hint", textContent: T("ownstay") })), say];
  if (OWN) { const b = el("button", { type: "button", id: "ownremove", textContent: T("remove") }); b.setAttribute("aria-label", `${T("remove")}: ${T("own")}`);
    b.onclick = () => { try { localStorage.removeItem(OWN_KEY); } catch (e) { /* storage blocked */ } OWN = ""; setScene(CFG.scene === "own" ? "studio" : CFG.scene); }; kids.unshift(el("div", { className: "mynote" }, el("img", { src: OWN, alt: "" }), el("span", { textContent: T("own") }), b)); }
  document.getElementById("myscene").replaceChildren(...kids);
}
