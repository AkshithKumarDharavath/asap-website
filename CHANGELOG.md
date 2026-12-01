# Changelog

## Visual and taxonomy alignment — December 1, 2026

- Restored full source subject/standards labels and topic tags for 2,137 lessons, preserving source text and explicitly recorded Naval focus areas.
- Preserved complete taxonomy metadata through the offline editor, with larger source-backed subject-label lists.
- Aligned navigation, typography, image proportions, and logo/portrait presentation with the original ASAP design.

## Chronology and navigation update — December 1, 2026

- Ordered lessons newest first using verified source creation timestamps, preserving date provenance and the complete editable bundle.
- Placed Our Fellows between Opportunities and Lesson plans; removed the homepage profile preview.
- Corrected the browser assertion to check the 11 focus areas on Partners, alongside its 35 original provider/program cards.
- Added free-hosting, ASU domain, and mobile/computer sharing instructions.

## Upcoming review release — Expanded pages and opportunity calendar

- Combined 23 opportunity/resource notices into a month-grouped calendar with native expandable details and no opportunity search. Source review classifies one upcoming February 12, 2027 event, 19 archived notices, and three ongoing resources. Five historical notices retain an unknown year rather than inventing one.
- Moved fellowship information into Opportunities at `#fellowship`, removed its separate menu entry, and retained the legacy fellowship route.
- Added Our Fellows navigation, original Fellows program sections, and 12 individual profile pages: six public highlights plus six selected newsletter profiles. Held an inaccessible June shortcut and future January/February 2027 sources. Jay Morganstern uses initials because an individual portrait was not established.
- Restored the Partners page's 35 linked logo/program entries, all 11 Naval Science & Technology areas, and contextual sections. Entries are not treated as 35 unique organizations.
- Expanded About to cover the original page's substantive topics and photographs; added two source-verified 2024 awards and a fourth genuine reflection from Rose Bockian.
- Added the existing published lesson-submission Google Form at `/lessons/submit/`, alongside an external form link and lesson-library call to action.
- Kept the indexed lesson count at 2,137 and retained external teaching-document permissions.

A targeted 31-test subset passed. Complete image staging, the final full test/build run, and this expanded release's hosted HTTPS/browser checks are pending; the prior successful release below does not establish their outcome.

## Review update — December 1, 2026 — Full catalog and impact-first redesign

- Expanded the public library to 2,137 indexed lessons: 2,131 explicitly Published/On rows from the December 15, 2024 catalog snapshot, plus six newer individually reviewed resources. Excluded draft and archived catalog rows and retained the historical snapshot provenance.
- Preserved author, grade, subject, source, and resource-resolution metadata without copying private CMS fields or changing teaching-document permissions. Teaching resources remain external links rather than mirrored files.
- Recovered 175 direct material links from public lesson pages; 53 remaining fallbacks are explicitly labeled.
- Added multi-value grade/subject filtering, text search, and batches of 24, while retaining complete readable HTML without JavaScript.
- Redesigned the homepage around the program's reported first-two-year impact, three attributed excerpts, original ASAP photographs served locally, and classroom stories.
- Added the four public team profiles and contact routes, plus an explicitly labeled email-draft form with no fake submission confirmation.
- Added progressive motion with reduced-motion and no-JavaScript paths, and expanded verification scripts for the complete catalog, images, contact behavior, filters, and offline editing.

The last successful local build recorded 2,147 HTML pages, 2,159 total files, and 42,941 checked internal links/assets. All 37 native tests passed. The redesign was deployed and passed live HTTPS and browser checks, including 320/390/1440-pixel reflow and a full-catalog offline-editor roundtrip. A freshly exported backup was restored and verified against its separate integrity manifest. See `docs/VERIFICATION.md` for source commits and recorded evidence; these checks do not establish WCAG conformance.

## 0.2.0 — Built review release — December 1, 2026

- Replaced the uncompiled framework foundation with a dependency-free TypeScript/Node static build.
- Integrated an initial reviewed public lesson subset, a historical grant, provider resources, public contact, and the verified newsletter link.
- Added offline Content Studio, validated import with original-file backups, and a shared build/import lock.
- Added real static output, hosting base-path support, deployment instructions, and a GitHub Pages workflow.
- Verified generated page structure, public/private boundaries, links, preview HTTP behavior, and standby integrity.

The initial independent review release was deployed to GitHub Pages. That deployment is separate from the newer redesign/catalog work above. Organizational adoption and manual assistive-technology verification are not claimed.

## 0.1.0 — Development foundation — December 1, 2026

Project initiated by Akshith Kumar Dharavath.

- Added an Astro/TypeScript public-site foundation with static routes and progressive resource filtering.
- Added public-content validation and tests for publication boundaries, deadlines, URLs, and private-field exclusion.
- Added a portable standby export mechanism with an integrity manifest and recovery instructions.
- Documented the project purpose, original authorship, adoption milestones, operational handover, and portfolio evidence.

This release is development work with sample content. It has not been deployed or adopted by ASAP. Consult README.md for the validation performed and remaining verification.
