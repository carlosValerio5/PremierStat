---
name: PremierStat
description: The 2023/24 Premier League season printed as a Saturday-night pink results paper.
colors:
  paper: "#f2c4c8"
  paper-2: "#e9b4b9"
  paper-3: "#dea3a9"
  ink: "#1c1213"
  ink-2: "#553538"
  rule: "rgb(28 18 19 / 0.9)"
  hair: "rgb(28 18 19 / 0.26)"
  red: "#a8001c"
  over-3: "#a8001c"
  over-2: "#c9404f"
  over-1: "#de8a8c"
  even: "#d6b2b6"
  under-1: "#b19598"
  under-2: "#6e5558"
  under-3: "#2e2022"
  night-paper: "#171112"
  night-paper-2: "#241a1b"
  night-paper-3: "#34272a"
  night-ink: "#f5cbc6"
  night-ink-2: "#c99d99"
  night-rule: "rgb(245 203 198 / 0.85)"
  night-hair: "rgb(245 203 198 / 0.22)"
  night-red: "#ff6b78"
  night-over-3: "#ff6b78"
  night-over-2: "#d9505e"
  night-over-1: "#8f3c45"
  night-even: "#3e3133"
  night-under-1: "#5a4849"
  night-under-2: "#957b79"
  night-under-3: "#d4b8b4"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(4rem, 14.5vw, 11.5rem)"
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 62"
  headline:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.25rem, 9vw, 7.5rem)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 62"
  figure:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.5rem, 7vw, 5.5rem)"
    fontWeight: 900
    lineHeight: 0.86
    fontVariation: "'wdth' 62"
  title:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 4.5vw, 3.5rem)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 62"
  title-minor:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 900
    lineHeight: 0.86
    fontVariation: "'wdth' 62"
  standfirst:
    fontFamily: "Source Serif 4 Variable, Source Serif 4, Georgia, serif"
    fontSize: "1.3rem"
    fontWeight: 400
    lineHeight: 1.375
  body:
    fontFamily: "Source Serif 4 Variable, Source Serif 4, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.375
  agate:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum' 1, 'lnum' 1"
    fontVariation: "'wdth' 87.5"
  label:
    fontFamily: "Archivo Variable, Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "0.06em"
    fontFeature: "'tnum' 1, 'lnum' 1"
    fontVariation: "'wdth' 87.5"
rounded:
  none: "0px"
spacing:
  gutter-sm: "16px"
  gutter-md: "24px"
  gutter-lg: "40px"
  column-gap: "32px"
  section: "48px"
  page-max: "1440px"
components:
  score-block:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.title-minor}"
    rounded: "{rounded.none}"
    padding: "4px 8px 2px"
    width: "4.5rem"
  score-block-hover:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
  stamp-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
    typography: "{typography.title-minor}"
    rounded: "{rounded.none}"
    padding: "8px 12px 6px"
  stamp-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.title-minor}"
    rounded: "{rounded.none}"
    padding: "8px 12px 6px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "6px 16px"
  button-outline-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  chip-filter:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "2px 10px"
  chip-filter-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  nav-section:
    textColor: "{colors.ink}"
    padding: "10px 4px 8px"
  nav-section-active:
    textColor: "{colors.red}"
  input-search:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "8px 0"
  rail-week:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    width: "2.75rem"
  rail-week-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
---

# Design System: PremierStat

## Overview

**Creative North Star: "The Sports Final"**

PremierStat is printed, not rendered: every route is a page of one Saturday-night results paper, with pink newsprint stock, black ink, a single red, and headlines set from the season's real numbers. The front page leads with whoever the data crowns (the Golden Boot winner's surname and goal count), sized to fill its column. Inside pages follow the same make-up: a condensed black headline, a serif standfirst, then ruled agate tables, fact boxes and bar charts that read like the stats columns at the back of the paper.

Density is high and orderly. Columns are divided by hairline column rules, sections by a halftone dot rule, and nothing floats on a card. Depth comes from ink weight and rule weight, not from shadow. A fine newsprint grain lies over the whole sheet. There are two editions: the pink Final edition by default, and a Night final (black stock, pink ink) that follows the OS or the masthead toggle.

The system rejects the dark KPI-tile dashboard: no rounded cards, no gradient tiles, no glowing numbers.

**Key Characteristics:**
- Pink newsprint ground, black ink, one red; a Night final edition inverts stock and ink.
- Extra-condensed black uppercase headlines (Archivo, width 62, weight 900); newspaper serif standfirsts (Source Serif 4).
- Agate tables and fact boxes in tabular lining figures at width 87.5.
- Actual values solid, expected values (xG, xAG) in outline.
- Square corners everywhere; hairline and heavy rules instead of boxes.
- "Press run" motion: rows and bars ink in left to right with a short stagger; headline figures count up once.

## Colors

A three-ink sheet: pink stock, black ink, and one red that marks the edition, the active state and the "over" side of the one ramp.

### Primary
- **Late Edition Red** (#a8001c; night #ff6b78): the only hue. Active section underline and text, the active matchweek tick, the stamp for a verdict or a top finish, the "v" between two compared names, the winning figure and bar in Compare, the strongest "over" step of the ramp, hover on links, focus rings, the caret, and the "Stop press" error. This is a deliberate deviation from the direction contract's #C8102E, which measures about 3.9:1 on the pink paper, under the 4.5:1 that agate-size red text needs.

### Neutral
- **Football Pink** (#f2c4c8; night #171112): the page stock behind everything.
- **Pressed Pink** (#e9b4b9; night #241a1b): row hover in tables, inactive filter-chip hover, scrollbar track.
- **Proof Pink** (#dea3a9; night #34272a): loading proof bars and lost results in the form strip.
- **Press Black** (#1c1213; night #f5cbc6): all primary text, solid bars, score blocks, active chips, the halftone dots.
- **Faded Ink** (#553538; night #c99d99): secondary agate text, decks under section titles, table metadata, placeholder text.
- **Column Rule** (rgb(28 18 19 / 0.9)): heavy rules (masthead top, table heads, section strip, fact-box tops).
- **Hairline** (rgb(28 18 19 / 0.26)): row dividers and the vertical column rules between front-page columns.

### The Diverging Ramp
One ramp serves every over/under reading (xG delta, z-scores, percentiles): over-3, over-2, over-1, even, under-1, under-2, under-3. The over side runs through the red; the under side is ink tints, not a second hue, so the sheet stays pink, black and one red. A value within half a step of zero takes the even tone.

### Named Rules
**The One Red Rule.** Red marks the edition, the active or winning state, and the over side of the ramp. It never decorates, never fills a background area beyond a stamp or the active tick, and there is no second accent hue.

**The One Ramp Rule.** Every over/under encoding uses the shared seven-step ramp, red over and ink-tint under. No chart introduces its own diverging palette.

**The Two Editions Rule.** Every color is a pair: the Final edition value and its Night final value. A surface that only works on pink is unfinished.

## Typography

**Display Font:** Archivo Variable (with Archivo, ui-sans-serif, system-ui)
**Body Font:** Source Serif 4 Variable (with Source Serif 4, Georgia)
**Label/Agate Font:** Archivo Variable at width 87.5 with tabular lining figures

**Character:** A results-paper pairing: an extra-condensed black grotesk that shouts the number, a bookish serif that explains it, and a compact agate for the columns of figures.

### Hierarchy
- **Display** (900, width 62, clamp(4rem, 14.5vw, 11.5rem), 0.8): the front-page masthead name only. The front-page lead headline uses the same face but is sized from data: min(14rem, 100cqi divided by 0.52 times the surname length), so the surname and figure fill their column.
- **Headline** (900, width 62, clamp(3.25rem, 9vw, 7.5rem), 0.86, uppercase): inside-page headlines (player, team, match names).
- **Figure** (900, width 62, clamp(3.5rem, 7vw, 5.5rem)): the player profile figure strip; expected values here are set in outline.
- **Title** (900, width 62, clamp(2.25rem, 4.5vw, 3.5rem)): section headlines under a halftone rule; minor blocks inside a column use 1.875rem.
- **Standfirst** (Source Serif 4, 400, 1.3rem to 1.375rem, 1.375, max 56 to 60ch): the deck under a headline, in full ink.
- **Body** (Source Serif 4, 400, 1.125rem, 1.375, max 62ch): section decks in Faded Ink, notices, search input text.
- **Agate** (Archivo width 87.5, 0.875 to 0.9375rem, tabular lining figures): tables, fact lists, bar labels and values, result rows.
- **Label** (Archivo width 87.5, 700, 0.75rem, 0.06em, uppercase): table column heads, figure captions, legends, filter labels.

### Named Rules
**The Number Is the Headline Rule.** Lead headlines are set from real figures and sized to their column, never hard-coded marketing copy.

**The Agate Rule.** Every column of figures uses tabular lining numerals at width 87.5 so digits align down the column.

**The Solid Is Actual Rule.** Actual values are solid; expected values are drawn. Bars and form boxes use the outline box (1.5px ink border) at every size. Type uses outline only at display size (the player figure strip); at agate size expected values print in Faded Ink, because a 1.5px stroke on small text is illegible.

**The No Kicker Rule.** No small label is set above a heading to introduce it. Headlines stand on the halftone rule alone. Small uppercase agate labels belong to data: column heads, captions under a figure, legends, a matchweek dateline on a result.

## Layout

A broadsheet on a 90rem (1440px) measure with 16px, 24px and 40px side gutters at base, sm and lg. The masthead spans the full width: an agate edition line, a 4px heavy rule, the name and the player search, then the section strip between two rules.

The front page runs three columns (results and season figures, the lead, the final table) only from 1280px (xl), with a 32px column gap and hairline column rules between them. Below 1280px the lead runs full width first and the two side columns sit beneath it (two-up from md), because the data-driven headline is sized to its column and a narrow middle column would shrink it.

Inside pages put the headline and standfirst left with an optional aside (stamp, fact box) right from lg. Body content pairs a main column with a 20rem rail or a 1.6:1 split. Sections stack 48px apart, each opened by a halftone dot rule. Wide tables and the matchweek rail scroll horizontally inside their frame, the rail with faded edges and snap points.

Breakpoints: xs 30rem, sm 40rem, md 48rem, lg 64rem, xl 80rem.

## Elevation & Depth

The sheet is flat. Depth is carried by ink weight (solid against outline), rule weight (hairline, 1px rule, 2px rule, 4px rule) and the newsprint grain overlay (fractal noise, multiply, 9% on pink and 5% at night). The only shadows belong to layers that genuinely float above the page: the search listbox and the scatter-plot tooltip.

### Shadow Vocabulary
- **Floating layer** (`box-shadow: 0 10px 24px -12px rgb(0 0 0 / 0.45)`): the player search results list; the scatter tooltip uses the same soft drop at `0 8px 20px -10px rgb(0 0 0 / 0.5)`.

### Named Rules
**The Flat Sheet Rule.** Nothing on the page is lifted. Only floating layers (listbox, tooltip) cast a soft shadow, and never a hard offset one.

## Shapes

Every corner is square (0px). Boxes are drawn by rules, not containers: 2px ink borders for buttons, chips, selects and the listbox; a 2px bottom rule for inputs that turns red on focus; 1.5px ink outlines for expected values. The halftone dot rule (7px tall, 1.1px dots on a 5px grid) divides sections. Reverse-out blocks (ink or red ground, pink type) carry scores and stamps. Stamps are level, not rotated.

### Named Rules
**The Square Corner Rule.** No radius anywhere. A rounded corner reads as an app tile, not a newspaper.

## Components

### Buttons
Tactile and plain, like a printed box rule.
- **Shape:** square (0px), 2px ink border.
- **Outline:** transparent ground, ink label in agate bold uppercase at 0.06em tracking, 6px by 16px (pagination uses 4px by 12px).
- **Hover / Focus:** fills solid ink with pink text; focus shows a 2px red outline at 2px offset.
- **Disabled:** 35% opacity, no pointer events.
- **Compare pairings:** the same outline box set in the display face at 1.5rem, with a red "v".

### Chips
- **Style:** position filters as 2px ink-bordered square boxes, label type, 2px by 10px.
- **State:** active fills ink with pink text (aria-pressed); inactive hover takes Pressed Pink.

### Score Block
A reverse-out ink block with the score in the display face between home and away names; it links to the match report and turns red on hover. Compact rows use 1.25rem type, full rows 1.875rem. Below it, the xG line prints in agate with the figures in full ink and the labels in Faded Ink.

### Stamp
A reverse-out label block in the display face at 1.875rem, 8px by 12px. Red for a verdict or a top finish, ink for relegation. Level, never rotated.

### Inputs / Fields
- **Style:** transparent ground, a 2px Column Rule underline, serif 1.125rem text, a lucide search glyph in Faded Ink; selects are 2px ink-bordered boxes on paper.
- **Focus:** the underline turns red.
- **Results list:** 2px ruled box on paper with a floating-layer shadow; the active option is reversed out in ink.

### Navigation
The section strip sets Players, Teams, Matches and Compare in the display face at 1.75rem (1.3rem below sm) between two rules. Hover turns red; the active section is red with a 4px red bar along its foot. On mobile the strip scrolls sideways.

### Actual vs Expected Bars
Each row: name, a track with the expected value as a 1.5px ink outline box and the actual value as a solid ink bar inset inside it, then the actual figure bold and the expected figure in Faded Ink. A legend of a solid swatch and an outline swatch sits beside the heading.

### Diverging Rows
Bars grow left (under) or right (over) from a 1px centre rule, colored on the shared ramp, with lucide arrows in the legend.

### Matchweek Rail
Thirty-eight display-face week numbers in a snapping horizontal rail with faded edges and chevron steppers. The active week is reversed out in ink with a red tick under it; the last week viewed is remembered.

### Fact List
A ruled agate list: label, a dotted leader in Faded Ink, the value right-aligned in semibold, an optional note in Faded Ink.

### Motion
"Press run": bars and table rows ink in left to right (clip-path, 750ms) or rise in (650ms) on the press ease cubic-bezier(0.16, 1, 0.3, 1), staggered 40 to 45ms per row; mirrored Compare bars ink in from the centre outwards. Headline figures count up once over 1.1s. Pages cross-fade with a 240ms view transition. Loading shows pulsing proof bars. Reduced motion turns all of it off.

## Do's and Don'ts

### Do:
- **Do** set every color as a Final and Night pair and test both editions.
- **Do** reserve red for the active, winning or over state, the edition marks and stamps.
- **Do** draw expected values as outlines in bars and boxes at every size, and in type only at display size; at agate size print them in Faded Ink.
- **Do** use the shared seven-step ramp, red over and ink-tint under, for every over/under reading.
- **Do** set all figure columns in agate with tabular lining numerals.
- **Do** divide sections with the halftone dot rule and columns with hairline rules.
- **Do** keep the front page in three columns only from 1280px and let the lead run full width below that.
- **Do** use lucide icons only, at stroke 2.5 for arrows set in running type.

### Don't:
- **Don't** set a kicker or eyebrow label above a heading.
- **Don't** use Unicode arrow glyphs or text symbols as icons.
- **Don't** introduce a second accent hue; the under side of the ramp is ink tints.
- **Don't** round a corner or put content on a card tile.
- **Don't** rotate stamps into rubber-stamp marks; verdicts and finishing positions are level reverse-out blocks.
- **Don't** use hard offset shadows, or any shadow on content that sits on the page.
- **Don't** apply 1.5px outline type to agate-size figures.
- **Don't** use the contract red #C8102E for text on pink; it fails 4.5:1.
