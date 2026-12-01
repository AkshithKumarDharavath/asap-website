# Verification record — December 1, 2026

Scope: independent public website review release, version 0.2.0. This report is not a public-host availability measurement or accessibility certification.

| Check | Recorded result |
| --- | --- |
| Public content validation | 6 published lesson records; 1 archived grant; no verified current deadlines |
| Native Node tests | 33 passed, 0 failed |
| Actual generated public pages | 16 |
| Internal links/assets | 218 checked |
| HTML structure review | One H1 per page, input/select labels, no inline event handlers |
| Local HTTP smoke test | 12 real routes/assets returned 200; unknown route returned custom 404 |
| Publication/privacy boundary | Drafts and unknown private fields excluded in generated-output tests |
| Content Studio roundtrip | Teacher attribution, source provenance, duration notes, and public review notes preserved |
| Import/build coordination | Shared lock; originals retained; handled import errors rolled back |
| Failed build behavior | Previous release retained on content-validation failure |
| Hosting base paths | Root/project-path build tests and actual project-path HTTP smoke checks passed |
| Actual standby restore | Generated archive extracted and every payload file verified against separately retained SHA-256 manifest |
| Browser layout and assistive technology | Not performed; browser executable unavailable |
| Public deployment and HTTPS | Workflow prepared but not executed on a public host; repository creation/Pages settings unavailable through connected tools |

Actual build time: `2026-12-01T18:32:20.075Z`. Recorded source review date: `2026-12-01`. These represent different events.

External teaching documents, the newsletter signup, and provider pages remain external dependencies. The matching lesson metadata and resource links were retrieved for source review; this release does not mirror the documents or guarantee their availability.
