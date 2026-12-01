# Update public resources with Content Studio

Content Studio is an offline editorial tool at `tools/content-studio/index.html`. Open that file in a current desktop browser. It is deliberately outside the public site and must not be copied into `dist/`.

The tool has no server, staff accounts, network requests, or automatic publishing. Its data stays in browser memory until downloaded. Closing or refreshing the page loses undownloaded work. It is suitable for preparing a complete public-content update for a maintainer; it is not an authenticated shared CMS.

## For an ASAP editor

1. Obtain the current `content-bundle.json` from the maintainer. Begin with this complete bundle so existing records are preserved.
2. Open `tools/content-studio/index.html` and select the bundle file.
3. Choose Opportunities or Lesson plans. Select a record or use the add button.
4. Enter the authoritative source URL, a short description, audience or grade band, and the date the source was checked. Keep existing page slugs stable so links continue working.
5. For an opportunity, preserve the exact closing timestamp, UTC offset, and named timezone from the source. Phoenix uses `America/Phoenix` and UTC−07:00. For another region, ask the maintainer to check the source timezone and daylight saving time. Unknown lesson duration should remain blank.
6. Choose Draft, Published, or Archived. “Published” marks content eligible for a later build; it does not publish a website or provide approval permissions. The production build excludes drafts and places expired published opportunities in the archive.
7. Use Preview to inspect the current form, then save the record in the bundle. Download the complete reviewed bundle when finished.
8. Give that downloaded file to the maintainer. No live website has changed yet.

Use public information only. Do not load private contact records, application responses, consent forms, internal notes, or credentials. Records contain only the fields required by the website's public content contract.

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
