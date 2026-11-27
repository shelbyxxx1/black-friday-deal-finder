import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { deals, sourceRegistry } from '../app/data.js';
import { defaults, discount, saving, filterDeals, filterHash, normalizeFilters, readRoute } from '../app/filters.js';
import { escape, money } from '../app/views.js';

test('36 unique, evidenced offers span at least eight stores and six categories', () => {
  assert.equal(deals.length, 36);
  assert.equal(new Set(deals.map(deal => deal.id)).size, 36);
  assert.ok(new Set(deals.map(deal => deal.store)).size >= 8);
  assert.ok(new Set(deals.map(deal => deal.category)).size >= 6);
  for (const deal of deals) {
    for (const key of ['id', 'title', 'store', 'category', 'url', 'source', 'sourceUrl', 'evidence', 'caveat']) assert.ok(deal[key], `${deal.id}: ${key}`);
    assert.ok(deal.price > 0 && deal.was > deal.price);
    assert.equal(new URL(deal.url).protocol, 'https:');
    assert.equal(new URL(deal.sourceUrl).protocol, 'https:');
    assert.ok(deal.checked.startsWith('2026-11-27T'));
    assert.ok(Date.parse(deal.checked) > Date.parse('2026-11-27T00:42:00Z'));
    assert.ok(Date.parse(deal.checked) <= Date.now());
    assert.ok(['NEW LOW', 'STRONG DEAL', 'GOOD DEAL', 'ROUTINE SALE'].includes(deal.verdict));
    assert.equal(discount(deal), Math.round((1 - deal.price / deal.was) * 100));
    assert.equal(saving(deal), Math.round((deal.was - deal.price) * 100) / 100);
    assert.ok(existsSync(new URL(`../app/art/${deal.art}.svg`, import.meta.url)));
  }
  assert.equal(sourceRegistry.reduce((total, source) => total + source.offers, 0), deals.length);
  assert.ok(new Set(deals.map(deal => deal.verdict)).size === 4);
});

test('search matches titles, stores, and categories, including multiple words', () => {
  assert.equal(filterDeals(deals, { ...defaults, q: 'Shark' }).length, 2);
  assert.equal(filterDeals(deals, { ...defaults, q: 'tARgeT' }).length, 1);
  assert.equal(filterDeals(deals, { ...defaults, q: 'Beauty' }).length, 4);
  const matches = filterDeals(deals, { ...defaults, q: 'amazon audio' });
  assert.equal(matches.length, 2);
  assert.ok(matches.every(deal => deal.store === 'Amazon' && deal.category === 'Audio'));
  assert.equal(filterDeals(deals, { ...defaults, q: '     ' }).length, 36);
});

test('category, store, and rounded minimum discount filters compose', () => {
  const matches = filterDeals(deals, { ...defaults, q: 'shark', category: 'Home', store: 'Amazon', min: '40' });
  assert.equal(matches.length, 1);
  assert.equal(matches[0].title, 'Shark NV752 Rotator Powered Lift-Away');
  assert.equal(filterDeals(deals, { ...defaults, store: 'Target', category: 'Beauty' }).length, 0);
  for (const threshold of ['20', '40', '50']) {
    assert.ok(filterDeals(deals, { ...defaults, min: threshold }).every(deal => discount(deal) >= Number(threshold)));
  }
});

test('all four sorts are monotonic and never mutate source data', () => {
  const originalOrder = deals.map(deal => deal.id);
  const metric = { discount, saving, price: deal => -deal.price, checked: deal => Date.parse(deal.checked) };
  for (const sort of Object.keys(metric)) {
    const sorted = filterDeals(deals, { ...defaults, sort });
    for (let index = 1; index < sorted.length; index++) assert.ok(metric[sort](sorted[index - 1]) >= metric[sort](sorted[index]));
  }
  assert.deepEqual(deals.map(deal => deal.id), originalOrder);
});

test('route state round trips, with constrained sort and discount values', () => {
  const filters = { q: 'Shark & more', category: 'Home', store: 'Amazon', min: '40', sort: 'saving' };
  assert.deepEqual(readRoute(filterHash(filters)), { path: '/', filters });
  assert.deepEqual(normalizeFilters({ min: '-100', sort: '__proto__' }), defaults);
  assert.equal(readRoute('#/deal/apple-airpods-pro-3-wireless-earbuds-amazon').path, '/deal/apple-airpods-pro-3-wireless-earbuds-amazon');
});

test('text and attribute escaping and cents-preserving money formats', () => {
  assert.equal(escape(`<img onerror="x">&'`), '&lt;img onerror=&quot;x&quot;&gt;&amp;&#39;');
  assert.equal(money(549.99), '$549.99');
  assert.equal(money(99), '$99');
});

test('app source uses local modules and no background-network or persistence APIs', () => {
  const files = readdirSync(new URL('../app/', import.meta.url));
  for (const file of files.filter(name => /\.(?:js|css)$/.test(name))) {
    const text = readFileSync(new URL(`../app/${file}`, import.meta.url), 'utf8');
    assert.ok(!/\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|eval\s*\(|localStorage|sessionStorage|serviceWorker|document\.cookie)/.test(text), file);
    if (file !== 'data.js') assert.ok(!/https?:\/\//.test(text), file);
  }
});
