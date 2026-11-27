import { deals, sourceRegistry } from './data.js';
import { discount, saving } from './filters.js';

export function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

export const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(value);
export const clock = value => `${new Date(value).toISOString().slice(11, 16)} UTC`;
const safeUrl = value => /^https:\/\/[^\s<>"']+$/.test(value) ? escape(value) : '#/';
const badgeClass = verdict => ({ 'NEW LOW': 'low', 'STRONG DEAL': 'strong', 'GOOD DEAL': 'good', 'ROUTINE SALE': 'routine' })[verdict] || 'routine';

function offersFor(deal) {
  return deal.productKey ? deals.filter(other => other.productKey === deal.productKey).sort((left, right) => left.price - right.price) : [deal];
}

export function badge(deal) {
  return `<span class="verdict ${escape(badgeClass(deal.verdict))}"><span aria-hidden="true">${deal.verdict === 'NEW LOW' ? '↘' : deal.verdict === 'ROUTINE SALE' ? '≈' : '✓'}</span> ${escape(deal.verdict)}</span>`;
}

export function card(deal, saved) {
  const offers = offersFor(deal);
  return `<article class="deal-card" data-deal-id="${escape(deal.id)}">
    <div class="card-art ${escape(deal.tone)}">
      <a href="#/deal/${escape(deal.id)}" tabindex="-1" aria-hidden="true"><img src="./art/${escape(deal.art)}.svg" alt="" width="280" height="144" loading="lazy"></a>
      <span class="cut-tag">−${escape(discount(deal))}%</span>
      <button class="save-button ${saved.has(deal.id) ? 'is-saved' : ''}" data-save="${escape(deal.id)}" aria-pressed="${saved.has(deal.id)}" aria-label="${saved.has(deal.id) ? 'Unsave' : 'Save'} ${escape(deal.title)}" title="Save for this visit"><span aria-hidden="true">${saved.has(deal.id) ? '♥' : '♡'}</span></button>
    </div>
    <div class="card-body">
      <div class="card-kicker"><span>${escape(deal.store)}</span><span>${escape(deal.category)}</span></div>
      <h3><a href="#/deal/${escape(deal.id)}">${escape(deal.title)}</a></h3>
      <div class="card-price"><strong>${escape(money(deal.price))}</strong><s>${escape(money(deal.was))}</s><span>Save ${escape(money(saving(deal)))}</span></div>
      <div class="card-verdict">${badge(deal)}<p>${escape(deal.evidence)}</p></div>
      <div class="card-receipt"><time datetime="${escape(deal.checked)}">Checked ${escape(clock(deal.checked))}</time><a href="${safeUrl(deal.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="${escape(deal.source)}">${escape(deal.sourceShort)} ↗</a></div>
      <div class="card-actions"><a class="details-link" href="#/deal/${escape(deal.id)}">${offers.length > 1 ? `Compare ${escape(offers.length)} stores` : 'The small print'}</a><a class="shop-link" href="${safeUrl(deal.url)}" target="_blank" rel="noopener noreferrer" aria-label="Shop ${escape(deal.title)} at ${escape(deal.store)}">Shop ${escape(deal.store)} <span aria-hidden="true">↗</span></a></div>
    </div>
  </article>`;
}

export function hero() {
  const stores = new Set(deals.map(deal => deal.store)).size;
  const categories = new Set(deals.map(deal => deal.category)).size;
  return `<section class="hero" aria-labelledby="hero-title">
    <div><p class="eyebrow"><span class="live-dot"></span> THE BLACK FRIDAY FIELD NOTES <span class="issue">/ NO. 001</span></p><h1 id="hero-title">Big cuts.<em> Small print included.</em></h1><p class="hero-copy">A considered shortlist of real deals. The prices, the proof, and no made-up urgency.</p></div>
    <div class="edition-stats" aria-label="${escape(deals.length)} deals across ${escape(stores)} stores and ${escape(categories)} categories"><div><strong>${escape(deals.length)}</strong><span>checked deals</span></div><div><strong>${escape(stores)}</strong><span>stores</span></div><div><strong>${escape(categories)}</strong><span>categories</span></div><p><span aria-hidden="true">✓</span> CHECKED 27 NOV · ALL TIMES UTC</p></div>
  </section>`;
}

export function bestStrip(best) {
  return `<section class="best-strip" aria-labelledby="best-heading"><div class="best-label"><span class="eyebrow">THE BIG CUTS</span><h2 id="best-heading">Best deals <span aria-hidden="true">↗</span></h2><p>Top 5 by % off</p></div><div class="best-items">${best.map(deal => `<a href="#/deal/${escape(deal.id)}"><strong>−${escape(discount(deal))}<small>%</small></strong><span>${escape(deal.shortTitle)}<small>${escape(money(deal.price))} · ${escape(deal.store)}</small></span></a>`).join('')}</div></section>`;
}

function options(values, allLabel, current) {
  return `<option value="">${escape(allLabel)}</option>${values.map(value => `<option value="${escape(value)}" ${value === current ? 'selected' : ''}>${escape(value)}</option>`).join('')}`;
}

export function filtersView(filters, categories, stores) {
  return `<form class="filters" id="filters" role="search" aria-label="Find deals">
    <label class="search-label"><span>FIND YOUR NEXT GOOD BUY</span><div class="search-input"><span aria-hidden="true">⌕</span><input name="q" id="search" type="search" placeholder="Product, store, or category…" value="${escape(filters.q)}" autocomplete="off" aria-label="Search title, store, or category"><kbd aria-hidden="true">/</kbd></div></label>
    <label><span>CATEGORY</span><select name="category" aria-label="Category">${options(categories, 'All categories', filters.category)}</select></label>
    <label><span>STORE</span><select name="store" aria-label="Store">${options(stores, 'All stores', filters.store)}</select></label>
    <label><span>MIN. DISCOUNT</span><select name="min" aria-label="Minimum discount">${[['0', 'Any discount'], ['20', '20% or more'], ['40', '40% or more'], ['50', '50% or more']].map(([value, label]) => `<option value="${escape(value)}" ${filters.min === value ? 'selected' : ''}>${escape(label)}</option>`).join('')}</select></label>
  </form>`;
}

export function listShell(filters, categories, stores, best, isSaved) {
  return `${isSaved ? `<section class="saved-heading"><p class="eyebrow">YOUR CONSIDERED SHORTLIST</p><h1>Sleep on it.</h1><p>Saved for this visit, not forever. No account or tracking needed.</p></section>` : hero() + bestStrip(best)}
    ${filtersView(filters, categories, stores)}
    <section class="results" aria-labelledby="results-heading"><div class="results-bar"><div class="results-summary"><h2 id="results-heading">${isSaved ? 'Your saved deals' : 'The shortlist'}</h2><span id="result-count" role="status" aria-live="polite"></span><button class="clear-button" id="clear-filters" type="button">Clear filters <span aria-hidden="true">×</span></button></div><label class="sort-label">Sort by <select id="sort" name="sort" aria-label="Sort deals">${[['discount', 'Biggest % off'], ['saving', 'Biggest $ saved'], ['price', 'Lowest price'], ['checked', 'Newest checked']].map(([value, label]) => `<option value="${escape(value)}" ${filters.sort === value ? 'selected' : ''}>${escape(label)}</option>`).join('')}</select></label></div><div id="active-filters" class="active-filters"></div><div id="deal-grid" class="deal-grid"></div></section>`;
}

export function emptyView(isSaved) {
  return `<div class="empty-state"><span aria-hidden="true">⌕</span><h3>${isSaved ? 'Nothing on the shortlist yet.' : 'No deal matches — clear the filters'}</h3><p>${isSaved ? 'Tap the heart on a deal to save it for this visit, or loosen your filters.' : 'Try a broader search, a different store, or a smaller discount.'}</p><button class="primary-button" data-clear type="button">Clear the filters</button>${isSaved ? '<a href="#/">Explore all deals →</a>' : ''}</div>`;
}

export function detailView(deal, saved) {
  const related = deals.filter(other => other.category === deal.category && other.id !== deal.id).slice(0, 3);
  const offers = offersFor(deal);
  const otherOffers = offers.filter(other => other.id !== deal.id);
  return `<div class="breadcrumbs"><a href="#/" data-back>← Back to the shortlist</a><span>${escape(deal.category)} / THE PRICE FILE</span></div>
    <section class="detail-layout" aria-labelledby="deal-heading"><div class="detail-visual ${escape(deal.tone)}"><span class="visual-label">CUTLINE / OBJECT NOTES</span><img src="./art/${escape(deal.art)}.svg" alt="Original illustration: ${escape(deal.artDescription)}" width="560" height="400"><p>Our illustration. The store has the product photos.</p></div>
    <div class="detail-info"><div class="detail-kicker"><span class="eyebrow">${escape(deal.store)} / ${escape(deal.category)}</span>${badge(deal)}</div><h1 id="deal-heading">${escape(deal.title)}</h1><p class="detail-description">${escape(deal.note)}</p><div class="detail-price"><strong>${escape(money(deal.price))}</strong><div><s>${escape(money(deal.was))}</s><span>usual / source reference</span></div><b>−${escape(discount(deal))}%</b></div><p class="saving-line">That’s ${escape(money(saving(deal)))} less than the reference price.</p>${otherOffers.length ? `<div class="offer-peek"><span>ALSO CHECKED</span>${otherOffers.map(other => `<a href="#/deal/${escape(other.id)}">${escape(other.store)} <strong>${escape(money(other.price))}</strong> <span aria-hidden="true">→</span></a>`).join('')}</div>` : ''}<div class="verdict-note"><strong>OUR TAKE: ${escape(deal.verdict)}</strong><p>${escape(deal.evidence)}</p></div><div class="detail-buttons"><a class="primary-button" href="${safeUrl(deal.url)}" target="_blank" rel="noopener noreferrer">View at ${escape(deal.store)} <span aria-hidden="true">↗</span></a><button class="secondary-button" data-save="${escape(deal.id)}" aria-pressed="${saved.has(deal.id)}">${saved.has(deal.id) ? '♥ Saved for this visit' : '♡ Save for later'}</button></div><p class="checkout-note">No affiliate links added. Confirm price, variant, shipping, and stock at checkout.</p></div></section>
    <section class="receipt-panel" aria-labelledby="receipt-heading"><div><p class="eyebrow">THE RECEIPT</p><h2 id="receipt-heading">Where this price came from.</h2></div><dl><div><dt>PRICE READ AT</dt><dd><a href="${safeUrl(deal.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(deal.source)} ↗</a></dd></div><div><dt>CHECKED IN THIS SESSION</dt><dd><time datetime="${escape(deal.checked)}">27 Nov 2026 · ${escape(clock(deal.checked))}</time></dd></div><div><dt>KEEP IN MIND</dt><dd>${escape(deal.caveat)}</dd></div></dl></section>
    ${offers.length > 1 ? `<section class="comparison"><div class="section-title"><h2>Same product. Different receipts.</h2><span>All checked 27 Nov · USD</span></div><div class="comparison-table"><table><caption>Source-listed offers for ${escape(deal.title)}</caption><thead><tr><th scope="col">Store</th><th scope="col">Sale price</th><th scope="col">Reference</th><th scope="col">Price file</th></tr></thead><tbody>${offers.map((other, index) => `<tr ${other.id === deal.id ? 'class="current-offer"' : ''}><th scope="row">${escape(other.store)} ${index === 0 ? '<span class="lowest-listed">LOWEST LISTED</span>' : ''}</th><td><strong>${escape(money(other.price))}</strong></td><td><s>${escape(money(other.was))}</s></td><td><a href="#/deal/${escape(other.id)}">${other.id === deal.id ? 'This offer' : 'View offer →'}</a></td></tr>`).join('')}</tbody></table></div><p>These are source-listed offers, not a guarantee of identical color or size. Check membership requirements, variants, and delivery costs. Reference prices can differ by retailer.</p></section>` : ''}
    ${related.length ? `<section class="related"><div class="section-title"><h2>Same aisle. More options.</h2><a href="#/?category=${escape(encodeURIComponent(deal.category))}">All ${escape(deal.category)} deals →</a></div><div class="deal-grid related-grid">${related.map(other => card(other, saved)).join('')}</div></section>` : ''}`;
}

export function methodView() {
  return `<div class="breadcrumbs"><a href="#/">← Back to the shortlist</a><span>OUR WORKING NOTES</span></div><article class="method-page"><p class="eyebrow">SHOW YOUR WORK. ALWAYS.</p><h1>A deal needs more<br>than a red price tag.</h1><p class="method-intro">Cutline is a manually researched snapshot, not a live price feed. Every offer was read in this session on 27 November 2026, after 00:42 UTC. The source is attached to the offer, not hidden in a footnote.</p>
    <div class="method-columns"><section><h2>01 / The two prices</h2><p>We include a deal only when a store page or a named-store roundup shows both a sale price and a reference price. We prefer the direct store’s exact price when available. Reference prices are not proof of what people actually paid.</p><p>Percentage off = round((1 − sale ÷ reference) × 100). Dollars saved = reference − sale. Sorting and minimum-discount filters use the displayed, rounded percentage.</p></section><section><h2>02 / What we can’t promise</h2><p>We don’t have an independent price-history database. A “new low” relies on an explicit low-price statement from the named source, not a claim of our own. None of our checks guarantees stock or a later checkout price.</p><p>Color, size, memberships, coupons, tax, and delivery may change the total. We preserve material conditions and flag inflated reference prices when the source identifies them.</p></section></div>
    <section class="verdict-guide"><h2>Four verdicts. Not four kinds of hype.</h2>${[
      ['NEW LOW', 'An evidenced low', 'The source explicitly identifies a record or yearly low. Read the evidence: a yearly low is not necessarily an all-time record.'],
      ['STRONG DEAL', 'A substantial cut', 'At least 40% off the reference price, or a substantial dollar saving on an established product. No record-low claim is implied.'],
      ['GOOD DEAL', 'A solid saving', 'Typically 20–39% off. We may use a lower, contextual verdict if the source warns that the current reference price is inflated.'],
      ['ROUTINE SALE', 'Worth a closer look', 'Under 20% off, or a price frequently available. It may suit you, but the discount alone is not a reason to rush.'],
    ].map(([verdict, heading, copy]) => `<div>${badge({ verdict })}<h3>${escape(heading)}</h3><p>${escape(copy)}</p></div>`).join('')}</section>
    <section class="source-ledger"><h2>The source ledger</h2><p>34 offers come from the Guardian’s article first published today at 05:01:54 UTC. Two come from current store pages. Every retained offer was read after the 00:42 UTC opening. No offer relies on a rolling roundup originally published before today.</p>${sourceRegistry.map(source => `<div><a href="${safeUrl(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.name)} ↗</a><span>Checked ${escape(source.checked)} · ${escape(source.offers)} offers</span></div>`).join('')}<p>Nine products have two store offers. Comparisons preserve separate reference prices and flag membership or variant conditions. “Lowest listed” means only the least expensive offer in this snapshot, not a market-wide guarantee.</p></section>
    <section><h2>Small, private, and self-contained.</h2><p>No external images, fonts, analytics, or background requests. Search, filters, and saved deals run in your browser. Saved deals last only until this page is reloaded. Outbound links open a store or source only when you choose one.</p></section></article>`;
}

export function notFoundView() {
  return '<section class="empty-state not-found"><p class="eyebrow">NOT IN THIS EDITION</p><h1>That deal isn’t on the list.</h1><p>The link may be incomplete. All checked deals are still on the shortlist.</p><a class="primary-button" href="#/">Back to the deals →</a></section>';
}
