# Restore a public website snapshot

The standby export is a portable copy of one completed public build. It can be served without the original CMS. It is not an automatic failover service, a working editing system, or proof that information is still current.

## Create the snapshot

After a successful site build, run `node scripts/export-standby.ts` from the project root using the supported Node version. The script requires the homepage, 404 page, opportunities page, and lesson library. It refuses symlinks and an export directory inside the built site. It does not validate all content, discover missing remote files, or replace the site's build checks.

The script creates two files under `releases/`:

- A `.tar.gz` archive with the built site in `site/`, recovery notes, and an integrity manifest.
- A separate `.manifest.json` with exactly the same manifest bytes as the archive copy.

The manifest records each payload file's path, length, and SHA-256 hash. It excludes its own bytes. Hashes help detect corruption or changes; a hash manifest is not an author signature or an independent statement of authenticity.

Only the supplied build directory is copied. Review that directory before export: the exporter cannot determine whether an accidentally published file contains private information. Never put credentials, draft records, consent forms, or application responses in public output.

Keep the archive and separate manifest in approved storage that remains accessible when the primary website or its hosting account is unavailable. Assign a primary and backup owner. A second copy on the same failed service does not establish independent recovery.

## Rehearse restoration

1. Select an export with an understood content review date. The export/build time and the date information was verified are separate facts.
2. Extract it into a new, empty directory. Compare the archive's `manifest.json` with the separately retained manifest before relying on its hashes.
3. From the project folder, run `npm run verify:standby -- /path/to/extracted-snapshot /path/to/retained.manifest.json` using the separately retained manifest. The helper rejects changed or unexpected files and symlinks. It checks integrity after extraction; it is not a safe extractor for arbitrary, untrusted archives.
4. Serve the **contents of `site/`** from the selected ASU-approved static host over HTTPS. Preserve directory routes, styles, scripts, images, and the host's custom 404 configuration. Do not expose the repository or editing credentials.
5. Check the homepage, opportunities, lesson library, navigation, a detail page, and a representative document. Check time-sensitive deadlines against the original sources. Expect external links and external forms to have independent availability.
6. Have the responsible ASAP/ASU owner coordinate any DNS or domain routing change. An accessible archive alone does not move visitors away from a failing domain or provider.
7. Record the restore date, chosen export, operator, checks, elapsed recovery time, and any information that was stale. Correct the recovery instructions from what the exercise revealed.

Snapshots in this project may contain sample content and a development preview banner. Do not present them as an official backup service without the agreed production review. The archive has no sign-in backend, CMS, submission handler, or live health check. Restore drills and a separately operated destination are required before treating exports as an operational recovery capability.
