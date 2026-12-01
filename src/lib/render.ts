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
  impact?: { period: string; sourceUrl: string; summary: string; stats: { value: string; label: string; detail: string }[] };
  quotes?: { text: string; author: string; sourceUrl: string }[];
  hero?: { imageUrl: string; alt: string; credit: string };
  stories?: { title: string; summary: string; teacher: string; school: string; imageUrl: string; sourceUrl: string }[];
  contact?: {
    intro: string; sourceUrl: string;
    collaborators: { name: string; url: string }[];
    team: { name: string; roles: string[]; email: string; phone?: string; imageUrl?: string; sourceUrl?: string }[];
  };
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
function emailAddress(value: unknown, label: string): string {
  const result = text(value, label, 254);
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/u.test(result)) throw new Error(`Invalid ${label}.`);
  return result;
}
function imagePath(value: unknown, label: string): string {
  const result = text(value, label, 160);
  if (!/^\/images\/[a-z0-9][a-z0-9._-]*\.(?:avif|webp|png|jpe?g|svg)$/u.test(result) || result.includes('..')) throw new Error(`Invalid local ${label}.`);
  return result;
}

/** Explicitly projects configuration onto public fields rather than publishing raw JSON. */
export function validateSiteConfig(value: unknown): SiteConfig {
  const source = object(value, 'site configuration');
  const fellowship = object(source.fellowship, 'fellowship');
  if (!['closed', 'open', 'unconfirmed'].includes(String(fellowship.applicationStatus))) throw new Error('Invalid fellowship application status.');
  const email = emailAddress(source.contactEmail, 'contactEmail');
  if (!Array.isArray(source.partners) || !Array.isArray(source.sourceUrls)) throw new Error('Partners and sourceUrls must be arrays.');
  const startsAt = date(fellowship.startsAt, 'fellowship start date');
  const endsAt = date(fellowship.endsAt, 'fellowship end date');
  if (endsAt < startsAt) throw new Error('Fellowship end date precedes its start date.');
  const result: SiteConfig = {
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
  if (source.impact !== undefined) {
    const impact = object(source.impact, 'impact');
    if (!Array.isArray(impact.stats) || impact.stats.length > 8) throw new Error('Impact stats must be an array of up to eight measures.');
    result.impact = { period: text(impact.period, 'impact period', 240), sourceUrl: https(impact.sourceUrl, 'impact source'), summary: text(impact.summary, 'impact summary', 1200), stats: impact.stats.map((entry, index) => {
      const stat = object(entry, `impact stat ${index}`);
      return { value: text(stat.value, 'impact value', 60), label: text(stat.label, 'impact label', 160), detail: text(stat.detail, 'impact detail', 400) };
    }) };
  }
  if (source.quotes !== undefined) {
    if (!Array.isArray(source.quotes) || source.quotes.length > 12) throw new Error('Quotes must be an array of up to twelve excerpts.');
    result.quotes = source.quotes.map((entry, index) => {
      const quote = object(entry, `quote ${index}`);
      return { text: text(quote.text, 'quote text', 1000), author: text(quote.author, 'quote attribution', 160), sourceUrl: https(quote.sourceUrl, 'quote source') };
    });
  }
  if (source.hero !== undefined) {
    const hero = object(source.hero, 'hero');
    result.hero = { imageUrl: imagePath(hero.imageUrl, 'hero image'), alt: text(hero.alt, 'hero alternative text', 300), credit: text(hero.credit, 'hero credit', 300) };
  }
  if (source.stories !== undefined) {
    if (!Array.isArray(source.stories) || source.stories.length > 8) throw new Error('Stories must be an array of up to eight features.');
    result.stories = source.stories.map((entry, index) => {
      const story = object(entry, `classroom story ${index}`);
      return { title: text(story.title, 'story title', 180), summary: text(story.summary, 'story summary', 800), teacher: text(story.teacher, 'story teacher', 180), school: text(story.school, 'story school', 240), imageUrl: imagePath(story.imageUrl, 'story image'), sourceUrl: https(story.sourceUrl, 'story source') };
    });
  }
  if (source.contact !== undefined) {
    const contact = object(source.contact, 'contact');
    if (!Array.isArray(contact.collaborators) || !Array.isArray(contact.team) || contact.team.length > 30) throw new Error('Contact collaborators and team must be arrays.');
    result.contact = {
      intro: text(contact.intro, 'contact introduction', 1600), sourceUrl: https(contact.sourceUrl, 'contact source'),
      collaborators: contact.collaborators.map((entry, index) => { const collaborator = object(entry, `collaborator ${index}`); return { name: text(collaborator.name, 'collaborator name', 240), url: https(collaborator.url, 'collaborator URL') }; }),
      team: contact.team.map((entry, index) => {
        const person = object(entry, `team member ${index}`);
        if (!Array.isArray(person.roles)) throw new Error('Team roles must be an array.');
        const next: NonNullable<SiteConfig['contact']>['team'][number] = { name: text(person.name, 'team member name', 180), roles: person.roles.map(role => text(role, 'team role', 300)), email: emailAddress(person.email, 'team email') };
        if (person.phone !== undefined) { const phone = text(person.phone, 'team phone', 40); if (!/^[+\d ()-]{7,40}$/u.test(phone)) throw new Error('Invalid team phone.'); next.phone = phone; }
        if (person.imageUrl !== undefined) next.imageUrl = imagePath(person.imageUrl, 'team image');
        if (person.sourceUrl !== undefined) next.sourceUrl = https(person.sourceUrl, 'team source');
        return next;
      }),
    };
  }
  return result;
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
  const publicLessons = getPublicLessons(lessons);
  const newerLessons = publicLessons.filter(lesson => !lesson.catalogSnapshotDate);
  const featuredLessons = (newerLessons.length ? newerLessons : publicLessons).slice(0, 3);
  const current = getCurrentOpportunities(opportunities, now);
  const archived = getArchivedOpportunities(opportunities, now);
  const nav = [['/', 'Home'], ['/opportunities/', 'Opportunities'], ['/lessons/', 'Lesson plans'], ['/fellowship/', 'Fellowship'], ['/partners/', 'Partners'], ['/about/', 'About'], ['/contact/', 'Contact']];
  const dateText = (value: string, zone = 'America/Phoenix') => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: zone }).format(new Date(value));
  const deadlineText = (opportunity: Opportunity) => new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: opportunity.timezone }).format(new Date(opportunity.deadline));
  function add(route: string, title: string, body: string, description = site.description) {
    const file = route === '/404.html' ? '404.html' : route.replace(/^\//u, '') + 'index.html';
    const navigation = nav.map(([href, label]) => `<li><a href="${link(href)}"${(href === '/' ? route === '/' : route.startsWith(href)) ? ' aria-current="page"' : ''}>${h(label)}</a></li>`).join('');
    pages.set(file, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${h(description)}"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"><title>${h(title)} | ${h(site.name)}</title><link rel="stylesheet" href="${link('/styles.css')}"><script src="${link('/search.js')}" defer></script><script src="${link('/experience.js')}" defer></script></head>
<body><a class="skip-link" href="#main">Skip to main content</a><progress class="reading-progress" max="100" value="0" aria-hidden="true" tabindex="-1" data-reading-progress></progress><div class="preview-bar"><div class="container">ASAP website · Independent review edition</div></div>
<header class="site-header" data-site-header><div class="container header-inner"><a class="brand" href="${link('/')}" aria-label="ASAP website home"><span class="brand-mark">ASAP<span class="brand-dot" aria-hidden="true"></span></span><span class="brand-name">Arizona STEM<br>Acceleration Project</span></a><nav aria-label="Main navigation"><ul class="nav-links">${navigation}</ul></nav></div></header>
<main id="main" tabindex="-1">${body}</main>
<footer class="site-footer"><div class="container"><div class="footer-lead"><p class="eyebrow">Keep curiosity moving.</p><h2>Great teaching.<br>Greater possibilities.</h2><a class="button button-gold" href="${h(site.newsletterUrl)}">Stay connected <span aria-hidden="true">↗</span></a></div><div class="footer-inner"><div><a class="footer-brand" href="${link('/')}">ASAP</a><p>Arizona STEM Acceleration Project<br>Supporting the educators who shape Arizona’s future.</p></div><div class="footer-links"><a href="${link('/lessons/')}">Lesson plans</a><a href="${link('/fellowship/')}">The fellowship</a><a href="${link('/partners/')}">Resource organizations</a><a href="${link('/contact/')}">Contact our team</a></div><div><p class="footer-label">Let’s connect</p><a class="break-anywhere" href="mailto:${h(site.contactEmail)}">${h(site.contactEmail)}</a><p><a href="${link('/about/')}">About ASAP and this website</a></p></div></div><div class="footer-bottom"><span>Arizona STEM Acceleration Project</span><a href="#main">Back to top ↑</a></div></div></footer></body></html>`);
  }
  const sample = (record: { sample: boolean }) => record.sample ? '<span class="sample-label">Example</span>' : '';
  function opportunityCard(record: Opportunity, isArchive = false): string {
    const href = `/opportunities/details/${record.slug}/`;
    return `<article class="resource-card" data-search-item data-search-text="${h(`${record.title} ${record.summary} ${record.audience}`)}" data-category="${h(record.category)}"><div class="card-topline"><span class="tag">${h(record.category)}</span>${sample(record)}</div><h3><a href="${link(href)}">${h(record.title)}</a></h3><p>${h(record.summary)}</p><div class="card-metadata"><p>${h(record.audience)}</p><p>${isArchive ? 'Archived · deadline' : 'Deadline'}: <time datetime="${h(record.deadline)}">${h(dateText(record.deadline, record.timezone))}</time><br>${h(record.timezone)}</p></div><a class="card-link" href="${link(href)}">View ${record.sample ? 'example' : 'details'}<span class="visually-hidden">: ${h(record.title)}</span> <span aria-hidden="true">↗</span></a></article>`;
  }
  const lessonGrades = (record: Lesson): string[] => record.gradeLevels?.length ? record.gradeLevels : [record.gradeBand];
  const lessonSubjects = (record: Lesson): string[] => record.subjects?.length ? record.subjects : [record.subject];
  function lessonCard(record: Lesson): string {
    const href = `/lessons/${record.slug}/`;
    const timing = record.durationMinutes ? `${record.durationMinutes} minutes` : record.durationText ?? 'Timing in teaching materials';
    return `<article class="resource-card" data-search-item data-search-text="${h(`${record.title} ${record.summary} ${lessonSubjects(record).join(' ')} ${lessonGrades(record).join(' ')} ${record.author ?? ''}`)}" data-subject="${h(record.subject)}" data-grade="${h(record.gradeBand)}" data-grade-values="${h(JSON.stringify(lessonGrades(record)))}" data-subject-values="${h(JSON.stringify(lessonSubjects(record)))}"><div class="card-topline"><span class="tag tag-green">${h(record.subject)}</span>${sample(record)}</div><h3><a href="${link(href)}">${h(record.title)}</a></h3><p>${h(record.summary)}</p><p class="card-metadata">${h(record.gradeBand)} · ${h(timing)}${record.author ? `<br>By ${h(record.author)}` : ''}</p><a class="card-link" href="${link(href)}">View ${record.sample ? 'example' : 'lesson'}<span class="visually-hidden">: ${h(record.title)}</span> <span aria-hidden="true">↗</span></a></article>`;
  }
  function impactValue(value: string): string {
    const qualifier = /^(Nearly|Over|About|More than) (.+)$/iu.exec(value);
    return `<span class="stat-qualifier"${qualifier ? '' : ' aria-hidden="true"'}>${qualifier ? h(qualifier[1]) : ''}</span><span class="stat-digits">${h(qualifier ? qualifier[2] : value)}</span>`;
  }
  function impactSection(): string {
    if (!site.impact) return '';
    return `<section id="impact" class="impact-section section" aria-labelledby="impact-heading"><div class="container"><div class="impact-heading" data-reveal><p class="eyebrow">The ripple effect</p><h2 id="impact-heading">One teacher.<br><span>Countless possibilities.</span></h2><p class="lead">${h(site.impact.summary)}</p></div><div class="impact-grid">${site.impact.stats.map((stat, index) => `<article class="impact-stat" data-reveal><span class="stat-number">${impactValue(stat.value)}</span><h3>${h(stat.label)}</h3><p>${h(stat.detail)}</p><span class="stat-index" aria-hidden="true">0${index + 1}</span></article>`).join('')}</div><p class="impact-period">${h(site.impact.period)} <a href="${h(site.impact.sourceUrl)}">Explore the impact source ↗</a></p></div></section>`;
  }
  function storiesSection(): string {
    if (!site.stories?.length) return '';
    return `<section class="section stories-section section-white" aria-labelledby="stories-heading"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Inside Arizona classrooms</p><h2 id="stories-heading">See what possibility<br>looks like.</h2><p>Real educators turning ideas into experiences their students can explore.</p></div></div><div class="stories-grid">${site.stories.map(story => `<article class="story-card" data-reveal><a class="story-image" href="${h(story.sourceUrl)}"><img src="${link(story.imageUrl)}" alt="${h(story.title + ' at ' + story.school)}" width="960" height="650" loading="lazy"></a><div class="story-copy"><p class="eyebrow">${h(story.school)}</p><h3><a href="${h(story.sourceUrl)}">${h(story.title)}</a></h3><p>${h(story.summary)}</p><div class="story-bottom"><span>${h(story.teacher)}</span><a class="text-link" href="${h(story.sourceUrl)}">Read the story <span aria-hidden="true">↗</span></a></div></div></article>`).join('')}</div></div></section>`;
  }
  function quotesSection(): string {
    if (!site.quotes?.length) return '';
    return `<section class="section voices-section" aria-labelledby="voices-heading"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">In teachers’ words</p><h2 id="voices-heading">The people behind the impact.</h2><p>Reflections shared by educators on the ASAP website.</p></div></div><div class="quote-carousel" data-quote-carousel><div id="teacher-quotes" class="quote-list">${site.quotes.map(quote => `<figure class="teacher-quote" data-quote-item><span class="quote-mark" aria-hidden="true">“</span><blockquote><p>${h(quote.text)}</p></blockquote><figcaption><span class="quote-avatar" aria-hidden="true">${h(quote.author.split(/\s+/u).filter(Boolean).map(part => part[0]).slice(0, 2).join(''))}</span><span><cite>${h(quote.author)}</cite><a href="${h(quote.sourceUrl)}">Read the original reflection ↗</a></span></figcaption></figure>`).join('')}</div><div class="quote-controls" data-quote-controls hidden><p class="caption" role="status" data-quote-status></p><div><button class="circle-button" type="button" data-quote-prev aria-label="Previous teacher reflection" aria-controls="teacher-quotes">←</button><button class="circle-button" type="button" data-quote-next aria-label="Next teacher reflection" aria-controls="teacher-quotes">→</button></div></div></div></div></section>`;
  }
  const heroVisual = site.hero ? `<figure class="hero-photo" data-reveal><img src="${link(site.hero.imageUrl)}" alt="${h(site.hero.alt)}" width="1440" height="860" fetchpriority="high"><figcaption>${h(site.hero.credit)}</figcaption><span class="photo-note" aria-hidden="true">Curiosity in action.</span></figure>` : `<div class="hero-scene" aria-hidden="true"><div class="scene-orbit orbit-one"></div><div class="scene-orbit orbit-two"></div><div class="scene-sun"></div><div class="scene-horizon"></div><span class="scene-word word-one">Curiosity.</span><span class="scene-word word-two">Confidence.</span><span class="scene-word word-three">Connection.</span><span class="scene-caption">A brighter future starts here.</span></div>`;
  add('/', 'A stronger STEM future starts with teachers', `<section class="hero section-white"><div class="container"><div class="hero-copy"><p class="eyebrow" data-reveal>Arizona’s educators. Arizona’s possibilities.</p><h1 data-reveal>A stronger STEM future<br>starts with <em>teachers.</em></h1><p class="lead" data-reveal>${h(site.description)}</p><div class="button-row" data-reveal><a class="button button-gold" href="${site.impact ? '#impact' : link('/about/')}">Explore our impact <span aria-hidden="true">↓</span></a><a class="button button-outline" href="${link('/lessons/')}">Find your next lesson <span aria-hidden="true">↗</span></a></div></div>${heroVisual}<div class="hero-bottom"><span>Built around the people who make learning happen.</span><a href="${link('/about/')}">Meet ASAP <span aria-hidden="true">↗</span></a></div></div></section>
${impactSection()}
${storiesSection()}
<section class="section mission-section"><div class="container mission-grid"><div data-reveal><p class="eyebrow">A community. A catalyst.</p><h2>Support a teacher.<br><span class="muted-heading">Inspire a generation.</span></h2></div><div data-reveal><p class="large-copy">${h(site.aboutSummary)}</p><p>Classroom ideas become hands-on experiences. Professional learning builds confidence. And educators connect with a community that helps them keep going.</p><a class="text-link" href="${link('/about/')}">Get to know ASAP <span aria-hidden="true">↗</span></a></div></div></section>
${quotesSection()}
<section class="section section-white" aria-labelledby="classroom-heading"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Made by educators. Shared with you.</p><h2 id="classroom-heading">Bring curiosity<br>to your classroom.</h2><p>Explore STEM lesson plans, activities, and teaching materials.</p></div><a class="text-link" href="${link('/lessons/')}">Explore the lesson library <span aria-hidden="true">↗</span></a></div><div class="resource-grid">${featuredLessons.map(lessonCard).join('')}</div><div class="library-strip" data-reveal><span><strong>${publicLessons.length.toLocaleString('en-US')}</strong> lesson resources in this library</span><a href="${link('/lessons/')}">Find something for your students <span aria-hidden="true">→</span></a></div></div></section>
<section class="section fellowship-feature"><div class="container"><div class="fellowship-panel" data-reveal><div><p class="eyebrow">The ASAP fellowship</p><h2>Grow your practice.<br>Grow your possibilities.</h2><p>Professional learning, classroom projects, and a community of Arizona STEM educators.</p><a class="button button-gold" href="${link('/fellowship/')}">Explore the fellowship <span aria-hidden="true">↗</span></a></div><div class="fellowship-art" aria-hidden="true"><span>Learn.</span><span>Connect.</span><span>Create.</span><div class="fellowship-sun"></div></div></div></div></section>
${current.length ? `<section class="section section-white"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Your next opportunity</p><h2>Keep moving forward.</h2><p>Funding, professional learning, and useful connections.</p></div><a class="text-link" href="${link('/opportunities/')}">All opportunities ↗</a></div><div class="resource-grid">${current.slice(0, 3).map(record => opportunityCard(record)).join('')}</div></div></section>` : ''}`);
  function opportunityListing(isArchive: boolean) {
    const records = isArchive ? archived : current;
    const categories = [...new Set(records.map(record => record.category))].sort();
    add(isArchive ? '/opportunities/archive/' : '/opportunities/', isArchive ? 'Opportunity archive' : 'Opportunities', `<section class="container section" data-filter-root data-result-label="opportunities"><div class="page-heading"><p class="eyebrow">Funding · Workshops · Community</p><h1>${isArchive ? 'A record of past opportunities.' : 'Find your next opportunity.'}</h1><p class="lead">${isArchive ? 'Past deadlines are kept here for reference. Archived listings are not open applications.' : 'Explore funding, professional learning, and community opportunities for educators.'}</p></div><form class="filter-form" data-filter-form role="search" aria-label="Filter opportunities"><fieldset disabled data-filter-fields><legend class="visually-hidden">Filter opportunities</legend><div class="filter-grid"><div class="field"><label for="opportunity-search">Search opportunities</label><input id="opportunity-search" type="search" data-filter-search placeholder="Try engineering or classroom"></div><div class="field"><label for="opportunity-type">Opportunity type</label><select id="opportunity-type" data-filter-key="category"><option value="">All types</option>${categories.map(category => `<option value="${h(category)}">${h(category)}</option>`).join('')}</select></div><button class="button button-outline" type="reset">Clear filters</button></div></fieldset><p class="caption" data-filter-fallback>All included listings appear below. Interactive filters are available when JavaScript is enabled.</p></form><div class="results-row"><p role="status" data-result-count>${records.length} ${isArchive ? 'archived' : 'current'} opportunities</p><a href="${link(isArchive ? '/opportunities/' : '/opportunities/archive/')}">${isArchive ? 'View current listings' : 'View the archive'}</a></div><h2 class="visually-hidden">${isArchive ? 'Archived' : 'Current'} opportunity listings</h2><div class="resource-grid">${records.map(record => opportunityCard(record, isArchive)).join('')}</div><div class="empty-state" data-filter-empty${records.length ? ' hidden' : ''}><h2>${records.length ? 'No listings match your filters.' : isArchive ? 'No archived listings in this version.' : 'New opportunities are on the way.'}</h2><p>Try a broader search or <a href="${link('/partners/')}">visit partner programs</a> for their latest information.</p></div><p class="caption">Always confirm eligibility, dates, and application details with the provider.</p></section>`);
  }
  opportunityListing(false); opportunityListing(true);
  for (const record of opportunities.filter(item => item.publicationStatus !== 'draft')) {
    const isArchive = record.publicationStatus === 'archived' || Date.parse(record.deadline) <= now.getTime();
    add(`/opportunities/details/${record.slug}/`, record.title, `<article class="container section reading-width"><a class="text-link" href="${link(isArchive ? '/opportunities/archive/' : '/opportunities/')}">← Back to ${isArchive ? 'archived' : 'current'} opportunities</a><div class="page-heading"><p class="eyebrow">${h(record.category)}${record.sample ? ' · Example' : ''}</p><h1>${h(record.title)}</h1><p class="lead">${h(record.summary)}</p></div>${record.sample ? '<p class="notice"><strong>Example content.</strong> No application is available.</p>' : ''}${isArchive ? '<p class="notice"><strong>This listing is archived.</strong> The recorded deadline has passed or the listing was withdrawn.</p>' : ''}<dl class="detail-list"><div><dt>Audience</dt><dd>${h(record.audience)}</dd></div><div><dt>Recorded deadline</dt><dd><time datetime="${h(record.deadline)}">${h(deadlineText(record))}</time><br>${h(record.timezone)}</dd></div><div><dt>Source review date</dt><dd>${h(record.reviewedAt)}</dd></div></dl><h2>Source information</h2>${record.sample ? `<p class="break-anywhere">Example source: ${h(record.sourceUrl)}</p>` : `<p><a class="button" href="${h(record.sourceUrl)}">${isArchive ? 'Visit the provider' : 'Read details at the source'} ↗</a></p>`}<p class="caption">Confirm current eligibility, terms, and future application cycles with the provider.</p></article>`, record.summary);
  }
  const grades = [...new Set(publicLessons.flatMap(lessonGrades))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const subjects = [...new Set(publicLessons.flatMap(lessonSubjects))].sort();
  const hasCatalogSnapshot = publicLessons.some(record => record.catalogSnapshotDate);
  const catalogCaption = hasCatalogSnapshot ? '<p class="caption">Published catalog records include a December 2024 snapshot and newer reviewed resources; original file sharing settings apply.</p>' : '';
  add('/lessons/', 'Lesson plans', `<section class="container section" data-filter-root data-result-label="lessons" data-page-size="24"><div class="page-heading"><p class="eyebrow">Less searching. More curiosity.</p><h1>Ideas for your classroom.</h1><p class="lead">Explore the published lesson catalog and newer teaching resources. Files open in Google Drive under their original sharing settings.</p>${catalogCaption}</div><form class="filter-form" data-filter-form role="search" aria-label="Filter lessons"><fieldset disabled data-filter-fields><legend class="visually-hidden">Filter lessons</legend><div class="filter-grid filter-grid-four"><div class="field"><label for="lesson-search">Search lessons</label><input id="lesson-search" type="search" data-filter-search placeholder="Try energy or engineering"></div><div class="field"><label for="lesson-grade">Grade band</label><select id="lesson-grade" data-filter-key="grade"><option value="">All grades</option>${grades.map(grade => `<option value="${h(grade)}">${h(grade)}</option>`).join('')}</select></div><div class="field"><label for="lesson-subject">Subject</label><select id="lesson-subject" data-filter-key="subject"><option value="">All subjects</option>${subjects.map(subject => `<option value="${h(subject)}">${h(subject)}</option>`).join('')}</select></div><button class="button button-outline" type="reset">Clear filters</button></div></fieldset><p class="caption" data-filter-fallback>All included lessons appear below. Interactive filters are available when JavaScript is enabled.</p></form><p class="results-count" role="status" data-result-count>${publicLessons.length} lessons</p><h2 class="visually-hidden">Lesson resources</h2><div class="resource-grid">${publicLessons.map(lessonCard).join('')}</div><div class="load-more-row" data-load-more-row><button class="button button-outline" type="button" data-filter-more hidden>Load more lesson plans <span aria-hidden="true">↓</span></button></div><div class="empty-state" data-filter-empty${publicLessons.length ? ' hidden' : ''}><h2>No lessons match.</h2><p>Try another subject, grade band, or search term.</p></div></section>`);
  for (const record of publicLessons) {
    add(`/lessons/${record.slug}/`, record.title, `<article class="container section reading-width"><a class="text-link" href="${link('/lessons/')}">← Back to lesson plans</a><div class="page-heading"><p class="eyebrow">${h(record.subject)}${record.sample ? ' · Example' : ''}</p><h1>${h(record.title)}</h1><p class="lead">${h(record.summary)}</p></div>${record.sample ? '<p class="notice">Example only. This is not a published teaching document.</p>' : ''}<dl class="detail-list"><div><dt>Grade band</dt><dd>${h(record.gradeBand)}</dd></div><div><dt>Suggested duration</dt><dd>${record.durationMinutes ? `${h(record.durationMinutes)} minutes` : h(record.durationText ?? 'See the teaching materials; timing was not independently verified.')}</dd></div><div><dt>${record.catalogSnapshotDate ? 'Catalog metadata checked' : 'Source review date'}</dt><dd>${h(record.reviewedAt)}</dd></div>${record.catalogSnapshotDate ? `<div><dt>Published catalog snapshot</dt><dd><time datetime="${h(record.catalogSnapshotDate)}">${h(new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(record.catalogSnapshotDate + 'T12:00:00Z')))}</time></dd></div>` : ''}</dl>${record.author ? `<p><strong>Created by</strong> ${h(record.author)}</p>` : ''}<h2>Teaching materials</h2>${record.sample ? `<p class="break-anywhere">Example source: ${h(record.sourceUrl)}</p>` : `<p><a class="button" href="${h(record.sourceUrl)}">${record.sourceUrl.startsWith('https://stemteachers.asu.edu/') ? 'Open original lesson page' : 'Open teaching materials'} ↗</a></p>`}${record.sourcePageUrl ? `<p><a href="${h(record.sourcePageUrl)}">View the original ASAP lesson page ↗</a></p>` : ''}${record.reviewNote ? `<p class="notice">${h(record.reviewNote)}</p>` : ''}<p class="caption">Linked documents are provided by their owners and may require separate permissions or availability. Review materials before classroom use.</p></article>`, record.summary);
  }
  const fellowship = site.fellowship;
  const fellowshipStatus = fellowship.applicationStatus === 'closed' ? 'Applications closed for this cohort' : fellowship.applicationStatus === 'open' ? 'Applications listed as open — confirm at the source' : 'Application availability requires confirmation';
  add('/fellowship/', 'ASAP fellowship', `<section class="container section reading-width"><div class="page-heading"><p class="eyebrow">Teach · Connect · Grow</p><h1>${h(fellowship.title)}</h1><p class="lead">${h(fellowship.summary)}</p></div><p class="notice"><strong>${h(fellowshipStatus)}</strong><br>An active fellowship period is separate from an open application period.</p><dl class="detail-list"><div><dt>Cohort</dt><dd>${h(fellowship.cohort)}</dd></div><div><dt>Recorded program period</dt><dd>${h(fellowship.startsAt)} through ${h(fellowship.endsAt)}</dd></div></dl><h2>Find the right next step.</h2><p>Prospective fellows can check the program source for eligibility and future application cycles. Participating fellows can contact the ASAP team for program guidance.</p><div class="button-row"><a class="button" href="${h(fellowship.sourceUrl)}">Read program information ↗</a><a class="button button-outline" href="${link('/contact/')}">Contact ASAP</a></div></section>`);
  add('/partners/', 'Resource organizations', `<section class="container section"><div class="page-heading"><p class="eyebrow">Explore the STEM community</p><h1>Explore resource organizations.</h1><p class="lead">Discover STEM resource organizations and their published programs.</p><p class="caption">These reference links do not establish current ASAP partnership status. Confirm program availability with each organization.</p></div><h2 class="visually-hidden">Programs and providers</h2><div class="resource-grid">${site.partners.map(partner => `<article class="resource-card"><h3><a href="${h(partner.url)}">${h(partner.name)}</a></h3><p>${h(partner.description)}</p><a class="card-link" href="${h(partner.url)}">Explore programs<span class="visually-hidden"> at ${h(partner.name)}</span> ↗</a></article>`).join('')}</div></section>`);
  add('/about/', 'About ASAP', `<section class="container section reading-width"><div class="page-heading" data-reveal><p class="eyebrow">Arizona STEM Acceleration Project</p><h1>Great teaching has<br>a ripple effect.</h1><p class="lead">${h(site.aboutSummary)}</p></div><h2>Built around educators.</h2><p>ASAP connects Arizona’s K–12 teachers with STEM resources, professional learning, and opportunities to bring hands-on learning to their students.</p><p>By supporting teachers, the program helps ideas travel beyond one classroom and into schools, communities, and the experiences students carry forward.</p><div class="button-row"><a class="button button-gold" href="${link('/lessons/')}">Find teaching resources ↗</a><a class="button button-outline" href="${link('/contact/')}">Meet the team</a></div><h2 class="section-title-space">Explore the program.</h2><ul class="spaced-list">${site.sourceUrls.map(url => `<li><a class="break-anywhere" href="${h(url)}">${h(url)}</a></li>`).join('')}</ul><p class="caption">This independent review edition brings together public ASAP information and links to materials provided by their owners.</p></section>${impactSection()}`);
  const team: NonNullable<SiteConfig['contact']>['team'] = site.contact?.team ?? [{ name: 'ASAP program team', roles: ['Arizona STEM Acceleration Project'], email: site.contactEmail }];
  const teamCards = team.map(person => `<article class="team-card" data-reveal><div class="team-portrait">${person.imageUrl ? `<img src="${link(person.imageUrl)}" alt="${h(person.name)}" width="560" height="620" loading="lazy">` : `<span class="portrait-initials" aria-hidden="true">${h(person.name.split(/\s+/u).filter(Boolean).map(part => part[0]).slice(0, 2).join(''))}</span>`}</div><div class="team-card-copy"><h3>${h(person.name)}</h3><div class="team-roles">${person.roles.map(role => `<p>${h(role)}</p>`).join('')}</div><a class="contact-link break-anywhere" href="mailto:${h(person.email)}">${h(person.email)}</a>${person.phone ? `<a class="contact-link" href="tel:${h(person.phone.replace(/[^+0-9]/gu, ''))}">${h(person.phone)}</a>` : ''}</div></article>`).join('');
  add('/contact/', 'Contact ASAP', `<section class="container section"><div class="page-heading contact-heading" data-reveal><p class="eyebrow">A conversation can start something.</p><h1>Let’s connect.</h1><p class="lead">${h(site.contact?.intro ?? 'Connect with the ASAP team about teaching resources, the fellowship, and STEM education across Arizona.')}</p>${site.contact?.collaborators.length ? `<p class="collaboration-line">A collaboration between ${site.contact.collaborators.map(partner => `<a href="${h(partner.url)}">${h(partner.name)}</a>`).join(' and ')}.</p>` : ''}</div><div class="section-heading" data-reveal><div><p class="eyebrow">Who we are</p><h2>The people behind ASAP.</h2><p>A team dedicated to supporting educators and accelerating STEM learning across Arizona.</p></div></div><div class="team-grid">${teamCards}</div></section>
<section class="section section-white" aria-labelledby="contact-form-heading"><div class="container contact-grid"><div data-reveal><p class="eyebrow">Have a question?</p><h2 id="contact-form-heading">We’d love<br>to hear from you.</h2><p class="lead">Reach out about ASAP, classroom resources, professional learning, or ways to connect.</p><p>You can also email <a class="break-anywhere" href="mailto:${h(site.contactEmail)}">${h(site.contactEmail)}</a>.</p><p class="caption">This form prepares a draft in your email app. Review and send the message there. This website does not send or store your message.</p></div><form class="contact-form" data-contact-form data-recipient="${h(site.contactEmail)}"><fieldset disabled data-contact-fields><legend class="visually-hidden">Prepare an email to the ASAP team</legend><div class="contact-fields"><div class="field"><label for="contact-first-name">First name</label><input id="contact-first-name" name="firstName" autocomplete="given-name" required maxlength="80"></div><div class="field"><label for="contact-last-name">Last name</label><input id="contact-last-name" name="lastName" autocomplete="family-name" required maxlength="80"></div><div class="field full"><label for="contact-email">Email</label><input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="254"></div><div class="field full"><label for="contact-message">Message</label><textarea id="contact-message" name="message" rows="6" required maxlength="5000"></textarea></div></div><button class="button button-maroon" type="submit">Prepare email <span aria-hidden="true">↗</span></button></fieldset><p class="form-status caption" role="status" data-contact-status>Enable JavaScript to prepare a draft, or use the email link.</p></form></div></section>
<section class="section"><div class="container"><div class="newsletter-panel" data-reveal><div><p class="eyebrow">Stay connected</p><h2>A little inspiration<br>for your inbox.</h2><p>Get ASAP updates, teaching resources, and professional learning opportunities.</p></div><a class="button button-gold" href="${h(site.newsletterUrl)}">Join our mailing list <span aria-hidden="true">↗</span></a></div></div></section>`);
  add('/404.html', 'Page not found', `<section class="container section reading-width"><p class="eyebrow">Page not found</p><h1>Let's get you back on track.</h1><p class="lead">This address is not included in this version of the website.</p><div class="button-row"><a class="button button-gold" href="${link('/')}">Go to the homepage</a><a class="button button-outline" href="${link('/lessons/')}">Browse lesson plans</a></div></section>`);
  return pages;
}
