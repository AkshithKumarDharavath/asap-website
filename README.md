# ASAP website

A public website and portable backup candidate, initiated by **Akshith Kumar Dharavath**, ASU Computer Science senior and ASAP Social Media Aide.

This project contains a working static website built from public sources and the program's published lesson catalog. It is an independent review version, not an adopted ASU service or automatic failover system. Review site: [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/). Source: [https://github.com/AkshithKumarDharavath/asap-website](https://github.com/AkshithKumarDharavath/asap-website). A prior catalog/redesign release passed hosted checks; the expanded content described below requires its own final build, image import, deployment, and browser result. Institutional adoption and long-term ownership remain separate decisions.

## Start here

Use Node.js 24.22.3 or a compatible maintained Node 24 release. No third-party packages or package download is required.

```sh
npm run dev
```

Open the printed local preview address. The command validates content, runs tests, builds the site, and starts a local server. Rebuild after changing source content; this preview does not watch files automatically.

```sh
npm run build
npm run preview
```

## What works

- A library of **2,137 lesson metadata records** with teacher attribution and source links: **2,131 rows explicitly marked both Published and On** in the December 15, 2024 catalog snapshot, plus six newer individually reviewed resources. Draft and archived catalog rows are excluded. The snapshot date remains provenance rather than being presented as a new review of every teaching document.
- Grade and subject filtering across multi-value metadata, text search, and progressively displayed batches of 24 results. Without JavaScript, the complete public library remains present and readable.
- An impact-first homepage with the source's first-two-year reporting period: 247,000+ students, 2,000+ lessons created, nearly 900 Fellow-led projects, and nearly 35,000 professional-development hours. These historical program figures are separate from this website's indexed-record count.
- Four genuine attributed source excerpts, including Rose Bockian's reflection, classroom stories, and original ASAP imagery. Expanded photo/logo staging and final hosted image checks are part of this release's pending verification.
- A combined Opportunities calendar containing 23 records, grouped by month in native expandable sections. It presents one upcoming February 12, 2027 event, 19 archived records, and three ongoing resources as of the source review. There is no opportunity search; lesson search is unchanged. A future event listing does not claim that registration or an application window is open.
- An **Our Fellows** navigation item with 12 individual profile pages: six original public teacher highlights and six profiles from the selected newsletter-profile collection. The program-support and historical conference sections from the original Fellows page are represented with their source context.
- A Partners page with 35 source-listed linked logo/program entries, all 11 Naval Science & Technology focus areas, and original contextual sections. The 35 entries are not a claim of 35 distinct organizations or independently renewed partnership agreements.
- An expanded About page covering the substantive original-page topics, with source photographs and two independently verified 2024 awards.
- A lesson-submission call to action and `/lessons/submit/` page embedding the existing published Google Form, with a direct external link as an alternative. The original form's access settings and external availability still apply.
- All four publicly listed team profiles and contact routes. The contact form prepares a draft in the visitor's email app; it does not claim to send or store a message through a backend.
- Home, the combined opportunity calendar and detail pages, lesson library/detail/submission, Our Fellows and individual profiles, partners, about, contact/newsletter, and 404 pages. Fellowship information now sits at `/opportunities/#fellowship` instead of a separate menu item; the legacy `/fellowship/` route remains available.
- Complete HTML reading/navigation without JavaScript, progressive interactions, motion that respects reduced-motion preferences, and a non-scripted reading path.
- Guided offline Content Studio: open `tools/content-studio/index.html` in a browser and load `content-bundle.json`.
- Validated, locked content imports that retain original files and strip fields outside the public content contract.
- A dependency-free TypeScript static generator, staged builds, hosting base paths, local assets, content escaping, and preview CSP.
- Portable standby exports with SHA-256 manifests, verification, and recovery instructions.

Opportunity date handling distinguishes events, application deadlines, ongoing resources, and historical notices. Five archived workshops have no verified year; their original date wording is preserved rather than guessing a year. The 2026–27 fellowship application window is closed even while its cohort continues. A mismatched newer lesson link remains outside the published library. Source review and catalog coverage are documented under `content-review/`, including the opportunity-timeline, teacher-highlights, newsletter-profiles, partners, and about-page reports.

The selected newsletter-profile folder contributes six readable profiles. Its June shortcut returned HTTP 403, and two future-dated January/February 2027 sources were held rather than published. No biography was inferred for the inaccessible item. Five confirmed individual portraits were selected for image import; Jay Morganstern uses initials because no suitable individual portrait was established. Profile schools and roles retain their source-period context.

Catalog inclusion means the source row was explicitly published in that historical export. It does not establish that every external document is currently public, accessible, or pedagogically reviewed. The site links to teaching resources without mirroring the lesson files or changing their sharing permissions; some resources may require sign-in. Unknown durations remain unknown, and unresolved direct links retain a source-page fallback rather than an invented document URL.

## Update public content

1. Open Content Studio locally and load the included `content-bundle.json` or the latest team working copy.
2. Edit public opportunity or lesson records, check their sources and dates, and download a new bundle.
3. A maintainer imports it and reviews the resulting changes:

```sh
npm run content:import -- /path/to/content-bundle.json
npm run build
```

4. Preview the built pages, then publish through the selected host's release process.

The editor is an offline authoring tool. It has no server authentication, role enforcement, or direct live publishing. Marking a record “published” changes its content state inside the downloaded file; a maintainer must import, build, and deploy it. Site-wide contact/program/provider configuration remains in `src/data/site.json`.

## Build for hosting

```sh
npm run build
```

Publish only the contents of `dist/`. For a GitHub project repository:

```sh
SITE_BASE_PATH=/asap-website/ npm run build
```

The deployment workflow gets the actual base path from GitHub Pages metadata. See `docs/DEPLOYMENT.md`. The active workflow is `.github/workflows/pages.yml`; push reviewed source to the configured repository to build and publish a release. Consult that release's Actions result before claiming the latest redesign or catalog is deployed. Hosting of the official ASAP domain remains an institutional decision.

## Create and verify a standby release

```sh
npm run export:standby
npm run verify:standby -- /path/to/extracted-snapshot /path/to/retained.manifest.json
```

Exports live in `releases/` and require `tar`, available on typical macOS/Linux systems. Keep the archive and its separate manifest in independently accessible storage. `docs/RECOVERY.md` explains extraction and verification. Only generated public files are exported; the archive contains no editing backend or automatic DNS failover.

## Project map

| Location | Purpose |
| --- | --- |
| `src/lib/render.ts` | Escaped HTML templates and public site configuration |
| `src/lib/content.ts` | Public content validation and publication/deadline rules |
| `src/data/` | Reviewed public metadata and site configuration |
| `public/` | Local CSS, progressive filtering, and preview robots policy |
| `tools/content-studio/` | Offline staff authoring tool; never copied to the public build |
| `scripts/` | Build, preview server, import, inspection, export, and verification |
| `tests/` | Content, build, import/editor, HTTP preview, and snapshot checks |
| `content-review/` | Source register, held records, and migration findings |
| `deployment/` | Hosting workflow example |
| `docs/` | Deployment, editing, operations, recovery, and project decisions |

## Verification and limits

`npm test` runs native Node tests. `npm run build` validates the datasets, runs those tests, generates the static site, and checks internal links/assets. The source contains no third-party runtime/build package dependency. Keep the Node runtime maintained.

The expanded-content release has passed a targeted 31-test subset. Its final full-suite/build result, complete image import, public HTTPS checks, and browser checks are **pending**. See `docs/VERIFICATION.md`; earlier release counts and passes are historical evidence, not verification of this newer source.

Post-deployment HTTPS and Playwright browser checks run on GitHub after publication. They must verify the expanded pages and original media as well as catalog counts, batches of 24, combined lesson filters, reflection controls, contact profiles, keyboard navigation, responsive reflow, reduced motion, JavaScript-disabled reading, and the offline editor's full-catalog roundtrip. Playwright is installed only in the verification runner; the site build remains dependency-free. The [prior hosted HTTPS/browser run](https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46726390324) passed for source `b9f0dff55c5ddef9f99dec2e23004e18f9d9b260`; it predates these expanded features. Manual assistive-technology and accessibility review remain necessary; automated checks do not establish WCAG conformance. Public hosting also needs HTTPS, a reviewed security-header configuration, and an operating owner.

Resource recovery produced 2,084 direct teaching-material links; 53 entries retain the original ASAP lesson-page link and are labeled accordingly. The published export is fully indexed, while complete shared-drive enumeration was limited by the provider listing cap. Newer files without a publication record remain outside the public index; see `content-review/drive-lessons/REPORT.md`.

A static build reflects its generation time. Deadline expiry needs monitored refreshes; a scheduled GitHub workflow is best-effort, not an exact timer. External lesson documents, the mailing list, email, and provider sites have independent availability. The public site does not collect application responses or store fellow records.

## Stewardship and authorship

Preserve original-author credit in this README, AUTHORS.md, and the changelog. Production accounts and recovery access should have an organizational owner and at least two maintainers. Confirm official adoption, ASU platform requirements, public branding, and licensing with the appropriate owners before relying on this as an institutional service.

The lesson library now orders all 2,137 source-dated records newest first. Dates come from 2,131 CMS record-creation timestamps and six explicitly labeled teaching-file creation fallbacks; these are separate from review and generation dates. Our Fellows appears between Opportunities and Lesson plans in the main menu, with profiles on its dedicated page. See `docs/FREE_HOSTING_AND_SHARING.md` for the current free link, optional shorter hosting setup, ASU address requirements, and computer/mobile sharing.

The original source labels are restored for all 2,137 lessons: 52 distinct subject/standards labels and 499 topic tags, with Naval focus areas included only where explicitly supplied. Raw catalog label strings remain available for comparison; flat parsed labels do not recreate backend term IDs or parent relationships. Image proportions, clearer navigation tabs, and typography are aligned to the original ASAP site while preserving responsive behavior and reduced-motion support.
