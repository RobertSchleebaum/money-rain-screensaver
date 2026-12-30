# Money Rain

A 3D screensaver: banknotes flutter down onto a mountain of cash and gold. One file, no installation needed, no internet connection used.

![Banknotes and gold coins piled up under falling money](docs/money-rain.jpg)

**Want your own country's money in it?** [How to add your own money, with picture sizes](#add-your-own-currency) · [Picture guide](docs/add-your-own.jpg)

**Start:** download the zip from this project's Releases page, unpack it, open `money-rain.html` in a current web browser and press **F** for fullscreen. Tested in Chromium on Linux; Chrome, Edge, Firefox and Safari should work but have not been tested yet. It needs a graphics chip with WebGL 2.

**No graphics card?** Open `money-rain-cpu.html` instead. It lets the processor do the drawing: the pile is a photograph of the 3D scene, and only the falling notes and coins move. Your own money falls there too, but the pile always shows the built-in money, and there is no tornado, volcano or own background.

**Linux app launcher entry (optional):** run `./install.sh` from the unpacked zip; `./uninstall.sh` removes it again. It copies three files into your home folder and needs no administrator rights.

Money Rain is a page you open. It does not start by itself when the computer is idle.

## What's in it

- **Our own money to try it out:** the Aurel notes, with five invented people and places, and lucky cat money
- **Add your own currency:** put in pictures of your country's money in Settings; they stay on your computer
- **8 backgrounds**, all made in code: studio, lucky cat, northern lights, sunset, outer space, deep sea, city at night, cherry blossom
- **Your own background:** choose a picture of yours in Settings; it stays on your computer
- **20 languages**, chosen automatically or in Settings: English, Deutsch, Français, Español, Português, Italiano, Nederlands, Polski, Svenska, Türkçe, Русский, Українська, 简体中文, 繁體中文, 日本語, 한국어, हिन्दी, العربية, Bahasa Indonesia, Tiếng Việt
- **Our own gold:** Aurel coins with a sitting cat, and gold bars of the invented Bank of Avelmoor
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

## Add your own background

Press **S** for Settings and click **Add your own background** under the backgrounds. Choose a JPG or PNG, best 1920 × 1080 pixels or larger. It is shown above the money pile, so you mostly see the middle of the picture; wide pictures fit best. It is made smaller and saved in this browser only; **Remove** deletes it.

## Add your own currency

Money Rain comes only with invented money. Pictures of real banknotes are not included. Keep yours on your own computer and do not upload them here.

1. Get a picture of the front and, if you can, the back of a note. Many central banks show specimen pictures of their notes.
2. Press **S** for Settings and click **Add your own money** at the top. The help there lists the picture sizes too.
3. Type the currency name and the value, choose the pictures and press **Add**.

| Picture | |
|---|---|
| Size | about 1200 pixels wide; at least 200 |
| Shape | 1.2 to 3.4 times as wide as it is high; upright notes are turned for you |
| Type | JPG or PNG |
| Edges | only the note, with nothing around it |
| Back | optional; without it the front is on both sides |

[![Guide: how to add a note, and the picture sizes](docs/add-your-own.jpg)](docs/add-your-own.jpg)

You can add up to 24 notes, or fewer if your browser runs out of space. The pictures are made smaller and saved in this browser only. Another browser or computer does not have them, and clearing the browser's data removes them.

**The rules are different in every country.** Before you use a picture of real money, check what your central bank allows. Some ask for the word SPECIMEN, a low resolution, or that portraits are not bent; for that, tick **Keep the note flat**. Do not print the pictures or pass them on.

## Is this real money?

No. Every note that comes with Money Rain is our own invention: invented banks, people and places, with "NOT LEGAL TENDER" on both sides. No banknote was scanned, traced or copied, and no central bank has anything to do with this project.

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
- `cpu.html`: the version without a graphics card. `cpu/make.mjs` photographs the 3D scene for it; run it again after changing the look of the pile.
- `notes/`: the artwork of the notes, drawn by `aurelnotes/` and `catnotes/`.
- `release/`: the files that go into the zip next to the page.

Tests need Node.js and [Playwright](https://playwright.dev) (`npm install playwright && npx playwright install chromium`), and `test-release.mjs` needs a graphics chip:

```sh
node test-coins.mjs
node test-cpu.mjs
node test-release.mjs
```

## Please do not upload your money

Do not upload pictures of banknotes here: not in issues, not in pull requests, not in forks. That goes for real notes, specimens and your own designs. Most central banks restrict pictures of their notes, and whoever puts them online is responsible for that. Your pictures belong only on your own computer. Uploads will be removed.

## Licence

MIT, code and artwork, see `LICENSE`. Included software: `release/THIRD-PARTY-NOTICES.md`. Privacy: `release/PRIVACY.md`.
