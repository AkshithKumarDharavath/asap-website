import type { Lesson, Opportunity } from './content.ts';
import { getArchivedOpportunities, getCurrentOpportunities, getUndatedOpportunities, getPublicLessons } from './content.ts';

interface ContentSection { title: string; paragraphs: string[]; links?: { label: string; url: string }[]; }
interface ContentImage { imageUrl: string; alt: string; caption?: string; }
export interface SiteConfig {
  name: string;
  description: string;
  reviewedAt: string;
  contactEmail: string;
  newsletterUrl: string;
  partners: { name: string; url: string; description?: string; imageUrl?: string; programs?: { name: string; url: string }[] }[];
  fellowship: {
    title: string; applicationStatus: 'closed' | 'open' | 'unconfirmed'; cohort: string;
    startsAt: string; endsAt: string; summary: string; sourceUrl: string;
  };
  aboutSummary: string;
  aboutIntro?: string[];
  aboutSections?: ContentSection[];
  aboutHero?: ContentImage;
  aboutGallery?: ContentImage[];
  partnersIntro?: string[];
  partnersSections?: ContentSection[];
  partnersHero?: ContentImage;
  partnersGallery?: ContentImage[];
  focusAreas?: { title: string; summary: string }[];
  sourceUrls: string[];
  impact?: { period: string; sourceUrl: string; summary: string; stats: { value: string; label: string; detail: string }[] };
  quotes?: { text: string; author: string; sourceUrl: string }[];
  hero?: { imageUrl: string; alt: string; credit: string };
  stories?: { title: string; summary: string; teacher: string; school: string; imageUrl: string; sourceUrl: string }[];
  teacherProfiles?: {
    slug: string; name: string; school?: string; location?: string; subjects?: string[];
    summary: string; paragraphs: string[]; imageUrl?: string; imageAlt?: string;
    sourceUrls: string[]; sourceLabel?: string; featured?: boolean;
  }[];
  fellowsIntro?: string[];
  fellowsSections?: { title: string; paragraphs: string[]; links?: { label: string; url: string }[] }[];
  fellowsHero?: { imageUrl: string; alt: string; caption?: string };
  fellowsGallery?: { imageUrl: string; alt: string; caption?: string }[];
  awards?: { title: string; year: number; summary: string; sourceUrl: string }[];
  lessonSubmissionUrl?: string;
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
      const next: SiteConfig['partners'][number] = { name: text(partner.name, 'partner name', 240), url: https(partner.url, 'partner URL') };
      if (partner.description !== undefined) next.description = text(partner.description, 'partner description', 4000);
      if (partner.imageUrl !== undefined) next.imageUrl = imagePath(partner.imageUrl, 'partner image');
      if (partner.programs !== undefined) {
        if (!Array.isArray(partner.programs) || partner.programs.length > 30) throw new Error('Partner programs must be an array of up to thirty programs.');
        next.programs = partner.programs.map((entry, programIndex) => { const program = object(entry, `partner program ${programIndex}`); return { name: text(program.name, 'partner program name', 300), url: https(program.url, 'partner program URL') }; });
      }
      return next;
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
  if (source.teacherProfiles !== undefined) {
    if (!Array.isArray(source.teacherProfiles) || source.teacherProfiles.length > 1000) throw new Error('Teacher profiles must be an array of up to 1000 profiles.');
    const slugs = new Set<string>();
    result.teacherProfiles = source.teacherProfiles.map((entry, index) => {
      const person = object(entry, `teacher profile ${index}`);
      const slug = text(person.slug, 'teacher profile slug', 100);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug) || slugs.has(slug)) throw new Error('Teacher profile slugs must be unique lowercase words separated by hyphens.');
      slugs.add(slug);
      if (!Array.isArray(person.paragraphs) || person.paragraphs.length > 100 || !Array.isArray(person.sourceUrls)) throw new Error('Teacher profile paragraphs and sources must be arrays.');
      const next: NonNullable<SiteConfig['teacherProfiles']>[number] = {
        slug, name: text(person.name, 'teacher name', 180), summary: text(person.summary, 'teacher summary', 2000),
        paragraphs: person.paragraphs.map(paragraph => text(paragraph, 'teacher profile paragraph', 12000)),
        sourceUrls: person.sourceUrls.map(url => https(url, 'teacher profile source')),
      };
      if (person.school !== undefined) next.school = text(person.school, 'teacher school', 500);
      if (person.location !== undefined) next.location = text(person.location, 'teacher location', 300);
      if (person.subjects !== undefined) {
        if (!Array.isArray(person.subjects) || person.subjects.length > 30) throw new Error('Teacher subjects must be an array of up to thirty labels.');
        next.subjects = person.subjects.map(subject => text(subject, 'teacher subject', 160));
      }
      if (person.imageUrl !== undefined) next.imageUrl = imagePath(person.imageUrl, 'teacher portrait');
      if (person.imageAlt !== undefined) next.imageAlt = text(person.imageAlt, 'teacher portrait alternative text', 500);
      if (person.sourceLabel !== undefined) next.sourceLabel = text(person.sourceLabel, 'teacher source label', 200);
      if (person.featured !== undefined) {
        if (typeof person.featured !== 'boolean') throw new Error('Teacher featured must be true or false.');
        next.featured = person.featured;
      }
      return next;
    });
  }
  if (source.fellowsIntro !== undefined) {
    if (!Array.isArray(source.fellowsIntro) || source.fellowsIntro.length > 30) throw new Error('Fellows introduction must be an array.');
    result.fellowsIntro = source.fellowsIntro.map(paragraph => text(paragraph, 'fellows introduction paragraph', 12000));
  }
  if (source.fellowsSections !== undefined) {
    if (!Array.isArray(source.fellowsSections) || source.fellowsSections.length > 30) throw new Error('Fellows sections must be an array.');
    result.fellowsSections = source.fellowsSections.map((entry, index) => {
      const section = object(entry, `fellows section ${index}`);
      if (!Array.isArray(section.paragraphs) || section.paragraphs.length > 100) throw new Error('Fellows section paragraphs must be an array.');
      const next: NonNullable<SiteConfig['fellowsSections']>[number] = { title: text(section.title, 'fellows section title', 300), paragraphs: section.paragraphs.map(paragraph => text(paragraph, 'fellows section paragraph', 12000)) };
      if (section.links !== undefined) {
        if (!Array.isArray(section.links) || section.links.length > 100) throw new Error('Fellows section links must be an array.');
        next.links = section.links.map((entry, linkIndex) => { const item = object(entry, `fellows section link ${linkIndex}`); return { label: text(item.label, 'fellows link label', 300), url: https(item.url, 'fellows link URL') }; });
      }
      return next;
    });
  }
  const fellowsImage = (entry: unknown, label: string): NonNullable<SiteConfig['fellowsHero']> => {
    const picture = object(entry, label);
    const next: NonNullable<SiteConfig['fellowsHero']> = { imageUrl: imagePath(picture.imageUrl, `${label} image`), alt: text(picture.alt, `${label} alternative text`, 500) };
    if (picture.caption !== undefined) next.caption = text(picture.caption, `${label} caption`, 800);
    return next;
  };
  if (source.fellowsHero !== undefined) result.fellowsHero = fellowsImage(source.fellowsHero, 'fellows hero');
  if (source.fellowsGallery !== undefined) {
    if (!Array.isArray(source.fellowsGallery) || source.fellowsGallery.length > 12) throw new Error('Fellows gallery must be an array of up to twelve images.');
    result.fellowsGallery = source.fellowsGallery.map((picture, index) => fellowsImage(picture, `fellows gallery ${index}`));
  }
  for (const key of ['aboutIntro', 'partnersIntro'] as const) {
    if (source[key] !== undefined) {
      if (!Array.isArray(source[key]) || source[key].length > 30) throw new Error(`${key} must be an array.`);
      result[key] = source[key].map(paragraph => text(paragraph, `${key} paragraph`, 12000));
    }
  }
  for (const key of ['aboutSections', 'partnersSections'] as const) {
    if (source[key] !== undefined) {
      if (!Array.isArray(source[key]) || source[key].length > 50) throw new Error(`${key} must be an array of up to fifty sections.`);
      result[key] = source[key].map((entry, index) => {
        const section = object(entry, `${key} ${index}`);
        if (!Array.isArray(section.paragraphs) || section.paragraphs.length > 100) throw new Error(`${key} paragraphs must be an array.`);
        const next: ContentSection = { title: text(section.title, 'section title', 300), paragraphs: section.paragraphs.map(paragraph => text(paragraph, 'section paragraph', 12000)) };
        if (section.links !== undefined) {
          if (!Array.isArray(section.links) || section.links.length > 100) throw new Error('Section links must be an array.');
          next.links = section.links.map((entry, linkIndex) => { const item = object(entry, `section link ${linkIndex}`); return { label: text(item.label, 'section link label', 300), url: https(item.url, 'section link URL') }; });
        }
        return next;
      });
    }
  }
  for (const key of ['aboutHero', 'partnersHero'] as const) {
    if (source[key] !== undefined) result[key] = fellowsImage(source[key], key);
  }
  if (source.partnersGallery !== undefined) {
    if (!Array.isArray(source.partnersGallery) || source.partnersGallery.length > 12) throw new Error('Partners gallery must be an array of up to twelve images.');
    result.partnersGallery = source.partnersGallery.map((picture, index) => fellowsImage(picture, `partners gallery ${index}`));
  }
  if (source.aboutGallery !== undefined) {
    if (!Array.isArray(source.aboutGallery) || source.aboutGallery.length > 12) throw new Error('About gallery must be an array of up to twelve images.');
    result.aboutGallery = source.aboutGallery.map((picture, index) => fellowsImage(picture, `about gallery ${index}`));
  }
  if (source.focusAreas !== undefined) {
    if (!Array.isArray(source.focusAreas) || source.focusAreas.length > 30) throw new Error('Focus areas must be an array of up to thirty topics.');
    result.focusAreas = source.focusAreas.map((entry, index) => { const area = object(entry, `focus area ${index}`); return { title: text(area.title, 'focus area title', 300), summary: text(area.summary, 'focus area summary', 4000) }; });
  }
  if (source.awards !== undefined) {
    if (!Array.isArray(source.awards) || source.awards.length > 30) throw new Error('Awards must be an array.');
    result.awards = source.awards.map((entry, index) => {
      const award = object(entry, `award ${index}`);
      if (!Number.isInteger(award.year) || Number(award.year) < 1900 || Number(award.year) > 2200) throw new Error('Invalid award year.');
      return { title: text(award.title, 'award title', 300), year: Number(award.year), summary: text(award.summary, 'award summary', 2000), sourceUrl: https(award.sourceUrl, 'award source') };
    });
  }
  if (source.lessonSubmissionUrl !== undefined) result.lessonSubmissionUrl = https(source.lessonSubmissionUrl, 'lesson submission URL');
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
  const undated = getUndatedOpportunities(opportunities, now);
  const profiles = site.teacherProfiles ?? [];
  // Editorial links lead to the restored local content; explicit source links
  // on individual profile pages continue to point to their original owners.
  function editorialLink(url: string): string {
    if (['https://stemteachers.asu.edu/pd-partners', 'https://stemteachers.asu.edu/our-partners'].includes(url.replace(/\/$/u, ''))) return link('/partners/');
    const person = profiles.find(profile => profile.sourceUrls.includes(url));
    return person ? link(`/our-fellows/${person.slug}/`) : h(url);
  }
  let lessonSubmissionEmbedUrl = '';
  if (site.lessonSubmissionUrl) {
    const formUrl = new URL(site.lessonSubmissionUrl);
    if (formUrl.hostname === 'docs.google.com' && /^\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/u.test(formUrl.pathname)) {
      formUrl.search = '?embedded=true';
      formUrl.hash = '';
      lessonSubmissionEmbedUrl = formUrl.href;
    }
  }
  const nav = [['/', 'Home'], ['/opportunities/', 'Opportunities'], ['/our-fellows/', 'Our Fellows'], ['/lessons/', 'Lesson plans'], ['/partners/', 'Partners'], ['/about/', 'About'], ['/contact/', 'Contact']];
  const dateText = (value: string, zone = 'America/Phoenix') => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: zone }).format(new Date(value));
  const calendarText = (value: string) => dateText(`${value}T12:00:00Z`, 'UTC');
  const dateLabel = (record: Opportunity): string => record.dateKind === 'event' ? 'Event date' : record.dateKind === 'program' ? 'Program period' : record.dateKind === 'ongoing' ? 'Availability' : 'Application deadline';
  function opportunityDate(record: Opportunity): string {
    if (record.displayDate) return record.displayDate;
    if (record.startDate) return `${calendarText(record.startDate)}${record.endDate && record.endDate !== record.startDate ? ` – ${calendarText(record.endDate)}` : ''}`;
    if (!record.deadline) return record.dateKind === 'ongoing' ? 'Ongoing · check the provider for availability' : 'Dates to be announced';
    if (record.datePrecision === 'month') return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: record.timezone }).format(new Date(record.deadline));
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', ...(record.datePrecision === 'day' ? {} : { timeStyle: 'short' as const }), timeZone: record.timezone }).format(new Date(record.deadline));
  }
  function opportunityStatus(record: Opportunity, isArchive = false): string {
    if (record.applicationStatus === 'closed') return 'Applications closed';
    if (isArchive) return record.dateKind === 'event' ? 'Past event' : record.dateKind === 'program' ? 'Previous program' : 'Previous opportunity';
    if (record.applicationStatus === 'open') return 'Applications open';
    if (record.applicationStatus === 'not-announced') return 'Applications not yet announced';
    return record.dateKind === 'event' ? 'Upcoming event' : record.dateKind === 'program' ? 'Program information' : record.dateKind === 'ongoing' ? 'Ongoing resource' : record.deadline ? 'Upcoming deadline' : 'Check availability';
  }
  function add(route: string, title: string, body: string, description = site.description) {
    const file = route === '/404.html' ? '404.html' : route.replace(/^\//u, '') + 'index.html';
    const navigation = nav.map(([href, label]) => `<li><a href="${link(href)}"${(href === '/' ? route === '/' : route.startsWith(href)) ? ' aria-current="page"' : ''}>${h(label)}</a></li>`).join('');
    pages.set(file, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${h(description)}"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src ${route === '/lessons/submit/' && lessonSubmissionEmbedUrl ? 'https://docs.google.com' : "'none'"}"><title>${h(title)} | ${h(site.name)}</title><link rel="stylesheet" href="${link('/styles.css')}"><script src="${link('/search.js')}" defer></script><script src="${link('/experience.js')}" defer></script></head>
<body><a class="skip-link" href="#main">Skip to main content</a><progress class="reading-progress" max="100" value="0" aria-hidden="true" tabindex="-1" data-reading-progress></progress><div class="preview-bar"><div class="container">ASAP website · Independent review edition</div></div>
<header class="site-header" data-site-header><div class="container header-inner"><a class="brand" href="${link('/')}" aria-label="ASAP website home"><span class="brand-mark">ASAP<span class="brand-dot" aria-hidden="true"></span></span><span class="brand-name">Arizona STEM Acceleration Project</span></a><nav aria-label="Main navigation"><ul class="nav-links">${navigation}</ul></nav></div></header>
<main id="main" tabindex="-1">${body}</main>
<footer class="site-footer"><div class="container"><div class="footer-lead"><p class="eyebrow">Keep curiosity moving.</p><h2>Great teaching.<br>Greater possibilities.</h2><a class="button button-gold" href="${h(site.newsletterUrl)}">Stay connected <span aria-hidden="true">↗</span></a></div><div class="footer-inner"><div><a class="footer-brand" href="${link('/')}">ASAP</a><p>Arizona STEM Acceleration Project<br>Supporting the educators who shape Arizona’s future.</p></div><div class="footer-links"><a href="${link('/lessons/')}">Lesson plans</a><a href="${link('/our-fellows/')}">Our Fellows</a><a href="${link('/opportunities/')}">Opportunities</a><a href="${link('/partners/')}">Resource organizations</a><a href="${link('/contact/')}">Contact our team</a></div><div><p class="footer-label">Let’s connect</p><a class="break-anywhere" href="mailto:${h(site.contactEmail)}">${h(site.contactEmail)}</a><p><a href="${link('/about/')}">About ASAP and this website</a></p></div></div><div class="footer-bottom"><span>Arizona STEM Acceleration Project</span><a href="#main">Back to top ↑</a></div></div></footer></body></html>`);
  }
  const sample = (record: { sample: boolean }) => record.sample ? '<span class="sample-label">Example</span>' : '';
  function opportunityCard(record: Opportunity, isArchive = false): string {
    const href = `/opportunities/details/${record.slug}/`;
    return `<article class="resource-card"><div class="card-topline"><span class="tag">${h(record.category)}</span>${sample(record)}</div><h3><a href="${link(href)}">${h(record.title)}</a></h3><p>${h(record.summary)}</p><div class="card-metadata"><p>${h(record.audience)}</p><p>${h(dateLabel(record))}: ${h(opportunityDate(record))}</p><p>${h(opportunityStatus(record, isArchive))}</p></div><a class="card-link" href="${link(href)}">View ${record.sample ? 'example' : 'details'}<span class="visually-hidden">: ${h(record.title)}</span> <span aria-hidden="true">↗</span></a></article>`;
  }
  const lessonGrades = (record: Lesson): string[] => record.gradeLevels?.length ? record.gradeLevels : [record.gradeBand];
  const lessonSubjects = (record: Lesson): string[] => record.subjects?.length ? record.subjects : [record.subject];
  const lessonDateLabel = (record: Lesson): string => record.sourceDateKind === 'cms-created' ? 'Added to ASAP' : record.sourceDateKind === 'published' ? 'Published' : record.sourceDateKind === 'resource-created' ? 'Teaching file created' : 'Recorded lesson date';
  const lessonDateText = (value: string): string => dateText(/^\d{4}-\d{2}-\d{2}$/u.test(value) ? `${value}T12:00:00Z` : value);
  function taxonomyChips(values: string[], label: string, compact = false): string {
    const shown = compact ? values.slice(0, 3) : values;
    return `<ul class="taxonomy-chips${compact ? ' taxonomy-chips-compact' : ''}" aria-label="${h(label)}">${shown.map(value => `<li class="taxonomy-chip">${h(value)}</li>`).join('')}${compact && values.length > shown.length ? `<li class="taxonomy-chip taxonomy-more">+${h(values.length - shown.length)} more<span class="visually-hidden"> ${h(label.toLowerCase())}; view the lesson for all labels</span></li>` : ''}</ul>`;
  }
  function lessonTaxonomies(record: Lesson): string {
    const sourceLabels = record.subjectTaxonomyText || record.tagsTaxonomyText ? `<details class="taxonomy-original"><summary>Labels from the source</summary><dl>${record.subjectTaxonomyText ? `<div><dt>Subject area</dt><dd>${h(record.subjectTaxonomyText)}</dd></div>` : ''}${record.tagsTaxonomyText ? `<div><dt>Tags</dt><dd>${h(record.tagsTaxonomyText)}</dd></div>` : ''}</dl></details>` : '';
    return `<section class="lesson-taxonomies" aria-labelledby="lesson-topics-heading"><h2 id="lesson-topics-heading">Lesson topics.</h2><div class="taxonomy-group"><h3>Subject areas</h3>${taxonomyChips(lessonSubjects(record), 'Subject areas')}</div>${record.tags?.length ? `<div class="taxonomy-group"><h3>Tags</h3>${taxonomyChips(record.tags, 'Tags')}</div>` : ''}${record.navalFocusAreas?.length ? `<div class="taxonomy-group"><h3>Naval STEM focus areas</h3>${taxonomyChips(record.navalFocusAreas, 'Naval STEM focus areas')}</div>` : ''}${sourceLabels}</section>`;
  }
  function lessonCard(record: Lesson): string {
    const href = `/lessons/${record.slug}/`;
    const timing = record.durationMinutes ? `${record.durationMinutes} minutes` : record.durationText ?? 'Timing in teaching materials';
    const subjects = lessonSubjects(record);
    const orderedSubjects = subjects.includes(record.subject) ? [record.subject, ...subjects.filter(subject => subject !== record.subject)] : subjects;
    return `<article class="resource-card" data-search-item data-search-text="${h(`${record.title} ${record.summary} ${subjects.join(' ')} ${lessonGrades(record).join(' ')} ${(record.tags ?? []).join(' ')} ${(record.navalFocusAreas ?? []).join(' ')} ${record.subjectTaxonomyText ?? ''} ${record.tagsTaxonomyText ?? ''} ${record.author ?? ''}`)}" data-subject="${h(record.subject)}" data-grade="${h(record.gradeBand)}" data-grade-values="${h(JSON.stringify(lessonGrades(record)))}" data-subject-values="${h(JSON.stringify(subjects))}" data-tag-values="${h(JSON.stringify(record.tags ?? []))}" data-source-date="${h(record.sourceDate ?? '')}"><div class="card-topline">${taxonomyChips(orderedSubjects, 'Subject areas', true)}${sample(record)}</div><h3><a href="${link(href)}">${h(record.title)}</a></h3><p>${h(record.summary)}</p><p class="card-metadata">Grade level: ${h(record.gradeBand)} · ${h(timing)}${record.author ? `<br>By ${h(record.author)}` : ''}</p>${record.sourceDate ? `<p class="card-metadata lesson-date">${h(lessonDateLabel(record))}: <time datetime="${h(record.sourceDate)}">${h(lessonDateText(record.sourceDate))}</time></p>` : ''}<a class="card-link" href="${link(href)}">View ${record.sample ? 'example' : 'lesson'}<span class="visually-hidden">: ${h(record.title)}</span> <span aria-hidden="true">↗</span></a></article>`;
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
  function awardsSection(): string {
    if (!site.awards?.length) return '';
    return `<section class="section awards-section section-white" aria-labelledby="awards-heading"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Recognition for a shared mission</p><h2 id="awards-heading">Impact that stands out.</h2></div></div><div class="awards-grid">${site.awards.map(award => `<article class="award-card" data-reveal><span class="award-year">${h(award.year)}</span><div><h3>${h(award.title)}</h3><p>${h(award.summary)}</p><a class="text-link" href="${h(award.sourceUrl)}">Read about the recognition <span aria-hidden="true">↗</span></a></div></article>`).join('')}</div></div></section>`;
  }
  function teacherCard(person: NonNullable<SiteConfig['teacherProfiles']>[number]): string {
    const href = `/our-fellows/${person.slug}/`;
    return `<article class="fellow-card" data-reveal><a class="fellow-portrait" href="${link(href)}" tabindex="-1" aria-hidden="true">${person.imageUrl ? `<img src="${link(person.imageUrl)}" alt="" width="640" height="680" loading="lazy">` : `<span class="portrait-initials">${h(person.name.split(/\s+/u).filter(Boolean).map(part => part[0]).slice(0, 2).join(''))}</span>`}</a><div class="fellow-card-copy">${person.location ? `<p class="eyebrow">${h(person.location)}</p>` : ''}<h3><a href="${link(href)}">${h(person.name)}</a></h3>${person.school ? `<p class="fellow-school">${h(person.school)}</p>` : ''}<p>${h(person.summary)}</p><a class="text-link" href="${link(href)}">Meet ${h(person.name)} <span aria-hidden="true">↗</span></a></div></article>`;
  }
  const heroVisual = site.hero ? `<figure class="hero-photo" data-reveal><img src="${link(site.hero.imageUrl)}" alt="${h(site.hero.alt)}" width="1440" height="860" fetchpriority="high"><figcaption>${h(site.hero.credit)}</figcaption><span class="photo-note" aria-hidden="true">Curiosity in action.</span></figure>` : `<div class="hero-scene" aria-hidden="true"><div class="scene-orbit orbit-one"></div><div class="scene-orbit orbit-two"></div><div class="scene-sun"></div><div class="scene-horizon"></div><span class="scene-word word-one">Curiosity.</span><span class="scene-word word-two">Confidence.</span><span class="scene-word word-three">Connection.</span><span class="scene-caption">A brighter future starts here.</span></div>`;
  add('/', 'A stronger STEM future starts with teachers', `<section class="hero section-white"><div class="container"><div class="hero-copy"><p class="eyebrow" data-reveal>Arizona’s educators. Arizona’s possibilities.</p><h1 data-reveal>A stronger STEM future<br>starts with <em>teachers.</em></h1><p class="lead" data-reveal>${h(site.description)}</p><div class="button-row" data-reveal><a class="button button-gold" href="${site.impact ? '#impact' : link('/about/')}">Explore our impact <span aria-hidden="true">↓</span></a><a class="button button-outline" href="${link('/lessons/')}">Find your next lesson <span aria-hidden="true">↗</span></a></div></div>${heroVisual}<div class="hero-bottom"><span>Built around the people who make learning happen.</span><a href="${link('/about/')}">Meet ASAP <span aria-hidden="true">↗</span></a></div></div></section>
${impactSection()}
${awardsSection()}
${storiesSection()}
<section class="section mission-section"><div class="container mission-grid"><div data-reveal><p class="eyebrow">A community. A catalyst.</p><h2>Support a teacher.<br><span class="muted-heading">Inspire a generation.</span></h2></div><div data-reveal><p class="large-copy">${h(site.aboutSummary)}</p><p>Classroom ideas become hands-on experiences. Professional learning builds confidence. And educators connect with a community that helps them keep going.</p><a class="text-link" href="${link('/about/')}">Get to know ASAP <span aria-hidden="true">↗</span></a></div></div></section>
${quotesSection()}
<section class="section section-white" aria-labelledby="classroom-heading"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Made by educators. Shared with you.</p><h2 id="classroom-heading">Bring curiosity<br>to your classroom.</h2><p>Explore STEM lesson plans, activities, and teaching materials.</p></div><a class="text-link" href="${link('/lessons/')}">Explore the lesson library <span aria-hidden="true">↗</span></a></div><div class="resource-grid">${featuredLessons.map(lessonCard).join('')}</div><div class="library-strip" data-reveal><span><strong>${publicLessons.length.toLocaleString('en-US')}</strong> lesson resources in this library</span><a href="${link('/lessons/')}">Find something for your students <span aria-hidden="true">→</span></a></div></div></section>
<section class="section fellowship-feature"><div class="container"><div class="fellowship-panel" data-reveal><div><p class="eyebrow">The ASAP fellowship</p><h2>Grow your practice.<br>Grow your possibilities.</h2><p>Professional learning, classroom projects, and a community of Arizona STEM educators.</p><a class="button button-gold" href="${link('/opportunities/#fellowship')}">Explore the fellowship <span aria-hidden="true">↗</span></a></div><div class="fellowship-art" aria-hidden="true"><span>Learn.</span><span>Connect.</span><span>Create.</span><div class="fellowship-sun"></div></div></div></div></section>
${current.length ? `<section class="section section-white"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Your next opportunity</p><h2>Keep moving forward.</h2><p>Funding, professional learning, and useful connections.</p></div><a class="text-link" href="${link('/opportunities/')}">All opportunities ↗</a></div><div class="resource-grid">${current.slice(0, 3).map(record => opportunityCard(record)).join('')}</div></div></section>` : ''}`);
  function opportunityBody(record: Opportunity, isArchive = false): string {
    const description = record.description?.length ? record.description : [record.summary];
    return `<div class="opportunity-content">${record.sample ? '<p class="notice">Example content. No application is available.</p>' : ''}${description.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}<dl class="opportunity-facts"><div><dt>Who it is for</dt><dd>${h(record.audience)}</dd></div><div><dt>${h(dateLabel(record))}</dt><dd>${h(opportunityDate(record))}${record.deadline && (!record.datePrecision || record.datePrecision === 'minute') ? `<span class="fact-zone">${h(record.timezone)}</span>` : ''}</dd></div>${record.location ? `<div><dt>Location</dt><dd>${h(record.location)}</dd></div>` : ''}${record.applicationStatus ? `<div><dt>Applications</dt><dd>${h(opportunityStatus(record, isArchive))}</dd></div>` : ''}</dl>${record.sample ? `<p class="caption break-anywhere">Example source: ${h(record.sourceUrl)}</p>` : `<div class="button-row"><a class="button button-maroon" href="${h(record.sourceUrl)}">${isArchive ? 'Visit the provider' : 'Read details at the source'} <span aria-hidden="true">↗</span></a>${record.sourcePageUrl && record.sourcePageUrl !== record.sourceUrl ? `<a class="text-link" href="${h(record.sourcePageUrl)}">Original ASAP listing <span aria-hidden="true">↗</span></a>` : ''}</div>`}<p class="caption">${isArchive ? 'This previous listing is kept for reference. Check the provider for future dates and application cycles.' : 'Confirm dates, eligibility, and registration with the provider.'}</p></div>`;
  }
  function opportunityAccordion(record: Opportunity, isArchive: boolean): string {
    const id = record.slug === 'aps-foundation-asap-fellowship-2026-2027' ? 'fellowship' : `opportunity-${record.slug}`;
    return `<details class="opportunity-entry" id="${h(id)}" data-reveal><summary><span class="opportunity-summary"><span class="opportunity-kicker">${h(record.category)}<span aria-hidden="true"> · </span><span class="opportunity-status${isArchive ? ' is-past' : ''}">${h(opportunityStatus(record, isArchive))}</span></span><span class="opportunity-title">${h(record.title)}</span><span class="opportunity-date">${h(dateLabel(record))}: ${h(opportunityDate(record))}</span></span><span class="accordion-icon" aria-hidden="true"></span></summary>${opportunityBody(record, isArchive)}<a class="opportunity-permalink" href="${link(`/opportunities/details/${record.slug}/`)}">Open individual listing <span aria-hidden="true">↗</span></a></details>`;
  }
  function opportunityTimeline(records: Opportunity[], isArchive = false): string {
    const groups = new Map<string, { label: string; records: Opportunity[] }>();
    for (const record of records) {
      const applicationDate = record.dateKind === undefined || record.dateKind === 'deadline';
      const useStart = !applicationDate && Boolean(record.startDate);
      const dated = applicationDate ? record.deadline ?? record.startDate : record.startDate ?? record.deadline;
      const knownMonth = dated && !['season', 'unspecified'].includes(record.datePrecision ?? 'minute');
      const stamp = knownMonth ? new Date(useStart || !record.deadline ? `${record.startDate}T12:00:00Z` : record.deadline) : null;
      const zone = useStart || !record.deadline ? 'UTC' : record.timezone;
      const parts = stamp ? new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', timeZone: zone }).formatToParts(stamp) : [];
      const key = stamp ? `${parts.find(part => part.type === 'year')!.value}-${parts.find(part => part.type === 'month')!.value}` : 'undated';
      const label = stamp ? new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: zone }).format(stamp) : isArchive ? 'Seasonal and earlier listings' : 'Ongoing and dates to be announced';
      if (!groups.has(key)) groups.set(key, { label, records: [] });
      groups.get(key)!.records.push(record);
    }
    return `<div class="opportunity-timeline">${[...groups.entries()].sort(([a], [b]) => a === 'undated' ? 1 : b === 'undated' ? -1 : isArchive ? b.localeCompare(a) : a.localeCompare(b)).map(([, group]) => `<section class="timeline-month"><h3 class="timeline-month-label">${h(group.label)}</h3><div class="timeline-entries">${group.records.map(record => opportunityAccordion(record, isArchive)).join('')}</div></section>`).join('')}</div>`;
  }
  const fellowshipAnchor = opportunities.some(record => record.publicationStatus !== 'draft' && record.slug === 'aps-foundation-asap-fellowship-2026-2027') ? '' : `<aside class="panel fellowship-calendar-note" id="fellowship"><p class="eyebrow">The ASAP fellowship</p><h3>${h(site.fellowship.title)}</h3><p>${h(site.fellowship.summary)}</p><p>Program period: ${h(calendarText(site.fellowship.startsAt))} – ${h(calendarText(site.fellowship.endsAt))}.</p><p>${site.fellowship.applicationStatus === 'closed' ? 'Applications are closed for this cohort.' : 'Check the program source for application availability.'}</p><a class="text-link" href="${h(site.fellowship.sourceUrl)}">Read program information ↗</a></aside>`;
  add('/opportunities/', 'Opportunities', `<section class="container section opportunities-page"><div class="page-heading"><p class="eyebrow">Funding · Professional learning · Community</p><h1>Your next opportunity<br>starts here.</h1><p class="lead">A calendar of opportunities for Arizona educators. Explore upcoming dates, ongoing resources, and previous listings in one place.</p></div><nav class="section-jumps" aria-label="Opportunity calendar sections"><a href="#current">Current &amp; upcoming <span>${current.length}</span></a><a href="#ongoing">Ongoing &amp; undated <span>${undated.length}</span></a><a href="#previous">Previous opportunities <span>${archived.length}</span></a></nav><p class="calendar-hint">Select an opportunity to read its full details. Program dates and application deadlines are labeled separately.</p><section class="calendar-section" id="current" aria-labelledby="current-heading"><div class="calendar-section-heading"><div><p class="eyebrow">Keep moving forward</p><h2 id="current-heading">Current &amp; upcoming.</h2></div><span class="calendar-count">${current.length} ${current.length === 1 ? 'listing' : 'listings'}</span></div>${current.length ? opportunityTimeline(current) : '<div class="empty-state"><h3>New dates are on the way.</h3><p>Explore ongoing resources below or revisit previous opportunities for ideas and provider links.</p></div>'}</section><section class="calendar-section" id="ongoing" aria-labelledby="ongoing-heading"><div class="calendar-section-heading"><div><p class="eyebrow">Explore at your pace</p><h2 id="ongoing-heading">Ongoing &amp; undated.</h2></div><span class="calendar-count">${undated.length} ${undated.length === 1 ? 'listing' : 'listings'}</span></div>${undated.length ? opportunityTimeline(undated) : '<p class="calendar-hint">No ongoing or undated opportunities are currently listed.</p>'}${fellowshipAnchor}</section><section class="calendar-section" id="previous" aria-labelledby="previous-heading"><div class="calendar-section-heading"><div><p class="eyebrow">A record of what came before</p><h2 id="previous-heading">Previous opportunities.</h2><p>Past events, completed application cycles, and seasonal listings kept for reference.</p></div><span class="calendar-count">${archived.length} ${archived.length === 1 ? 'listing' : 'listings'}</span></div>${archived.length ? opportunityTimeline(archived, true) : '<p class="calendar-hint">No previous opportunities are included yet.</p>'}</section><p class="caption">Confirm current eligibility, dates, and application details with the provider.</p></section>`);
  add('/opportunities/archive/', 'Previous opportunities', `<section class="container section opportunities-page"><a class="text-link" href="${link('/opportunities/#previous')}">← View the complete opportunity calendar</a><div class="page-heading"><p class="eyebrow">Previous opportunities</p><h1>Good ideas<br>keep going.</h1><p class="lead">Past listings are now included alongside current opportunities on the main calendar. These records remain available for reference.</p></div>${archived.length ? opportunityTimeline(archived, true) : '<p>No previous opportunities are included yet.</p>'}</section>`);
  for (const record of opportunities.filter(item => item.publicationStatus !== 'draft')) {
    const isArchive = record.publicationStatus === 'archived' || (record.deadline !== null && Date.parse(record.deadline) <= now.getTime());
    add(`/opportunities/details/${record.slug}/`, record.title, `<article class="container section reading-width"><a class="text-link" href="${link(isArchive ? '/opportunities/#previous' : '/opportunities/')}">← Back to the opportunity calendar</a><div class="page-heading"><p class="eyebrow">${h(record.category)} · ${h(opportunityStatus(record, isArchive))}</p><h1>${h(record.title)}</h1><p class="lead">${h(record.summary)}</p></div>${isArchive ? '<p class="notice"><strong>Previous opportunity.</strong> This listing is kept for reference; its recorded dates or application cycle have passed.</p>' : ''}${opportunityBody(record, isArchive)}<p class="caption">Source review date: ${h(record.reviewedAt)}</p></article>`, record.summary);
  }
  const grades = [...new Set(publicLessons.flatMap(lessonGrades))].sort((a, b) => a === b ? 0 : a === 'K' ? -1 : b === 'K' ? 1 : a.localeCompare(b, undefined, { numeric: true }));
  const subjects = [...new Set(publicLessons.flatMap(lessonSubjects))].sort();
  const hasCatalogSnapshot = publicLessons.some(record => record.catalogSnapshotDate);
  const catalogCaption = '<p class="caption">Newest first by recorded lesson date. Where unavailable, the teaching file’s creation date is used. Undated entries appear last.' + (hasCatalogSnapshot ? ' Published catalog records include a December 2024 snapshot and newer reviewed resources; original file sharing settings apply.' : '') + '</p>';
  add('/lessons/', 'Lesson plans', `<section class="container section" data-filter-root data-result-label="lessons" data-page-size="24"><div class="page-heading"><p class="eyebrow">Less searching. More curiosity.</p><h1>Ideas for your classroom.</h1><p class="lead">Explore the published lesson catalog and newer teaching resources. Files open in Google Drive under their original sharing settings.</p>${catalogCaption}</div><aside class="lesson-share-panel"><div><p class="eyebrow">Add your ideas to the collection</p><h2>Great lessons are worth sharing.</h2><p>Help another educator spark curiosity. Share a STEM lesson plan or classroom resource with ASAP.</p></div><a class="button button-maroon" href="${link('/lessons/submit/')}">Submit a lesson plan <span aria-hidden="true">↗</span></a></aside><form class="filter-form" data-filter-form role="search" aria-label="Filter lessons"><fieldset disabled data-filter-fields><legend class="visually-hidden">Filter lessons</legend><div class="filter-grid filter-grid-four"><div class="field"><label for="lesson-search">Search lessons</label><input id="lesson-search" type="search" data-filter-search placeholder="Try energy or engineering"></div><div class="field"><label for="lesson-grade">Grade level</label><select id="lesson-grade" data-filter-key="grade"><option value="">All grades</option>${grades.map(grade => `<option value="${h(grade)}">${h(grade === 'K' ? 'Kindergarten' : grade)}</option>`).join('')}</select></div><div class="field"><label for="lesson-subject">Subject area</label><select id="lesson-subject" data-filter-key="subject"><option value="">All subject areas</option>${subjects.map(subject => `<option value="${h(subject)}">${h(subject)}</option>`).join('')}</select></div><button class="button button-outline" type="reset">Clear filters</button></div></fieldset><p class="caption" data-filter-fallback>All included lessons appear below. Interactive filters are available when JavaScript is enabled.</p></form><p class="results-count" role="status" data-result-count>${publicLessons.length} lessons</p><h2 class="visually-hidden">Lesson resources</h2><div class="resource-grid">${publicLessons.map(lessonCard).join('')}</div><div class="load-more-row" data-load-more-row><button class="button button-outline" type="button" data-filter-more hidden>Load more lesson plans <span aria-hidden="true">↓</span></button></div><div class="empty-state" data-filter-empty${publicLessons.length ? ' hidden' : ''}><h2>No lessons match.</h2><p>Try another subject area, grade level, or search term.</p></div></section>`);
  for (const record of publicLessons) {
    add(`/lessons/${record.slug}/`, record.title, `<article class="container section reading-width"><a class="text-link" href="${link('/lessons/')}">← Back to lesson plans</a><div class="page-heading"><p class="eyebrow">${h(record.subject)}${record.sample ? ' · Example' : ''}</p><h1>${h(record.title)}</h1><p class="lead">${h(record.summary)}</p></div>${record.sample ? '<p class="notice">Example only. This is not a published teaching document.</p>' : ''}<dl class="detail-list">${record.sourceDate ? `<div><dt>${h(lessonDateLabel(record))}</dt><dd><time datetime="${h(record.sourceDate)}">${h(lessonDateText(record.sourceDate))}</time></dd></div>` : ''}<div><dt>Grade level</dt><dd>${h(record.gradeBand)}</dd></div><div><dt>Suggested duration</dt><dd>${record.durationMinutes ? `${h(record.durationMinutes)} minutes` : h(record.durationText ?? 'See the teaching materials; timing was not independently verified.')}</dd></div><div><dt>${record.catalogSnapshotDate ? 'Catalog metadata checked' : 'Source review date'}</dt><dd>${h(record.reviewedAt)}</dd></div>${record.catalogSnapshotDate ? `<div><dt>Published catalog snapshot</dt><dd><time datetime="${h(record.catalogSnapshotDate)}">${h(new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(record.catalogSnapshotDate + 'T12:00:00Z')))}</time></dd></div>` : ''}</dl>${record.author ? `<p><strong>Created by</strong> ${h(record.author)}</p>` : ''}${lessonTaxonomies(record)}<h2>Teaching materials</h2>${record.sample ? `<p class="break-anywhere">Example source: ${h(record.sourceUrl)}</p>` : `<p><a class="button" href="${h(record.sourceUrl)}">${record.sourceUrl.startsWith('https://stemteachers.asu.edu/') ? 'Open original lesson page' : 'Open teaching materials'} ↗</a></p>`}${record.sourcePageUrl ? `<p><a href="${h(record.sourcePageUrl)}">View the original ASAP lesson page ↗</a></p>` : ''}${record.reviewNote ? `<p class="notice">${h(record.reviewNote)}</p>` : ''}<p class="caption">Linked documents are provided by their owners and may require separate permissions or availability. Review materials before classroom use.</p></article>`, record.summary);
  }
  const fellowsPhoto = (picture: NonNullable<SiteConfig['fellowsHero']>, className: string): string => `<figure class="${className}"><img src="${link(picture.imageUrl)}" alt="${h(picture.alt)}" width="1440" height="900" loading="lazy">${picture.caption ? `<figcaption>${h(picture.caption)}</figcaption>` : ''}</figure>`;
  add('/our-fellows/', 'Our Fellows', `<section class="container section fellows-introduction"><div class="page-heading" data-reveal><p class="eyebrow">Arizona STEM Acceleration Project</p><h1>Our Fellows.<br>Arizona’s possibilities.</h1><p class="lead">Meet the educators who turn curiosity into discovery in classrooms across Arizona.</p></div>${site.fellowsIntro?.length ? `<div class="fellows-intro-copy">${site.fellowsIntro.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}</div>` : ''}${site.fellowsHero ? fellowsPhoto(site.fellowsHero, 'fellows-hero') : ''}<a class="text-link" href="#meet-our-fellows">Meet our fellows <span aria-hidden="true">↓</span></a></section>${site.fellowsSections?.map((section, index) => `<section class="section ${index % 2 === 0 ? 'section-white' : ''}"><div class="container fellows-story-section"><div data-reveal><p class="eyebrow">The fellowship in action</p><h2>${h(section.title)}</h2></div><div class="prose-copy">${section.paragraphs.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}${section.links?.length ? `<ul class="spaced-list">${section.links.map(item => `<li><a href="${editorialLink(item.url)}">${h(item.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>` : ''}</div></div></section>`).join('') ?? ''}<section class="section section-white" id="meet-our-fellows" aria-labelledby="fellows-gallery-heading"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">The people behind the possibilities</p><h2 id="fellows-gallery-heading">Meet our fellows.</h2><p>Explore their stories, teaching practices, and classroom projects.</p></div><a class="text-link" href="${link('/opportunities/#fellowship')}">About the fellowship <span aria-hidden="true">↗</span></a></div>${profiles.length ? `<div class="fellows-grid">${profiles.map(teacherCard).join('')}</div>` : `<p>Learn about the ASAP community on <a href="https://stemteachers.asu.edu/our-fellows">the original Our Fellows page</a>.</p>`}</div></section>${site.fellowsGallery?.length ? `<section class="section fellows-action-section"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Learning together</p><h2>Fellows in action.</h2></div></div><div class="fellows-action-grid">${site.fellowsGallery.map(picture => fellowsPhoto(picture, 'fellows-action-photo')).join('')}</div></div></section>` : ''}`);
  for (const person of profiles) {
    add(`/our-fellows/${person.slug}/`, person.name, `<article class="container section fellow-profile"><a class="text-link" href="${link('/our-fellows/#meet-our-fellows')}">← Back to Our Fellows</a><div class="fellow-profile-heading${person.imageUrl ? '' : ' no-portrait'}"><div class="page-heading" data-reveal><p class="eyebrow">Our Fellows${person.location ? ` · ${h(person.location)}` : ''}</p><h1>${h(person.name)}</h1>${person.school ? `<p class="fellow-profile-school">${h(person.school)}</p>` : ''}<p class="lead">${h(person.summary)}</p>${person.subjects?.length ? `<ul class="subject-tags" aria-label="Teaching subjects">${person.subjects.map(subject => `<li>${h(subject)}</li>`).join('')}</ul>` : ''}</div>${person.imageUrl ? `<figure class="fellow-profile-portrait" data-reveal><img src="${link(person.imageUrl)}" alt="${h(person.imageAlt ?? person.name)}" width="760" height="900" fetchpriority="high"></figure>` : ''}</div><div class="fellow-profile-body prose-copy">${person.paragraphs.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}${person.sourceUrls.length ? `<div class="profile-sources"><h2>Explore the original story.</h2><ul class="spaced-list">${person.sourceUrls.map((url, index) => `<li><a href="${h(url)}">${h(index === 0 ? person.sourceLabel ?? 'Read the original ASAP profile' : `Additional source ${index + 1}`)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></div>` : ''}<a class="button button-outline" href="${link('/our-fellows/')}">Explore more fellows <span aria-hidden="true">→</span></a></div></article>`, person.summary);
  }
  add('/lessons/submit/', 'Submit a lesson plan', `<section class="container section reading-width lesson-submit-page"><a class="text-link" href="${link('/lessons/')}">← Back to the lesson library</a><div class="page-heading" data-reveal><p class="eyebrow">Made by educators. Shared with educators.</p><h1>Your next lesson could<br>inspire another classroom.</h1><p class="lead">Share a STEM lesson plan, classroom activity, or teaching resource with the ASAP community.</p></div><div class="submission-panel"><h2>Share your lesson plan.</h2><p>Include the lesson title, intended grades, learning goals, and a link to your teaching materials. Check that the files can be opened by the people you want to share them with.</p>${site.lessonSubmissionUrl ? `<a class="button button-maroon" href="${h(site.lessonSubmissionUrl)}">Open form${lessonSubmissionEmbedUrl ? ' in Google Forms' : ' at its source'} <span aria-hidden="true">↗</span></a><p class="caption">${lessonSubmissionEmbedUrl ? 'Complete the form below, or open it directly in Google Forms. Google may ask you to sign in for file uploads.' : 'Review the form’s instructions before submitting.'}</p>${lessonSubmissionEmbedUrl ? `<iframe class="lesson-submission-frame" src="${h(lessonSubmissionEmbedUrl)}" title="ASAP lesson plan submission form" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : ''}` : `<p>Contact the ASAP team to share your materials and ask about the lesson submission process.</p><a class="button button-maroon" href="mailto:${h(site.contactEmail)}?subject=ASAP%20lesson%20plan%20submission">Email the ASAP team <span aria-hidden="true">↗</span></a>`}</div><p class="caption">Have a question about sharing a resource? <a href="${link('/contact/')}">Contact the ASAP team</a>.</p></section>`);
  const fellowship = site.fellowship;
  const fellowshipStatus = fellowship.applicationStatus === 'closed' ? 'Applications closed for this cohort' : fellowship.applicationStatus === 'open' ? 'Applications listed as open — confirm at the source' : 'Application availability requires confirmation';
  add('/fellowship/', 'ASAP fellowship', `<section class="container section reading-width"><a class="text-link" href="${link('/opportunities/#fellowship')}">← View fellowship details in the opportunity calendar</a><div class="page-heading"><p class="eyebrow">Teach · Connect · Grow</p><h1>${h(fellowship.title)}</h1><p class="lead">${h(fellowship.summary)}</p></div><p class="notice"><strong>${h(fellowshipStatus)}</strong><br>An active fellowship period is separate from an open application period.</p><dl class="detail-list"><div><dt>Cohort</dt><dd>${h(fellowship.cohort)}</dd></div><div><dt>Recorded program period</dt><dd>${h(fellowship.startsAt)} through ${h(fellowship.endsAt)}</dd></div></dl><h2>Find the right next step.</h2><p>Prospective fellows can check the program source for eligibility and future application cycles. Participating fellows can contact the ASAP team for program guidance.</p><div class="button-row"><a class="button" href="${h(fellowship.sourceUrl)}">Read program information ↗</a><a class="button button-outline" href="${link('/contact/')}">Contact ASAP</a></div></section>`);
  function editorialSections(sections: ContentSection[] | undefined, eyebrow: string): string {
    return sections?.map((section, index) => `<section class="section ${index % 2 === 0 ? 'section-white' : ''}"><div class="container editorial-section"><div data-reveal><p class="eyebrow">${h(eyebrow)}</p><h2>${h(section.title)}</h2></div><div class="prose-copy">${section.paragraphs.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}${section.links?.length ? `<ul class="spaced-list">${section.links.map(item => `<li><a href="${editorialLink(item.url)}">${h(item.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>` : ''}</div></div></section>`).join('') ?? '';
  }
  add('/partners/', 'Partners', `<section class="container section"><div class="page-heading" data-reveal><p class="eyebrow">A community of possibility</p><h1>STEM learning<br>grows together.</h1><p class="lead">Connect with the organizations and programs supporting Arizona educators.</p></div>${site.partnersIntro?.length ? `<div class="fellows-intro-copy">${site.partnersIntro.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}</div>` : ''}${site.partnersHero ? fellowsPhoto(site.partnersHero, 'fellows-hero') : ''}</section>${editorialSections(site.partnersSections, 'Professional development partners')}${site.focusAreas?.length ? `<section class="section focus-areas-section"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Explore the possibilities</p><h2>STEM has many<br>starting points.</h2><p>Find inspiration across these STEM learning focus areas.</p></div></div><div class="focus-areas-grid">${site.focusAreas.map((area, index) => `<article class="focus-area-card" data-reveal><span class="focus-area-index" aria-hidden="true">${h(String(index + 1).padStart(2, '0'))}</span><h3>${h(area.title)}</h3><p>${h(area.summary)}</p></article>`).join('')}</div></div></section>` : ''}<section class="section section-white"><div class="container"><div class="section-heading" data-reveal><div><p class="eyebrow">Professional development partners</p><h2>Find your next connection.</h2><p>Explore organizations, professional learning, and STEM programs.</p></div></div><div class="resource-grid partners-grid">${site.partners.map(partner => `<article class="resource-card partner-card" data-reveal>${partner.imageUrl ? `<a class="partner-image" href="${h(partner.url)}" tabindex="-1" aria-hidden="true"><img src="${link(partner.imageUrl)}" alt="" width="640" height="400" loading="lazy"></a>` : ''}<h3><a href="${h(partner.url)}">${h(partner.name)}</a></h3>${partner.description ? `<p>${h(partner.description)}</p>` : ''}${partner.programs?.length ? `<ul class="partner-programs">${partner.programs.map(program => `<li><a href="${h(program.url)}">${h(program.name)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>` : `<a class="card-link" href="${h(partner.url)}">Explore programs<span class="visually-hidden"> at ${h(partner.name)}</span> <span aria-hidden="true">↗</span></a>`}</article>`).join('')}</div></div></section>${site.partnersGallery?.length ? `<section class="section"><div class="container fellows-action-grid">${site.partnersGallery.map(picture => fellowsPhoto(picture, 'fellows-action-photo')).join('')}</div></section>` : ''}<section class="section"><div class="container newsletter-panel"><div><p class="eyebrow">Teachers at the center</p><h2>Meet the educators<br>making it happen.</h2><p>Explore the stories and classroom projects of ASAP fellows.</p></div><a class="button button-maroon" href="${link('/our-fellows/')}">Explore our fellows <span aria-hidden="true">↗</span></a></div></section>`);
  add('/about/', 'About ASAP', `<section class="container section"><div class="page-heading" data-reveal><p class="eyebrow">Arizona STEM Acceleration Project</p><h1>Great teaching has<br>a ripple effect.</h1><p class="lead">${h(site.aboutSummary)}</p></div>${site.aboutIntro?.length ? `<div class="fellows-intro-copy">${site.aboutIntro.map(paragraph => `<p>${h(paragraph)}</p>`).join('')}</div>` : `<div class="fellows-intro-copy"><p>ASAP connects Arizona’s K–12 teachers with STEM resources, professional learning, and opportunities to bring hands-on learning to their students.</p></div>`}${site.aboutHero ? fellowsPhoto(site.aboutHero, 'fellows-hero') : ''}<div class="button-row"><a class="button button-gold" href="${link('/our-fellows/')}">Explore our fellows <span aria-hidden="true">↗</span></a><a class="button button-outline" href="${link('/opportunities/#fellowship')}">Discover the fellowship <span aria-hidden="true">↗</span></a></div></section>${editorialSections(site.aboutSections, 'About ASAP')}${site.aboutGallery?.length ? `<section class="section"><div class="container fellows-action-grid">${site.aboutGallery.map(picture => fellowsPhoto(picture, 'fellows-action-photo')).join('')}</div></section>` : ''}${impactSection()}${awardsSection()}<section class="section section-white"><div class="container newsletter-panel"><div><p class="eyebrow">Put possibility into practice</p><h2>Start with one<br>great classroom idea.</h2><p>Find STEM lesson plans and activities shared by educators.</p></div><a class="button button-maroon" href="${link('/lessons/')}">Explore lesson plans <span aria-hidden="true">↗</span></a></div></section><section class="container section reading-width"><h2>Keep exploring.</h2><ul class="spaced-list">${site.sourceUrls.map(url => `<li><a class="break-anywhere" href="${h(url)}">${h(url)}</a></li>`).join('')}</ul><a class="text-link" href="${link('/contact/')}">Connect with the ASAP team <span aria-hidden="true">↗</span></a></section>`);
  const team: NonNullable<SiteConfig['contact']>['team'] = site.contact?.team ?? [{ name: 'ASAP program team', roles: ['Arizona STEM Acceleration Project'], email: site.contactEmail }];
  const teamCards = team.map(person => `<article class="team-card" data-reveal><div class="team-portrait">${person.imageUrl ? `<img src="${link(person.imageUrl)}" alt="${h(person.name)}" width="560" height="620" loading="lazy">` : `<span class="portrait-initials" aria-hidden="true">${h(person.name.split(/\s+/u).filter(Boolean).map(part => part[0]).slice(0, 2).join(''))}</span>`}</div><div class="team-card-copy"><h3>${h(person.name)}</h3><div class="team-roles">${person.roles.map(role => `<p>${h(role)}</p>`).join('')}</div><a class="contact-link break-anywhere" href="mailto:${h(person.email)}">${h(person.email)}</a>${person.phone ? `<a class="contact-link" href="tel:${h(person.phone.replace(/[^+0-9]/gu, ''))}">${h(person.phone)}</a>` : ''}</div></article>`).join('');
  add('/contact/', 'Contact ASAP', `<section class="container section"><div class="page-heading contact-heading" data-reveal><p class="eyebrow">A conversation can start something.</p><h1>Let’s connect.</h1><p class="lead">${h(site.contact?.intro ?? 'Connect with the ASAP team about teaching resources, the fellowship, and STEM education across Arizona.')}</p>${site.contact?.collaborators.length ? `<p class="collaboration-line">A collaboration between ${site.contact.collaborators.map(partner => `<a href="${h(partner.url)}">${h(partner.name)}</a>`).join(' and ')}.</p>` : ''}</div><div class="section-heading" data-reveal><div><p class="eyebrow">Who we are</p><h2>The people behind ASAP.</h2><p>A team dedicated to supporting educators and accelerating STEM learning across Arizona.</p></div></div><div class="team-grid">${teamCards}</div></section>
<section class="section section-white" aria-labelledby="contact-form-heading"><div class="container contact-grid"><div data-reveal><p class="eyebrow">Have a question?</p><h2 id="contact-form-heading">We’d love<br>to hear from you.</h2><p class="lead">Reach out about ASAP, classroom resources, professional learning, or ways to connect.</p><p>You can also email <a class="break-anywhere" href="mailto:${h(site.contactEmail)}">${h(site.contactEmail)}</a>.</p><p class="caption">This form prepares a draft in your email app. Review and send the message there. This website does not send or store your message.</p></div><form class="contact-form" data-contact-form data-recipient="${h(site.contactEmail)}"><fieldset disabled data-contact-fields><legend class="visually-hidden">Prepare an email to the ASAP team</legend><div class="contact-fields"><div class="field"><label for="contact-first-name">First name</label><input id="contact-first-name" name="firstName" autocomplete="given-name" required maxlength="80"></div><div class="field"><label for="contact-last-name">Last name</label><input id="contact-last-name" name="lastName" autocomplete="family-name" required maxlength="80"></div><div class="field full"><label for="contact-email">Email</label><input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="254"></div><div class="field full"><label for="contact-message">Message</label><textarea id="contact-message" name="message" rows="6" required maxlength="5000"></textarea></div></div><button class="button button-maroon" type="submit">Prepare email <span aria-hidden="true">↗</span></button></fieldset><p class="form-status caption" role="status" data-contact-status>Enable JavaScript to prepare a draft, or use the email link.</p></form></div></section>
<section class="section"><div class="container"><div class="newsletter-panel" data-reveal><div><p class="eyebrow">Stay connected</p><h2>A little inspiration<br>for your inbox.</h2><p>Get ASAP updates, teaching resources, and professional learning opportunities.</p></div><a class="button button-gold" href="${h(site.newsletterUrl)}">Join our mailing list <span aria-hidden="true">↗</span></a></div></div></section>`);
  add('/404.html', 'Page not found', `<section class="container section reading-width"><p class="eyebrow">Page not found</p><h1>Let's get you back on track.</h1><p class="lead">This address is not included in this version of the website.</p><div class="button-row"><a class="button button-gold" href="${link('/')}">Go to the homepage</a><a class="button button-outline" href="${link('/lessons/')}">Browse lesson plans</a></div></section>`);
  return pages;
}
