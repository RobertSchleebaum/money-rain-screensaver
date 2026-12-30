"use strict";
/* MY CURRENCIES. People add pictures of their own money in Settings. The pictures are made smaller here and kept in this browser
   (local storage, entry "mymoney"). Nothing is sent anywhere: the page has no way to reach a network. */
const MINE_KEY = "mymoney", MINE_MAX = 24;
// What was saved is not trusted: only complete entries with plain JPEG data and sensible values are taken over.
function tidyMine(raw) {
  const jpg = s => typeof s === "string" && s.length < 2e6 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s), col = s => /^#[0-9a-f]{6}$/.test(s), word = (s, n) => typeof s === "string" && s.trim() && s.length <= n;
  return (Array.isArray(raw) ? raw : []).filter(d => d && typeof d === "object" && word(d.name, 24) && word(d.n, 9) && jpg(d.front) && (d.back === "" || jpg(d.back)) && d.asp >= 1.2 && d.asp <= 3.4 && col(d.paper) && col(d.mid))
    .slice(0, MINE_MAX).map(d => ({ name: d.name, n: d.n, front: d.front, back: d.back, asp: +d.asp, paper: d.paper, mid: d.mid, flat: d.flat ? 1 : 0 })); }
let MINE = []; try { MINE = tidyMine(JSON.parse(localStorage.getItem(MINE_KEY))); } catch (e) { /* storage blocked or damaged: none */ }
MINE.forEach((d, i) => { SCANS["mine" + i] = { front: d.front, back: d.back || d.front }; });      // no back: the front shows on both sides
const MY_NOTES = MINE.map((d, i) => ({ id: "my-" + d.name.trim().toLowerCase(), name: d.name.trim(), n: d.n, sym: [...d.name.trim()][0].toUpperCase(), paper: d.paper, mid: d.mid, scan: "mine" + i, asp: d.asp, ours: 1, mine: 1, ...(d.flat ? { stiff: 1 } : {}) }));
function saveMine(list) { try { localStorage.setItem(MINE_KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
// A picture file becomes a small JPEG. Upright notes are turned on their side. Drawing it anew also drops hidden data such as the place a photo was taken.
async function shrink(file, asp) {
  if (!file || file.size > 4e7) throw new Error("size");
  const im = await createImageBitmap(file), up = im.height > im.width, w = up ? im.height : im.width, h = up ? im.width : im.height, a = asp || w / h; if (!(w >= 200 && a >= 1.2 && a <= 3.4)) throw new Error("shape");
  const e = document.createElement("canvas"), W = Math.min(900, w), H = Math.round(W / a); e.width = W; e.height = H; const c = e.getContext("2d", { willReadFrequently: true }); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = "high";
  if (up) { c.translate(0, H); c.rotate(-Math.PI / 2); c.drawImage(im, 0, 0, H, W); c.setTransform(1, 0, 0, 1, 0, 0); } else c.drawImage(im, 0, 0, W, H); im.close();
  const p = c.getImageData(0, 0, W, H).data, s = [0, 0, 0]; let k = 0; for (let i = 0; i < p.length; i += 4 * 97) { k++; for (let j = 0; j < 3; j++) s[j] += p[i + j]; }
  const hex = f => "#" + s.map(v => Math.round(v / k * f).toString(16).padStart(2, "0")).join(""); return { src: e.toDataURL("image/jpeg", .82), asp: +(w / h).toFixed(3), paper: hex(1), mid: hex(.55) };
}
function fillMine() {
  const box = document.getElementById("mine"), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, say = el("p", { id: "minesay" }); say.setAttribute("role", "status");
  const again = () => { try { sessionStorage.setItem("moneypanel", "1"); } catch (e) { /* the panel stays closed */ } location.reload(); };      // the notes are built into the shaders, so the page starts anew
  const list = MINE.map((d, i) => { const b = el("button", { type: "button", textContent: T("remove") }); b.setAttribute("aria-label", `${T("remove")}: ${d.name} ${d.n}`); b.onclick = () => { if (saveMine(MINE.filter((_, k) => k !== i))) again(); }; return el("div", { className: "mynote" }, el("img", { src: d.front, alt: "" }), el("span", { textContent: `${d.name} ${d.n}` }), b); });
  const text = (k, max) => { const i = el("input", { type: "text", maxLength: max, name: "my" + k, autocomplete: "off" }); i.onkeydown = e => { if (e.key !== "Escape") e.stopPropagation(); }; return [i, el("label", { className: "field" }, el("span", { textContent: T(k) }), i)]; };
  const pick = k => { const i = el("input", { type: "file", accept: "image/*", name: "my" + k }), name = el("small"); i.onchange = () => { name.textContent = i.files[0] ? i.files[0].name : ""; say.textContent = ""; }; return [i, el("label", { className: "file" }, i, el("span", { textContent: T(k) }), name)]; };
  const [name, l1] = text("cname", 24), [value, l2] = text("value", 9), [front, l3] = pick("front"), [back, l4] = pick("back"), flat = el("input", { type: "checkbox", name: "myflat" }), add = el("button", { type: "button", id: "myadd", textContent: T("add") });
  add.onclick = async () => {
    if (!name.value.trim()) return name.focus(); if (!value.value.trim()) return value.focus(); if (!front.files[0]) return front.focus();
    if (MINE.length >= MINE_MAX) { say.textContent = T("full"); return; } add.disabled = true;
    try { const f = await shrink(front.files[0]), b = back.files[0] ? await shrink(back.files[0], f.asp) : null;
      if (saveMine([...MINE, { name: name.value.trim(), n: value.value.trim(), front: f.src, back: b ? b.src : "", asp: f.asp, paper: f.paper, mid: f.mid, flat: flat.checked ? 1 : 0 }])) return again(); say.textContent = T("full");
    } catch (e) { say.textContent = T("badpic"); } add.disabled = false; };
  const old = document.getElementById("help"), help = el("details", { id: "help", open: old ? old.open : !MINE.length }, el("summary", { textContent: T("help") }), el("ul", {}, ...["hsize", "hshape", "hfile", "hback", "hmany"].map(k => el("li", { textContent: T(k) }))));      // open until the first note is added
  box.replaceChildren(el("h2", { textContent: T("mine") }), el("p", { textContent: T("mineinfo") }), help, ...list, l1, l2, l3, l4, el("label", { className: "flat" }, flat, el("span", { textContent: T("flat") })), add, say);
}
