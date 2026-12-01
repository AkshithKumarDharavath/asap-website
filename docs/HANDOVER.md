# Maintaining the ASAP website after handover

**Status:** Handover requirements and operating template. Complete the open fields and verify the procedures before a production launch. This document does not establish that any service, backup, or alert is already configured.

## Ownership record

| Item | Record before launch |
| --- | --- |
| ASAP website/content owner | Name, institutional contact, and backup |
| Technical owner and incident responder | Team, ticket route, support hours, escalation route, and backup |
| Repository and release access | Institutional repository, two administrators, contributor permissions |
| Hosting and billing | Approved account owner, renewal/payment responsibility, provider support route |
| Domain, DNS, and certificates | Authorized ASU owner and change process |
| CMS and identity provider | Approved service, SSO/MFA configuration, editor/publisher roles |
| Public-content inventory | Source locations, asset permissions, last review dates, known omissions |
| Backups and retention | Locations, frequency, retention, access owners, restore instructions |
| Monitoring and alerts | Checks, alert recipients, escalation conditions, and response expectations |

Use institutional accounts and an approved credential manager. Store secret references here, never secret values. Do not make production continuity depend on Akshith's personal email, payment method, or availability.

## What editors should be able to do

The approved editing system must support a straightforward sequence:

1. Choose the appropriate content type and complete its guided fields.
2. Include the authoritative source, content owner, and review date.
3. Enter application deadlines separately from event start/end times, preserving their actual timezones.
4. Preview the page and check text, links, audience, dates, image permission, and alternative text.
5. Submit for review; an authorized publisher approves the public version.
6. Correct or restore a revision without overwriting unrelated newer content.
7. Archive outdated material while retaining the required record.

Give two staff members practical training and a one-page illustrated guide for the actual CMS. Confirm both can complete these actions. A development demo has no real publishing permissions or persistence and cannot replace this training.

## Keeping a backup useful

A useful backup needs current content and an independent serving path. Before declaring a release ready:

- Record its release ID, build time, content-as-of timestamp, source inventory, and known missing pages or documents.
- Ensure necessary approved assets are included or independently available. List any remaining external dependencies, such as signup forms or document providers.
- Show readers meaningful review dates and distinguish expired opportunities from current ones.
- Monitor content freshness as well as page availability. Assign someone to handle a stale-content alert.
- Verify that the backup still serves its expected pages when the original ASAP origin is unavailable in a controlled exercise.
- Keep editorial data, uploads, code/configuration, and deployable output recoverable through approved backups.

Treat backup routing as an institutional operational decision. Do not switch the official domain or publish an alternative as the official website without the responsible owners' involvement.

## Release and recovery procedure

The technical owner must replace this outline with platform-specific, tested commands and access references:

1. Identify the current production release and the last known healthy release.
2. Build or select the intended release in an isolated environment. Check content validation, core links, accessibility findings, and absence of restricted content.
3. Publish through the approved release mechanism and verify key pages plus expected content from outside the hosting environment.
4. If verification fails, keep or restore the last healthy release and record the failure. A failed build must not remove a functioning site.
5. If stored content or media is damaged, follow the documented restoration process. Consider the effect on newer editorial changes before restoring a whole database.
6. Verify public access, content freshness, documents, search, and editor access after recovery.
7. Record the incident, affected period, restored release/data timestamp, user impact, and prevention work.

Agree recovery time and acceptable data-loss targets with the service owner. Run a restore exercise with a second maintainer before launch and on the team's agreed schedule. Record the measured recovery time and actual content recovered; an untested backup is insufficient evidence of readiness.

## Maintenance rhythm

| Trigger | Action and owner to assign |
| --- | --- |
| Availability, certificate, failed build, or scheduler alert | Technical responder investigates and escalates within the agreed support arrangement. |
| Opportunity deadline or event completion | The monitored publication process updates listings and caches; content owner checks exceptions. |
| Scheduled content review | Content owner verifies sources, fellowship application status, contact routes, and document links. |
| Platform or dependency security release | Technical owner evaluates and applies updates through the supported process. |
| Staff joins or leaves | Administrator reviews access, removes unneeded permissions, and maintains two capable owners. |
| Planned recovery exercise | A second maintainer restores and verifies the site using the documented procedure. |
| Hosting/CMS renewal or service change | Institutional owner checks cost, support, data export, and continuity arrangements. |

Choose and document specific review intervals with ASAP rather than leaving the table as an unassigned checklist.

## Preserving the contribution

Keep Akshith Kumar Dharavath's original-author credit in the README and changelog and retain useful architectural decisions and release history. Credit should coexist with accurate acknowledgement of later maintainers.

An approved public acknowledgement is optional. Avoid publishing contact details, student identifiers, internal records, or claims of official endorsement without authorization. Review licensing and use of ASU/ASAP assets before sharing code or a portfolio case study.

Sustainable ownership, clear documentation, and useful software give this contribution its best chance of lasting. The organization remains free to improve, replace, or retire the service as its needs change.

