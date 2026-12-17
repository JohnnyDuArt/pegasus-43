// Writes the 26 size buttons (US view, nothing selected) into index.html from data.js,
// with the same markup app.js uses, so the grid is complete at first paint.
// Run it again whenever data.js changes:   npm run build:grid
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('data.js', root), 'utf8'), ctx);
const sizes = [...ctx.window.PEGASUS_SIZES].sort((a, b) => a.display_order - b.display_order);
const num = v => String(Number(v));

const buttons = sizes.map(s => {
  const sold = s.stock_status === 'sold_out';
  const aria = `US men's ${num(s.size_us_men)}, women's ${num(s.size_us_women)}${sold ? ', sold out' : ''}`;
  const lbl = `<span class="lbl"><span class="part">M ${num(s.size_us_men)}</span><span class="sep"> / </span><span class="part">W ${num(s.size_us_women)}</span></span>`;
  return `          <button type="button" class="size-btn${sold ? ' is-soldout' : ''}" data-testid="${sold ? 'size-button-sold-out' : 'size-button'}" data-sku="${s.sku}" aria-pressed="false" aria-label="${aria}">${lbl}</button>`;
}).join('\n');

const file = new URL('index.html', root);
const html = readFileSync(file, 'utf8');
const re = /(<div class="size-grid" id="size-grid"[^>]*>\s*<!--[^]*?-->\n)[^]*?(\n\s*<\/div>\n\s*<p class="size-status")/;
if (!re.test(html)) throw new Error('size-grid block not found in index.html');
writeFileSync(file, html.replace(re, (m, open, close) => `${open}${buttons}${close}`));
console.log(`index.html: ${sizes.length} size buttons written`);
