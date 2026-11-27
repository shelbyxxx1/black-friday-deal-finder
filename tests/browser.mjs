import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deals } from '../app/data.js';
import { defaults, filterDeals } from '../app/filters.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { default: puppeteer } = await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const browser = await puppeteer.launch({
  executablePath: process.env.CHROMIUM || '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars'],
});
const origin = 'http://localhost:8080';
const page = await browser.newPage();
const failures = [];
const requests = [];
const checks = {};
page.on('pageerror', error => failures.push(String(error)));
page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
page.on('request', request => requests.push(request.url()));
page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
const ready = () => page.waitForFunction(() => window.__shotReady === true && document.querySelector('#main')?.dataset.route === (location.hash.replace(/^#/, '').split('?')[0] || '/'));
const count = () => page.$$eval('#deal-grid > .deal-card', cards => cards.length);
const goto = async path => { await page.goto(`${origin}/${path}`, { waitUntil: 'networkidle0' }); await ready(); };
const search = async term => { await page.$eval('#search', (input, value) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); }, term); await ready(); };
const choose = async (selector, value) => { await page.select(selector, value); await ready(); };

try {
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await goto('#/');
  assert.equal(await count(), 36);
  assert.equal(await page.$$eval('.best-items > a', links => links.length), 5);
  checks.initialCards = await count();
  const firstLoad = await page.evaluate(() => performance.getEntriesByType('resource').map(resource => ({ name: resource.name, bytes: resource.decodedBodySize })));
  await search('Shark');
  assert.equal(await count(), 2);
  checks.searchShark = await count();
  await search('Target');
  assert.equal(await count(), 1);
  checks.searchStore = await count();
  await search('Beauty');
  assert.equal(await count(), 4);
  checks.searchCategory = await count();
  await search('');
  await choose('[name="category"]', 'Kitchen');
  assert.equal(await count(), filterDeals(deals, { ...defaults, category: 'Kitchen' }).length);
  checks.kitchen = await count();
  await choose('[name="min"]', '40');
  assert.equal(await count(), 2);
  checks.kitchen40 = await count();
  await choose('[name="store"]', 'Sur La Table');
  assert.equal(await count(), 0);
  assert.match(await page.$eval('.empty-state', element => element.textContent), /No deal matches — clear the filters/);
  checks.emptyState = true;
  await page.click('[data-clear]'); await ready();
  assert.equal(await count(), 36);
  checks.clearFilters = true;
  for (const sort of ['saving', 'price', 'checked', 'discount']) {
    await choose('#sort', sort);
    const expected = filterDeals(deals, { ...defaults, sort }).map(deal => deal.id);
    assert.deepEqual(await page.$$eval('#deal-grid > .deal-card', cards => cards.map(card => card.dataset.dealId)), expected);
  }
  checks.allSorts = true;
  await search('Shark');
  await page.click('.card-body h3 a'); await ready();
  assert.match(await page.$eval('#deal-heading', element => element.textContent), /Shark/);
  await page.click('[data-back]'); await ready();
  assert.equal(await count(), 2);
  assert.equal(await page.$eval('#search', input => input.value), 'Shark');
  checks.backPreservesFilters = true;
  await page.click('.save-button'); await ready();
  await page.click('.saved-link'); await ready();
  assert.equal(await count(), 1);
  await page.click('.save-button'); await ready();
  assert.equal(await count(), 0);
  checks.savedDeals = true;
  await goto('#/');
  await search('\"><img src=x onerror=window.__injected=true>');
  assert.equal(await page.$eval('#active-filters', element => element.querySelectorAll('img').length), 0);
  assert.equal(await page.evaluate(() => window.__injected), undefined);
  checks.escapedInput = true;
  await goto('#/deal/apple-airpods-pro-3-wireless-earbuds-amazon');
  assert.equal(await page.$eval('#deal-heading', element => element.textContent), 'Apple AirPods Pro 3 Wireless Earbuds');
  assert.equal(await page.$eval('.detail-price strong', element => element.textContent), '$149');
  assert.ok(await page.$('.receipt-panel'));
  checks.detail = true;
  assert.equal(await page.$$eval('.comparison tbody tr', rows => rows.length), 2);
  assert.match(await page.$eval('.offer-peek', element => element.textContent), /Target \$150/);
  checks.storeComparison = true;
  await goto('#/deal/not-a-real-id');
  assert.ok(await page.$('.not-found'));
  checks.notFound = true;
  await goto('#/method');
  assert.equal(await page.$eval('.source-ledger', element => element.querySelectorAll('a').length), 3);
  checks.methodology = true;
  for (const deal of deals) {
    await page.evaluate(id => { location.hash = `#/deal/${id}`; }, deal.id);
    await ready();
    assert.equal(await page.$eval('#deal-heading', element => element.textContent), deal.title);
  }
  checks.allDetailRoutes = deals.length;
  for (const width of [360, 520, 768, 1280]) {
    await page.setViewport({ width, height: 844, deviceScaleFactor: 1 });
    await goto('#/');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `List overflow at ${width}`);
    await goto('#/deal/apple-airpods-pro-3-wireless-earbuds-amazon');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Detail overflow at ${width}`);
  }
  checks.responsiveWidths = [360, 520, 768, 1280];

  mkdirSync(join(root, 'tests/artifacts'), { recursive: true });
  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  const layouts = [];
  for (const shot of shots) {
    await page.setViewport({ ...shot.viewport, deviceScaleFactor: 1, isMobile: shot.viewport.width < 500 });
    await goto(shot.path);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#toast')).opacity === '0');
    if (shot.scrollTo === 'filters') {
      await page.$eval('#filters', element => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY - 18, behavior: 'instant' }));
      await page.waitForFunction(() => [...document.images].filter(image => image.getBoundingClientRect().bottom > 0 && image.getBoundingClientRect().top < innerHeight).every(image => image.complete));
    }
    const layout = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, cards: document.querySelectorAll('#deal-grid > .deal-card').length, result: document.querySelector('#result-count')?.textContent || null, firstCard: document.querySelector('.deal-card')?.getBoundingClientRect().toJSON() || null }));
    assert.ok(layout.scrollWidth <= shot.viewport.width, `${shot.file}: horizontal overflow`);
    await page.screenshot({ path: join(root, 'screenshots', shot.file), type: 'jpeg', quality: 80, fullPage: false });
    writeFileSync(join(root, 'tests/artifacts', shot.file.replace('.jpg', '.html')), await page.content());
    layouts.push({ file: shot.file, ...layout });
  }
  checks.filteredCombination = layouts.find(layout => layout.file === '4-filtered.jpg').cards;
  assert.equal(checks.filteredCombination, 1);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true });
  await goto('#/');
  checks.phoneColumns = await page.$eval('.deal-grid', grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  assert.equal(checks.phoneColumns, 1);
  checks.externalRequests = requests.filter(url => !url.startsWith(`${origin}/`)).length;
  assert.equal(checks.externalRequests, 0);
  checks.consoleErrors = failures.length;
  assert.deepEqual(failures, []);
  const report = { checks, layouts, firstLoad, failures };
  writeFileSync(join(root, 'tests/artifacts/browser-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
