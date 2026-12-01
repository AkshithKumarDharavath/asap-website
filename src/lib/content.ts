/** Public content boundary shared by the build, validation script, and tests. */
export type PublicationStatus = 'draft' | 'published' | 'archived';
export type OpportunityCategory = 'Grant' | 'Workshop' | 'Community' | 'Fellowship';

export interface Opportunity {
  slug: string;
  title: string;
  summary: string;
  category: OpportunityCategory;
  audience: string;
  deadline: string | null;
  timezone: string;
  sourceUrl: string;
  publicationStatus: PublicationStatus;
  sample: boolean;
  reviewedAt: string;
  dateKind?: 'deadline' | 'event' | 'program' | 'ongoing';
  datePrecision?: 'minute' | 'day' | 'month' | 'season' | 'unspecified';
  displayDate?: string;
  startDate?: string;
  endDate?: string;
  description?: string[];
  location?: string;
  sourcePageUrl?: string;
  applicationStatus?: 'open' | 'closed' | 'not-announced';
}

export interface Lesson {
  slug: string;
  title: string;
  summary: string;
  subject: string;
  gradeBand: string;
  durationMinutes: number | null;
  sourceUrl: string;
  sample: boolean;
  publicationStatus: PublicationStatus;
  reviewedAt: string;
  author?: string;
  sourcePageUrl?: string;
  durationText?: string;
  reviewNote?: string;
  gradeLevels?: string[];
  subjects?: string[];
  tags?: string[];
  navalFocusAreas?: string[];
  subjectTaxonomyText?: string;
  tagsTaxonomyText?: string;
  catalogSnapshotDate?: string;
  sourceDate?: string;
  sourceDateKind?: 'cms-created' | 'published' | 'resource-created';
}

type RecordValue = Record<string, unknown>;

function object(value: unknown, label: string): RecordValue {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value as RecordValue;
}

function text(record: RecordValue, key: string, maximum: number): string {
  const value = record[key];
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maximum) {
    throw new Error(`${key} must contain 1–${maximum} characters.`);
  }
  return value.trim();
}

function slug(record: RecordValue): string {
  const value = text(record, 'slug', 80);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    throw new Error('slug must use lowercase letters, numbers, and single hyphens.');
  }
  return value;
}

function choice<T extends string>(record: RecordValue, key: string, values: readonly T[]): T {
  const value = record[key];
  if (typeof value !== 'string' || !values.includes(value as T)) {
    throw new Error(`${key} must be one of: ${values.join(', ')}.`);
  }
  return value as T;
}

function sample(record: RecordValue): boolean {
  if (typeof record.sample !== 'boolean') throw new Error('sample must be true or false.');
  return record.sample;
}

function calendarDate(value: string, label: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} must be a YYYY-MM-DD calendar date.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${label} must be a real calendar date.`);
  }
  return value;
}

function reviewedAt(record: RecordValue): string {
  return calendarDate(text(record, 'reviewedAt', 10), 'reviewedAt');
}

function sourceDate(record: RecordValue): string {
  const value = text(record, 'sourceDate', 40);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return calendarDate(value, 'sourceDate');
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) throw new Error('sourceDate must be a calendar date or ISO timestamp with an explicit offset.');
  calendarDate(match[1], 'sourceDate');
  const hours = match[5] === 'Z' ? 0 : Number(match[5].slice(1, 3));
  const minutes = match[5] === 'Z' ? 0 : Number(match[5].slice(4, 6));
  if (Number(match[2]) > 23 || Number(match[3]) > 59 || Number(match[4] ?? 0) > 59 || hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) throw new Error('sourceDate must contain a valid clock time and offset.');
  return value;
}

function labels(record: RecordValue, key: string, maximum = 30): string[] {
  const value = record[key];
  if (!Array.isArray(value) || value.length > maximum) throw new Error(`${key} must be an array of up to ${maximum} labels.`);
  return [...new Set(value.map(entry => {
    if (typeof entry !== 'string' || !entry.trim() || entry.trim().length > 80) throw new Error(`Invalid ${key} label.`);
    return entry.trim();
  }))];
}

function sourceUrl(record: RecordValue): string {
  const value = text(record, 'sourceUrl', 2048);
  // URL() normalizes some control characters and backslashes; reject them first.
  if (/[\u0000-\u0020\u007f\\]/.test(value)) {
    throw new Error('sourceUrl cannot contain whitespace, control characters, or backslashes.');
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('sourceUrl must be a complete HTTPS URL.');
  }
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) {
    throw new Error('sourceUrl must use HTTPS without embedded credentials.');
  }
  return url.href;
}

function deadline(record: RecordValue): { deadline: string | null; timezone: string } {
  const zone = text(record, 'timezone', 100);
  if (record.deadline === null) {
    if (record.dateKind !== 'ongoing' && !['month', 'season', 'unspecified'].includes(String(record.datePrecision))) {
      throw new Error('An unknown deadline needs an ongoing date kind or explicitly imprecise date precision.');
    }
    text(record, 'displayDate', 200);
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); }
    catch { throw new Error('timezone must be a recognized IANA timezone.'); }
    return { deadline: null, timezone: zone };
  }
  const value = text(record, 'deadline', 40);
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) {
    throw new Error('deadline must be an ISO timestamp with an explicit UTC offset.');
  }
  calendarDate(match[1], 'deadline');
  if (Number(match[2]) > 23 || Number(match[3]) > 59 || Number(match[4] ?? 0) > 59) {
    throw new Error('deadline must contain a valid clock time.');
  }
  const offset = match[6];
  const offsetHours = offset === 'Z' ? 0 : Number(offset.slice(1, 3));
  const offsetMinutes = offset === 'Z' ? 0 : Number(offset.slice(4, 6));
  if (offsetHours > 14 || offsetMinutes > 59 || (offsetHours === 14 && offsetMinutes !== 0)) {
    throw new Error('deadline must contain a valid UTC offset.');
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error('deadline must be a valid timestamp.');

  let zoneOffset: string | undefined;
  try {
    zoneOffset = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      timeZoneName: 'longOffset',
    }).formatToParts(new Date(timestamp)).find((part) => part.type === 'timeZoneName')?.value;
  } catch {
    throw new Error('timezone must be a recognized IANA timezone, such as America/Phoenix.');
  }
  const signedOffset = (offset === 'Z' ? 0 : (offset[0] === '-' ? -1 : 1)) *
    (offsetHours * 60 + offsetMinutes);
  const zoneMatch = /^GMT(?:([+-])(\d{2}):(\d{2}))?$/.exec(zoneOffset ?? '');
  const zoneMinutes = zoneMatch
    ? (zoneMatch[1] === '-' ? -1 : 1) * (Number(zoneMatch[2] ?? 0) * 60 + Number(zoneMatch[3] ?? 0))
    : NaN;
  if (signedOffset !== zoneMinutes) {
    throw new Error('deadline UTC offset must match timezone at that date.');
  }
  return { deadline: value, timezone: zone };
}

function validateList<T>(value: unknown, label: string, validate: (record: RecordValue) => T & { slug: string }): T[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  const seen = new Set<string>();
  return value.map((entry, index) => {
    try {
      const result = validate(object(entry, `${label}[${index}]`));
      if (seen.has(result.slug)) throw new Error(`Duplicate slug: ${result.slug}.`);
      seen.add(result.slug);
      return result;
    } catch (error) {
      throw new Error(`${label}[${index}]: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
}

export function validateOpportunities(value: unknown): Opportunity[] {
  return validateList<Opportunity>(value, 'opportunities', (record) => {
    const result: Opportunity = {
    slug: slug(record),
    title: text(record, 'title', 120),
    summary: text(record, 'summary', 500),
    category: choice(record, 'category', ['Grant', 'Workshop', 'Community', 'Fellowship'] as const),
    audience: text(record, 'audience', 160),
    ...deadline(record),
    sourceUrl: sourceUrl(record),
    publicationStatus: choice(record, 'publicationStatus', ['draft', 'published', 'archived'] as const),
    sample: sample(record),
    reviewedAt: reviewedAt(record),
    };
    if (record.dateKind !== undefined) result.dateKind = choice(record, 'dateKind', ['deadline', 'event', 'program', 'ongoing'] as const);
    if (record.datePrecision !== undefined) result.datePrecision = choice(record, 'datePrecision', ['minute', 'day', 'month', 'season', 'unspecified'] as const);
    if (record.displayDate !== undefined) result.displayDate = text(record, 'displayDate', 200);
    if (record.startDate !== undefined) result.startDate = calendarDate(text(record, 'startDate', 10), 'startDate');
    if (record.endDate !== undefined) result.endDate = calendarDate(text(record, 'endDate', 10), 'endDate');
    if (result.startDate && result.endDate && result.startDate > result.endDate) throw new Error('endDate cannot precede startDate.');
    if (record.description !== undefined) {
      if (!Array.isArray(record.description) || !record.description.length || record.description.length > 16) throw new Error('description must contain 1–16 paragraphs.');
      result.description = record.description.map(paragraph => text({ paragraph }, 'paragraph', 2000));
    }
    if (record.location !== undefined) result.location = text(record, 'location', 240);
    if (record.sourcePageUrl !== undefined) result.sourcePageUrl = sourceUrl({ sourceUrl: record.sourcePageUrl });
    if (record.applicationStatus !== undefined) result.applicationStatus = choice(record, 'applicationStatus', ['open', 'closed', 'not-announced'] as const);
    return result;
  });
}

export function validateLessons(value: unknown): Lesson[] {
  return validateList<Lesson>(value, 'lessons', (record) => {
    if ((record.sourceDate === undefined) !== (record.sourceDateKind === undefined)) throw new Error('sourceDate and sourceDateKind must be supplied together.');
    if (record.durationMinutes !== null && (typeof record.durationMinutes !== 'number' || !Number.isInteger(record.durationMinutes) ||
      record.durationMinutes < 1 || record.durationMinutes > 1440)) {
      throw new Error('durationMinutes must be null when unknown, or a whole number from 1 to 1440.');
    }
    return {
      slug: slug(record),
      title: text(record, 'title', 240),
      summary: text(record, 'summary', 500),
      subject: text(record, 'subject', 80),
      gradeBand: text(record, 'gradeBand', 40),
      durationMinutes: record.durationMinutes,
      sourceUrl: sourceUrl(record),
      sample: sample(record),
      publicationStatus: choice(record, 'publicationStatus', ['draft', 'published', 'archived'] as const),
      reviewedAt: reviewedAt(record),
      ...(record.author === undefined ? {} : { author: text(record, 'author', 160) }),
      ...(record.sourcePageUrl === undefined ? {} : { sourcePageUrl: sourceUrl({ sourceUrl: record.sourcePageUrl }) }),
      ...(record.durationText === undefined ? {} : { durationText: text(record, 'durationText', 200) }),
      ...(record.reviewNote === undefined ? {} : { reviewNote: text(record, 'reviewNote', 400) }),
      ...(record.gradeLevels === undefined ? {} : { gradeLevels: labels(record, 'gradeLevels') }),
      ...(record.subjects === undefined ? {} : { subjects: labels(record, 'subjects', 64) }),
      ...(record.tags === undefined ? {} : { tags: labels(record, 'tags') }),
      ...(record.navalFocusAreas === undefined ? {} : { navalFocusAreas: labels(record, 'navalFocusAreas') }),
      ...(record.subjectTaxonomyText === undefined ? {} : { subjectTaxonomyText: text(record, 'subjectTaxonomyText', 5000) }),
      ...(record.tagsTaxonomyText === undefined ? {} : { tagsTaxonomyText: text(record, 'tagsTaxonomyText', 2000) }),
      ...(record.catalogSnapshotDate === undefined ? {} : { catalogSnapshotDate: calendarDate(text(record, 'catalogSnapshotDate', 10), 'catalogSnapshotDate') }),
      ...(record.sourceDate === undefined ? {} : { sourceDate: sourceDate(record), sourceDateKind: choice(record, 'sourceDateKind', ['cms-created', 'published', 'resource-created'] as const) }),
    };
  });
}

function currentTime(now: Date): number {
  const timestamp = now.getTime();
  if (!Number.isFinite(timestamp)) throw new Error('now must be a valid Date.');
  return timestamp;
}

/** At the exact closing instant, the opportunity is no longer current. */
export function getCurrentOpportunities(records: readonly Opportunity[], now: Date): Opportunity[] {
  const timestamp = currentTime(now);
  return records.filter((record) => record.publicationStatus === 'published' &&
    record.deadline !== null && Date.parse(record.deadline) > timestamp)
    .sort((a, b) => Date.parse(a.deadline!) - Date.parse(b.deadline!));
}

/** An editor can archive early; draft records never enter either public list. */
export function getArchivedOpportunities(records: readonly Opportunity[], now: Date): Opportunity[] {
  const timestamp = currentTime(now);
  return records.filter((record) => record.publicationStatus === 'archived' ||
    (record.publicationStatus === 'published' && record.deadline !== null && Date.parse(record.deadline) <= timestamp))
    .sort((a, b) => (b.deadline ? Date.parse(b.deadline) : -Infinity) - (a.deadline ? Date.parse(a.deadline) : -Infinity));
}

/** Ongoing or unannounced dates stay separate from confirmed upcoming dates. */
export function getUndatedOpportunities(records: readonly Opportunity[], now: Date): Opportunity[] {
  currentTime(now);
  return records.filter(record => record.publicationStatus === 'published' && record.deadline === null)
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function getPublicLessons(records: readonly Lesson[]): Lesson[] {
  return records.filter((record) => record.publicationStatus === 'published')
    .sort((a, b) => (b.sourceDate ? Date.parse(b.sourceDate) : -Infinity) -
      (a.sourceDate ? Date.parse(a.sourceDate) : -Infinity) || a.title.localeCompare(b.title));
}
