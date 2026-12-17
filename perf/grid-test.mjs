// Size grid stability test on a slow phone.
//
//   npm run test:grid                      (live GitHub Pages site, 3 runs)
//   npm run test:grid -- --url http://127.0.0.1:5175/ --runs 5
//
// Opens the page in Chrome as a 375 x 812 @3x phone on Slow 4G with a 4x CPU slowdown
// (values from perf/profile.mjs), records a DevTools trace, and follows
// [data-testid="size-grid"] on every frame from first paint until the page is fully loaded.
// It fails when the grid moves more than size_grid_shift_px_max, when a size button is smaller
// than size_button_min_px, or when a watched element is missing.
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_URL, lighthouseSettings as LS, watchedElements as W } from './profile.mjs';
import { loadBudget } from './budget.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const URL_ = arg('url', DEFAULT_URL);
const RUNS = Number(arg('runs', 3));
const OUT = arg('out', fileURLToPath(new URL('./results/', import.meta.url)));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const hit = candidates.find(p => existsSync(p));
  if (!hit) throw new Error('Chrome not found. Set CHROME_PATH to your Chrome executable.');
  return hit;
}

// Runs inside the page before any of its own code. Logs the grid on every frame that changes it.
function tracker(sel) {
  const log = { frames: [], shifts: [], firstPaint: null };
  window.__gridTest = log;
  const desc = n => n && n.tagName ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') : String(n && n.nodeName);
  new PerformanceObserver(l => l.getEntries().forEach(e => {
    if (e.name === 'first-paint' || (e.name === 'first-contentful-paint' && log.firstPaint === null)) log.firstPaint = e.startTime;
  })).observe({ type: 'paint', buffered: true });
  new PerformanceObserver(l => l.getEntries().forEach(e => log.shifts.push({
    t: Math.round(e.startTime), value: e.value,
    sources: (e.sources || []).map(s => `${desc(s.node)} y ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}`),
  }))).observe({ type: 'layout-shift', buffered: true });
  let last = '';
  const tick = () => {
    const g = document.querySelector(sel.sizeGrid);
    const buttons = document.querySelectorAll(`${sel.sizeButton}, ${sel.sizeButtonSoldOut}`);
    const snap = g ? {
      top: Math.round(g.getBoundingClientRect().top + scrollY),
      height: Math.round(g.getBoundingClientRect().height),
      buttons: buttons.length,
      twoLine: g.querySelectorAll('.two-line').length,
    } : null;
    const key = JSON.stringify(snap);
    if (key !== last) { log.frames.push({ t: performance.now(), grid: snap }); last = key; }
    if (performance.now() < 60000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function runOnce(browser, i) {
  const page = await browser.newPage();
  const s = LS.screenEmulation;
  await page.emulate({
    viewport: { width: s.width, height: s.height, deviceScaleFactor: s.deviceScaleFactor, isMobile: s.mobile, hasTouch: s.mobile },
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  });
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: LS.throttling.requestLatencyMs,
    downloadThroughput: (LS.throttling.downloadThroughputKbps * 1024) / 8,
    uploadThroughput: (LS.throttling.uploadThroughputKbps * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: LS.throttling.cpuSlowdownMultiplier });
  await page.evaluateOnNewDocument(tracker, W);

  const trace = join(OUT, `grid-trace-run${i}.json`);
  await page.tracing.start({ path: trace, screenshots: true });
  const sep = URL_.includes('?') ? '&' : '?';
  await page.goto(`${URL_}${sep}run=${Date.now()}`, { waitUntil: 'load', timeout: 120000 });
  await new Promise(r => setTimeout(r, 2000)); // keep watching a little after "load"
  await page.tracing.stop();

  const data = await page.evaluate((sel) => {
    const log = window.__gridTest;
    const missing = Object.entries(sel).filter(([, q]) => !document.querySelector(q)).map(([k]) => k);
    const sizes = [...document.querySelectorAll(`${sel.sizeButton}, ${sel.sizeButtonSoldOut}`)]
      .map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height));
    const nav = performance.getEntriesByType('navigation')[0];
    return { ...log, missing, minButton: sizes.length ? Math.floor(Math.min(...sizes)) : 0, load: Math.round(nav.loadEventEnd) };
  }, W);
  await page.close();

  // Grid state at first paint = last frame logged at or before first paint.
  const fp = data.firstPaint ?? 0;
  const atPaintIdx = Math.max(0, data.frames.findLastIndex(f => f.t <= fp));
  const after = data.frames.slice(atPaintIdx);
  let movement = 0, heightChanges = 0;
  for (let k = 1; k < after.length; k++) {
    const a = after[k - 1].grid, b = after[k].grid;
    if (!a || !b) { movement = Infinity; continue; }
    movement += Math.abs(b.top - a.top);
    if (b.height !== a.height) heightChanges++;
  }
  const start = after[0]?.grid;
  return {
    run: i, firstPaintMs: Math.round(fp), loadMs: data.load,
    gridAtFirstPaint: start, gridChangesAfterPaint: after.length - 1,
    topMovementPx: movement, heightChanges,
    layoutShifts: data.shifts, minButtonPx: data.minButton, missing: data.missing, trace,
  };
}

const budget = loadBudget();
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true });
const results = [];
try {
  for (let i = 1; i <= RUNS; i++) results.push(await runOnce(browser, i));
} finally {
  await browser.close();
}

let failed = false;
console.log(`\nSize grid test – ${URL_}`);
console.log(`375x812 @3x, Slow 4G (${LS.throttling.requestLatencyMs} ms, ${LS.throttling.downloadThroughputKbps} Kbps), CPU x${LS.throttling.cpuSlowdownMultiplier}, ${RUNS} runs\n`);
for (const r of results) {
  const g = r.gridAtFirstPaint || {};
  const ok = r.topMovementPx <= budget.size_grid_shift_px_max && r.minButtonPx >= budget.size_button_min_px && !r.missing.length;
  if (!ok) failed = true;
  console.log(`run ${r.run}: ${ok ? 'PASS' : 'FAIL'} | first paint ${r.firstPaintMs} ms, load ${r.loadMs} ms`
    + ` | grid at first paint: top ${g.top}px, height ${g.height}px, ${g.buttons} buttons`
    + ` | grid moved ${r.topMovementPx}px (max ${budget.size_grid_shift_px_max}), height changes ${r.heightChanges}, layout shifts ${r.layoutShifts.length}`
    + ` | smallest size button ${r.minButtonPx}px (min ${budget.size_button_min_px})`
    + (r.missing.length ? ` | MISSING: ${r.missing.join(', ')}` : ''));
  for (const s of r.layoutShifts) console.log(`        shift ${s.value.toFixed(4)} at ${s.t} ms: ${s.sources.join('; ')}`);
}
writeFileSync(join(OUT, 'grid-test-results.json'), JSON.stringify({ url: URL_, budget, results }, null, 2));
console.log(`\nTraces and results: ${OUT}  (open a trace in Chrome DevTools > Performance > Load profile)`);
process.exit(failed ? 1 : 0);
