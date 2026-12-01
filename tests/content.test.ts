import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateOpportunities,
  validateLessons,
  getCurrentOpportunities,
  getArchivedOpportunities,
  getUndatedOpportunities,
  getPublicLessons,
} from '../src/lib/content.ts';

const opportunity = (changes: Record<string, unknown> = {}) => ({
  slug: 'example-grant', title: 'Example grant', summary: 'Example summary.',
  category: 'Grant', audience: 'K–12 educators',
  deadline: '2027-01-15T17:00:00-07:00', timezone: 'America/Phoenix',
  sourceUrl: 'https://example.org/grant', publicationStatus: 'published',
  sample: true, reviewedAt: '2026-12-01', ...changes,
});
const lesson = (changes: Record<string, unknown> = {}) => ({
  slug: 'example-lesson', title: 'Example lesson', summary: 'Example summary.',
  subject: 'Science', gradeBand: '6–8', durationMinutes: 45,
  sourceUrl: 'https://example.org/lesson', publicationStatus: 'published',
  sample: true, reviewedAt: '2026-12-01', ...changes,
});

test('lesson chronology uses source dates newest first, keeps unknown dates last, and preserves the original bundle order', () => {
  const records = validateLessons([
    lesson({ slug: 'old-record', title: 'A lesson', sourceDate: '2023-04-15T16:00:00-07:00', sourceDateKind: 'cms-created' }),
    lesson({ slug: 'undated-record', title: 'B lesson' }),
    lesson({ slug: 'new-record', title: 'Z lesson', sourceDate: '2026-10-15T21:09:00.000Z', sourceDateKind: 'resource-created' }),
    lesson({ slug: 'private-draft', publicationStatus: 'draft', sourceDate: '2027-01-01', sourceDateKind: 'published' }),
  ]);
  const sourceOrder = records.map(record => record.slug);
  assert.deepEqual(getPublicLessons(records).map(record => record.slug), ['new-record', 'old-record', 'undated-record']);
  assert.deepEqual(records.map(record => record.slug), sourceOrder);
  for (const value of ['2026-02-30', '2026-12-01T25:00:00Z', '2026-12-01T12:00:00', '2026-12-01T12:00:00+14:30']) {
    assert.throws(() => validateLessons([lesson({ sourceDate: value, sourceDateKind: 'cms-created' })]), /sourceDate/);
  }
  assert.throws(() => validateLessons([lesson({ sourceDate: '2026-12-01' })]), /supplied together/);
});

test('a Phoenix deadline closes at the exact instant, independently of host timezone', () => {
  const records = validateOpportunities([opportunity()]);
  const before = new Date('2027-01-15T23:59:59.999Z');
  const exact = new Date('2027-01-16T00:00:00.000Z');
  assert.equal(getCurrentOpportunities(records, before).length, 1);
  assert.equal(getArchivedOpportunities(records, before).length, 0);
  assert.equal(getCurrentOpportunities(records, exact).length, 0);
  assert.equal(getArchivedOpportunities(records, exact).length, 1);
});

test('unknown and seasonal dates stay visible without becoming invented upcoming deadlines', () => {
  const records = validateOpportunities([
    opportunity({ slug: 'ongoing-resource', deadline: null, dateKind: 'ongoing', displayDate: 'Ongoing · no fixed date' }),
    opportunity({ slug: 'past-workshop', deadline: null, dateKind: 'event', datePrecision: 'unspecified', displayDate: 'April 25 · year not stated', publicationStatus: 'archived' }),
    opportunity({ slug: 'private-draft', deadline: null, dateKind: 'ongoing', displayDate: 'Not announced', publicationStatus: 'draft' }),
  ]);
  const now = new Date('2026-12-01T18:00:00Z');
  assert.deepEqual(getCurrentOpportunities(records, now), []);
  assert.deepEqual(getUndatedOpportunities(records, now).map(r => r.slug), ['ongoing-resource']);
  assert.deepEqual(getArchivedOpportunities(records, now).map(r => r.slug), ['past-workshop']);
  assert.throws(() => validateOpportunities([opportunity({ deadline: null })]), /unknown deadline/);
  assert.throws(() => validateOpportunities([opportunity({ deadline: null, dateKind: 'ongoing' })]), /displayDate/);
});

test('fellowship application closure is independent from its program period and metadata is public-only', () => {
  const [record] = validateOpportunities([opportunity({
    category: 'Fellowship', deadline: '2026-08-15T23:59:59-07:00', dateKind: 'deadline', datePrecision: 'day',
    applicationStatus: 'closed', startDate: '2026-07-31', endDate: '2027-05-01',
    description: ['Program details.', 'Requirements and benefits.'], location: 'Arizona',
    sourcePageUrl: 'https://example.org/program', internalContact: 'PRIVATE_CONTACT_SENTINEL',
  })]);
  const now = new Date('2026-12-01T18:00:00Z');
  assert.equal(getCurrentOpportunities([record], now).length, 0);
  assert.equal(getArchivedOpportunities([record], now).length, 1);
  assert.equal(record.endDate, '2027-05-01');
  assert.equal(record.applicationStatus, 'closed');
  assert.deepEqual(record.description, ['Program details.', 'Requirements and benefits.']);
  assert(!JSON.stringify(record).includes('PRIVATE_CONTACT_SENTINEL'));
  assert.throws(() => validateOpportunities([opportunity({ startDate: '2027-02-01', endDate: '2027-01-01' })]), /precede/);
});

test('publication state protects drafts and allows early manual archiving', () => {
  const records = validateOpportunities([
    opportunity({ slug: 'visible' }),
    opportunity({ slug: 'future-draft', publicationStatus: 'draft' }),
    opportunity({ slug: 'expired-draft', publicationStatus: 'draft', deadline: '2020-01-15T17:00:00-07:00' }),
    opportunity({ slug: 'manually-archived', publicationStatus: 'archived' }),
  ]);
  const now = new Date('2026-12-01T00:00:00Z');
  assert.deepEqual(getCurrentOpportunities(records, now).map((r) => r.slug), ['visible']);
  assert.deepEqual(getArchivedOpportunities(records, now).map((r) => r.slug), ['manually-archived']);
});

test('a named deadline timezone must agree with its offset, including daylight saving time', () => {
  const summer = opportunity({ deadline: '2027-07-15T17:00:00-04:00', timezone: 'America/New_York' });
  assert.equal(validateOpportunities([summer]).length, 1);
  assert.throws(() => validateOpportunities([{ ...summer, deadline: '2027-07-15T17:00:00-05:00' }]), /offset must match timezone/);
  assert.throws(() => validateOpportunities([opportunity({ timezone: 'Not/A-Timezone' })]), /recognized IANA/);
});

test('invalid or ambiguous timestamps cannot silently become current opportunities', () => {
  for (const deadline of [
    '2027-01-15T17:00:00', '2027-02-30T17:00:00-07:00',
    '2027-01-15T25:00:00-07:00', '2027-01-15T17:60:00-07:00',
    '2027-01-15T17:00:00-14:30', 'tomorrow',
  ]) assert.throws(() => validateOpportunities([opportunity({ deadline })]), /deadline/);
});

test('public source URLs reject executable schemes, credentials, and normalization tricks', () => {
  for (const sourceUrl of [
    'javascript:alert(1)', 'data:text/html,example', 'http://example.org',
    'https://user:secret@example.org', 'https://example.org/\nother',
    'https://example.org\\other', '/relative-path',
  ]) assert.throws(() => validateOpportunities([opportunity({ sourceUrl })]), /sourceUrl/);
});

test('unsafe or duplicate slugs cannot become routes or overwrite other records', () => {
  for (const slug of ['../secret', '/admin', 'hello/world', 'two--hyphens', 'UPPER', 'a.html', '']) {
    assert.throws(() => validateOpportunities([opportunity({ slug })]), /slug/);
  }
  assert.throws(() => validateOpportunities([opportunity(), opportunity()]), /Duplicate slug/);
  assert.throws(() => validateLessons([lesson(), lesson()]), /Duplicate slug/);
});

test('unknown and private fields are excluded at the public boundary', () => {
  const [publicOpportunity] = validateOpportunities([opportunity({ privatePhone: '555-0100', applicationResponses: ['private'], nested: { secret: true } })]);
  const [publicLesson] = validateLessons([lesson({ internalNotes: 'private', consentRecord: 'restricted' })]);
  assert.equal('privatePhone' in publicOpportunity, false);
  assert.equal('applicationResponses' in publicOpportunity, false);
  assert.equal('nested' in publicOpportunity, false);
  assert.equal('internalNotes' in publicLesson, false);
  assert.equal('consentRecord' in publicLesson, false);
});

test('invalid shapes, states, review dates, and missing sample labels fail validation', () => {
  assert.throws(() => validateOpportunities({}), /array/);
  assert.throws(() => validateLessons([null]), /object/);
  assert.throws(() => validateOpportunities([opportunity({ publicationStatus: 'live' })]), /publicationStatus/);
  assert.throws(() => validateOpportunities([opportunity({ category: 'Other' })]), /category/);
  assert.throws(() => validateOpportunities([opportunity({ title: '  ' })]), /title/);
  assert.throws(() => validateOpportunities([opportunity({ reviewedAt: '2026-02-30' })]), /reviewedAt/);
  assert.throws(() => validateOpportunities([opportunity({ sample: 'true' })]), /sample/);
  assert.throws(() => validateLessons([lesson({ durationMinutes: 0 })]), /durationMinutes/);
  assert.throws(() => validateLessons([lesson({ durationMinutes: 1.5 })]), /durationMinutes/);
});

test('public lessons exclude drafts and archived lessons without mutating the source order', () => {
  const records = validateLessons([
    lesson({ slug: 'zeta', title: 'Zeta lesson' }),
    lesson({ slug: 'draft', publicationStatus: 'draft' }),
    lesson({ slug: 'archived', publicationStatus: 'archived' }),
    lesson({ slug: 'alpha', title: 'Alpha lesson' }),
  ]);
  assert.deepEqual(getPublicLessons(records).map((r) => r.slug), ['alpha', 'zeta']);
  assert.deepEqual(records.map((r) => r.slug), ['zeta', 'draft', 'archived', 'alpha']);
});

test('invalid current-time input fails instead of silently showing misleading lists', () => {
  assert.throws(() => getCurrentOpportunities([], new Date('invalid')), /valid Date/);
  assert.throws(() => getArchivedOpportunities([], new Date('invalid')), /valid Date/);
});
