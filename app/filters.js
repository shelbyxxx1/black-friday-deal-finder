export const defaults = Object.freeze({ q: '', category: '', store: '', min: '0', sort: 'discount' });

export function normalizeFilters(input = {}) {
  return {
    q: String(input.q || '').slice(0, 180),
    category: String(input.category || ''),
    store: String(input.store || ''),
    min: ['0', '20', '40', '50'].includes(String(input.min)) ? String(input.min) : '0',
    sort: ['discount', 'saving', 'price', 'checked'].includes(input.sort) ? input.sort : 'discount',
  };
}

export function discount(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saving(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function filterDeals(deals, filters) {
  const terms = filters.q.toLocaleLowerCase('en-US').trim().split(/\s+/).filter(Boolean);
  const result = deals.filter(deal => {
    const searchable = `${deal.title} ${deal.store} ${deal.category}`.toLocaleLowerCase('en-US');
    return terms.every(term => searchable.includes(term))
      && (!filters.category || deal.category === filters.category)
      && (!filters.store || deal.store === filters.store)
      && discount(deal) >= Number(filters.min);
  });
  const compare = {
    discount: (left, right) => discount(right) - discount(left) || saving(right) - saving(left),
    saving: (left, right) => saving(right) - saving(left),
    price: (left, right) => left.price - right.price,
    checked: (left, right) => Date.parse(right.checked) - Date.parse(left.checked),
  }[filters.sort];
  return result.sort((left, right) => compare(left, right) || left.title.localeCompare(right.title));
}

export function readRoute(hash) {
  const raw = hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { path, filters: normalizeFilters(Object.fromEntries(new URLSearchParams(query))) };
}

export function filterHash(filters, path = '/') {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(normalizeFilters(filters))) {
    if (value !== defaults[key]) query.set(key, value);
  }
  return `#${path}${query.size ? `?${query}` : ''}`;
}

export function hasFilters(filters) {
  return Boolean(filters.q || filters.category || filters.store || filters.min !== '0');
}
