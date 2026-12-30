"use strict";
/* Artwork of our own "lucky cat" notes. Runs inside money-rain.html (see make.mjs) so it can photograph the real 3D cat and engrave it.
   Everything here is our own design: no real bank, no real currency. */
window.makeCatNotes = function (icon) {
  const W = 2048, H = 976, HAN = "'Noto Serif CJK SC', 'Noto Serif CJK JP', serif", LAT = "'Liberation Serif', Georgia, serif";
  const SET = [      // number, Chinese, English, dark ink, main, second, third hue, paper, portrait yaw, back yaw
    { n: "8", han: "捌福", word: "EIGHT LUCKS", ink: "#0c3a33", a: "#1f9c7c", b: "#7cc24e", c: "#2f8fb8", paper: "#eef5ea", yaw: -.34, back: .5 },
    { n: "88", han: "捌拾捌福", word: "EIGHTY-EIGHT LUCKS", ink: "#10295a", a: "#2b6fc4", b: "#35b3c8", c: "#7a62c9", paper: "#eaf1f7", yaw: -.16, back: -.45 },
    { n: "168", han: "壹佰陆拾捌福", word: "ONE HUNDRED SIXTY-EIGHT LUCKS", ink: "#3b1757", a: "#8b4bb8", b: "#e0709c", c: "#4a6fd0", paper: "#f4ecf5", yaw: -.44, back: .3 },
    { n: "888", han: "捌佰捌拾捌福", word: "EIGHT HUNDRED EIGHTY-EIGHT LUCKS", ink: "#5a0f16", a: "#cc3040", b: "#f08a3a", c: "#c24a8e", paper: "#faeee6", yaw: -.26, back: -.6 },
    { n: "8888", han: "捌仟捌佰捌拾捌福", word: "EIGHT THOUSAND EIGHT HUNDRED EIGHTY-EIGHT LUCKS", ink: "#4a2c06", a: "#c98a16", b: "#e4583a", c: "#4c9a80", paper: "#f9f2dc", yaw: -.05, back: .7 },
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (p, q, t) => { const a = rgb(p), b = rgb(q); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`; };
  const cv = (w, h) => { const e = document.createElement("canvas"); e.width = w; e.height = h; return [e, e.getContext("2d", { willReadFrequently: true })]; };

  // ---- photograph the cat: colour and surface direction ----
  const g0 = built.cat, cat = g0.children[0], home = cat.parent, studio = new THREE.Scene(); studio.environment = scene.environment;
  const k1 = new THREE.DirectionalLight(0xfff1dd, 3.2); k1.position.set(-5, 8, 9); const k2 = new THREE.DirectionalLight(0xffd0a0, 1.3); k2.position.set(8, 3, 5); studio.add(k1, k2, new THREE.AmbientLight(0xffffff, .9));
  const pos = cat.position.clone(), nrm = new THREE.MeshNormalMaterial();
  function photo(w, h, yaw, pitch, look, dist, wave) {
    studio.add(cat); cat.position.set(0, 0, 0); cat.rotation.y = 0; cat.children[1].rotation.x = wave;
    const cam = new THREE.PerspectiveCamera(24, w / h, .5, 90); cam.position.set(Math.sin(yaw) * dist, look[1] + Math.sin(pitch) * dist, Math.cos(yaw) * dist); cam.lookAt(look[0], look[1], look[2] || 0);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), out = [];
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setClearColor(0, 0);
    for (const m of [null, nrm]) { studio.overrideMaterial = m; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(studio, cam); const px = new Uint16Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); const f = new Float32Array(px.length); for (let i = 0; i < px.length; i++) f[i] = THREE.DataUtils.fromHalfFloat(px[i]); out.push(f); }
    studio.overrideMaterial = null; renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); rt.dispose(); home.add(cat); cat.position.copy(pos); return { w, h, col: out[0], nor: out[1] };
  }
  // Intaglio: the tone becomes line thickness, and the lines bend with the surface. A soft print of the real colour lies underneath.
  function engrave(ph, ink, tint, opt = {}) {
    const { w, h, col, nor } = ph, [e, c] = cv(w, h), im = c.createImageData(w, h), K = rgb(ink), gap = opt.gap || 6.2, st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, al = Math.min(1, col[s + 3]); if (al < .02) continue;
      const R = Math.min(1, col[s] ** .4545), G = Math.min(1, col[s + 1] ** .4545), B = Math.min(1, col[s + 2] ** .4545), l = .32 * R + .56 * G + .12 * B, nx = nor[s] * 2 - 1, ny = nor[s + 1] * 2 - 1, nz = nor[s + 2] * 2 - 1;
      const dark = Math.min(1, Math.max(0, (.98 - l * 1.22) * .86)), edge = st(.42, .08, nz), p1 = (y * .93 + x * .34 + ny * 34 - nx * 20) / gap, p2 = (y * .55 - x * .84 + ny * 26 + nx * 24) / gap, tri = p => Math.abs((p - Math.floor(p)) - .5) * 2;
      let a = st(-.16, .16, dark * .92 + .05 - tri(p1)); a = Math.max(a, st(-.16, .16, (dark - .56) * 1.3 - tri(p2)), st(.86, .97, dark), edge * .85); a *= opt.soft || 1;
      const T = opt.gray ? [l, l, l] : [R, G, B], u = tint, base = [0, 1, 2].map(i => 255 * (1 - u + u * Math.min(1, T[i] * 1.22 + .13)));
      for (let i = 0; i < 3; i++) im.data[d + i] = base[i] * (1 - a) + K[i] * a; im.data[d + 3] = 255 * al; }
    c.putImageData(im, 0, 0); return e;
  }
  // ---- fine-line printing ----
  function wash(c, d, flip) { if (d.lux) { const g = c.createLinearGradient(0, 0, W, H); ["#b87a14", "#f8dc84", "#d99c24", "#fff0ae", "#c8871a", "#f3cb62", "#a96a0e"].forEach((k, i) => g.addColorStop(i / 6, k)); c.fillStyle = g; c.fillRect(0, 0, W, H); return; } c.fillStyle = d.paper; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, W, H * .35), q = [d.b, d.a, d.c, d.a, d.b]; (flip ? q.reverse() : q).forEach((k, i) => g.addColorStop(i / 4, mix(d.paper, k, [.16, .40, .30, .46, .22][i]))); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function waves(c, d) { for (const [n, amp, f, k, al] of [[88, 17, 9, d.a, .42], [66, 26, 5.2, d.c, .34]]) { c.strokeStyle = k; c.globalAlpha = al; c.lineWidth = 1.15; for (let i = -6; i < n + 6; i++) { c.beginPath(); for (let x = 0; x <= W; x += 8) { const u = x / W, y = i / n * H + amp * Math.sin(u * f * 3.1 + i * .16) + amp * .7 * Math.sin(u * f * 7.3 - i * .11) * Math.sin(u * 3.1); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } } c.globalAlpha = 1; }
  function rosette(c, x, y, R, lobes, k1, k2, al, turns = 26, lw = 1.3) { for (let j = 0; j < turns; j++) { const u = j / turns; c.strokeStyle = mix(k1, k2, u); c.globalAlpha = al; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 720; i++) { const t = i / 720 * Math.PI * 2, r = R * (.30 + .62 * u + .10 * Math.sin(lobes * t + u * 6.283) + .055 * Math.sin(lobes * 2 * t - u * 9.4) + .035 * Math.cos(lobes * 3 * t)), a = x + r * Math.cos(t), b = y + r * Math.sin(t); i ? c.lineTo(a, b) : c.moveTo(a, b); } c.stroke(); } c.globalAlpha = 1; }
  function seas(c, d, y0, rows, s, al) { for (let r = 0; r < rows; r++) for (let i = -1; i < W / s + 1; i++) { const x = (i + (r % 2) / 2) * s, y = y0 + r * s * .27; c.save(); c.beginPath(); c.arc(x, y, s / 2, Math.PI, 0); c.closePath(); c.globalAlpha = 1; c.fillStyle = mix(d.paper, r % 2 ? d.a : d.c, .30 + .05 * r); c.fill(); c.strokeStyle = d.ink; c.globalAlpha = al; c.lineWidth = 1.7; for (const k of [.49, .40, .31, .22, .13]) { c.beginPath(); c.arc(x, y, s * k, Math.PI, 0); c.stroke(); } c.restore(); } }
  function blossom(c, x, y, r, k, ink, rot) { c.save(); c.translate(x, y); c.rotate(rot); for (let i = 0; i < 5; i++) { c.rotate(Math.PI * .4); const g = c.createRadialGradient(0, -r * .2, 0, 0, -r * .5, r * .7); g.addColorStop(0, k); g.addColorStop(1, "#fff4ee"); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * .75, -r * .45, -r * .45, -r * 1.15, 0, -r * .9); c.bezierCurveTo(r * .45, -r * 1.15, r * .75, -r * .45, 0, 0); c.fill(); c.strokeStyle = ink; c.lineWidth = 1.6; c.globalAlpha = .7; c.stroke(); for (let q = -2; q < 3; q++) { c.beginPath(); c.moveTo(0, -r * .1); c.lineTo(q * r * .09, -r * .5); c.stroke(); } c.globalAlpha = 1; } c.fillStyle = "#e9a92e"; c.beginPath(); c.arc(0, 0, r * .13, 0, 7); c.fill(); c.restore(); }
  function paw(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y + r * .28, r * .52, r * .42, 0, 0, 7); c.fill(); for (const [a, b, s] of [[-.62, -.18, .2], [-.24, -.52, .23], [.24, -.52, .23], [.62, -.18, .2]]) { c.beginPath(); c.ellipse(x + a * r, y + b * r, s * r, s * r * 1.25, a * .5, 0, 7); c.fill(); } }
  function text(c, t, x, y, size, fill, o = {}) { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.font = `${o.bold === false ? "" : "bold "}${size}px ${o.font || LAT}`; if (o.space) c.letterSpacing = o.space + "px"; c.textAlign = o.align || "left"; c.textBaseline = o.base || "alphabetic"; if (o.max) { const w = c.measureText(t).width; if (w > o.max) c.scale(o.max / w, 1); } if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = size * .12; c.lineJoin = "round"; c.globalAlpha = .8; c.strokeText(t, 0, 0); c.globalAlpha = 1; } if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = Math.max(2, size * .035); c.lineJoin = "round"; c.strokeText(t, 0, 0); } c.fillStyle = fill; c.fillText(t, 0, 0); c.restore(); }
  function shift(c, y0, y1, ks) { const g = c.createLinearGradient(0, y0, 0, y1); ks.forEach((k, i) => g.addColorStop(i / (ks.length - 1), k)); return g; }
  function foil(c, x, w, d) { const g = c.createLinearGradient(x, 0, x + w, H); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, (d.lux ? ["#7a0c10", "#c4161c", "#e2453a", "#a01016", "#d8322c", "#8a0d12"] : ["#dfe9ee", "#f2d9a8", "#b9e3d2", "#c9c4ec", "#f0c0cc", "#fbf6e4"])[i % 6]); c.fillStyle = g; c.fillRect(x, 0, w, H); c.save(); c.beginPath(); c.rect(x, 0, w, H); c.clip(); c.globalAlpha = .35; c.strokeStyle = "#ffffff"; c.lineWidth = 2; for (let y = -200; y < H + 200; y += 11) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + 60); c.stroke(); } c.globalAlpha = .75; for (let i = 0; i < 6; i++) { if (i % 2) text(c, d.n, x + w / 2, 105 + i * 160, 46, d.lux ? "#ffe08a" : mix(d.ink, d.a, .3), { align: "center", max: w * .84 }); else paw(c, x + w / 2, 95 + i * 160, 38, d.lux ? "#ffe08a" : mix(d.a, d.c, i / 5)); } c.restore(); c.strokeStyle = "rgba(70,60,40,.4)"; c.lineWidth = 2; c.strokeRect(x, -5, w, H + 10); }
  function micro(c, t, x, y, w, k) { c.save(); c.beginPath(); c.rect(x, y - 16, w, 24); c.clip(); text(c, (t + " · ").repeat(40), x, y, 14, k, { space: 1 }); c.restore(); }
  function grain(c, r) { const im = c.getImageData(0, 0, W, H), p = im.data; for (let i = 0; i < p.length; i += 4) { const v = (r() - .5) * 7; p[i] += v; p[i + 1] += v; p[i + 2] += v; } c.putImageData(im, 0, 0); }
  const serial = i => "LC " + ["88168018", "80888168", "16888088", "88088816", "88888888", "88888888"][i];

  function front(d, i) {
    const [e, c] = cv(W, H), r = mulberry32(81 + i); wash(c, d); waves(c, d); rosette(c, 1010, 470, 520, 16 + i * 2, d.a, d.b, .55, 34); rosette(c, 1490, 520, 560, 24, d.c, d.a, .32, 22);
    seas(c, d, H - 112, 7, 128, .42);
    // watermark window with the pale head
    const hole = c.createRadialGradient(262, 500, 60, 262, 500, 262); hole.addColorStop(0, d.paper); hole.addColorStop(.72, d.paper); hole.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = hole; c.fillRect(0, 230, 540, 540);
    const wm = photo(420, 420, .28, .04, [0, 5.9], 11.5, .1); { const [gE, gC] = cv(420, 420), im = gC.createImageData(420, 420); for (let q = 0; q < 420 * 420; q++) { const y = q / 420 | 0, s = ((419 - y) * 420 + q % 420) * 4, l = Math.min(1, (.32 * wm.col[s] + .56 * wm.col[s + 1] + .12 * wm.col[s + 2]) ** .4545); im.data[q * 4] = 96; im.data[q * 4 + 1] = 84; im.data[q * 4 + 2] = 62; im.data[q * 4 + 3] = (150 * Math.min(1, wm.col[s + 3]) * (1 - l) + 14 * wm.col[s + 3]) * Math.min(1, Math.max(0, (208 - Math.hypot(q % 420 - 210, y - 210)) / 50)); } gC.putImageData(im, 0, 0); c.filter = "blur(1.6px)"; c.drawImage(gE, 52, 286); c.filter = "none"; }
    foil(c, 574, 96, d);
    const ph = photo(980, 976, d.yaw, .05, [-.35, 5.35], 21, .06); c.save(); c.shadowColor = d.paper; c.shadowBlur = 38; const p = engrave(ph, d.ink, .9); p.getContext("2d").clearRect(0, 900, 980, 90); c.drawImage(p, 1040, 6); c.drawImage(p, 1040, 6); c.restore(); c.drawImage(p, 1040, 6);
    seas(c, d, H - 34, 4, 128, .5);
    text(c, "招财猫银行", 716, 128, 82, d.ink, { font: HAN, space: 14, halo: d.paper }); text(c, "LUCKY CAT BANK", 720, 176, 34, d.ink, { space: 8, halo: d.paper });
    text(c, d.n, 960, 520, 300, shift(c, -215, 5, [d.b, d.a, d.ink]), { align: "center", max: 480, halo: d.paper, edge: d.ink });
    text(c, d.han, 960, 632, 74, d.ink, { font: HAN, align: "center", max: 480, space: 4, halo: d.paper }); text(c, d.word, 960, 684, 27, d.ink, { align: "center", max: 480, space: 2, halo: d.paper });
    text(c, d.n, 60, 158, 128, d.ink, { max: 330, halo: d.paper }); text(c, d.n, 1948, 70, 84, d.ink, { rot: Math.PI / 2, max: 260, halo: d.paper });
    text(c, serial(i), 60, 818, 46, "#1d1a18", { space: 5, halo: d.paper }); text(c, serial(i), 1968, 560, 34, "#a51d1d", { rot: Math.PI / 2, space: 4, halo: d.paper });
    c.save(); c.translate(752, 742); c.rotate(-.04); c.fillStyle = "#b8201c"; c.beginPath(); c.roundRect(-46, -46, 92, 92, 12); c.fill(); text(c, "福", 0, 5, 74, "#fdeedd", { font: HAN, align: "center", base: "middle" }); c.restore();
    c.strokeStyle = d.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(838, 762); c.bezierCurveTo(880, 690, 900, 800, 930, 742); c.bezierCurveTo(950, 700, 958, 790, 990, 748); c.bezierCurveTo(1020, 712, 1040, 772, 1096, 728); c.stroke(); text(c, "CHIEF CAT", 860, 800, 18, d.ink, { space: 3 });
    for (let q = 0; q < 3 + i % 3; q++) { c.fillStyle = d.ink; c.beginPath(); c.arc(70 + q * 34, 222, 10, 0, 7); c.fill(); }
    micro(c, "LUCKY MONEY FOR GOOD FORTUNE ONLY  NOT LEGAL TENDER", 716, 205, 520, d.ink); grain(c, r); return e;
  }
  function back(d, i) {
    const [e, c] = cv(W, H), r = mulberry32(181 + i); wash(c, d, true); waves(c, d); rosette(c, 760, 470, 620, 20 + i * 2, d.a, d.c, .5, 38); rosette(c, 1660, 420, 330, 12, d.b, d.a, .55, 26);
    seas(c, d, H - 190, 9, 150, .42);
    const branch = (pts) => { c.strokeStyle = d.ink; c.lineCap = "round"; pts.forEach(([a, b, x, y, w]) => { c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + x) / 2 + 20, (b + y) / 2 - 34, x, y); c.stroke(); }); };
    branch([[-20, 330, 210, 210, 20], [210, 210, 420, 190, 12], [210, 210, 300, 90, 10], [420, 190, 520, 120, 7], [90, 268, 170, 380, 8]]); [[300, 88, 50], [214, 200, 40], [420, 186, 56], [522, 118, 38], [172, 384, 46], [70, 262, 36], [356, 250, 32]].forEach(([x, y, s], q) => blossom(c, x, y, s, mix(d.b, "#e0486a", .45), d.ink, q * 1.3));
    const p = engrave(photo(1000, 976, d.back, .10, [-.2, 4.3], 27, .1), d.ink, .9); c.save(); c.shadowColor = d.paper; c.shadowBlur = 40; c.drawImage(p, 330, -30); c.drawImage(p, 330, -30); c.restore();
    for (let q = 0; q < 26; q++) { const x = 380 + q * 37 + r() * 24, y = 850 + r() * 40 - 34 * Math.sin(q / 25 * Math.PI), s = 46; const g = c.createLinearGradient(x - s, y - s, x + s, y + s); g.addColorStop(0, "#fbe08c"); g.addColorStop(.55, "#d9971f"); g.addColorStop(1, "#8a5408"); c.fillStyle = g; c.strokeStyle = d.ink; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, s, s * .62, 0, 0, 7); c.fill(); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, s * .78, s * .46, 0, 0, 7); c.stroke(); text(c, "福", x, y + 1, 30, d.ink, { font: HAN, align: "center", base: "middle" }); }
    seas(c, d, H - 30, 4, 150, .5);
    text(c, d.n, 1660, 500, 250, shift(c, -180, 5, [d.b, d.a, d.ink]), { align: "center", max: 540, halo: d.paper, edge: d.ink }); text(c, d.han, 1660, 600, 66, d.ink, { font: HAN, align: "center", max: 560, halo: d.paper }); text(c, d.word, 1660, 650, 26, d.ink, { align: "center", max: 580, space: 2, halo: d.paper });
    text(c, "LUCKY CAT BANK", 1660, 122, 48, d.ink, { align: "center", space: 6, max: 620, halo: d.paper }); text(c, "招财进宝  恭喜发财", 1660, 186, 40, d.ink, { font: HAN, align: "center", space: 6, halo: d.paper }); text(c, d.n, 56, 906, 104, d.ink, { max: 270, halo: d.paper });
    paw(c, 1935, 800, 50, mix(d.ink, d.a, .3)); micro(c, "LUCKY MONEY FOR GOOD FORTUNE ONLY  NOT LEGAL TENDER", 1380, 690, 560, d.ink); grain(c, r); return e;
  }

  // ---- the badge, used for the icon ----
  const head = icon && engrave(photo(720, 720, -.2, .05, [-.05, 4.85], 17.5, .1), "#3a1c04", .96, { gap: 4.6 });
  function badge(c, x, y, R, d) {      // a milled gold medal with the cat's head
    c.save(); c.translate(x, y); c.shadowColor = "rgba(50,25,0,.45)"; c.shadowBlur = R * .09; c.shadowOffsetY = R * .035;
    let g = c.createLinearGradient(-R, -R, R, R); ["#7a4a08", "#ffe9a0", "#c98a1a", "#fff3c0", "#a86a0c", "#f0c550", "#6e4006"].forEach((k, i) => g.addColorStop(i / 6, k)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.shadowColor = "transparent";
    c.strokeStyle = "rgba(80,42,4,.75)"; c.lineWidth = R * .009; for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; c.beginPath(); c.moveTo(R * .955 * Math.cos(a), R * .955 * Math.sin(a)); c.lineTo(R * .995 * Math.cos(a), R * .995 * Math.sin(a)); c.stroke(); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; c.fillStyle = "#5c3404"; c.beginPath(); c.arc(R * .885 * Math.cos(a), R * .885 * Math.sin(a), R * .017, 0, 7); c.fill(); }
    g = c.createRadialGradient(-R * .2, -R * .3, R * .1, 0, 0, R * .84); g.addColorStop(0, mix(d.a, "#ffffff", .35)); g.addColorStop(.6, d.a); g.addColorStop(1, d.ink); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * .82, 0, 7); c.fill();
    c.save(); c.clip(); c.strokeStyle = "#ffe9a8"; c.globalAlpha = .38; c.lineWidth = R * .012; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(R * Math.cos(a), R * Math.sin(a)); c.stroke(); } c.globalAlpha = 1; c.drawImage(head, -R * .75, -R * .67, R * 1.5, R * 1.5); c.restore();
    c.strokeStyle = "#5c3404"; c.lineWidth = R * .022; c.beginPath(); c.arc(0, 0, R * .82, 0, 7); c.stroke(); c.strokeStyle = "#ffeeb4"; c.lineWidth = R * .010; c.beginPath(); c.arc(0, 0, R * .842, 0, 7); c.stroke(); c.restore();
  }
  if (icon) { const [q, qc] = cv(512, 512); badge(qc, 256, 250, 236, { a: "#b8201c", ink: "#4a0a0a" }); return { icon: q.toDataURL("image/png") }; }
  const out = {}; SET.forEach((d, i) => { for (const [k, f] of [["front", front], ["back", back]]) { const e = f(d, i), [s, c] = cv(1152, 549); c.imageSmoothingQuality = "high"; c.drawImage(e, 0, 0, 1152, 549); out[`${d.n}-${k}`] = s.toDataURL("image/jpeg", .88); } }); return out;
};
