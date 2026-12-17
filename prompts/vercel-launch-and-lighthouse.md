# Prompt: launch the phone shoe page on Vercel and run a mobile Lighthouse test

Paste this into Claude Code from the root of this repo. Fill in the <placeholders>.

---
Put this shoe page live on Vercel with the latest stock, and test it like a phone.

Inputs
- Stock file: <path to the new Size and Stock Snapshot JSON>
- Repo: https://github.com/<owner>/<repo>, branch main (Vercel is already connected and deploys main)
- Live URL: <https://<project>.vercel.app/>. Ask me if you don't know it.
- Budget: speed-budget.json at the repo root. Never loosen it.

Steps
1. Update the stock: replace data.js with the new snapshot (all 26 sizes, same fields), then run
   `npm run build:grid` so the buttons in index.html match. Tell me how many sizes are
   in stock, low and sold out.
2. Check the page at 375 × 812: sold-out sizes have a grey background and a strike-through, and
   keep their full 48 px size. No horizontal scroll.
3. Serve the page locally and run `npm run test:grid -- --url http://127.0.0.1:<port>/`.
   Stop if anything fails.
4. Commit and push to main. Wait until the live URL serves the new data (check the sold-out
   count in its HTML) before testing. Don't test an old deploy.
5. On the live URL, run:
   - `npm run test:lighthouse -- --url <live URL> --runs 3`
     (mobile, simulated Slow 4G: 150 ms RTT, 1638.4 Kbps, 4x CPU slowdown, 375 × 812 at 3x;
     the settings are in perf/profile.mjs)
   - `npm run test:grid -- --url <live URL>`
   - `npm run screenshot -- --url <live URL> --sku <a low-stock SKU>`
6. Save the evidence: run 1's Lighthouse report as evidence/lighthouse-mobile-vercel.html and .json,
   and the screenshot in evidence/.
7. Make `Live: <live URL>` the first line of README.md. Update the stock totals and scores in
   README.md and PERFORMANCE.md, then commit and push.
8. Report back: live URL, commit hash, the 3 Lighthouse scores with FCP, LCP, CLS and TBT,
   grid movement, smallest button, and PASS/FAIL against speed-budget.json.
   If the score is below the budget or the grid moves, stop and tell me what moved.
