# Opportunity timeline content review

Reviewed December 1, 2026, America/Phoenix. Research-only files; no production/source-data changes were made by this review.

## Deliverables and coverage

- `opportunities.json`: 23 records in the root-agreed proposed content contract. This covers all 22 unique opportunity/resource notices on the retrieved ASAP homepage plus one separately verified upcoming event.
- `verification.json`: provider, original listing URL, source references, and important qualifications per record.
- `build-research.py`: reproducible assembly of the reviewed JSON files.

The homepage repeats the 2026 APS STEM grant and SARSEF conference series in both Current and Previous; each is represented once. The older 2024 APS grant remains a separate historical cycle. The fellowship belongs within Opportunities, with applications closed even while its cohort continues.

Of 23 records: 19 are archived (including five with an unverified year and one seasonal notice), three are undated evergreen resources, and one is a verified future event. No expired dated record is labeled as accepting applications. There is no verified open dated application among the source notices as of this review.

## Date handling

| Case | Representation |
|---|---|
| Explicit deadline time | `dateKind: deadline`, actual timestamp/offset, precision `minute` |
| Date-only application close | Internal end-of-day classification cutoff, precision `day`; show only the date publicly |
| Event | `dateKind: event`; the timestamp represents a known event finish or an internal end-of-day cutoff, never an application deadline |
| Fellowship | Application deadline controls application status; program start/end remain separate fields |
| Season-only or missing year | Null deadline; preserve the source date wording; archive according to historical context |
| Ongoing resource | Null deadline and `dateKind: ongoing`; do not fabricate an application closing date |

SARSEF's series retains its known August 29 and September 25, 2026 dates; Cottonwood and Willcox had no confirmed dates. The provider now says it has no upcoming director conferences. The drone notice is retained as an early-Fall-2026 historical record, without an invented day.

These five workshop years remain unverified: AEF sensors (May 30), AEF maritime robotics (April 25), biofuels (April 25), NAU weather/oceans/space (April 25), and cybersecurity (May 2). The original page places them in Previous Opportunities but omits years. Do not infer a year from the weekday or nearby entries.

## Corrections and distinctions

1. **APS Supply My Class:** use the provider's July 8, 2026 noon MST opening, rather than the homepage's July 6. August 10, 2026 noon MST was the close. Provider says the sweepstakes has ended.
2. **SSVEC:** provider deadline is September 15, 2026 at 11:59 p.m., correcting the homepage's 11:50 p.m. The funding pool is exhausted; the exact early closure date is not published.
3. **ASAP Fellowship:** final application date August 15, 2026; cohort period July 31, 2026–May 1, 2027. No Apply now button.
4. **Educate to Innovate:** September 25, 2026 stays archived. Its reusable provider URL now advertises **February 12, 2027, 8:30 a.m.–3:30 p.m.** This is a separate upcoming record. The page has registration links and “Coming Soon” wording; use **Read provider details**, without claiming enrollment is open.
5. **Arizona STEM Adventure:** attendee hours and volunteer/exhibitor shifts differ. The dated day is verified, but do not present one role's shift as everyone's schedule.
6. **AZTRAP:** ongoing teacher-pathway information does not guarantee a current vacancy or uniform statewide application window. Hiring and enrollment are handled by participating employers/programs.
7. **Mailing list / partner programs:** communication/directory resources, not dated events. Their signup/source links are retained without pretending they have deadlines.

## Primary and official sources

The summaries are original paraphrases, with provider pages used where available. No full source webpage was copied. The five unverified-year workshop summaries are deliberately brief; they should not be expanded by copying the homepage.

- [ASAP original homepage](https://stemteachers.asu.edu/) — inventory and historical notices.
- [APS STEM grants](https://www.aps.com/en/About/Community/In-the-Community/Education/APS-Phoenix-Suns-STEM-Teacher-Grants) — 2026 funding and application cycle.
- [SRP official 2026 rules](https://www.srpnet.com/about/community-support/educator-support/energizing-education-grant-rules) — precise entry period, eligibility, selection, notification.
- [APS Supply My Class](https://www.aps.com/supplymyclass) — corrected 2026 opening and end state.
- [SSVEC teacher microgrants](https://ssvecyouthprograms.org/teacher-microgrants-1) — funding scope, exhausted budget, corrected closing time.
- [Fiesta Sports Foundation 2026 announcement](https://www.fiestasportsfoundation.org/news/2026/9/1/community-engagement-fiesta-sports-foundation-wishes-for-teachers-opens-applications-for-11th-year-increases-giving-to-record-1-75-million.aspx) — teacher wish cycle and closing time.
- [SARSEF STEM Adventure](https://sarsef.org/programs/stem-exploration/arizona-stem-adventure/) — November 2026 program dates.
- [SARSEF director conferences](https://sarsef.org/programs/stem-exploration/fair-director-conferences/) — program purpose and no upcoming dates.
- [TREC Tucson director conference](https://trecarizona.org/resources/science-fair-directors-conference-tucson/) — August 29, 2026 event and hours.
- [CSTA Arizona professional learning](https://arizona.csteachers.org/events/pd) — fellowship and fall-2026 conference corroboration.
- [CSTA Arizona CSPD 2026](https://community.csteachers.org/cstaarizona/events/cspd2026) — June 23–25, 2026.
- [TREC MicroSpark Tucson](https://trecarizona.org/resources/microspark-tucson/) — independently establishes May 7, 2026 and 9 a.m.–3 p.m.
- [Arizona Science Center conference page](https://www.azscience.org/learn/educators/educate-to-innovate-conference/) — upcoming February 12, 2027 event; reusable URL, not the old event date.
- [ADE apprenticeships](https://www.azed.gov/teach/apprenticeships) and [apprentice information](https://www.azed.gov/teach/apprentice-information) — program and employer responsibilities.
- [Official ASAP mailing signup](https://mailchi.mp/005f2b6773fa/asap-mailing-list-sign-up) — no form submitted in this research.
- [ASAP partner directory](https://stemteachers.asu.edu/pd-partners) — continuing resource.

Provider background pages for the undated workshops, which do not independently verify their historical dates: [AEF Innovation Lab](https://azedfoundation.org/programs-and-initiatives/innovation-lab/), [Canyon Professional Development](https://www.canyonpd.com/), and [NAU](https://nau.edu/).
