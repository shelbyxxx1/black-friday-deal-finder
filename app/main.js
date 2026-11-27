import { deals } from './data.js';
import { defaults, filterDeals, filterHash, hasFilters, normalizeFilters, readRoute } from './filters.js';
import { card, detailView, emptyView, escape, listShell, methodView, notFoundView } from './views.js';

window.__shotReady = false;
const main = document.querySelector('#main');
const saved = new Set();
const categories = [...new Set(deals.map(deal => deal.category))].sort();
const stores = [...new Set(deals.map(deal => deal.store))].sort();
const best = filterDeals(deals, { ...defaults }).slice(0, 5);
let current = readRoute(location.hash);
let previousList = '#/';
let toastTimer;

function ready() {
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}

function syncSaved() {
  document.querySelector('#saved-count').textContent = saved.size;
}

function updateResults() {
  window.__shotReady = false;
  const isSaved = current.path === '/saved';
  const available = isSaved ? deals.filter(deal => saved.has(deal.id)) : deals;
  const results = filterDeals(available, current.filters);
  document.querySelector('#result-count').textContent = `Showing ${results.length} of ${available.length} deals`;
  document.querySelector('#deal-grid').innerHTML = results.length ? results.map(deal => card(deal, saved)).join('') : emptyView(isSaved);
  document.querySelector('#clear-filters').hidden = !hasFilters(current.filters);
  const labels = [current.filters.q && `“${current.filters.q}”`, current.filters.category, current.filters.store, current.filters.min !== '0' && `${current.filters.min}%+ off`].filter(Boolean);
  document.querySelector('#active-filters').innerHTML = labels.map(label => `<span>${escape(label)}</span>`).join('');
  document.querySelector('#active-filters').hidden = !labels.length;
  previousList = filterHash(current.filters, current.path);
  ready();
}

function updateFilters(partial) {
  current.filters = normalizeFilters({ ...current.filters, ...partial });
  history.replaceState(null, '', filterHash(current.filters, current.path));
  updateResults();
}

function clearFilters() {
  current.filters = { ...defaults };
  history.replaceState(null, '', filterHash(current.filters, current.path));
  document.querySelector('#filters').reset();
  for (const element of document.querySelector('#filters').elements) {
    if (element.name) element.value = defaults[element.name];
  }
  document.querySelector('#sort').value = defaults.sort;
  updateResults();
  document.querySelector('#search').focus({ preventScroll: true });
}

function render() {
  window.__shotReady = false;
  current = readRoute(location.hash);
  main.dataset.route = current.path;
  for (const item of document.querySelectorAll('[data-nav]')) {
    const active = item.dataset.nav === (current.path === '/method' ? 'method' : current.path === '/saved' ? 'saved' : 'deals');
    if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  }
  if (current.path === '/' || current.path === '/saved') {
    document.title = current.path === '/saved' ? 'Saved deals — Cutline' : 'Cutline — Black Friday, with the receipts.';
    main.innerHTML = listShell(current.filters, categories, stores, best, current.path === '/saved');
    updateResults();
    document.querySelector('#filters').addEventListener('submit', event => event.preventDefault());
    document.querySelector('#filters').addEventListener('input', event => {
      if (event.target.name === 'q') updateFilters({ q: event.target.value });
    });
    document.querySelector('#filters').addEventListener('change', event => {
      if (event.target.name !== 'q') updateFilters({ [event.target.name]: event.target.value });
    });
    document.querySelector('#sort').addEventListener('change', event => updateFilters({ sort: event.target.value }));
    document.querySelector('#clear-filters').addEventListener('click', clearFilters);
  } else if (current.path.startsWith('/deal/')) {
    const id = current.path.slice(6);
    const deal = deals.find(item => item.id === id);
    document.title = deal ? `${deal.title} — Cutline` : 'Deal not found — Cutline';
    main.innerHTML = deal ? detailView(deal, saved) : notFoundView();
    const back = main.querySelector('[data-back]');
    if (back) back.setAttribute('href', previousList);
  } else if (current.path === '/method') {
    document.title = 'How we check — Cutline';
    main.innerHTML = methodView();
  } else {
    document.title = 'Page not found — Cutline';
    main.innerHTML = notFoundView();
  }
  syncSaved();
  ready();
}

document.addEventListener('click', event => {
  const save = event.target.closest('[data-save]');
  if (save) {
    const id = save.dataset.save;
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    const deal = deals.find(item => item.id === id);
    const toast = document.querySelector('#toast');
    toast.textContent = saved.has(id) ? 'Saved for this visit. No rush.' : 'Removed from your saved deals.';
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
    if (current.path === '/' || current.path === '/saved') {
      const focusWasOn = document.activeElement === save;
      updateResults();
      if (focusWasOn) main.querySelector(`[data-save="${deal.id}"]`)?.focus({ preventScroll: true });
    } else render();
    syncSaved();
  }
  if (event.target.closest('[data-clear]')) clearFilters();
});

document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    const search = document.querySelector('#search');
    if (search) { event.preventDefault(); search.focus(); }
  }
});

window.addEventListener('hashchange', () => {
  if (location.hash === '#main') { main.focus(); return; }
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
});
render();
