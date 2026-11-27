# Cutline — Black Friday, with the receipts.

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/shelbyxxx1/black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/shelbyxxx1/black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

A small, original, offline-ready Black Friday shortlist: **36 checked offers, 21 stores, 12 categories**, and nine two-store product comparisons. No invented price history, countdown clocks, external assets, or background requests. Prices are a **27 November 2026 snapshot**, not a continuously refreshed feed.

## Run

Use Node.js 22.18 or later. No install or build step is required.

```sh
node serve.ts
```

Open `http://localhost:8080`. To choose another port, run `node serve.ts --port 8081`. The server binds to the local machine and serves only `app/`. Any ordinary static HTTP server can serve that directory instead.

## Explore

- Search product names, stores, and categories; multiple words combine.
- Combine category, store, and minimum-percentage filters. The result count and empty state update immediately.
- Sort by percentage discount, dollars saved, price, or check time.
- Open a price file at `#/deal/<id>` for the source, exact check timestamp, caveats, and other listed stores.
- Save offers for the current visit with the heart. No cookies or persistent browser storage are used.
- Share the current filters through the URL hash. Returning from a deal preserves the previous shortlist.
- Press `/` to focus search. Every control also works with a keyboard.

## Price evidence

All retained prices were researched with `curl` during this session, after the opening at **2026-11-27T00:42:00Z**:

- **34 offers:** [The Guardian US, published 27 November 2026](https://www.theguardian.com/thefilter-us/2026/nov/27/best-black-friday-deals), first published at `2026-11-27T05:01:54Z`, updated at `2026-11-27T05:48:37Z`, checked at `2026-11-27T08:09:42Z`.
- **One offer:** [Dell’s XPS 13 page](https://www.dell.com/en-us/shop/cty/spd/xps13dx13260), checked at `2026-11-27T07:51:59Z`. The store’s $549.99 / $749.99 figures are retained, including cents and the estimated-value caveat.
- **One offer:** [Therabody’s Theragun Prime Plus page](https://www.therabody.com/products/theragun-prime-plus), checked at `2026-11-27T07:52:00Z`. The store showed $349.99 / $429.99; its structured offer also indicated availability at that check.

`app/data.js` contains the embedded fact ledger: each product, store, price pair, link, UTC check time, attribution, evidence phrase, and conditions. Its source registry retains SHA-256 hashes of the fetched source payloads. It does not reproduce the articles. No retained offer relies on a rolling article first published before today. No starter deals or images are used.

Percentage discounts are `Math.round((1 - price / was) * 100)`. Dollars saved are rounded to cents. The filter and percentage sort use that displayed, rounded percentage. Each source-listed store offer is counted separately: 36 offers cover 27 distinct products.

**Important limits:** a source reference price is not proof of historical transactions. “NEW LOW” relies on an explicit source statement: Dell’s yearly-low statement and the Guardian’s return-to-an-all-time-low statement for the Blink kit. It is not an independent price-history claim. Membership, color, size, shipping, tax, installation, and stock can change the actual value. The Prime-only robe price is explicitly marked. Store comparisons preserve each retailer’s own reference price and are not a market-wide best-price guarantee.

## Files

- `app/index.html` — semantic page shell and restrictive content security policy.
- `app/data.js` — locally embedded offers and source registry.
- `app/filters.js` — pure search, filtering, sorting, and hash-state functions.
- `app/views.js` — escaped card, detail, comparison, and methodology markup.
- `app/main.js` — rendering, route handling, and in-memory saved offers.
- `app/style.css`, `app/art/` — responsive styling and original SVG illustrations, not product photographs.
- `serve.ts` — standard-library-only static server.
- `main.ts` — standard-library-only deterministic packager using the unchanged supplied vendor library.
- `screenshots/`, `shots.json` — four actual Chromium captures and their routes/viewports. The phone capture is scrolled to the search and cards, as recorded in the manifest.

## Verify

```sh
node --test tests/unit.test.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out-repeat node main.ts
diff -r out out-repeat
diff -r app out/app
diff -r screenshots out/screenshots
```

Packaging copies the site and screenshots byte-for-byte and emits `dossier.json`. Caps: source text 163,840 bytes; at most four screenshots, 262,144 bytes each; at most 993 app entries and 16,777,216 app bytes. The output location defaults to `/output`.

For a browser smoke check, start `node serve.ts` and use headless Chromium directly; no Puppeteer installation or environment-supplied module is needed:

```sh
chromium --headless --no-sandbox --disable-gpu --virtual-time-budget=1800 --dump-dom 'http://127.0.0.1:8080/#/'
chromium --headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=1280,800 --virtual-time-budget=1800 --screenshot=/tmp/cutline-cover.png 'http://127.0.0.1:8080/#/'
```

Use the installed Chromium executable in place of `chromium` if needed. The list should contain 36 deal cards. Search for `shark` to narrow it to two, then select Amazon to narrow it to one. Open a price file and compare the four routes and viewports in `shots.json` with the retained screenshots.

MIT licensed. `vendor/makefun-frontend.ts` is copied unchanged from the supplied kit.
