# Size grid stability on a slow phone

This page follows the **Web Platform Slow 4G Mobile Check Profile**:
- **Phone:** 375 × 812 CSS px at 3x, mobile on.
- **Network:** Slow 4G, which is a 150 ms round trip and 1638.4 Kbps. When the real browser is slowed, that becomes 562.5 ms per request and 1474.56 Kbps.
- **CPU:** 4x slowdown.

This file explains what moved in the size grid, what was changed to stop it, and how to run the same test again.

## 1. The budget: `speed-budget.json`

```json
{
  "performance_score_min": 90,
  "size_grid_shift_px_max": 0,
  "size_button_min_px": 48
}
```

| Key | Value | Why |
|---|---|---|
| `performance_score_min` | 90 | The required value. The page scores 100, so 90 leaves room for slower days on the real network. |
| `size_grid_shift_px_max` | 0 | The only value the profile allows. The grid must not move at all between first paint and fully loaded. |
| `size_button_min_px` | 48 | Stricter than the required 44, and the value this design uses. The size buttons are 109 × 48 px, and the check reads the smaller side. |

`perf/budget.mjs` rejects the file if it is missing a key, adds a key, or has a looser value than the profile requires. Both tests read their limits from this file.

## 2. What pushed the size grid around

I measured the first published version (commit `e2f218f`) with the slow phone settings above, over 4 runs. Every run gave the same result:

| Time | What happened |
|---|---|
| ~1.45 s | **First paint.** The title, price, photo and the US/EU toggle are drawn. The grid is in place (top at 783 px) but **empty: 0 px tall, 0 buttons**. |
| ~1.50 s | `app.js` runs and builds the 26 buttons from `data.js`. The grid jumps from **0 to 496 px** tall. |
| same frame | Everything under the grid is **pushed down 496 px**. Chrome logged a layout shift on `section#cta`, the Add to Bag area, which moved from y 811 off the screen. |
| same frame | The title text changes from "Pegasus 43" to "Nike Pegasus 43". It is late text above the grid, which is exactly what the profile watches on `[data-testid="price"]`. It did not wrap here, but at a larger text size it could have pushed the grid down. |

**Root cause:** the grid and part of the text above it were drawn by JavaScript after the first paint, instead of being in the HTML.

A review also flagged a third risk. `fitLabels()` ran again on `document.fonts.ready`. If a font finished loading late, it could switch labels to two lines after the grid was drawn.

## 3. What was changed

| Change | File | Effect |
|---|---|---|
| The 26 size buttons are now written into the HTML, generated from `data.js` with the same markup as `app.js` | `index.html`, `perf/prerender-grid.mjs` | The grid is complete, 496 px with 26 buttons, at first paint. Run `npm run build:grid` after any change to `data.js`. |
| `app.js` no longer rebuilds the grid on load | `app.js` | Nothing replaces the buttons after the first paint. The grid is only rebuilt when the user taps US/EU or Add to Bag. |
| The final product name ("Nike Pegasus 43") and the buy-bar name are in the HTML | `index.html` | No late text above the grid. |
| `fitLabels()` is no longer run again on `document.fonts.ready` | `app.js` | Labels can't change to two lines after the grid has been drawn. It runs once, before the first paint, and again only on resize or rotation. Even then, a two-line button keeps its 48 px height, so the grid does not move. The page uses only system fonts, so no font arrives late. |
| The gallery keeps a fixed square (`aspect-ratio: 1/1`), and the dots row a fixed 24 px | `styles.css` | Space above the grid is reserved before any image or script arrives. |
| The five `data-testid` hooks from the profile are on the page | `index.html`, `app.js` | `size-grid`, `size-button` (17 with the 8 December stock), `size-button-sold-out` (9), `main-photo` and `price`. The test ids survive the US/EU switch and Add to Bag. |

## 4. Results after the change

Measured on 17 Dec 2026 with the settings above. I ran 3 runs on the current code served locally, then the same test again on the live site after publishing.

**Grid test** (`npm run test:grid`), measured with the real browser slowed down:

| Run | First paint | Grid at first paint | Grid moved | Height changes | Layout shifts | Smallest size button |
|---|---|---|---|---|---|---|
| 1 | 1492 ms | top 783 px, 496 px tall, 26 buttons | **0 px** | 0 | 0 | 48 px |
| 2 | 1456 ms | top 783 px, 496 px tall, 26 buttons | **0 px** | 0 | 0 | 48 px |
| 3 | 1480 ms | top 783 px, 496 px tall, 26 buttons | **0 px** | 0 | 0 | 48 px |

**Lighthouse** (`npm run test:lighthouse`, simulated throttling as in the profile): score **100** in all 3 runs, with FCP 1.2 s, LCP 1.2 s, CLS 0 and TBT 0 ms.

**Live site** (https://johnnyduart.github.io/pegasus-43/, commit `b24217f`, 3 runs of `npm test`):

| Check | Run 1 | Run 2 | Run 3 | Budget | Result |
|---|---|---|---|---|---|
| Grid moved after first paint | 0 px | 0 px | 0 px | ≤ 0 px | PASS |
| Grid at first paint | 496 px, 26 buttons | 496 px, 26 buttons | 496 px, 26 buttons | – | complete |
| Layout shifts | 0 | 0 | 0 | – | – |
| Smallest size button | 48 px | 48 px | 48 px | ≥ 48 px | PASS |
| Lighthouse performance | 100 | 100 | 100 | ≥ 90 | PASS |

**Vercel** (https://pegasus-43-chi.vercel.app/, 17 Dec 2026, with the 8 December stock: 9 sold out, 7 low, 10 in stock):

| Check | Run 1 | Run 2 | Run 3 | Budget | Result |
|---|---|---|---|---|---|
| Lighthouse performance (mobile) | 100 | 100 | 100 | ≥ 90 | PASS |
| FCP / LCP | 0.9 s / 0.9 s | 0.9 s / 0.9 s | 0.9 s / 0.9 s | – | – |
| CLS / TBT | 0 / 0 ms | 0 / 0 ms | 0 / 0 ms | – | – |
| Grid moved after first paint | 0 px | 0 px | 0 px | ≤ 0 px | PASS |
| Smallest size button | 48 px | 48 px | 48 px | ≥ 48 px | PASS |

The full Lighthouse report is in `evidence/lighthouse-mobile-vercel.html`, and a 375 px phone screenshot with US M 8.5 tapped is in `evidence/phone-375-size-M8.5-tapped.png`. To take that screenshot again, run `npm run screenshot`.

## 5. Run the tests yourself

You need Node 18 or newer and Google Chrome. If Chrome is not in its usual place, set `CHROME_PATH`.

```bash
npm install
npm test                       # grid test + Lighthouse, live site, 3 runs each
npm run test:grid              # only the size grid test
npm run test:lighthouse        # only Lighthouse
npm run test:grid -- --url http://127.0.0.1:5175/ --runs 5   # another URL / more runs
```

Each command prints PASS or FAIL per run, and exits with code 1 if anything fails. Results go to `perf/results/`:
- One DevTools trace per run. Open it in Chrome DevTools, then **Performance → Load profile**, to see the filmstrip.
- The full Lighthouse reports.

All settings live in `perf/profile.mjs`, copied from the profile, so every run uses the same phone and network.

**How the grid test measures movement:**
1. It reads `[data-testid="size-grid"]` on every frame, from before the first paint until 2 s after `load`.
2. It takes the grid's state at the first paint as the starting point.
3. It adds up every change in the grid's top edge after that.

It also logs every height change and every layout shift, with the element that moved.

## 6. Known limits

- **The largest element on the first screen is the title, not the photo.** The gallery uses inline SVG placeholders, and Lighthouse does not count inline SVG as an image. When the real 1125 × 1125 px photo goes in, it should be an `<img>` with `width`/`height`, inside the existing square slide, keeping `data-testid="main-photo"`. The slide already reserves the space, so the photo can't push the grid.
- **Sold-out sizes stay tappable** so they can open "Notify me", as the page plan asks. The profile describes them as "disabled". They do keep their full size in the grid, which is what the check measures. This needs agreeing with the profile owner.
- **The grid test slows the real browser** and does not use Lighthouse's simulation, because a simulated run cannot show frame-by-frame movement. Timings vary a little between runs. The movement result was the same in every run.
