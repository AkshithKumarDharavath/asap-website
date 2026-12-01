import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

async function filterFixture() {
  const listeners = new Map<string, () => void>();
  const moreListeners = new Map<string, () => void>();
  const query = { value: '' };
  const grade = { value: '', dataset: { filterKey: 'grade' } };
  const subject = { value: '', dataset: { filterKey: 'subject' } };
  const fields = { disabled: true };
  const count = { textContent: '' };
  const empty = { hidden: true };
  const fallback = { hidden: false };
  const more = { hidden: true, textContent: '', addEventListener: (name: string, fn: () => void) => moreListeners.set(name, fn) };
  const items = Array.from({ length: 40 }, (_, index) => ({
    hidden: false,
    dataset: {
      searchText: index === 39 ? 'Rare password investigation' : `Classroom resource ${index}`,
      grade: '5–8', subject: 'STEM',
      gradeValues: JSON.stringify(index % 2 ? ['7', '8'] : ['5', '6']),
      subjectValues: JSON.stringify(index % 4 ? ['Science'] : ['Science', 'Engineering']),
    },
  }));
  const form = { addEventListener: (name: string, fn: () => void) => listeners.set(name, fn) };
  const controls: Record<string, unknown> = {
    '[data-filter-form]': form, '[data-filter-fields]': fields, '[data-filter-search]': query,
    '[data-result-count]': count, '[data-filter-empty]': empty, '[data-filter-fallback]': fallback,
    '[data-filter-more]': more,
  };
  const root = {
    dataset: { pageSize: '24', resultLabel: 'lessons' },
    querySelector: (selector: string) => controls[selector],
    querySelectorAll: (selector: string) => selector === '[data-filter-key]' ? [grade, subject] : items,
  };
  const code = await readFile(new URL('../public/search.js', import.meta.url), 'utf8');
  vm.runInNewContext(code, {
    document: { querySelectorAll: () => [root] },
    requestAnimationFrame: (fn: () => void) => fn(),
  });
  return { query, grade, subject, fields, count, empty, more, items, listeners, moreListeners };
}

test('catalog paging searches every record, including lessons beyond the first visible page', async () => {
  const f = await filterFixture();
  assert.equal(f.fields.disabled, false);
  assert.equal(f.items.filter(x => !x.hidden).length, 24);
  assert.match(f.count.textContent, /24.*40/);
  f.moreListeners.get('click')!();
  assert.equal(f.items.filter(x => !x.hidden).length, 40);
  assert.equal(f.more.hidden, true);
  f.query.value = '  PASSWORD  ';
  f.listeners.get('input')!();
  assert.equal(f.items.filter(x => !x.hidden).length, 1);
  assert.equal(f.items[39].hidden, false);
  f.query.value = '';
  f.listeners.get('reset')!();
  assert.equal(f.items.filter(x => !x.hidden).length, 24);
});

test('catalog filters match individual grade and subject labels inside a multi-label lesson', async () => {
  const f = await filterFixture();
  f.grade.value = '8';
  f.listeners.get('change')!();
  assert.equal(f.items.filter(x => !x.hidden).length, 20);
  f.subject.value = 'Engineering';
  f.listeners.get('change')!();
  assert.equal(f.items.filter(x => !x.hidden).length, 0);
  assert.equal(f.empty.hidden, false);
  f.grade.value = '5';
  f.listeners.get('change')!();
  assert.equal(f.items.filter(x => !x.hidden).length, 10);
  assert.equal(f.empty.hidden, true);
});
