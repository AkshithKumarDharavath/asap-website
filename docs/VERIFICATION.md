# Verification record — December 1, 2026

Scope: independent public website review release, version 0.2.0. This report is not a public-host availability measurement or accessibility certification.

| Check | Recorded result |
| --- | --- |
| Public content validation | 6 published lesson records; 1 archived grant; no verified current deadlines |
| Native Node tests | 33 passed locally; initial GitHub content checks and deployment build passed |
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
| Browser layout and assistive technology | Automated Playwright checks are part of the publishing workflow; manual screen-reader/accessibility review remains outstanding |
| Public deployment and HTTPS | Initial deployment succeeded at [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/); post-deploy HTTPS/browser results are recorded by GitHub Actions |

Actual build time: `2026-12-01T18:32:20.075Z`. Recorded source review date: `2026-12-01`. These represent different events.

External teaching documents, the newsletter signup, and provider pages remain external dependencies. The matching lesson metadata and resource links were retrieved for source review; this release does not mirror the documents or guarantee their availability.

Initial deployed source commit: `5072782f96d42d0ca0f209ed637d049c0637e4e1`. Initial successful publishing run: https://github.com/AkshithKumarDharavath/asap-website/actions/runs/46717437736 . Future releases and point-in-time checks are recorded in the repository Actions history.
