// Phone screenshot with a size tapped (375 x 812 @3x, touch on).
//   npm run screenshot                                   (Vercel site, taps US M 8.5)
//   npm run screenshot -- --url http://127.0.0.1:5175/ --sku HV7521-001-105
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { lighthouseSettings as LS } from './profile.mjs';

const arg = (n, f) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : f; };
const URL_ = arg('url', 'https://pegasus-43-chi.vercel.app/');
const SKU = arg('sku', 'HV7521-001-085');
const OUT = fileURLToPath(new URL('./results/', import.meta.url));
const chrome = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].filter(Boolean).find(existsSync);

mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage();
const s = LS.screenEmulation;
await page.emulate({
  viewport: { width: s.width, height: s.height, deviceScaleFactor: s.deviceScaleFactor, isMobile: true, hasTouch: true },
  userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
});
await page.goto(URL_, { waitUntil: 'load' });
await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, document.getElementById('size-section').offsetTop - 56); });
await page.tap(`[data-sku="${SKU}"]`);
await new Promise(r => setTimeout(r, 400));
const file = join(OUT, `phone-size-tapped-${SKU}.png`);
await page.screenshot({ path: file });
const state = await page.evaluate(() => ({ status: document.getElementById('size-status').textContent, cta: document.getElementById('add-btn').textContent }));
await browser.close();
console.log(file, state);
