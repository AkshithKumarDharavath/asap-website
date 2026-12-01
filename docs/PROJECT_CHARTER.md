# ASAP website: project charter

**Status:** Development foundation for stakeholder review. No production deployment or organizational adoption has occurred.

**Initiator and developer:** Akshith Kumar Dharavath, ASU Computer Science senior and ASAP Social Media Aide.

## Purpose

Build a useful, accessible public website that ASAP can continue maintaining after its original developer graduates. The project is a thank-you contribution to the organization and a practical engineering project grounded in its actual content and staff workflows.

The first deliverable is an independent, reviewable backup candidate that runs alongside the existing website. It does not change the live site or automatically become the official service. Long-term use depends on ASAP's adoption, institutional approval, ongoing ownership, and maintenance; no software can guarantee permanent use or zero outages.

## People and decisions

| Responsibility | Proposed owner |
| --- | --- |
| Development, technical documentation, and implementation evidence | Akshith; future contributors documented in repository history |
| Program content, priorities, and approval of public claims | Named ASAP content owner, to be designated |
| Production hosting, domain/DNS, security review, incident response, and service commitments | Authorized ASU technical team or an explicitly approved provider and named institutional owner |
| Content reviews and routine updates after handover | At least two trained ASAP staff members |
| Acceptance and continued adoption | ASAP and the relevant ASU website owners |

ASAP should control production accounts, billing, data, and domain access through institutional ownership. The project must remain maintainable if a student's personal account is unavailable.

## First-release scope

- Public program information, opportunities, events, lesson resources, approved profiles and partner information, and contact routes.
- Clear navigation, responsive layouts, keyboard access, understandable errors, and usable search/filtering.
- Structured content with source URLs, review dates, exact deadline timezones, and explicit publication status.
- Independently hosted copies of approved public assets, where permitted, rather than critical dependencies on the failing site.
- A build and release process, an inventory of included content, and documented backup/recovery procedures.

Exclude fellow application responses, personal phone numbers, consent records, payment information, and internal documents. Do not add visitor accounts or collect submissions until a justified, approved requirement exists.

Nontechnical editing is a required product outcome. A guided CMS with authentication, permissions, review, revisions, and preview is a later integration milestone; a prototype form or locally edited content file does not satisfy that requirement.

## Platform and backup behavior

ASU's April 2026 guidance identifies Acquia hosting with Webspark/Drupal and Unity as its supported route. An external static deployment is an architecture option requiring agreement from the relevant institutional team. Development can proceed without changing the official domain.

Every backup release should record its content-as-of time, source inventory, build/release identifier, and known omissions. Public pages should display the applicable content review date. A backup may preserve availability while its information becomes stale; the project must monitor both problems. Copying pages does not transfer application systems, editor access, or third-party services.

## Milestones and acceptance

| Milestone | Evidence needed to accept it |
| --- | --- |
| 1. Discovery and agreement | ASAP reviews priority user tasks, content inventory, permitted public material, platform route, ownership, and operational responsibilities. |
| 2. Public-site foundation | Core pages build reproducibly; navigation and essential reading work without JavaScript; no draft or private fields appear in public output. |
| 3. Content and editing | Staff can draft, preview, submit, approve, correct, and archive content through the approved CMS; permissions are enforced by the service. Deadline expiry and cache updates are verified. |
| 4. User and technical verification | Representative educators and staff complete core tasks. Accessibility, document links, redirects, permission boundaries, failure states, and recovery have recorded results. |
| 5. Backup readiness and launch decision | A second maintainer restores a release from documented backups, approved hosting serves the required assets independently, and ASAP/ASU accept the launch and support plan. |
| 6. Handover and continued improvement | Two maintainers receive access and training; recurring reviews and support ownership are assigned; real usage and reliability evidence inform improvements. |

Do not set launch dates until staffing, scope, access, and approval dependencies are understood. Agree reliability and recovery targets with the operating team and demonstrate them through monitoring and recovery exercises.

## Lasting credit and portfolio evidence

Preserve original-author credit for Akshith in the README and changelog, with contributions traceable through repository history. A restrained public acknowledgement can be proposed to ASAP; a footer credit requires its approval and the applicable ASU branding rules.

Before a public repository or portfolio release, document code ownership, applicable employment/IP obligations, the chosen license or permitted reuse, and approval to use organizational names and assets. Calling the work a gift does not itself decide ownership or licensing, and it does not imply official endorsement.

The portfolio case study should explain the actual problem, technical decisions, accessibility work, measured results, and limitations. Use approved public screenshots, documents, and aggregate metrics. Distinguish implemented features from planned work and measured impact from aspirations.

## Reference points

- [ASU platform transition guidance](https://tech.asu.edu/briefs/Acquia-Migration-2026)
- [ASU hosting services](https://webservices.asu.edu/services/hosting)
- [ASU Unity Design System](https://brandguide.asu.edu/elements-guidelines/web/building-sites/unity)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

