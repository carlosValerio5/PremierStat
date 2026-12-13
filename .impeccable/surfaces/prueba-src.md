---
version: 1
slug: "prueba-src"
primary_target: "prueba/src"
related_targets: []
---

# Surface brief: PremierStat web app (all routes)

Scope: the whole frontend in `prueba/src`: home (cover), players, player profile, teams, team detail, matches, match detail, compare, 404.
Visitor mode: Read (browse and understand season numbers); the tables, search and compare work by Operate rules (scanability before expression).

Audience and job: football fans looking back at a season, often to settle a comparison. The proof is the real data from the project's own API (734 players, 20 teams, 380 matches) plus computed insights (xG delta, z-scores, standings).

## Direction contract

THESIS: PremierStat is the Saturday-night "Sports Final", the pink results paper. Every route is a page of one edition, with headlines set from real numbers. It rejects the dark KPI-tile dashboard that every stats site ships.

OWN-WORLD: Pink newsprint ground (#F2C4C8 family) with black ink. One red (#C8102E) is used only for edition marks, the active state and the "over" side of the one diverging over/under ramp. Headlines are extra-condensed black grotesk (Archivo at width 62, weight 900). Standfirsts are a newspaper serif. Tables use tabular agate figures. Columns are separated by hairline column rules, and a halftone dot rule divides sections. Actual values are set solid and expected values (xG, xAG) in outline. The night edition is black newsprint with pink ink.

STORY: Fans see a familiar results paper and get the season's story at a glance (champion, Golden Boot, biggest over-performers). They can open any player, team or match, and settle arguments in Compare.

FIRST VIEWPORT: A masthead across the full width: "PREMIERSTAT" with the edition line (SEASON 2023/24 · FINAL EDITION) and a section strip (Players, Teams, Matches, Compare). Below it, the lead story headline is set from data, e.g. "HAALAND 27" plus a deck line, at roughly 9–14vw display size. To the left of the headline runs a narrow agate "Results" column; to the right, the computed league table as the centre spread, top 20 with points. Primary actions are the section strip and the search box in the masthead.

FORM: The Football Pink, the Saturday results paper. It was position 1 on my ordered list (the IMPECCABLE'S PICK card; the user chose it over the assigned Yearbook). Seed key e4a7734a.
Signature interaction: a matchweek rail of 38 steps that snaps and remembers the last week viewed. Motion grammar: "press run": headline figures count up once, and table rows and bars ink in from left to right with a short stagger. A view transition plays between pages. All of it is off under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Season switcher: the structure supports more seasons, but only 2023/24 exists.
