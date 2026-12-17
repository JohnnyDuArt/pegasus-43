// Lighthouse performance check with the profile's settings (simulated Slow 4G, 4x CPU, 375x812 @3x).
//
//   npm run test:lighthouse
//   npm run test:lighthouse -- --url http://127.0.0.1:5175/ --runs 3
//
// Fails when the median performance score is below performance_score_min in speed-budget.json.
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_URL, lighthouseSettings } from './profile.mjs';
import { loadBudget } from './budget.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const URL_ = arg('url', DEFAULT_URL);
const RUNS = Number(arg('runs', 3));
const OUT = fileURLToPath(new URL('./results/', import.meta.url));

const budget = loadBudget();
mkdirSync(OUT, { recursive: true });
const config = { extends: 'lighthouse:default', settings: { ...lighthouseSettings, onlyCategories: ['performance'] } };

const runs = [];
for (let i = 1; i <= RUNS; i++) {
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new'] });
  try {
    const { lhr, report } = await lighthouse(URL_, { port: chrome.port, output: ['json', 'html'] }, config);
    writeFileSync(join(OUT, `lighthouse-run${i}.html`), report[1]);
    const a = lhr.audits;
    runs.push({
      run: i,
      score: Math.round(lhr.categories.performance.score * 100),
      fcp: a['first-contentful-paint'].displayValue,
      lcp: a['largest-contentful-paint'].displayValue,
      cls: a['cumulative-layout-shift'].displayValue,
      tbt: a['total-blocking-time'].displayValue,
      si: a['speed-index'].displayValue,
    });
    writeFileSync(join(OUT, `lighthouse-run${i}.json`), JSON.stringify(lhr, null, 2));
  } finally {
    await chrome.kill();
  }
}

const scores = runs.map(r => r.score).sort((a, b) => a - b);
const median = scores[Math.floor(scores.length / 2)];
console.log(`\nLighthouse (mobile, simulated Slow 4G, CPU x4, 375x812 @3x) – ${URL_}\n`);
for (const r of runs) console.log(`run ${r.run}: score ${r.score} | FCP ${r.fcp} | LCP ${r.lcp} | CLS ${r.cls} | TBT ${r.tbt} | Speed Index ${r.si}`);
const ok = median >= budget.performance_score_min;
console.log(`\nmedian score ${median} (min ${budget.performance_score_min}): ${ok ? 'PASS' : 'FAIL'}`);
console.log(`Full reports: ${OUT}`);
process.exit(ok ? 0 : 1);
