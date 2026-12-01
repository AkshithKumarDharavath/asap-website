import type { Lesson, Opportunity } from './content.ts';
import { getArchivedOpportunities, getCurrentOpportunities, getPublicLessons } from './content.ts';

export interface SiteConfig {
  name: string;
  description: string;
  reviewedAt: string;
  contactEmail: string;
  newsletterUrl: string;
  partners: { name: string; url: string; description: string }[];
  fellowship: {
    title: string; applicationStatus: 'closed' | 'open' | 'unconfirmed'; cohort: string;
    startsAt: string; endsAt: string; summary: string; sourceUrl: string;
  };
  aboutSummary: string;
  sourceUrls: string[];
}

export const escapeHTML = (value: unknown): string => String(value).replace(/[&<>"']/g,
  character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}
function text(value: unknown, label: string, max = 1000): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(`Invalid ${label}.`);
  return value.trim();
}
function date(value: unknown, label: string): string {
  const result = text(value, label, 10);
  const parsed = new Date(`${result}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== result) {
    throw new Error(`Invalid ${label} calendar date.`);
  }
  return result;
}
function https(value: unknown, label: string): string {
  const result = text(value, label, 2048);
  if (/[\u0000-\u0020\u007f\\]/u.test(result)) throw new Error(`Invalid ${label} HTTPS URL.`);
  let url: URL;
  try { url = new URL(result); } catch { throw new Error(`Invalid ${label} HTTPS URL.`); }
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) throw new Error(`Invalid ${label} HTTPS URL.`);
  return url.href;
}

/** Explicitly projects configuration onto public fields rather than publishing raw JSON. */
export function validateSiteConfig(value: unknown): SiteConfig {
  const source = object(value, 'site configuration');
  const fellowship = object(source.fellowship, 'fellowship');
  if (!['closed', 'open', 'unconfirmed'].includes(String(fellowship.applicationStatus))) throw new Error('Invalid fellowship application status.');
  const email = text(source.contactEmail, 'contactEmail', 254);
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/u.test(email)) throw new Error('Invalid contactEmail.');
  if (!Array.isArray(source.partners) || !Array.isArray(source.sourceUrls)) throw new Error('Partners and sourceUrls must be arrays.');
  const startsAt = date(fellowship.startsAt, 'fellowship start date');
  const endsAt = date(fellowship.endsAt, 'fellowship end date');
  if (endsAt < startsAt) throw new Error('Fellowship end date precedes its start date.');
  return {
    name: text(source.name, 'name', 160), description: text(source.description, 'description', 500),
    reviewedAt: date(source.reviewedAt, 'reviewedAt'), contactEmail: email,
    newsletterUrl: https(source.newsletterUrl, 'newsletterUrl'),
    partners: source.partners.map((entry, index) => {
      const partner = object(entry, `partners[${index}]`);
      return { name: text(partner.name, 'partner name', 160), url: https(partner.url, 'partner URL'), description: text(partner.description, 'partner description', 400) };
    }),
    fellowship: {
      title: text(fellowship.title, 'fellowship title', 160),
      applicationStatus: fellowship.applicationStatus as SiteConfig['fellowship']['applicationStatus'],
      cohort: text(fellowship.cohort, 'cohort', 80), startsAt, endsAt,
      summary: text(fellowship.summary, 'fellowship summary', 1200), sourceUrl: https(fellowship.sourceUrl, 'fellowship sourceUrl'),
    },
    aboutSummary: text(source.aboutSummary, 'aboutSummary', 1600),
    sourceUrls: source.sourceUrls.map((url, index) => https(url, `sourceUrls[${index}]`)),
  };
}

export function normalizeBasePath(value = '/'): string {
  if (value === '') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || /[?#%\\\s]/u.test(value)) throw new Error('Invalid site base path.');
  const segments = value.split('/').filter(Boolean);
  if (segments.some(segment => !/^[A-Za-z0-9_-]+$/u.test(segment))) throw new Error('Invalid site base path.');
  return segments.length ? `/${segments.join('/')}/` : '/';
}
export function sitePath(basePath: string, route: string): string {
  return normalizeBasePath(basePath) + route.replace(/^\//u, '');
}

interface RenderOptions { site: SiteConfig; opportunities: Opportunity[]; lessons: Lesson[]; now: Date; basePath: string; }
export function renderSite({ site, opportunities, lessons, now, basePath }: RenderOptions): Map<string, string> {
  const pages = new Map<string, string>();
  const h = escapeHTML;
  const link = (route: string) => h(sitePath(basePath, route));
  const generatedAt = now.toISOString();
  const publicLessons = getPublicLessons(lessons);
  const current = getCurrentOpportunities(opportunities, now);
  const archived = getArchivedOpportunities(opportunities, now);
  const nav = [['/opportunities/', 'Opportunities'], ['/lessons/', 'Lesson plans'], ['/fellowship/', 'Fellowship'], ['/partners/', 'Partners'], ['/about/', 'About'], ['/contact/', 'Contact']];
  const dateText = (value: string, zone = 'America/Phoenix') => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: zone }).format(new Date(value));
  const deadlineText = (opportunity: Opportunity) => new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: opportunity.timezone }).format(new Date(opportunity.deadline));
  function add(route: string, title: string, body: string, description = site.description) {
    const file = route === '/404.html' ? '404.html' : route.replace(/^\//u, '') + 'index.html';
    const navigation = nav.map(([href, label]) => `<li><a href="${link(href)}"${route.startsWith(href) ? ' aria-current="page"' : ''}>${h(label)}</a></li>`).join('');
    pages.set(file, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${h(description)}"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"><title>${h(title)} | ${h(site.name)}</title><link rel="stylesheet" href="${link('/styles.css')}"><script src="${link('/search.js')}" defer></script></head><body><a class="skip-link" href="#main">Skip to main content</a><div class="preview-bar"><div class="container">Independent website preview · Public-source snapshot · Not the official ASAP website</div></div><header class="site-header"><div class="container header-inner"><a class="brand" href="${link('/')}" aria-label="ASAP website home"><span class="brand-mark">ASAP</span><span class="brand-name">Arizona STEM<br>Acceleration Project</span></a><nav aria-label="Main navigation"><ul class="nav-links">${navigation}</ul></nav></div></header><main id="main" tabindex="-1">${body}</main><footer class="site-footer"><div class="container footer-inner"><div><p class="footer-name">More possibility. In every classroom.</p><p>An independent website built for ASAP stakeholder review.<br>Public sources last reviewed ${h(site.reviewedAt)}. Follow provider links to confirm current details.</p><a href="${link('/contact/')}">Contact and newsletter</a></div><div><a href="${link('/about/')}">About this version and its sources</a><p>Generated <time datetime="${h(generatedAt)}">${h(dateText(generatedAt))}</time>.<br>Generation time does not mean every source was reverified.<br>No production availability or automatic failover is represented.</p></div></div></footer></body></html>`);
  }
  const sample = (record: { sample: boolean }) => record.sample ? '<span class="sample-label">Example</span>' : '';
  function opportunityCard(record: Opportunity, isArchive = false): string {
    const href = `/opportunities/details/${record.slug}/`;
    return `<article class="resource-card" data-search-item data-search-text="${h(`${record.title} ${record.summary} ${record.audience}`)}" data-category="${h(record.category)}"><div class="card-topline"><span class="tag">${h(record.category)}</span>${sample(record)}</div><h3><a href="${link(href)}">${h(record.title)}</a></h3><p>${h(record.summary)}</p><div class="card-metadata"><p>${h(record.audience)}</p><p>${isArchive ? 'Archived · deadline' : 'Deadline'}: <time datetime="${h(record.deadline)}">${h(dateText(record.deadline, record.timezone))}</time><br>${h(record.timezone)}</p></div><a class="card-link" href="${link(href)}">View ${record.sample ? 'example' : 'details'}<span class="visually-hidden">: ${h(record.title)}</span> <span aria-hidden="true">↗</span></a></article>`;
  }
  function lessonCard(record: Lesson): string {
    const href = `/lessons/${record.slug}/`;
    const timing = record.durationMinutes ? `${record.durationMinutes} minutes` : record.durationText ?? 'Timing in teaching materials';
    return `<article class="resource-card" data-search-item data-search-text="${h(`${record.title} ${record.summary} ${record.subject}`)}" data-subject="${h(record.subject)}" data-grade="${h(record.gradeBand)}"><div class="card-topline"><span class="tag tag-green">${h(record.subject)}</span>${sample(record)}</div><h3><a href="${link(href)}">${h(record.title)}</a></h3><p>${h(record.summary)}</p><p class="card-metadata">${h(record.gradeBand)} · ${h(timing)}${record.author ? `<br>By ${h(record.author)}` : ''}</p><a class="card-link" href="${link(href)}">View ${record.sample ? 'example' : 'lesson'}<span class="visually-hidden">: ${h(record.title)}</span> <span aria-hidden="true">↗</span></a></article>`;
  }
  const emptyCurrent = `<div class="empty-state"><h2>No verified current deadlines in this snapshot.</h2><p>Opportunities change throughout the year. <a href="${link('/partners/')}">Explore partner programs</a> and check providers for their latest information.</p></div>`;
  add('/', 'More possibility in every classroom', `<section class="hero section-white"><div class="container"><div class="hero-grid"><div><p class="eyebrow">For Arizona's K–12 educators</p><h1>More possibility.<br>In every<br><span>classroom.</span></h1><p class="lead">${h(site.description)}</p><div class="button-row"><a class="button button-gold" href="${link('/opportunities/')}">Explore opportunities <span aria-hidden="true">↗</span></a><a class="button button-outline" href="${link('/lessons/')}">Find a lesson plan</a></div></div><aside class="hero-art" aria-label="A community built around educators"><div class="art-sun" aria-hidden="true"></div><div class="art-orbit" aria-hidden="true"></div><div class="art-hill" aria-hidden="true"></div><p class="art-eyebrow">CURIOSITY STARTS HERE</p><div class="art-copy"><h2>Small ideas.<br>Extraordinary<br>possibilities.</h2><p>Built around the people<br>who make learning happen.</p></div></aside></div><div class="quick-links"><a href="${link('/opportunities/')}"><span class="quick-number" aria-hidden="true">01</span><span><strong>Find classroom support</strong><small>Funding and professional learning</small></span><span aria-hidden="true">↗</span></a><a href="${link('/lessons/')}"><span class="quick-number" aria-hidden="true">02</span><span><strong>Plan your next lesson</strong><small>Ideas for curious minds</small></span><span aria-hidden="true">↗</span></a><a href="${link('/fellowship/')}"><span class="quick-number" aria-hidden="true">03</span><span><strong>Explore the fellowship</strong><small>Community and next steps</small></span><span aria-hidden="true">↗</span></a></div></div></section><section class="section"><div class="container"><div class="section-heading"><div><p class="eyebrow">Your next step</p><h2>Support worth exploring.</h2><p>Clear audiences, visible dates, and links to the source.</p></div><a class="text-link" href="${link('/opportunities/')}">Browse opportunities ↗</a></div>${current.length ? `<div class="resource-grid">${current.slice(0, 3).map(record => opportunityCard(record)).join('')}</div>` : emptyCurrent}</div></section><section class="section section-white"><div class="container"><div class="section-heading"><div><p class="eyebrow">Ready for your classroom</p><h2>Start with a good question.</h2><p>Explore teacher-sourced STEM learning ideas.</p></div><a class="text-link" href="${link('/lessons/')}">Browse lesson plans ↗</a></div><div class="resource-grid">${publicLessons.slice(0, 3).map(lessonCard).join('')}</div></div></section>`);
  function opportunityListing(isArchive: boolean) {
    const records = isArchive ? archived : current;
    const categories = [...new Set(records.map(record => record.category))].sort();
    add(isArchive ? '/opportunities/archive/' : '/opportunities/', isArchive ? 'Opportunity archive' : 'Opportunities', `<section class="container section" data-filter-root data-result-label="opportunities"><div class="page-heading"><p class="eyebrow">Funding · Workshops · Community</p><h1>${isArchive ? 'A record of past opportunities.' : 'Find your next opportunity.'}</h1><p class="lead">${isArchive ? 'Past deadlines are kept here for reference. Archived listings are not open applications.' : 'Explore funding, professional learning, and community opportunities for educators.'}</p></div><form class="filter-form" data-filter-form role="search" aria-label="Filter opportunities"><fieldset disabled data-filter-fields><legend class="visually-hidden">Filter opportunities</legend><div class="filter-grid"><div class="field"><label for="opportunity-search">Search opportunities</label><input id="opportunity-search" type="search" data-filter-search placeholder="Try engineering or classroom"></div><div class="field"><label for="opportunity-type">Opportunity type</label><select id="opportunity-type" data-filter-key="category"><option value="">All types</option>${categories.map(category => `<option value="${h(category)}">${h(category)}</option>`).join('')}</select></div><button class="button button-outline" type="reset">Clear filters</button></div></fieldset><p class="caption" data-filter-fallback>All included listings appear below. Interactive filters are available when JavaScript is enabled.</p></form><div class="results-row"><p role="status" data-result-count>${records.length} ${isArchive ? 'archived' : 'current'} opportunities</p><a href="${link(isArchive ? '/opportunities/' : '/opportunities/archive/')}">${isArchive ? 'View current listings' : 'View the archive'}</a></div><h2 class="visually-hidden">${isArchive ? 'Archived' : 'Current'} opportunity listings</h2><div class="resource-grid">${records.map(record => opportunityCard(record, isArchive)).join('')}</div><div class="empty-state" data-filter-empty${records.length ? ' hidden' : ''}><h2>${records.length ? 'No listings match your filters.' : isArchive ? 'No archived listings in this version.' : 'No verified current deadlines in this snapshot.'}</h2><p>Try a broader search or <a href="${link('/partners/')}">visit partner programs</a> for their latest information.</p></div><p class="caption">Dates reflect the included source information. A static backup needs a monitored publishing process to update expired deadlines.</p></section>`);
  }
  opportunityListing(false); opportunityListing(true);
  for (const record of opportunities.filter(item => item.publicationStatus !== 'draft')) {
    const isArchive = record.publicationStatus === 'archived' || Date.parse(record.deadline) <= now.getTime();
    add(`/opportunities/details/${record.slug}/`, record.title, `<article class="container section reading-width"><a class="text-link" href="${link(isArchive ? '/opportunities/archive/' : '/opportunities/')}">← Back to ${isArchive ? 'archived' : 'current'} opportunities</a><div class="page-heading"><p class="eyebrow">${h(record.category)}${record.sample ? ' · Example' : ''}</p><h1>${h(record.title)}</h1><p class="lead">${h(record.summary)}</p></div>${record.sample ? '<p class="notice"><strong>Example content.</strong> No application is available.</p>' : ''}${isArchive ? '<p class="notice"><strong>This listing is archived.</strong> The recorded deadline has passed or the listing was withdrawn.</p>' : ''}<dl class="detail-list"><div><dt>Audience</dt><dd>${h(record.audience)}</dd></div><div><dt>Recorded deadline</dt><dd><time datetime="${h(record.deadline)}">${h(deadlineText(record))}</time><br>${h(record.timezone)}</dd></div><div><dt>Source review date</dt><dd>${h(record.reviewedAt)}</dd></div></dl><h2>Source information</h2>${record.sample ? `<p class="break-anywhere">Example source: ${h(record.sourceUrl)}</p>` : `<p><a class="button" href="${h(record.sourceUrl)}">${isArchive ? 'Visit the provider' : 'Read details at the source'} ↗</a></p>`}<p class="caption">Confirm current eligibility, terms, and future application cycles with the provider.</p></article>`, record.summary);
  }
  const grades = [...new Set(publicLessons.map(record => record.gradeBand))].sort();
  const subjects = [...new Set(publicLessons.map(record => record.subject))].sort();
  add('/lessons/', 'Lesson plans', `<section class="container section" data-filter-root data-result-label="lessons"><div class="page-heading"><p class="eyebrow">Less searching. More curiosity.</p><h1>Ideas for your classroom.</h1><p class="lead">Find teacher-sourced STEM resources by subject and grade band. Teaching materials remain attributed and linked to their source.</p></div><form class="filter-form" data-filter-form role="search" aria-label="Filter lessons"><fieldset disabled data-filter-fields><legend class="visually-hidden">Filter lessons</legend><div class="filter-grid filter-grid-four"><div class="field"><label for="lesson-search">Search lessons</label><input id="lesson-search" type="search" data-filter-search placeholder="Try energy or engineering"></div><div class="field"><label for="lesson-grade">Grade band</label><select id="lesson-grade" data-filter-key="grade"><option value="">All grades</option>${grades.map(grade => `<option value="${h(grade)}">${h(grade)}</option>`).join('')}</select></div><div class="field"><label for="lesson-subject">Subject</label><select id="lesson-subject" data-filter-key="subject"><option value="">All subjects</option>${subjects.map(subject => `<option value="${h(subject)}">${h(subject)}</option>`).join('')}</select></div><button class="button button-outline" type="reset">Clear filters</button></div></fieldset><p class="caption" data-filter-fallback>All included lessons appear below. Interactive filters are available when JavaScript is enabled.</p></form><p class="results-count" role="status" data-result-count>${publicLessons.length} lessons</p><h2 class="visually-hidden">Lesson resources</h2><div class="resource-grid">${publicLessons.map(lessonCard).join('')}</div><div class="empty-state" data-filter-empty${publicLessons.length ? ' hidden' : ''}><h2>No lessons match.</h2><p>Try another subject, grade band, or search term.</p></div></section>`);
  for (const record of publicLessons) {
    add(`/lessons/${record.slug}/`, record.title, `<article class="container section reading-width"><a class="text-link" href="${link('/lessons/')}">← Back to lesson plans</a><div class="page-heading"><p class="eyebrow">${h(record.subject)}${record.sample ? ' · Example' : ''}</p><h1>${h(record.title)}</h1><p class="lead">${h(record.summary)}</p></div>${record.sample ? '<p class="notice">Example only. This is not a published teaching document.</p>' : ''}<dl class="detail-list"><div><dt>Grade band</dt><dd>${h(record.gradeBand)}</dd></div><div><dt>Suggested duration</dt><dd>${record.durationMinutes ? `${h(record.durationMinutes)} minutes` : h(record.durationText ?? 'See the teaching materials; timing was not independently verified.')}</dd></div><div><dt>Source review date</dt><dd>${h(record.reviewedAt)}</dd></div></dl>${record.author ? `<p><strong>Created by</strong> ${h(record.author)}</p>` : ''}<h2>Teaching materials</h2>${record.sample ? `<p class="break-anywhere">Example source: ${h(record.sourceUrl)}</p>` : `<p><a class="button" href="${h(record.sourceUrl)}">Open teaching materials ↗</a></p>`}${record.sourcePageUrl ? `<p><a href="${h(record.sourcePageUrl)}">View the original ASAP lesson page ↗</a></p>` : ''}${record.reviewNote ? `<p class="notice">${h(record.reviewNote)}</p>` : ''}<p class="caption">Linked documents are provided by their owners and may require separate permissions or availability. Review materials before classroom use.</p></article>`, record.summary);
  }
  const fellowship = site.fellowship;
  const fellowshipStatus = fellowship.applicationStatus === 'closed' ? 'Applications closed for this cohort' : fellowship.applicationStatus === 'open' ? 'Applications listed as open — confirm at the source' : 'Application availability requires confirmation';
  add('/fellowship/', 'ASAP fellowship', `<section class="container section reading-width"><div class="page-heading"><p class="eyebrow">Teach · Connect · Grow</p><h1>${h(fellowship.title)}</h1><p class="lead">${h(fellowship.summary)}</p></div><p class="notice"><strong>${h(fellowshipStatus)}</strong><br>An active fellowship period is separate from an open application period.</p><dl class="detail-list"><div><dt>Cohort</dt><dd>${h(fellowship.cohort)}</dd></div><div><dt>Recorded program period</dt><dd>${h(fellowship.startsAt)} through ${h(fellowship.endsAt)}</dd></div></dl><h2>Find the right next step.</h2><p>Prospective fellows can check the program source for eligibility and future application cycles. Participating fellows can contact the ASAP team for program guidance.</p><div class="button-row"><a class="button" href="${h(fellowship.sourceUrl)}">Read program information ↗</a><a class="button button-outline" href="${link('/contact/')}">Contact ASAP</a></div></section>`);
  add('/partners/', 'Resource organizations', `<section class="container section"><div class="page-heading"><p class="eyebrow">Explore the STEM community</p><h1>Explore resource organizations.</h1><p class="lead">Discover STEM resource organizations and their published programs.</p><p class="caption">These reference links do not establish current ASAP partnership status. Confirm program availability with each organization.</p></div><h2 class="visually-hidden">Programs and providers</h2><div class="resource-grid">${site.partners.map(partner => `<article class="resource-card"><h3><a href="${h(partner.url)}">${h(partner.name)}</a></h3><p>${h(partner.description)}</p><a class="card-link" href="${h(partner.url)}">Explore programs<span class="visually-hidden"> at ${h(partner.name)}</span> ↗</a></article>`).join('')}</div></section>`);
  add('/about/', 'About ASAP and this version', `<section class="container section reading-width"><div class="page-heading"><p class="eyebrow">Arizona STEM Acceleration Project</p><h1>Great teaching has a ripple effect.</h1><p class="lead">${h(site.aboutSummary)}</p></div><h2>About this independent version</h2><p>This website is an independent development and backup candidate prepared for ASAP stakeholders. Its pages are built from reviewed public sources and can be served without the original website's application server.</p><p>It is not the official ASAP website or an automatic failover service. The original site's applications, external documents, and editing systems are separate services.</p><h2>Sources and freshness</h2><p>Content review recorded for this version: <strong>${h(site.reviewedAt)}</strong>. Check providers for current eligibility and deadlines. Archived opportunities remain available as historical records.</p><ul class="spaced-list">${site.sourceUrls.map(url => `<li><a class="break-anywhere" href="${h(url)}">${h(url)}</a></li>`).join('')}</ul></section>`);
  add('/contact/', 'Contact and newsletter', `<section class="container section"><div class="page-heading"><p class="eyebrow">Stay connected</p><h1>A clear way to reach ASAP.</h1><p class="lead">Use the published program contact for fellowship questions, resources, and partnership enquiries.</p></div><div class="two-column"><article class="panel"><h2>Contact the team</h2><p><a class="break-anywhere" href="mailto:${h(site.contactEmail)}">${h(site.contactEmail)}</a></p><p>Your email application handles this link. This website does not collect or store your message.</p></article><article class="panel"><h2>Get program updates</h2><p>Join the published ASAP mailing-list signup to receive program news and educator resources.</p><a class="button" href="${h(site.newsletterUrl)}">Open newsletter signup ↗</a><p class="caption">Signup is handled by an external service and follows that provider's availability and privacy terms.</p></article></div></section>`);
  add('/404.html', 'Page not found', `<section class="container section reading-width"><p class="eyebrow">Page not found</p><h1>Let's get you back on track.</h1><p class="lead">This address is not included in this version of the website.</p><div class="button-row"><a class="button button-gold" href="${link('/')}">Go to the homepage</a><a class="button button-outline" href="${link('/lessons/')}">Browse lesson plans</a></div></section>`);
  return pages;
}
