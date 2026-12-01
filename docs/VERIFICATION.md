# Verification record — December 1, 2026

Scope: the upcoming expanded-content review release and the evidence from its previously deployed catalog/redesign release. A successful earlier deployment must not be presented as verification of newer pages, content, media, or code. These results are not an uptime measurement, a fresh review of every teaching document, or an accessibility certification.

## Current expanded release — verification in progress

| Area | Current implementation or recorded result |
| --- | --- |
| Lesson library | 2,137 indexed metadata records; publication/provenance boundaries unchanged |
| Opportunities | 23 notices/resources: one upcoming event on February 12, 2027, 19 archived, and three ongoing as of source review |
| Calendar interaction | Combined month-grouped calendar with native expandable details; no opportunity search |
| Historical date uncertainty | Five archived workshops preserve missing-year wording; no year inferred from a weekday or adjacent listing |
| Fellowship navigation | Information at `/opportunities/#fellowship`; separate menu item removed; legacy `/fellowship/` route retained |
| Our Fellows | Navigation entry, original program sections, and 12 individual pages: six public highlights and six selected newsletter profiles |
| Partners | 35 linked logo/program entries and all 11 Naval Science & Technology focus areas; not a claim of 35 distinct organizations |
| About and recognition | Substantive original-page topics and photos represented; two source-verified 2024 awards |
| Reflections | Four genuine attributed excerpts, including Rose Bockian, with source links |
| Lesson submission | `/lessons/submit/` uses the existing published Google Form with an external-link alternative; form access and submission remain with Google |
| Contact | Four public team profiles and email-app draft preparation; no new contact-message delivery backend |
| Image preparation | 58 original public ASAP assets and five selected newsletter portraits imported successfully; all 63 local files decoded, and hosted loading passed in the chronology release |
| Native checks | All 42 native tests passed after source dates and taxonomy integration; full offline normalization preserved 2,137 lessons and 23 opportunities |
| Complete local build | 2,183 HTML pages; 2,251 public files; 45,942 internal links/assets checked |
| Source taxonomy | 52 distinct subject/standards labels and 499 topic tags; all 2,137 records retain sourced dates, with 2,131 CMS-created dates and six teaching-file-created fallbacks |
| Current full-catalog standby restoration | Pending a new accepted build/export/restore |
| Current public deployment and HTTPS | Pending for this expanded source |
| Current browser verification | Pending for this expanded source |

The final build must validate all records, run the complete native suite, generate the site, and inspect internal links/assets. The image import must finish before the final hosted photo/logo checks. Record the actual output counts, source commit, Actions run, and restore result after these operations complete. Do not promote expected renderer/file counts or a configured browser assertion into a passed check.

## Source coverage and qualifications

The library combines 2,131 rows explicitly marked both Moderation state = Published and Published = On in the December 15, 2024 catalog snapshot with six newer individually reviewed resources. Draft and archived catalog rows are excluded. The snapshot date remains historical provenance. Teaching documents are linked rather than mirrored; sharing settings were not changed or exhaustively reverified. Some resources may require sign-in. The prior resource-recovery work produced 2,084 direct material links and 53 labeled original-page fallbacks; the total remains 2,137.

The opportunity timeline distinguishes event dates, application deadlines, ongoing resources, and source date precision. The February 12, 2027 entry is an event, not proof of an open registration or application window. The 2026–27 fellowship's application period is closed even while its cohort continues. Five archived workshops have no verified year; their existing date wording is preserved. See `content-review/opportunity-timeline/REPORT.md`.

The selected newsletter-profile collection supplied six readable profiles. Its June shortcut returned HTTP 403, so no biography was inferred from its filename. Future-dated January/February 2027 sources were held. Five suitable adult portraits were selected; Jay Morganstern uses initials because no confirmed individual portrait was available. Role and school statements retain their source-period context. See `content-review/newsletter-profiles/REPORT.md`.

The Partners page retains 35 original linked cards, including multiple programs or destinations associated with the same organization. This is not a count of 35 separate organizations or evidence that every partnership agreement was renewed. About-page content covers the substantive retrieved topics; no playable video URL is invented from a thumbnail. The source reports under `content-review/partners/`, `content-review/about-page/`, and `content-review/teacher-highlights/` record these boundaries.

The homepage's 247,000+ students, 2,000+ lessons created, nearly 900 Fellow-led projects, and nearly 35,000 professional-development hours remain scoped to ASAP's reported first two years. The website's indexed-record count is separate from those program-impact figures.

## Previously verified deployment — historical evidence

The prior complete-catalog/impact-first release was deployed at [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/), source commit `b9f0dff55c5ddef9f99dec2e23004e18f9d9b260`. Its [publishing and verification run 46726390324](https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46726390324) passed. The independent content/standby workflow passed for that source as well.

| Prior-release check | Recorded historical result |
| --- | --- |
| Native suite | 37 of 37 passed |
| Static build | 2,147 HTML pages; 2,159 public files; 42,941 internal links/assets checked |
| Live HTTP/HTTPS | Eight pages, CSS, JavaScript, release metadata, and custom 404 checked |
| Browser | Passed in Chrome 158.0.8127.36 at `2026-12-01T19:28:11.833Z` |
| Browser scope | Catalog completeness, batches of 24, combined lesson filters, no-result/reset, impact/reflection controls, original photographs, four team contacts, email-draft fields, keyboard access, 320/390/1440-pixel reflow, no-JavaScript reading, reduced motion, and a complete-catalog offline-editor roundtrip |
| Standby restoration | Archive exported at `2026-12-01T19:27:16.306Z`, extracted separately, and all 2,160 payload files matched the retained SHA-256 manifest; archive size 1,989,195 bytes |

Those results apply to the specified earlier commit. They do not verify the new calendar, Fellows pages, expanded partner assets, About additions, lesson-submission embed, or subsequent code changes.

The initial smaller review release was source `5072782f96d42d0ca0f209ed637d049c0637e4e1`, with [publishing run 46717437736](https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46717437736).

## Verification still needed beyond automation

Manual screen-reader and broader accessibility review remain necessary even after functional browser checks pass. Verify the Google Form under the intended viewer access conditions without submitting test personal data unless specifically authorized. External lesson files, Google Forms, mailing-list signup, email applications, and provider sites have independent availability.

Inspect the final `dist/release.json` for its actual build time and source metadata. Export and restore that accepted release, and verify a second maintainer can use the documented process. Point-in-time checks and a verified archive do not establish zero outages, automatic failover, institutional adoption, or a second operating host.

## Chronology release verified before final visual alignment

Source `9853727e304b9ecc6b57ff626f11de0e52613055` passed [publishing, HTTPS, browser interaction, chronology/navigation, and visual capture](https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46735686818). Its screenshots were compared with the original ASAP homepage and lesson library. The final visual/taxonomy alignment is a newer source change and awaits its own hosted run.
