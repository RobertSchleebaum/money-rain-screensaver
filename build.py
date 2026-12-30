#!/usr/bin/env python3
"""Build Money Rain: one self-contained HTML file that never touches the network.

  python3 build.py        dist/money-rain-<version>/ and .zip

The same sources always give the same zip.
"""
import base64, hashlib, json, re, shutil, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
VERSION = (HERE / "VERSION").read_text().strip()
OURS = ("aurel", "cat")      # only our own artwork; pictures of real banknotes do not belong in this project
SCRIPTS = ("three.min.js", "scans.js", "lang.js", "mymoney.js", "mybackground.js", "coins.js", "cashbomb.js", "tornado.js", "scenes.js")
STAMP = (2026, 12, 28, 0, 0, 0)      # fixed file dates in the zip, so the same sources always give the same zip


def scans(folders):
    out = {}
    for f in sorted(p for d in folders for p in (HERE / "notes" / d).iterdir() if p.suffix in (".jpg", ".png")):
        n, _, side = f.stem.partition("-")
        key = f.parent.name + n
        kind = "png" if f.suffix == ".png" else "jpeg"
        out.setdefault(key, {})[side or "front"] = f"data:image/{kind};base64," + base64.b64encode(f.read_bytes()).decode()
    return "window.SCANS = " + json.dumps(out) + ";\n", len(out)


def cpu_pictures():      # the photographs for the version without a graphics card, see cpu/make.mjs
    cams = json.loads((HERE / "cpu" / "cameras.json").read_text()) if (HERE / "cpu" / "cameras.json").exists() else {}
    return "window.CPU_PICTURES = " + json.dumps({k: {"camera": m, "src": "data:image/jpeg;base64," + base64.b64encode((HERE / "cpu" / "pictures" / f"{k}.jpg").read_bytes()).decode()} for k, m in cams.items()}) + ";\n"


def page(name, scripts):
    html = (HERE / name).read_text().replace("/*STYLE*/", re.search(r"<style>(.*?)</style>", (HERE / "index.html").read_text(), re.S)[1])
    for n, line in enumerate(html.splitlines(), 1):      # a // comment at the end of a shader string swallows what is joined on after it (black picture)
        if re.search(r"[;}]\s*//[^`]*`;?\s*$", line):
            raise SystemExit(f"{name}:{n}: shader string ends in a comment")
    for name, made in scripts.items():
        tag = f'<script src="{name}"></script>'
        assert html.count(tag) == 1, tag
        code = made or (HERE / name).read_text()
        assert "<!--" not in code, name
        html = html.replace(tag, "<script>" + code.replace("</script", "<\\/script") + "</script>")
    # Only exactly these scripts and styles may run, and nothing may be loaded from or sent to anywhere.
    sha = lambda tag: " ".join(sorted({"'sha256-" + base64.b64encode(hashlib.sha256(m.encode()).digest()).decode() + "'" for m in re.findall(rf"<{tag}>(.*?)</{tag}>", html, re.S)}))
    csp = f"default-src 'none'; script-src {sha('script')}; style-src {sha('style')}; img-src data:; base-uri 'none'; form-action 'none'"
    head = f'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="{csp}">\n<meta name="referrer" content="no-referrer">\n<meta name="generator" content="Money Rain {VERSION}">'
    assert html.count('<meta charset="utf-8">') == 1 and "<script src" not in html
    return html.replace('<meta charset="utf-8">', head)


def build():
    extra = sorted(p.name for p in (HERE / "notes").iterdir() if p.name not in OURS)
    if extra:
        raise SystemExit(f"notes/ holds something that is not our own artwork: {', '.join(extra)}")
    js, n = scans(OURS)
    pages = {"money-rain.html": page("index.html", {s: js if s == "scans.js" else None for s in SCRIPTS})}
    pages["money-rain-cpu.html"] = page("cpu.html", {"scans.js": js, "cpu-pictures.js": cpu_pictures(), "lang.js": None, "mymoney.js": None})
    for html in pages.values():
        assert "/home/" not in re.sub(r"base64,[A-Za-z0-9+/=]+", "", html), "a path from this computer is in the page"
    name = f"money-rain-{VERSION}"
    dist = HERE / "dist"
    out = dist / name
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for f, html in pages.items():
        (out / f).write_text(html)
    for f in ("README.md", "LICENSE", "THIRD-PARTY-NOTICES.md", "PRIVACY.md", "CHANGELOG.md", "install.sh", "uninstall.sh", "icon.png"):
        shutil.copyfile(HERE / "release" / f, out / f)
    files = sorted(p for p in out.iterdir())
    (out / "SHA256SUMS").write_text("".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in files))
    archive = dist / f"{name}.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in sorted(out.iterdir()):
            run = p.suffix == ".sh"
            p.chmod(0o755 if run else 0o644)
            i = zipfile.ZipInfo(f"{name}/{p.name}", STAMP)
            i.compress_type, i.create_system, i.external_attr = zipfile.ZIP_DEFLATED, 3, (0o100755 if run else 0o100644) << 16
            z.writestr(i, p.read_bytes())
    (dist / f"{name}.zip.sha256").write_text(f"{hashlib.sha256(archive.read_bytes()).hexdigest()}  {archive.name}\n")
    print(archive.relative_to(HERE), n, "pictures,", round(archive.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    build()
