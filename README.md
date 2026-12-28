# Money Rain

A 3D screensaver: banknotes flutter down onto a mountain of cash and gold. One file, no installation needed, no internet connection used.

![Banknotes and gold coins piled up under falling money](docs/money-rain.jpg)

**Start:** download the zip from this project's Releases page, unpack it, open `money-rain.html` in a current web browser and press **F** for fullscreen. Tested in Chromium on Linux; Chrome, Edge, Firefox and Safari should work but have not been tested yet. It needs a graphics chip with WebGL 2.

**Linux app launcher entry (optional):** run `./install.sh` from the unpacked zip; `./uninstall.sh` removes it again. It copies two files into your home folder and needs no administrator rights.

Money Rain is a page you open. It does not start by itself when the computer is idle.

## What's in it

- **15 currencies**, all original artwork with a gold cat badge: US, Canadian and Australian dollar, euro, pound, yen, yuan, franc, rupee, won, real, peso, rand, krona, and lucky cat money
- **9 backgrounds**, all made in code: studio, lucky cat, deluxe cat, northern lights, sunset, outer space, deep sea, city at night, cherry blossom
- **20 languages**, chosen automatically or in Settings: English, Deutsch, Français, Español, Português, Italiano, Nederlands, Polski, Svenska, Türkçe, Русский, Українська, 简体中文, 繁體中文, 日本語, 한국어, हिन्दी, العربية, Bahasa Indonesia, Tiếng Việt
- **Rain or tornado**, coins with real physics, coin bombs to throw, and a volcano if you want one
- **Screen care** for OLED screens: the view wanders and dims when nobody is there

## Keys

| Key | Does |
|---|---|
| S | Settings |
| F | Fullscreen |
| N | Next background |
| T | Rain or tornado |
| V | Volcano on or off |
| Click or B | Throw a coin bomb (hold to keep throwing) |
| Space | Pause |
| Esc | Close Settings |

If your system is set to reduce motion, Money Rain shows a still picture.

## Is this real money?

No. Every note is our own invention: a gold cat badge instead of portraits and emblems, values that no real note has, and "NOT LEGAL TENDER" on both sides. No banknote was scanned, traced or copied, and no central bank has anything to do with this project.

## Check your download

In the unpacked folder:

```sh
sha256sum -c SHA256SUMS
```

## Build it yourself

```sh
python3 build.py
```

It needs only Python 3 and writes `dist/money-rain-<version>/` and the zip. The same sources give the same zip.

- `index.html` and the `.js` files next to it: the program. `three.min.js` is three.js, everything else is our own.
- `notes/`: the artwork of the notes, drawn by `catnotes/`.
- `release/`: the files that go into the zip next to the page.

Tests need Node.js and [Playwright](https://playwright.dev) (`npm install playwright && npx playwright install chromium`), and `test-release.mjs` needs a graphics chip:

```sh
node test-coins.mjs
node test-release.mjs
```

Please do not add pictures of real banknotes, not even specimens. Most central banks restrict them.

## Licence

MIT, code and artwork, see `LICENSE`. Included software: `release/THIRD-PARTY-NOTICES.md`. Privacy: `release/PRIVACY.md`.
