# ASAP lesson-library inventory

Reviewed December 1, 2026. The requested source is the [ASAP lesson collection](https://drive.google.com/drive/folders/0AGpT3MS04WURUk9PVA).

## Publishable catalog

`published-lessons.json` contains **2,131 lesson metadata records**. They are the complete set of rows marked both **Moderation state = Published** and **Published = On** in the program's `ASAP Published Lessons.xlsx`, worksheet `Lesson Plan Export`.

The workbook contained 3,488 lesson rows. The inventory excludes 306 draft rows and 1,051 archived rows, including archived records whose separate publication flag was still On. Unpublished titles, bodies, email addresses, fellowship identifiers, internal moderation notes, revision identifiers, and UUIDs are not included in these outputs.

**The catalog is a December 2024 CMS export**; its source file was last modified December 15, 2024. Reading that metadata in December 2026 does not establish that every linked document was reviewed again or is currently public. The site should present it as the historical published library and retain the newer individually verified lessons already added to the site.

All 2,131 records have source-recorded author names, grade metadata, and a broad subject category. Duration is unknown and remains `null`. Titles are preserved in full; the longest has 131 characters, so the website's title validator needs a limit of at least 131. URL slugs are unique, safe, and at most 80 characters.

Descriptions are concise original descriptions of the available metadata, rather than copies of complete teacher lesson text. The teaching documents remain linked to their owners.

## Resource links

| Resolution | Records |
| --- | ---: |
| Complete Google file identifier preserved; URL canonicalized | 1,752 |
| Truncated identifier unambiguously completed from the selected folder's file metadata | 150 |
| Unique exact-title match in the selected collection | 1 |
| Full resource URL recovered from the primary link on the public ASAP lesson page | 175 |
| Original public ASAP lesson page retained after an unavailable/no-link recovery attempt | 53 |
| Total | 2,131 |

No missing Google file identifier was guessed. All 228 initial ASAP-page fallbacks were subsequently attempted in batches of four. The public pages yielded 175 complete resource URLs; 53 unavailable or no-link pages retain their original ASAP URL. Unavailable pages were skipped without retry. Some web responses are cached; the existence of a retrieved page does not promise future availability. The catalog now has 2078 direct resource links. Classroom resources and external providers retain their own access permissions and availability.

Legacy CMS permalinks using the program's old live host were normalized to the same path on `stemteachers.asu.edu`. `originalExportPermalink` preserves the recorded export value for migration comparison. Google query strings truncated by the export were removed only when a complete identifier and route could be safely reconstructed.

One recovered public link for “Something From Nothing: Big Bang Theory Part One” differs from the truncated identifier in the December 2024 export. Its public resource title matches the lesson; the complete public-page hyperlink is recorded explicitly as a changed resource, rather than presented as a completion of the old identifier.

## Shared-drive coverage

The supplied link is a shared-drive root, with lesson presentations stored directly in it. Direct listing reached the connector's 1,000-item limit, containing 935 presentation files and other lesson/support files. That root listing is **partial**. The connector's folder result does not expose its continuation cursor.

The following additional folders were inspected:

| Folder | ID | Direct items returned |
| --- | --- | ---: |
| 2025 APS Lesson Plans | `1DM6Pf_t6wWP-sc6a8uy7ljtN8IVUfzYa` | 96 |
| Supplementary documents | `1ct31Jr2ZWms3eZ5TJ9MP2igvB2D8MaJI` | 108 |
| approved | `1RgX2MaoyjCjMkZfQwpSZkzw2VqkXEqWN` | 2 |

The APS collection contains 94 direct presentation files and the two subfolders above. Supplementary files include activity sheets, assessments, and supporting documents; they are not all separate lesson plans.

Metadata search was also attempted with the exact parent-folder filter, including nine provider pages and a larger legacy search. It returned a sparse subset that did not cover the folder listing, so it was **not** used as proof of exhaustive Drive enumeration. A below-limit folder result does not independently prove that every provider page was exhausted when no continuation cursor is exposed.

The newer collection's 96 presentation files (94 direct plus two in `approved`) are retained outside the public repository for review. They were not automatically added as published lessons: a Drive file's existence is not an approval or sharing record. The website already has six newer individually verified lesson records; none of their Google resource identifiers duplicates this older 2,131-row catalog. Merging those six gives **2,137 indexed lessons**.

## Files and integration

- `published-lessons.json`: sanitized published metadata, ready for explicit projection into the website's public schema.
- `inventory.json`: source dates, coverage limits, counts, and a reference to the separate lesson file. It contains no raw workbook, private source columns, or unconfirmed newer file titles.
- `recovered-links.json`: the completed 228-record recovery attempt, with full recovered URLs, original ASAP pages, evidence references, and unresolved records. Its recovered links have also been applied to `published-lessons.json`.
- `REPORT.md`: this explanation.

Useful extra metadata in the lesson file includes `gradeLevels`, `subjects`, `resourceFileId`, `catalogSnapshotDate`, and `resourceResolution`. The website can use these for grade/subject filtering, deduplication, and provenance. The existing schema should continue to whitelist only the intended public fields.

Keep the six existing verified lessons and their current slugs. Merge by canonical Google resource identifier, then by original public source page where an identifier is unavailable. Do not collapse different lessons just because they have a similar title.

No Google Drive permissions, source files, or source organization were changed. No complete teaching documents or photos were copied into the website. Access is reported as unverified where the connector did not provide public-sharing evidence; some resource links may require sign-in.
