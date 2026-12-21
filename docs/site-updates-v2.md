# Surfe Diem — Site Refresh Handoff

**Direction:** Tide & Coast
**Version:** v1 (locked May 26, 2026)
**Design file:** `refresh/v1/Site Refresh v1.html` (open this to inspect any page)

---

## Overview

A full visual refresh of surfe-diem.com — pulling more brand color and personality into surfaces while keeping the existing data-dense card structure and MUI/recharts foundation. The official brand logos (`assets/brand/sd_banner.svg`, `sd_circle.svg`, `sd_wave.svg`) are now used throughout instead of the 32px favicon mark.

**Scope:** AppBar, Footer, Homepage, Spot detail, Explore/Map, Spots directory, Favorites (deferred), About.

## About the design files

The files in `refresh/v1/` are **design references created in HTML+React (Babel-in-browser)** — prototypes showing intended look and behavior. **Do not copy them into the app verbatim.** The task is to recreate the designs in the existing surfe-diem codebase using its current libraries:

- **React** with MUI components and theming
- **Recharts** for data viz
- **Inter** (primary) + **Roboto** (MUI fallback) — refresh adds **Bricolage Grotesque** for display

Match the existing patterns and file conventions (`src/components/`, `src/config/theme.ts`, etc.).

## Fidelity

**Hi-fi.** Exact colors, type, spacing, and component anatomy are specified below and visible in the prototype files. Reproduce pixel-perfect using MUI's `sx` prop or your existing styled-components conventions.

---

## Visual system

### Color (additions to existing palette)

The existing brand teal palette stays. The refresh introduces a few new semantic tokens:

| Token | Hex | Use |
|---|---|---|
| `brand.teal.main` | `#0097a7` | Primary brand teal (existing) |
| `brand.teal.dark` | `#006978` | Hero gradients, footer headers, dark-mode accent inverse |
| `brand.teal.light` | `#1ed6e6` | Dark-mode accent (existing — keep) |
| `brand.teal.lighter` | `#6aebf5` | Hero italic accents, glow halos |
| `bg.default` (light) | `#eef7fb` | Page background (replaces `#f0f6fc`) |
| `bg.soft` (light) | `#dff0f6` | Footer background, inset chips, search field bg |
| `bg.default` (dark) | `#06161d` | Page background (replaces `#0d1117`) |
| `bg.soft` (dark) | `#0a1d27` | Footer background, inset chips |
| `paper` (light) | `#ffffff` | Cards (no change) |
| `paper` (dark) | `#102733` | Cards (replaces `#161b22`) |
| `text.primary` (light) | `#082834` | Body/heading text |
| `text.secondary` (light) | `#496e7c` | Muted text |
| `text.tertiary` (light) | `#7a98a4` | Eyebrows, captions |
| `rule` (light) | `rgba(0,90,110,0.08)` | Hairline dividers |
| `ruleHi` (light) | `rgba(0,90,110,0.18)` | Card outlines, button borders |

Condition chip colors (Good/Fair/Poor/Info) are unchanged from the existing theme.

### Typography

> **Update, Dec 2026:** the display face is now **Space Grotesk**, not Bricolage Grotesque. Bricolage felt too unusual at large sizes. A side-by-side of nine Google Fonts on the spot page picked Space Grotesk: still distinctive, with squared, gauge-like numbers that suit the data. It is set once as `theme.typography.fontFamilyDisplay` in `src/config/theme.ts`, and the sizes and weights below still apply. The Bricolage details below are kept as the original handoff.

Add **Bricolage Grotesque** (variable, opsz+wdth+wght axes) as the display face. Inter stays for body and UI.

```
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..125,200..800&display=swap">
```

MUI theme additions:

```ts
typography: {
  fontFamily: 'Inter, system-ui, sans-serif',
  display: {
    fontFamily: '"Bricolage Grotesque", "Inter", sans-serif',
    fontVariationSettings: '"opsz" 96, "wdth" 100, "wght" 700',
    fontWeight: 700,
    letterSpacing: '-0.025em',
  },
  // Used for: hero headlines, section h2s, card titles, big numbers, footer column heads.
}
```

Specific scale used in mocks (apply via MUI variants or sx):

| Use | Family | Size | Weight | Letter-spacing | Line-height |
|---|---|---|---|---|---|
| Hero H1 | Bricolage Grotesque | 84–104px | 700 | -0.035em | 0.94 |
| Section H2 | Bricolage Grotesque | 36px | 700 | -0.025em | 1.05 |
| Card title | Bricolage Grotesque | 22–28px | 700 | -0.02em | 1.1 |
| Big number readout | Bricolage Grotesque | 32–72px | 700 | -0.04em | 1 |
| Eyebrow | Inter | 11px | 700 | 0.16em uppercase | — |
| Body | Inter | 13–15px | 400 | 0 | 1.5–1.6 |
| Meta / caption | Inter | 11–12px | 500 | 0 | 1.5 |

### Spacing & radius

- Card radius: **16px** (was 8px). Pill controls: **999px**. Hero containers: **24–32px**.
- Card padding: **24px** default (compact: 18px, spacious: 34px).
- Section vertical rhythm: **64px** default.
- Card shadows (light mode):
  - `shadowSm`: `0 4px 12px -4px rgba(8,40,52,0.12)`
  - `shadowMd`: `0 8px 24px -8px rgba(8,40,52,0.18)`
  - `shadowLg`: `0 24px 60px -20px rgba(8,40,52,0.22)` (for hero containers)

---

## AppBar (sitewide)

**Current:** Solid teal MUI AppBar with "surfe diem" wordmark text.

**New:** Floating pill AppBar.

- Position: relative, with `margin: 20px 24px 0`, `border-radius: 999px`.
- Background: `rgba(255,255,255,0.82)` (light) / `rgba(16,39,51,0.72)` (dark) with `backdrop-filter: blur(20px)`.
- Border: `1px solid` rule color. Shadow: `shadowSm`.
- Padding: `18px 48px`. Layout: flex with `gap: 24px`.

**Contents (left → right):**

1. **Logo** — `<img src="/assets/brand/sd_banner.svg" alt="surfe diem">`, height `36px`. Dark mode: apply `filter: brightness(1.4) saturate(1.2)`. **Remove the "surfe diem" text** that previously sat next to it.
2. **Nav pills** — Dashboard / Explore / Spots / About. Active state: solid teal background, white text, `border-radius: 999px`, `padding: 8px 16px`. Inactive: transparent bg, secondary text color.
3. **Search field** — `min-width: 280px`, inset look (background `rgba(0,90,110,0.06)` light / `rgba(255,255,255,0.06)` dark). Search icon + placeholder "Search a spot, buoy, or city" + ⌘K keyboard hint chip.
4. **Location chip** — pill on `bg.soft`, status dot in brand teal with a faded outer ring, current location text ("Santa Cruz, CA").
5. **Theme toggle** — circular icon button, ☾ / ☼ depending on mode.

---

## Footer (sitewide)

**Layout:** 4-column grid (2fr 1fr 1fr 1fr), 48px gap. Background: `bg.soft`. Top border: 1px rule.

- **Column 1:** `sd_banner.svg` logo at `width: 280px`, then a short brand tagline.
- **Columns 2–4:** Link groups — "Surf" / "About" / "Connect". Column header in display font, 14px. Links 13px, secondary color, vertical stack with 8px gap.
- **Bottom strip:** 1px rule top, then 24px padding. Copyright on left, legal links on right (Privacy / Terms / Contact). All 12px tertiary color.

---

## Page: Homepage

**Current:** MUI hero with photo, Recommendations row, Near Your Location row, search panel.

**New layout (top → bottom):**

1. **AppBar** (sitewide spec above)
2. **Hero** — full-bleed photo with overlay (see below)
3. **My Lineup** section — 3-column row of favorite cards (no "Add" CTA card — favorites are added on the spot page itself)
4. **Today's picks** section — featured first card + 2 standard cards, then a "Near your location" sub-section with 3 nearby cards
5. **Discover** section — search panel with two pill-shaped inputs (Surf spots / NOAA buoys)
6. **Footer** (sitewide spec above)

### Hero

- Margin: `24px`. Height: `640px`. Border-radius: `32px`. Overflow hidden.
- Background image: `assets/sharks1.jpg`, `background-size: cover`, `background-position: center 50%`.
- Gradient overlay: `linear-gradient(110deg, rgba(6,22,29,0.92) 0%, rgba(6,22,29,0.55) 55%, rgba(6,22,29,0.7) 100%)` (light mode) / brand-teal tinted equivalent in dark mode.
- Content grid: `1fr 420px`, `gap: 60px`, `padding: 64px 72px`, `align-items: center`.
- **Left column:**
  - "LIVE · Sat · May 26 · Santa Cruz, CA" status pill on glass.
  - H1: "What's the surf <span italic>like now?</span>" — italic span in `brand.teal.lighter`. (Copy is final per copywriter.)
  - Body: "Real-time conditions and current forecasts." (Copy is final.)
  - Two CTAs in a row: white pill "See today's picks →" / glass pill "Explore".
- **Right column — stat tower (glass card):**
  - `rgba(255,255,255,0.14)` background, `backdrop-filter: blur(28px)`, `border-radius: 24px`, `padding: 24px`.
  - Header: "RIGHT NOW" eyebrow + "2 min ago" caption.
  - 4 rows separated by 1px white-translucent rules: icon tile (36×36, 10px radius) + label/value text + condition glow dot with meta text.
  - **NOTE FROM PRODUCT:** This stat tower will be built directly in the app — no need to reproduce verbatim in production. Use a similar information layout but you have latitude here.

### My Lineup card (3-column grid)

```
┌─────────────────────────┐
│ ▔▔▔▔▔ (4px top stripe in condition color)
│ REGION (eyebrow)        │
│ Spot Name        [chip] │
│ 5.0ft                   │  ← big number, brand teal
│ NW 14s                  │
└─────────────────────────┘
```

- Card: paper bg, `border-radius: 16px`, `padding: 24px`, `boxShadow: shadowSm`, `position: relative`, `overflow: hidden`.
- Top 4px stripe: `position: absolute; top: 0; left: 0; right: 0` colored by condition tone.
- Region eyebrow: 11px, weight 700, `letter-spacing: 0.1em`, uppercase, tertiary color.
- Spot name: display font, 22px.
- Condition chip: pill, tone bg + tone fg.
- Wave height: display font, 44px, `accentDark` color.
- Meta line: 12px, secondary color.

### Today's Picks — featured card

The first card in the Today's Picks row is **filled in saturated brand teal** with white text and inverted card styling:

- Background: `linear-gradient(155deg, brand.teal.main 0%, brand.teal.dark 100%)`.
- Eyebrow ("BEST RIGHT NOW") and chip pill use translucent white styling.
- All numbers and text in white. Meta tiles use `rgba(255,255,255,0.14)` background.

The other two cards in the row use standard paper background.

### Nearby cards

Smaller variant — no inverted styling. Same card chrome but `font-size: 36px` for the metric instead of 56. Used for "Primary Swell / Current Tide / Highest Waves" sub-row.

### Discover (search) section

- Container: paper bg, `border-radius: 24px`, `padding: 36px`, `shadowSm`.
- Two pill-shaped inputs side by side: "Surf spots" (placeholder: `e.g. Steamer Lane, Mavericks…`) and "NOAA buoys" (placeholder: `e.g. 46042, Monterey Bay…`).
- Each input: `padding: 16px 22px`, `border-radius: 999px`, `border: 2px solid rule`, search icon + placeholder + right-aligned count chip ("142 spots" / "38 active").
- **No popular-spot chip row** (no curated list in the API yet).

---

## Page: Spot detail

**Current:** Plain back button, h1, metric row, mini bar chart, weather/tide split.

**New layout:**

1. **AppBar**
2. **Live data viz hero** (see below) — 360px tall
3. **Surfe Diem Model strip** — multi-horizon forecast in a single card
4. **NWS Forecast card** — 5 metric tiles + thumbs feedback row
5. **Swell Height Forecast chart** — full-width dual-line area chart
6. **Weather & Tide split** — 2-column section
7. **Explore (map)** section — collapsible
8. **Footer**

### Live data viz hero ⭐

**The hero IS the forecast chart.** Implementation notes for Recharts:

- Container: `margin: 24px`, `border-radius: 32px`, `overflow: hidden`, `height: 360px`, `shadowLg`. Background: `linear-gradient(180deg, brand.teal.dark 0%, #051218 100%)`.
- Inside, a Recharts `<AreaChart>` filling the full container:
  - Two `<Area type="monotone">` series — primary swell + secondary swell.
  - Gradient fills via `<defs><linearGradient>`: primary fades from `lighter` 45% → 0%, secondary from `#7ed992` 30% → 0%.
  - Strokes: primary `lighter` color 2.5px, secondary `#7ed992` 2px @ 0.8 opacity.
  - Hide all axes/labels: `<XAxis hide />`, `<YAxis hide />`. No tooltip.
  - Add a `<ReferenceLine x={nowIdx}>` with dashed stroke for the "NOW" marker, plus a custom `<Dot>` on the primary line at the same x.
  - Horizontal gridlines (5 lines, dashed, 6% white opacity) via `<CartesianGrid>` with manual config.
- Overlay (positioned absolute, top-right of hero, `padding: 48px`):
  - "RIGHT NOW" eyebrow (11px, 0.16em letter-spacing, uppercase, 70% white)
  - Big number: "5.0ft" in display font, 84px, white. The "ft" suffix is 28px at 65% white.
  - Meta line: "NW · 14.0s · trending up", 13px @ 80% white.
- Foreground overlay (positioned absolute, z-index above chart):
  - Top row: glass "← Back to spots" button (left) + glass "♥ Favorited" button (right). Both `padding: 8px 14px`, `border-radius: 999px`, `background: rgba(255,255,255,0.18)`, `backdrop-filter: blur(10px)`, white text.
  - Bottom-left content (padding 32px 48px): condition chip (large) + "Updated 2 min ago" eyebrow + H1 spot name (84px display font, white) + 3 glass pills for `coords`, `region`, `tz`.
- Left-side darkening gradient: `linear-gradient(90deg, rgba(5,18,24,0.65) 0%, transparent 100%)` so headline reads against the chart.

### Surfe Diem Model strip

Single white card, paper bg, `padding: 20px 28px`, flex row with 24px gap.

- **Left cell** (200px min-width, right border): "Surfe Diem Model" in display font 16px + `BETA` pill chip (teal solid, white text, 9px, 0.08em letter-spacing) + "WVHT · multi-horizon" subtitle in mono font 12px tertiary.
- **5 cells**: Observed (highlighted in `accentDark`) → 6hr → 12hr → 24hr → 48hr forecast. Each: display font 32px value, 11px uppercase tertiary label below.
- "→" arrow between "Observed" and "6hr forecast" (just text, tertiary color).

### NWS Forecast card

White card, padding 28.

- **Header row:** "NWS Forecast" (display, 18px) + "National Weather Service · Bay Area" subtitle + "Active" status pill on right.
- **5 metric tiles** in a 5-column grid (16px gap):
  - Each tile: `padding: 16px 20px`, `border-radius: 12px`, `background: bg.soft`.
  - Eyebrow (uppercase 11px tertiary) → display value 30px in `accentDark` → 12px secondary sub-text.
  - Tiles: Wave height / Swell period / Direction / Wind / Tide.
- **Feedback row** at bottom (paddingTop 20px, top border 1px rule):
  - Left: "Was this forecast accurate?" (14px weight 600) + "Your feedback trains the Surfe Diem Model." (12px secondary)
  - Right: solid teal "👍 Yes" button + outlined "👎 No" button (both pills, 10px 18px padding).

### Swell Height Forecast chart

Full-width Recharts area chart inside a white card, padding 28.

- Header: "FORECAST" eyebrow + "Swell Height — next 72 hours" display H3 + legend chips on right ("Primary swell" with teal line marker, "Secondary swell" with green line marker).
- Chart: same two-line area chart as the hero but visible axes:
  - Y-axis: tick values [0, 2, 4, 6]ft, labels in tertiary color
  - X-axis: 7 date/time tick labels ("May 26 · 6am", "May 26 · 6pm", "May 27 · 6am"...).
  - Dashed horizontal gridlines.
  - Same "NOW" reference line + dot at i=0.

### Weather & Tide split

2-column grid, 20px gap.

- **Current Weather card:** "CURRENT WEATHER" eyebrow → "81°F" display 72px + "Mostly sunny" + "Feels like 79° · UV 8 of 10" → forecast paragraph body → Small Craft Advisory warning pill on `rgba(255,152,0,0.1)` background.
- **Tide Status card:** "TIDE STATUS" eyebrow + "Station 9413450" caption → "-0.1–1.7ft" display 56px in `accentDark` → "Today's range" caption → **tide curve sparkline** (Recharts AreaChart, 90px tall, accent fill gradient, highlighted dots at low/high/low points with text labels above) → 3-column tide events row at bottom (1.7ft High at 1:51 PM, etc.) with 1px rule top.

### Explore (map) section

- Section header: "LOCATION" eyebrow + "Explore" display H2. Right action: "Open in map ↗" outlined pill button.
- Map tile: 420px tall, 16px radius, `shadowSm`. **Use your existing Mapbox integration** with a satellite or light style. Drop a single teal pin with a pulsing halo (animated CSS keyframes) at the spot's coords. Include a "Steamer Lane / 5.0ft · Good" label tooltip above the pin.

---

## Page: Explore / Map

**Current:** No dedicated page (or basic map view).

**New layout:**

1. **AppBar**
2. **Page header strip** — eyebrow "THE COAST AT A GLANCE" + H1 "Explore" + body + filter chips on right (Spots/Buoys/Stations with counts)
3. **Map workspace** — 380px left rail + map canvas, single container `border-radius: 24px`, `shadowLg`, 920px tall
4. **Footer**

### Left rail (380px)

- White panel, right border 1px rule. `display: flex; flex-direction: column`.
- **Header (24px padding):** pill-shaped filter input ("Filter by name…", search icon, inset `bg.soft`) + row showing "8 spots" count + sort label "Sort: Conditions ↓".
- **Spot list** (scrollable): each row 16px 24px padding, 14px gap, 1px rule between rows.
  - Active state: 3px left border in `brand.teal.main` + `bg.soft` row background.
  - Avatar: 36×36 circle, condition-tone solid bg, first letter in white display font.
  - Center: spot name (display 15px) + region (12px secondary). Right side: wave height (display 16px in `accentDark`) + condition label (11px in tone color).

### Map canvas

Use Mapbox with all 8 spots pinned. Selected spot has pulsing halo animation.

**Overlays:**
- **Top-left:** Map style switcher pill — Light / Satellite / Dark, 4px padding, paper bg, `shadowSm`. Active option: solid teal, white text.
- **Top-right:** Zoom controls (+ / −) in one stacked card, plus separate "fit to bounds" and "locate me" buttons below.
- **Bottom-left:** Floating selected-spot card (340px wide, paper bg, 20px radius, `shadowLg`, padding 22). Contains: region eyebrow + spot name (display 24px) + condition chip → big wave height + meta line → 3-tile grid (Tide / Air / Water) → "Open spot detail →" full-width solid teal button.
- **Bottom-right:** Legend card. "CONDITIONS" eyebrow → 3 rows (dot + label): Good 4ft+, Fair 2–4ft, Poor <2ft.

---

## Page: Spots directory

**Current:** Single grid view.

**New layout (list view only):**

1. **AppBar**
2. **Header strip** — "BROWSE" eyebrow + H1 "Surf spots" + count subtitle + grid/list segmented control on right
3. **Search + filter row** — full-width pill search field + 3 dropdown filter pills (All conditions / All regions / Wave ≥ 3ft)
4. **Result count line** — "Showing N of 142 spots · Sort: Conditions ↓"
5. **Table** (single white card, 16px radius, `shadowSm`)
6. **Footer**

### Table

- **Column widths:** `40px 1.6fr 0.9fr 1fr 0.7fr 0.7fr 0.7fr 90px` — favorite / spot / conditions / wave / period / swell / wind / action.
- **Header row:** 14px 24px padding, 1px ruleHi bottom border, 10px font, weight 700, 0.12em letter-spacing, uppercase, tertiary color.
- **Body rows:** 18px 24px padding, 16px gap, align-items center, 1px rule between rows.
- **Favorited rows:** subtle tint — `rgba(0,151,167,0.03)` light / `rgba(30,214,230,0.04)` dark.
- **Cells:**
  - Favorite: heart button — `♥` filled in `#ff6b6b` if favorited, `♡` outline in tertiary color otherwise.
  - Spot: display font 17px name + 12px secondary region below.
  - Conditions: chip (tone bg + fg).
  - Wave: display font 22px in `accentDark` + 48×20 mini sparkline next to it (single-line SVG, tone color, 1.5px stroke).
  - Period / Swell / Wind: 14px regular text.
  - Action: "View →" in `accentDark` weight 700, right-aligned.

The grid variant in `refresh-b-directory.jsx` is unused for v1 but preserved in the file in case product wants to add it later.

---

## Page: Favorites / My Lineup ⚠️ Deferred

**Status:** Design approved, **build deferred** until login feature exists (currently localStorage-only, no per-user persistence).

When implemented, follow the design in `refresh/v1/refresh-b-favorites.jsx`:

- Header strip with "1h / 6h / 24h ago" forecast time toggle
- Summary strip: Best right now / Average swell / Best window / Spots tracked
- Big favorite cards (2-col grid, photo header + condition chip + big wave number + 4-tile meta + Open/Share buttons)
- "Compare at a glance" table with now/6h/12h/24h columns

---

## Page: About

**Layout:**

1. **AppBar**
2. **Manifesto hero** — 1.4fr 1fr grid, 80px gap. Left: eyebrow + huge H1 with italic accent span ("Free surf conditions, built by the community.") + body paragraph. Right: photo block (rounded 24px, `shadowLg`, gradient overlay).
3. **Big stats strip** — single white card, 28px radius, padding 40px 8px, 4-column grid divided by 1px rules. Each: display font 72px value in `accentDark` → display 14px label → 12px secondary sub.
   - **142** Spots monitored
   - **38** Active NOAA buoys
   - **2 min** Refresh interval
   - **100%** Free, forever
4. **Mission narrative section** — 1.2fr 1fr grid, 60px gap. Left: 17px secondary body paragraphs. Right: white "Principles" card with 4 numbered rows (01–04: Free no signup / No ads / Open data, open code / Respect the ocean).
5. **Data sources section** — 3-column card grid (6 cards: NOAA / NWS / CDIP / NDBC / Tide / SD). Each card: display badge code (22px, `accentDark`) + provenance tag pill (right side) + display name + 13px body description.
6. **Open source CTA section** — 2fr 1fr 1fr grid. Left card: filled in saturated teal gradient (`linear-gradient(155deg, main 0%, dark 100%)`), white text, two CTAs ("github.com/surfe-diem ↗" white pill, "Hugging Face" glass pill). Right two cards: white, "Get in touch" / "iOS app" link lists.
7. **Footer**

**Copy is placeholder** — every paragraph in the design is marked `/* Copy by user */`. Replace with real copy from the team before shipping.

---

## Brand assets

All in `assets/brand/` (verified present):

| File | Use |
|---|---|
| `sd_banner.svg` | AppBar + footer logo |
| `sd_circle.svg` | Page favicon, watermarks (not currently used in v1 prototypes — kept available) |
| `sd_wave.svg` | Available for spot illustrations / loading states (not used in v1 prototypes) |
| `sd_wave_mid.png` / `sd_wave_lite.png` | Dark-mode color variants of the wave lockup |
| `wave-32.png` | Existing 32px pixel favicon (keep) |

**Dark-mode logo treatment:** apply `filter: brightness(1.4) saturate(1.2)` to the banner/circle SVG to keep contrast.

**Don't:** recolor outside the teal family, recompose the lockups, recreate the lettering in CSS.

---

## Implementation order

Suggested order to ship in PRs:

1. **Theme layer first** — add the new color tokens, the display font import, the card-radius/shadow scale. Build a Storybook view to confirm tokens land.
2. **AppBar + Footer** — these touch every page, ship together. Once these land, every existing page already looks better.
3. **Homepage** — biggest visual win, exercises the new card patterns.
4. **Spot detail** — most data-rich; this is where the live-data hero matters. Recharts work concentrated here.
5. **Explore / Map** — depends on Mapbox integration patterns you already have.
6. **Spots directory** — list view only; remove existing grid.
7. **About** — last, since copy isn't ready.
8. **Favorites** — defer until login lands.

---

## What stays the same

- The data shapes coming from the API
- Recharts as the chart library
- Mapbox as the map library
- MUI as the component library (but with restyled cards/pills via theme + sx)
- Inter for body text
- Existing condition tone colors (Good/Fair/Poor/Info)
- The `assets/brand/` folder structure
- All routing and navigation paths

---

## Files in this handoff

The full set of locked design files is in `refresh/v1/`. Open `refresh/v1/Site Refresh v1.html` to inspect any page in a browser. Each page is in its own module:

| File | Page |
|---|---|
| `refresh-shared.jsx` | Data, tone tokens, accent palettes |
| `refresh-b-shell.jsx` | `useBTokens` hook + `BAppBar`, `BFooter`, `BSection`, `BPage`, `BChip` |
| `refresh-b.jsx` | Homepage |
| `refresh-b-spot.jsx` + `refresh-b-spot-hero.jsx` | Spot detail (hero variant: `data`) |
| `refresh-b-explore.jsx` | Explore / Map |
| `refresh-b-directory.jsx` | Spots directory (variant: `list`) |
| `refresh-b-favorites.jsx` | Favorites (deferred) |
| `refresh-b-about.jsx` | About |

Match those component boundaries when porting to the real codebase — they map cleanly to `src/components/` modules.
