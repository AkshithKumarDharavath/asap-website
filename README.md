# ASAP website

A public website and portable backup candidate, initiated by **Akshith Kumar Dharavath**, ASU Computer Science senior and ASAP Social Media Aide.

This project contains a working static website built from public sources and the program's published lesson catalog. It is an independent review version, not an adopted ASU service or automatic failover system. The first review release was deployed at [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/). Source: [https://github.com/AkshithKumarDharavath/asap-website](https://github.com/AkshithKumarDharavath/asap-website). The current redesign and complete-catalog build described below require their own deployment and browser-verification result; the earlier deployment is not evidence that this newer snapshot is live. Institutional adoption and long-term ownership remain separate decisions.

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
- Three attributed source excerpts, classroom stories, and original ASAP photographs included as local website assets.
- All four publicly listed team profiles and contact routes. The contact form prepares a draft in the visitor's email app; it does not claim to send or store a message through a backend.
- Home, opportunity listings/archive/detail, lesson library/detail, fellowship, resource organizations, about, contact/newsletter, and 404 pages.
- Complete HTML reading/navigation without JavaScript, progressive interactions, motion that respects reduced-motion preferences, and a non-scripted reading path.
- Guided offline Content Studio: open `tools/content-studio/index.html` in a browser and load `content-bundle.json`.
- Validated, locked content imports that retain original files and strip fields outside the public content contract.
- A dependency-free TypeScript static generator, staged builds, hosting base paths, local assets, content escaping, and preview CSP.
- Portable standby exports with SHA-256 manifests, verification, and recovery instructions.

There are no verified upcoming opportunity deadlines in this snapshot. The current list says so; an expired grant is retained in the archive. A mismatched newer lesson link is held outside the published library. Source review and catalog coverage are documented under `content-review/`, especially `content-review/drive-lessons/REPORT.md` and `content-review/REDESIGN_SOURCES.md`.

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

`npm test` runs native Node tests; the current full-catalog build passed all 37. `npm run build` validates the datasets, runs those tests, generates the static site, and checks internal links/assets. The source contains no third-party runtime/build package dependency. Keep the Node runtime maintained.

The latest recorded successful local full-catalog build produced **2,147 HTML pages, 2,159 total files, and 42,941 checked internal links/assets**. See `docs/VERIFICATION.md` for the native-suite result and for which published snapshot has actually been verified.

Post-deployment HTTPS and Playwright browser checks are configured on GitHub after publication. They cover catalog counts, batches of 24, combined grade/subject filters, impact/excerpt controls, original images, contact profiles, keyboard navigation, responsive reflow, reduced motion, JavaScript-disabled reading, and the offline editor's full-catalog roundtrip. Playwright is installed only in the verification runner; the site build remains dependency-free. The current redesign passed the [hosted HTTPS and browser run](https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46726390324), including all 2,137 indexed records and the complete offline-editor roundtrip. Manual assistive-technology and accessibility review remain necessary; automated checks do not establish WCAG conformance. Public hosting also needs HTTPS, a reviewed security-header configuration, and an operating owner.

Resource recovery produced 2,084 direct teaching-material links; 53 entries retain the original ASAP lesson-page link and are labeled accordingly. The published export is fully indexed, while complete shared-drive enumeration was limited by the provider listing cap. Newer files without a publication record remain outside the public index; see `content-review/drive-lessons/REPORT.md`.

A static build reflects its generation time. Deadline expiry needs monitored refreshes; a scheduled GitHub workflow is best-effort, not an exact timer. External lesson documents, the mailing list, email, and provider sites have independent availability. The public site does not collect application responses or store fellow records.

## Stewardship and authorship

Preserve original-author credit in this README, AUTHORS.md, and the changelog. Production accounts and recovery access should have an organizational owner and at least two maintainers. Confirm official adoption, ASU platform requirements, public branding, and licensing with the appropriate owners before relying on this as an institutional service.
