# Verification record — December 1, 2026

Scope: the current independent review redesign and full lesson catalog. This report distinguishes a successful local build, a previously hosted release, and checks still awaiting a result. It is not an availability measurement, a fresh review of every teaching document, or an accessibility certification.

## Current source and local build

| Check | Recorded result |
| --- | --- |
| Public lesson metadata | 2,137 indexed lessons: 2,131 historical Published/On catalog rows plus six newer individually reviewed resources |
| Catalog publication boundary | Only rows with Moderation state = Published and Published = On included; draft and archived rows excluded |
| Catalog provenance | Source file last modified December 15, 2024; later metadata extraction does not become a new review date for every linked document |
| Opportunities | One historical grant in the archive; no verified upcoming deadline presented as current |
| Native Node suite | 37 of 37 tests passed in the current local build |
| Successful full-catalog build | 2,147 generated HTML pages; 2,159 total public files |
| Internal links/assets | 42,941 checked in that successful build |
| Homepage content | Four first-two-year impact measures, three attributed excerpts with source links, and classroom stories |
| Original media | Original ASAP photographs and public staff images included as local assets; final hosted loading/browser checks pending |
| Contact behavior | Four public team profiles; contact form prepares a local email-app draft, with no delivery backend or fake sent confirmation |
| Progressive interaction | Search and multi-value grade/subject filters show batches of 24; full HTML remains readable without JavaScript; reduced-motion path is implemented |
| Publication/privacy boundary | Draft exclusion and removal of unknown private fields passed generated-output tests |
| Offline editing | Content Studio and the importer preserve complete-catalog attribution/provenance in native tests; current browser roundtrip check remains to be run |
| Import/build coordination | Shared lock, original-file retention, handled import rollback, and previous-release retention passed native tests |
| Hosting base paths | Root and project-path generation plus local HTTP behavior passed native tests |
| Standby recovery | Initial generated-build archive restoration passed; record a fresh full-catalog export/restore result for the accepted release |

These counts describe the successful local full-catalog build reported during integration. They must be updated if a later build changes the output. Do not substitute an old build timestamp for the current release. The actual generated timestamp and source-review metadata are recorded in `dist/release.json` after each build. Changes to recovered external resource links require their own final source/build review even when page and file counts stay the same.

## Impact and catalog numbers mean different things

The homepage displays 247,000+ students, 2,000+ lessons created, nearly 900 Fellow-led projects, and nearly 35,000 professional-development hours, explicitly scoped to the first two years as reported by the source. The website's 2,137 indexed records are a catalog count, not an updated program-impact estimate.

The catalog publication flags establish what was published in that export. External resource access, current sharing permissions, accessibility, and pedagogical quality were not exhaustively rechecked. Teaching documents are linked rather than mirrored; some may need sign-in. Unknown durations and unresolved direct resource links are not invented. See `content-review/drive-lessons/REPORT.md` and `content-review/REDESIGN_SOURCES.md` for source coverage and limitations.

## Hosted and browser verification

The initial review release was deployed at [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/). Initial source commit: `5072782f96d42d0ca0f209ed637d049c0637e4e1`. Initial successful publishing run: [GitHub Actions run 46717437736](https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46717437736).

**The current redesign/full-catalog deployment and browser results remain pending.** The earlier release's success must not be presented as verification of the new snapshot.

The publishing workflow is configured to check live HTTPS and run Playwright against the actual deployment. Current browser assertions cover catalog completeness, pagination, combined filters, no-result/reset behavior, impact/excerpt controls, local photographs, all four team contacts, email-draft fields, keyboard access, 320/390/1440-pixel reflow, no-JavaScript reading, reduced motion, and the offline editor's complete-catalog roundtrip. A configured assertion is not a passed check; record the resulting Actions run and commit after execution.

Manual screen-reader and broader accessibility review remain outstanding even after functional browser checks pass. External lesson files, mailing-list signup, email applications, and provider sites retain their own availability. No zero-outage, official adoption, or automatic failover claim is made.
