# UI/UX Design & Refinement Guide

A portable playbook for building and refining dense, technical, dark-theme desktop and web applications. Derived from the TERRA design language and practical instrument-panel UX principles.

Drop this file into a repository (or reference it from `AGENTS.md`) so humans and coding agents make consistent visual, layout, and interaction decisions across screens.

---

## 1. Core Philosophy

- **Instrument panel, not marketing page.** Interfaces for scientific, analytical, and geospatial work should feel calm, precise, and legible for hours at a time.
- **Luminance over decoration.** Separate surfaces with subtle steps in dark neutral luminance and hairline borders — never heavy drop shadows, neon glows, or ornamental gradients.
- **Data is the loudest thing on screen.** Chrome recedes; user data, imagery, and active controls carry the visual weight.
- **Earn every pixel.** Every container, label, divider, and button must justify the space it takes. Eliminate redundant counts, repeated hints, and empty full-width bars.

---

## 2. Color & Surface Architecture

### Neutral Graphite Ramp

Separate layers by small, deliberate luminance steps. Never place a card on a background of the exact same luminance without a clear recessed or raised step.

| Role | Token | RGB / Hex | Use |
| --- | --- | --- | --- |
| Application canvas | `--p-sunk` | `22 22 22` (`#161616`) | Outer window frame, media stages, deep wells |
| Recessed wells & cards | `--p-ink` | `31 31 31` (`#1F1F1F`) | Grouped form cards, summary strips, inputs, controls |
| Main panel ground | `--p-surface` | `32 32 32` (`#202020`) | Primary workspace panels and page cards |
| Section headers | `--p-head` | `38 38 38` (`#262626`) | Card headers, sticky list group headers, subtle pills |
| Raised surfaces | `--p-surface-raised` | `48 48 48` (`#303030`) | Popovers, active rail stops, elevated badges |
| Structural hairline | `--p-line` | `82 82 82` (`#525252`) | Borders at `20%–45%` alpha; dividers at `18%–28%` alpha |
| High-emphasis border | `--p-line-strong` | `115 115 115` (`#737373`) | Hover borders and keyboard-highlighted tiles |
| Primary text | `--p-text` | `244 244 244` (`#F4F4F4`) | Headings, values, active labels |
| Secondary text | `--p-muted` | `163 163 163` (`#A3A3A3`) | Field labels, helper text, metadata |

### Disciplined Accent & Semantic Colors

Color only speaks when it carries meaning:

- **Primary accent (`#0F62FE`)**: Reserved for the single primary action in a context (`Save`, `New`, `Create`), checked checkboxes, and active selection indicators.
- **Quiet accent (`#78A9FF`)**: Used for focus rings, small accent text, links, and active checkmarks inside tinted surfaces (never use `#0F62FE` for small text on dark surfaces).
- **Selected tint (`#193B70` at `35%–55%` or `rgba(120, 169, 255, 0.14)`)**: Marks the selected row, tile, or workflow card.
- **Semantic states**:
  - `warning` (`#F1C21B`): Missing required fields, test flags, stuck/attention states.
  - `destructive-quiet` (`#FF8389`): Errors, missing folders, blocked states.
  - `success` (`#42BE65`): Verified locations, ready states, passing outcomes.
- **Data colors**: Use colorblind-safe categorical palettes (such as Okabe & Ito) strictly for data marks, swatches, and proportional bars — never as full-bleed text backgrounds.

### Radii Discipline

Stick to **three radii** across the entire application so controls never look mismatched:

- `xs` (`2px`): Swatches, inline micro-badges, keyboard keycaps (`<Kbd>`).
- `sm` (`5px`): Buttons, inputs, dropdown triggers, option rows, floating labels.
- `md` (`9px`): Cards, panels, dialogs, toasts, unified evidence frames.

---

## 3. Typography & Information Roles

Assign each typeface a strict job:

1. **Display sans (e.g., `Exo 2`)**: Page titles, panel headers, card titles, site/section names that anchor scanning.
2. **UI sans (e.g., `Inter`)**: Prose, labels, descriptions, button text, class names. Prefer proportional sans over monospace for human-readable names (especially in tight overlays and lists).
3. **Monospace (e.g., `JetBrains Mono`)**: Exclusively for **telemetry** — numbers, counts, dates, timestamps, coordinates, IDs, file paths, hashes, and uppercase `.eyebrow` labels. Always enable `font-variant-numeric: tabular-nums` so numbers align vertically in tables, counters, and metric strips.

### Type Roles

- **Eyebrow** (`9–10 px`, mono, uppercase, `0.08–0.13em` tracking, muted): Names a subgroup or metric label without competing with the value underneath.
- **Meta** (`10 px`): Secondary metadata, timestamps, hints, compact badges.
- **Body / Label** (`11–12 px`): Table cells, form labels, dense controls, list rows.
- **Read** (`13 px`): Primary readable content, project names, dialog prose.
- **Heading / Display / Hero** (`14 / 18 / 28 px`): Clear structural hierarchy.

### Text & Data Hygiene

- Format machine keys for humans (`mud` → `Mud`, `unknown` → `time unknown`, `youtube` → `YouTube`), while preserving exact raw values in tooltips or exports where needed.
- Never dump raw `JSON.stringify(...)` into user-facing tables; format structured fields into concise readable summaries.
- Style missing values (`Not recorded`, `Not set`) in subdued muted/italic text so real values stand out immediately.
- Make coordinates, hashes, IDs, and paths selectable (`user-select: text`) even inside non-selectable chrome.

---

## 4. Layout, Density & Structural Patterns

### Unify Related Blocks Into One Docked Container

Avoid stacking 4–5 loosely floating boxes with separate borders and gaps when they describe the same subject. Instead, wrap them in **one `rounded-md border bg-sunk` container** divided by hairlines:

```text
┌───────────────────────────────────────────────┐
│ Header bar (bg-panel-head/45) · Action button │
├───────────────┬───────────────┬───────────────┤
│ Metric 1      │ Metric 2      │ Metric 3      │  ← 3-col summary strip
├───────────────┴───────────────┴───────────────┤
│ Main stage (image / map / scrollable table)   │
├───────────────────────────────────────────────┤
│ Provenance strip (path on left · hash right)  │
└───────────────────────────────────────────────┘
```

### Match Space to Content

- **Never span a full-width footer for two buttons.** Dock form actions (`More`, `Save`) inside the inspector column that owns the form, giving the main media/map column full vertical height.
- **Size grid columns to their data.** A 3-digit `km` input needs `~7.5rem`, not `50%` of the row; a 1-digit `Segments` counter does not need the same width as a long road-condition string.
- **Use tabs instead of stacked giant tables.** When a data view has multiple tables, put them in a tab bar with live row-count badges so the active table gets the full viewport height with sticky headers (`sticky top-0`).
- **Keep header controls compact in narrow panels.** In a `300 px` sidebar header, demote secondary utility actions to an `IconButton` and shorten `"New frame"` to `"New"` (with `tone="primary"`) so the title and count never truncate to `1...`.

### Scanning Over Reading

- **Lists of visual items**: Pair a compact lazy-loaded thumbnail (`object-cover`) with a left accent bar for the selected item, sticky group headers with counts, and compact badges (`Test` instead of wide `"test years"` text).
- **Distributions & breakdowns**: Replace noisy grids of tiny bordered cards with a **single stacked proportional bar** at the top plus a clean, sorted single-column list with color swatches, visible bar tracks (`bg-line/24`), and right-aligned tabular counts/percentages.

---

## 5. Overlays on Imagery & Maps

Anything floating over photos or satellite imagery must stay legible over both dark forest and bright highlights:

- **Full-bleed media**: Prefer `object-cover` in callout cards and thumbnails to eliminate dead black letterbox bars. Use `object-contain` only when exact framing/annotations must remain uncropped (e.g., workspace/evidence stage), mounted on a deep neutral matte (`bg-app`) with a subtle shadow.
- **Dark-glass chips**: Use `bg-[rgb(4_6_11/0.75)]` + `backdrop-blur-sm` + `ring-1 ring-white/10` + light text (`#ECE8DF`) over photos, backed by a subtle top/bottom linear gradient scrim.
- **Haloed leader lines & anchors**: Whenever a line connects a card or label to a point over imagery, draw a wider dark casing (`3 px`, `rgba(16, 18, 22, 0.6)`) underneath a crisp `1–1.25 px` colored or light stroke so it never vanishes into dark terrain.
- **Canvas labels**: Pair a `3 px` rounded vertical color accent bar, proportional sans class name, subtle vertical hairline divider, and muted monospace counter (`2/5`) inside a `5 px`-radius translucent dark pill with a soft drop shadow.

---

## 6. Controls, Forms & Feedback

- **Style native controls for dark mode.** Replace bright white WebKit checkboxes globally in `@layer base` (`appearance: none`, `16×16 px`, `4 px` radius, dark control fill when unchecked, primary fill + crisp white checkmark SVG when checked, `var(--ring)` focus outline).
- **Highlight whole option rows when checked.** For multi-select lists (checkbox rows, workflow cards, command-palette tiles), tint the entire container on selection (`border-primary/70 bg-accent-dim/35 text-foreground`) so active choices read at a glance.
- **Move inline toggles to the label row.** Toggles like `Unknown` belong right-aligned in the field's label header rather than squeezing the input width beside it.
- **Group form fields by mental model.** Separate observed/user-entered inputs from derived or external data in distinct recessed cards with `.eyebrow` headers.
- **Command-palette pickers.** Put search with `LineSearch` + clear `X` at the top, grouped tiles with subtle dividers in a fixed-height scrollable body, and `<Kbd>` shortcut hints + match count in the dialog footer.
- **Always explain disabled or empty states.** Never disable a `Create` or `Save` button silently — show `Still needed: ...` or a clear readiness check right beside it. Place error banners near the top of the view, never hidden below the fold.

---

## 7. Iconography Grammar

Follow a single icon language across the whole app:

- **16 × 16 grid**, `1 px` stroke (`stroke-width="1"`), `round` caps and joins, `currentColor` stroke/fill, geometry mostly between coordinates `2` and `14`, and straight strokes placed on half-unit coordinates (`2.5`, `8.5`, `13.5`) for razor-sharp edges at `1x`.
- **Single source of truth.** Export shared icon maps (e.g., `roadConditionIcons.ts`) so forms, workspaces, info panels, and map callouts always display the exact same glyph for the same concept.
- **Reuse before drawing.** If a concept already has a reference icon, reuse it. Leave empty `"Choose…"` prompts without an icon; use a dedicated neutral glyph (`LineCannotTell`, `LineUnlinked`) only for explicit semantic states like `"Cannot tell"` or `"Not linked"`.
- **Use custom icon menus (`IconChoices`)** wherever a closed list has meaningful visual glyphs; reserve native `<select>` for plain text lists.

---

## 8. Pre-Flight UI/UX Review Checklist

Before calling any screen or component done, check these 10 points:

1. **1-second scan**: Can a user immediately see the primary summary/status without reading paragraphs?
2. **Surface contrast**: Does every card sit on a distinct luminance step from its parent ground?
3. **No dead space**: Are footers, columns, and sidebars sized to their actual content?
4. **No truncation bugs**: Do titles, counts, and labels fit comfortably at narrow panel widths?
5. **No redundant copy**: Are counts, hints, and instructions stated once in the clearest place?
6. **Typography roles**: Are figures/dates/IDs in `.telemetry` (`tabular-nums`) and prose/names in UI sans?
7. **Media & map legibility**: Do chips, labels, and leader lines hold contrast over both dark and bright imagery?
8. **Consistent controls**: Are all checkboxes, selects, badges, and buttons styled for dark mode with clear active/hover/focus states?
9. **Interactive affordances**: Are primary actions visible without requiring hover discovery? Are clickable URLs/coordinates usable?
10. **Honest states**: Are loading, empty, missing, warning, and error states explicit and immediately visible?
