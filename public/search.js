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

  function filter() {
    const term = query.value.trim().toLocaleLowerCase('en-US');
    let visible = 0;
    for (const item of items) {
      const text = (item.dataset.searchText || '').toLocaleLowerCase('en-US');
      const matches = text.includes(term) && selects.every((select) => (
        !select.value || item.dataset[select.dataset.filterKey] === select.value
      ));
      item.hidden = !matches;
      if (matches) visible += 1;
    }
    const label = root.dataset.resultLabel || 'resources';
    const result = `${visible} ${label} shown`;
    if (count.textContent !== result) count.textContent = result;
    empty.hidden = visible !== 0;
  }

  form.addEventListener('submit', (event) => { event.preventDefault(); filter(); });
  form.addEventListener('input', filter);
  form.addEventListener('change', filter);
  form.addEventListener('reset', () => { requestAnimationFrame(filter); });
  fields.disabled = false;
  const fallback = root.querySelector('[data-filter-fallback]');
  if (fallback) fallback.hidden = true;
  filter();
});
