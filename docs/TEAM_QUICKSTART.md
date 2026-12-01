# ASAP team quick start

Start here when reviewing or receiving the website. The release status and deployment record must tell you whether the copy is a development preview, a published backup, or the official site. Do not treat sample listings as open opportunities.

## What to keep

| Resource | What it is for |
| --- | --- |
| Source project and README | Rebuild and maintain the website |
| `dist/` from the accepted release | The ready-made public pages and local assets to host |
| Standby archive and separate manifest | Restore and verify one accepted snapshot |
| `docs/DEPLOYMENT.md` | Hosting setup and the actual hosting/account record |
| `docs/RECOVERY.md` | Recovery instructions and integrity checks |
| `docs/HANDOVER.md` | Ownership, access, support, and maintenance responsibilities |
| `AUTHORS.md` and `CHANGELOG.md` | Original authorship, later contributors, and release history |

Keep these resources in an organizational location accessible to two maintainers. The public website does not contain the team's credentials or private fellow records.

## Routine content update

The supplied **Content Studio** at `tools/content-studio/index.html` is an **offline editorial tool**. It helps staff prepare a public content file; it is not an online CMS account, sign-in system, or automatic publication service.

1. Open `tools/content-studio/index.html` and load the latest public content bundle. Its format includes `formatVersion: 1`, `opportunities`, and `lessons`. Use the bundle named in the release instructions rather than an old personal copy.
2. Add or correct the title, summary, source link, audience, and dates. Keep event dates separate from application or registration deadlines. Use the timezone stated by the provider.
3. Preview the content and download the updated public content file. Send it to the designated publisher for review.
4. The publisher checks the source and runs `npm run content:import -- /path/to/reviewed-content.json`, then runs `npm run validate:content`, `npm test`, and `npm run build`. After accepting the result, run `npm run export:standby` and retain the archive and manifest.
5. The publisher deploys the checked release and verifies the hosted page. A successful local save does not mean a public update has occurred.

The designated publisher is still required. The offline tool does not implement authenticated publishing, editor permissions, an approval service, or shared editing. Record who reviews files and who can publish them.

For fellowship information, confirm application dates separately from the dates of the active cohort. For expired listings, keep the required archive record and stop showing them as current. Review old event records separately rather than importing old event nodes into the new site.

## Quick review after an update

- Open the hosted homepage, opportunities, lessons, and one changed detail page.
- Read deadlines and application status; check the authoritative source.
- Open the site on a phone and use the keyboard to follow the changed links.
- Confirm the visible content-review and build dates make sense.
- Check the deployment job and save the accepted release ID.

The current site snapshot cannot refresh itself without a working build/deployment process. Check scheduled runs and investigate stale content. External documents, applications, and newsletter services can fail separately.

## If something breaks

Give the technical owner the URL, time and timezone, action attempted, screenshot if available, and whether the issue affects visitors or editing. Do not share passwords or private application data in the report.

For an incorrect edit, restore the last accepted source revision and republish. For a hosting outage, the technical owner follows `RECOVERY.md` using the separate standby archive. Coordinate any official domain switch with the authorized ASU owner.

Before handoff is accepted, have a second maintainer complete one content update and one restoration exercise. Record what happened and improve the instructions from the result.
