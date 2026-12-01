// Progressive enhancement: every public record is already present in the HTML.
// No content, draft, or private record is fetched from an API by these filters.
document.querySelectorAll('[data-filter-root]').forEach((root) => {
  const form = root.querySelector('[data-filter-form]');
  const fields = root.querySelector('[data-filter-fields]');
  const query = root.querySelector('[data-filter-search]');
  const selects = Array.from(root.querySelectorAll('[data-filter-key]'));
  const items = Array.from(root.querySelectorAll('[data-search-item]'));
  const count = root.querySelector('[data-result-count]');
  const empty = root.querySelector('[data-filter-empty]');
  if (!form || !fields || !query || !count || !empty) return;

  const more = root.querySelector('[data-filter-more]');
  const facets = new Map(items.map(item => [item, Object.fromEntries(selects.map(select => {
    const key = select.dataset.filterKey;
    let values = [item.dataset[key]];
    try {
      const encoded = item.dataset[`${key}Values`];
      if (encoded) {
        const parsed = JSON.parse(encoded);
        if (Array.isArray(parsed)) values = parsed;
      }
    } catch { /* A malformed optional facet keeps the visible label fallback. */ }
    return [key, values];
  }))]));
  const pageSize = more ? Math.max(1, Number(root.dataset.pageSize) || 24) : Infinity;
  let displayLimit = pageSize;

  function filter(resetPage = true) {
    if (resetPage) displayLimit = pageSize;
    const term = query.value.trim().toLocaleLowerCase('en-US');
    let matches = 0;
    let visible = 0;
    for (const item of items) {
      const text = (item.dataset.searchText || '').toLocaleLowerCase('en-US');
      const match = text.includes(term) && selects.every((select) => (
        !select.value || facets.get(item)[select.dataset.filterKey].includes(select.value)
      ));
      if (match) matches += 1;
      const show = match && visible < displayLimit;
      item.hidden = !show;
      if (show) visible += 1;
    }
    const label = root.dataset.resultLabel || 'resources';
    const singular = { lessons: 'lesson', opportunities: 'opportunity', resources: 'resource' }[label] || label;
    const number = value => value.toLocaleString('en-US');
    const result = visible < matches ? `Showing ${number(visible)} of ${number(matches)} ${label}` : `${number(matches)} ${matches === 1 ? singular : label} shown`;
    if (count.textContent !== result) count.textContent = result;
    empty.hidden = matches !== 0;
    if (more) {
      more.hidden = visible >= matches;
      more.textContent = `Show ${number(Math.min(pageSize, matches - visible))} more ${label}`;
    }
  }

  form.addEventListener('submit', (event) => { event.preventDefault(); filter(); });
  form.addEventListener('input', () => filter());
  form.addEventListener('change', () => filter());
  form.addEventListener('reset', () => { requestAnimationFrame(() => filter()); });
  if (more) more.addEventListener('click', () => { displayLimit += pageSize; filter(false); });
  fields.disabled = false;
  const fallback = root.querySelector('[data-filter-fallback]');
  if (fallback) fallback.hidden = true;
  filter();
});
