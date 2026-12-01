# Partners page inspection — completed source inventory

Requested source: [ASAP's official partners page](https://stemteachers.asu.edu/pd-partners). Reviewed December 1, 2026. The successful public HTML inspection is stored outside this repository at `/workspace/scratch/0c943f8155ac/public-source-inspection.json`.

## Files ready for integration

- `manifest.json`: complete page-content manifest, including semantic sections, all 11 focus areas, video, photographs, and directory.
- `roster.json`: **35 linked logo/program entries** in exact original order, with verified names where possible, exact original destination and image URLs, accessible-label suggestions, and qualifications.
- `source-assets.json`: exact source-image URLs and recommended local filenames for import.
- `complete-roster.py`: matches the 35 ordered href/image pairs from the external source inspection and assembles these files. It requires that outside-project inspection file.

All 35 href/image pairs match the successful source inspection. The raw HTML was not copied into the public repository. There are 35 linked cards, not necessarily 35 distinct organizations.

## Recovered page structure

The earlier readable-text extraction omitted the logo grid. Successful HTML inspection recovered it. The source's Benefits heading leads into the Naval Science & Technology section; its main text does **not** contain a separate unextracted block of benefit-card prose. The complete 11-area section represents that content. Optional short benefit themes in the manifest are clearly marked editorial summaries.

The featured video resolves through Drupal oEmbed to [YouTube video ZBktASt6VVY](https://www.youtube.com/watch?v=ZBktASt6VVY). Two original photographs and their exact source URLs remain in the manifest. All prose prepared directly from the requested page is deliberately concise; topic labels and original summaries total 172 words, excluding the featured video's factual title and organization names.

## Source and naming qualifications

- **Maricopa County:** the ambiguous `2026-09/Image.jpeg` belongs to the [Office of Maricopa County School Superintendent](https://schoolsup.org/), confirmed by its official page. The import filename is `maricopa-school-superintendent.jpg`.
- **NAU:** the original image filename uses the older “Science Teaching and Learning” wording. [The current destination](https://nau.edu/cstl/) redirects to a page titled Center for STEM Teaching and Learning. Preserve the source image while using the current verified name.
- **Waters:** the Thinking Tools Studio card and Waters Center organization card are distinct original links to the same organization. Both are retained.
- **Borderlands / Sin Fronteras:** two original cards are retained. Official University of Arizona-hosted center material corroborates the names; these destinations were unavailable to the reader during this review.
- **Walton / ASU:** the two original cards point separately to Student Council Sustainability Officers and the Sustainability Teachers Academy. Both source logos and destinations are retained. [The Teachers Academy destination](https://collegeofglobalfutures.asu.edu/teachers-academy/) is accessible. The Student Council destination could not be opened by this reader; [official ASU News](https://news.asu.edu/20250210-environment-and-sustainability-asu-global-futures-lead-student-council-sustainability) corroborates that program. No unsupported redirect is asserted.
- **STEMAZing / braided STEM:** the original STEMAZing destination now redirects to braidedstem.org. Keep both original source cards without claiming that they represent different legal organizations.
- **APS Foundation:** the original logo links to an APS residential homepage. The manifest preserves this exact href and flags it for editorial review instead of silently inventing a replacement.
- **Bisbee:** the source card uses a BSERC logo and links to the Bisbee Science Lab site. Official provider text confirms the Bisbee Science Exploration & Research Center name. Exact original campaign parameters are preserved, alongside an independently verified clean homepage URL.
- **PEAC and Arizona STEM Education Collaborative:** retain their exact original destinations. Some destinations could not be opened by this reader; a source-listed URL is distinguished from a successful reachability check.

Use descriptive logo/link labels and keyboard-operable controls. A click-to-load video can preserve the original feature without loading a third-party player on first page view. No live website, public project source code, or runtime data file was modified by this research.
