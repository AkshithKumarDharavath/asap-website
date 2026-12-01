# ASAP website

A public website and portable backup candidate, initiated by **Akshith Kumar Dharavath**, ASU Computer Science senior and ASAP Social Media Aide.

This release contains a working static website built from reviewed public sources. It is an independent review version, not an adopted ASU service or automatic failover system. The first public review version is hosted at [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/). Source: [https://github.com/AkshithKumarDharavath/asap-website](https://github.com/AkshithKumarDharavath/asap-website). Institutional adoption and long-term ownership remain separate decisions.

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

- Six real lesson records with teacher attribution, source links, recorded review dates, and unknown durations kept unknown.
- Home, opportunity listings/archive/detail, lesson library/detail, fellowship, resource organizations, about, contact/newsletter, and 404 pages.
- Complete HTML reading/navigation without JavaScript; progressive search and grade/subject filters when JavaScript is available.
- Guided offline Content Studio: open `tools/content-studio/index.html` in a browser and load `content-bundle.json`.
- Validated, locked content imports that retain original files and strip fields outside the public content contract.
- A dependency-free TypeScript static generator, staged builds, hosting base paths, local assets, content escaping, and preview CSP.
- Portable standby exports with SHA-256 manifests, verification, and recovery instructions.

There are no verified upcoming opportunity deadlines in this snapshot. The current list says so; an expired grant is retained in the archive. A mismatched lesson link is held outside the published library. Source review is documented under `content-review/`.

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

The deployment workflow gets the actual base path from GitHub Pages metadata. See `docs/DEPLOYMENT.md`. The deployment workflow is ready in `.github/workflows/pages.yml`; it can run after the source is pushed to a repository and its Pages publishing source is configured. The public review version is deployed to GitHub Pages. Hosting of the official ASAP domain remains an institutional decision.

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

Post-deployment HTTPS and Playwright browser checks run on GitHub after publication, including filters, keyboard navigation, responsive reflow, and JavaScript-disabled reading. Playwright is installed only in the verification runner and uses its preinstalled stable Chrome; the site build remains dependency-free. Consult the latest Actions run for its result. Manual assistive-technology and accessibility review remain necessary; automated checks do not establish WCAG conformance. A public host still needs real deployment verification, HTTPS, appropriate security headers, and an operating owner.

A static build reflects its generation time. Deadline expiry needs monitored refreshes; a scheduled GitHub workflow is best-effort, not an exact timer. External lesson documents, the mailing list, email, and provider sites have independent availability. The public site does not collect application responses or store fellow records.

## Stewardship and authorship

Preserve original-author credit in this README, AUTHORS.md, and the changelog. Production accounts and recovery access should have an organizational owner and at least two maintainers. Confirm official adoption, ASU platform requirements, public branding, and licensing with the appropriate owners before relying on this as an institutional service.
