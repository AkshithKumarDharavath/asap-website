# Update public resources with Content Studio

Content Studio is an offline editorial tool at `tools/content-studio/index.html`. Open that file in a current desktop browser. It is deliberately outside the public site and must not be copied into `dist/`.

The tool has no server, staff accounts, network requests, or automatic publishing. Its data stays in browser memory until downloaded. Closing or refreshing the page loses undownloaded work. It is suitable for preparing a complete public-content update for a maintainer; it is not an authenticated shared CMS.

## For an ASAP editor

1. Obtain the current `content-bundle.json` from the maintainer. Begin with this complete bundle so existing records are preserved.
2. Open `tools/content-studio/index.html` and select the bundle file.
3. Choose Opportunities or Lesson plans. Search the complete loaded list by title, teacher/author, or page slug, then select a record or use the add button. The first 100 matching records appear in their original source order; use **Show 100 more records** to continue. Search always covers the full list, including records not yet displayed. The bundle status shows the full loaded totals.
4. Enter the authoritative source URL, a short description, audience or grade band, and the date the source was checked. Keep existing page slugs stable so links continue working.
5. For an opportunity, identify what the source date describes: a deadline, event, program period, or ongoing listing. Preserve an exact timestamp and UTC offset only when supported by the source. If the source gives only a month, season, or unannounced date, leave the timestamp blank, select that precision, and retain the original date wording. An ongoing listing can also have no timestamp. Do not invent a closing date or time. The named timezone is still required. Phoenix uses `America/Phoenix` and UTC−07:00; for another region, ask the maintainer to confirm the timezone and daylight saving time. Optional start/end dates describe the program or event and are not automatically application deadlines. Unknown lesson duration should remain blank. Lesson titles support up to 240 characters; opportunity titles support up to 120.
6. Choose Draft, Published, or Archived. “Published” marks content eligible for a later build; it does not publish a website or provide approval permissions. The production build excludes drafts and places expired published opportunities in the archive.
7. Use Preview to inspect the current form, then save the record in the bundle. Download the complete reviewed bundle when finished.
8. Give that downloaded file to the maintainer. No live website has changed yet.

Use public information only. Do not load private contact records, application responses, consent forms, internal notes, or credentials. Records contain only the fields required by the website's public content contract.

Bundles up to 10 MB are supported in both the browser tool and the maintainer importer, allowing the full lesson catalog to be edited together. Optional teacher attribution, source-page links, duration descriptions, and public review notes are preserved. Grade and subject arrays appear as one complete label per line; a comma within a label does not divide it. The catalog snapshot date is retained as read-only provenance when editing an imported record. It is not changed to today's date or treated as a new source review.

Opportunity metadata includes a Fellowship category, source-page link, location, application status, source date wording and precision, optional program/event date range, and a full public description. Separate description paragraphs with a blank line. Up to 16 paragraphs of 2,000 characters each are supported; repeated paragraphs are retained. Existing paragraph boundaries remain intact when an unchanged record is saved. An active program does not establish that applications are open: use the separate application status only when supported by the source.

## For the website maintainer

From the project folder, run:

```sh
npm run content:import -- /absolute/path/to/content-bundle.json
npm run build
```

The importer validates both datasets before changing either file and writes only whitelisted public fields. It rejects unknown bundle-level fields, invalid URLs, duplicate slugs, invalid dates, and mismatched deadline timezones. Existing `src/data/opportunities.json` and `src/data/lessons.json` are backed up byte-for-byte under `content-backups/` before replacement. Concurrent imports are blocked by a lock.

Review the resulting source changes and built pages, then deploy through the selected hosting workflow. Retain the release and a portable standby export. Re-export the new current bundle for the next editorial session.

The import replaces both complete lists. An empty list intentionally removes those entries from the next build; confirm that outcome during review. Backups are not copied into the public output.

Handled replacement errors trigger restoration of both original files. A process crash or power loss during the two-file replacement is not a database transaction: compare both files with their retained originals before building again. If a stale `.content-import.lock` remains, first confirm no import is running, recover the source files if necessary, then remove the stale lock.

## Future shared editing

If staff need to edit and publish directly online, integrate an approved CMS with institutional sign-in, server-enforced editor/publisher permissions, revisions, audit history, and preview. Keep that service separate from the public static website so a CMS outage does not require removing the last successful public release.

Recorded lesson dates and their source type are preserved read-only. The public library orders these dates newest first. CMS creation dates and teaching-file creation dates describe different source events; neither is an import, review, or generation date. A maintainer must verify the source before replacing these fields.

Subject labels support up to 64 entries, with topic tags and Naval focus labels kept separately. Keep source labels intact. The original catalog’s comma-delimited subject/tag strings are preserved read-only for comparison; a parsed label list is not a reconstruction of original CMS term IDs or parent relationships. Do not assign Naval focus areas unless the source explicitly lists them.
