# Lesson chronology sources

Reviewed December 1, 2026. `lesson-dates.json` contains 2,137 records in its `lessons` array, keyed by each record’s `slug` and, where available, original `sourcePageUrl`.

All 2,131 eligible legacy catalog rows have timezone-aware `Authored on` and `Changed` timestamps. `Authored on` is retained exactly as `authoredOn`, classified as `dateKind: created` and scoped to the CMS content record. `Changed` is retained separately as `sourceUpdatedOn`. The export has a publication flag and moderation state, but no distinct first-publication timestamp. Dates must therefore be labeled as creation/addition dates rather than publication dates.

The six newer public lessons have exact creation/upload timestamps in their linked Drive file metadata. These are explicitly scoped as resource-file dates and marked `cmsAuthoredDateVerified: false`; copied or uploaded presentations may be newer than their content. A subsequently verified CMS timestamp should supersede this fallback. No document content, account details, or private workbook columns are included.

The `date` field preserves the calendar day in the source timestamp’s timezone. `normalizedTimestamp` preserves the same instant in standard ISO form; use it for comparisons so source offsets and within-day ordering are handled correctly. `authoredOn` preserves the original source string, including offsets. Review dates and catalog snapshot dates are never substituted for lesson dates.

The catalog provenance is the selected `ASAP Published Lessons.xlsx`, worksheet `Lesson Plan Export`, with per-row references and the December 2024 source snapshot recorded. The raw workbook remains outside the repository. The six resource-file references are canonical Google Drive URLs without account query parameters. No source files or permissions were changed.

Legacy created dates span **2023-03-01 through 2024-06-30**. Overall source-created coverage spans **2023-03-01 through 2026-10-15**; every indexed lesson has a source-created timestamp, while none has a verified first-publication date in this inventory.
