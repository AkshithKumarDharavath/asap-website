# Published lesson taxonomy labels

`taxonomy-labels.json` contains all 2,131 published legacy lesson rows plus six individually verified newer public lesson pages (2,137 total), matched by `slug` and, where recorded, original `sourcePageUrl`. Only legacy rows marked exactly Published and On were used. The selected legacy source is `ASAP Published Lessons.xlsx`, worksheet `Lesson Plan Export`, in the December 2024 snapshot. The original workbook remains outside the project.

The source fields are `Subject Area` and `Tags`. Each original cell string is retained without whitespace normalization in `subjectTaxonomyText` or `tagsTaxonomyText`. A blank Tags cell remains JSON null and its parsed array is empty. Parsed `subjects` and `tags` split only on the literal comma, trim segment edges, and discard empty segments; internal spacing and capitalization remain unchanged. No field from private attributes, identities, or unpublished rows was included.

All 2,131 lessons have subject data. Tags are present for 2,111 and absent for 20. The parsed subject list reaches **40 labels per lesson**, so an existing array cap of 30 must be raised to at least 40. Subject labels reach 44 characters; tags reach ten per lesson and 50 characters. An 80-character individual-label limit is sufficient. No record contains duplicate exact labels. An email and common North American phone-pattern scan found no matches.

## Delimiter limits

A representative subject value is `Science, Life Science, L2: Organisms & Energy, Engineering, S2: Apply the Engineering Design Process, Mathematics, Number and Operations—Fractions (NF), Ratio and Proportion (RP)`. A representative Tags value is `Heart, Human Body, ratios, Math Integration, Data`. These demonstrate a flat comma-separated export of both broad subjects and more detailed standards/topic labels.

The source has no explicit term-ID column, delimiter escaping, or parent-child records. A comma inside an original term could therefore be indistinguishable from a separator. Inspection found no obvious conjunction fragments suggesting a split inside a subject label, but that does not prove a lossless reconstruction of CMS taxonomy identity. Preserve the exact source strings alongside arrays and describe the arrays as exported labels, rather than reconstructed CMS term IDs or hierarchy.

Some Tags labels contain repeated internal spaces. For example, `Potential Energy   Energy Transfer  Roller Coaster` remains one label because it contains no commas. It was not reinterpreted as multiple invented terms.

No Naval S&T column or matching Naval/C5ISR/autonomy/undersea labels occur in these source fields; this 2024 export cannot establish newer Naval taxonomy assignments. The canonical six newer lesson records were not changed; their explicit public-page labels are added only to this enrichment mapping. No canonical lesson catalog, website data, code, source content, or permissions were modified.

Unique exact labels recovered: **52 subject labels** and **486 tag labels**.

## Six newer public lesson pages

All six canonical source pages were read successfully on December 1, 2026. Their linked Subject Area and Tags labels are retained in source order. For these six only, the `*TaxonomyText` strings are comma-joined visible labels, explicitly marked as such; they are not represented as raw CMS cell text. No page body text, contact details, or private metadata was copied.

Fermentation in a Bag Lab explicitly lists Naval S&T Focus Areas: **Power & Energy** (`turn646862428view0`). The CIA Triad lesson explicitly lists **C5ISR / Naval Space** (`turn646862428view1`). Strawberry DNA Extraction, Get Your Brick On!, Insulation Innovation, and Design The Perfect Desert Animal do not display a Naval field in the retrieved pages, so no assignment was inferred. This is not a claim that an unexposed assignment cannot exist. Algae is not among these six canonical newer lesson records.

Additional audit references: Strawberry `turn646862428view2`; Brick `turn646862428view3`; Insulation `turn287327260view0`; Desert Animal `turn287327260view1`. Exact source URLs accompany each record.

Combined coverage: **2,137 subject lists**, **2,117 nonempty tag lists**, **20 blank legacy tag cells**. Bounds remain **40 subject labels**, **10 tags**, **44 subject-label characters**, and **50 tag-label characters** per record. No email/phone pattern flags were found.
