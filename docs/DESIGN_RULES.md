# Design rules (current)

These rules are the current look of the site: flat, Material-style, rectangular, with headings in the team display face (Charger Pro Extended) at 700 in sentence case, and the homepage's motion carried onto every page. They replace the earlier 900-weight uppercase headings, the brief glossy/glass experiment, and a short-lived serif-heading version. Where DESIGN.md disagrees, this file wins.

Marlowby is a monthly city subscription box. The site is built with Vite + React + TypeScript and plain CSS files.

The palette is warm ink, cream, kraft and coral (the deep teal was retired on 2026-12-03). Pages sit on the ink ground (`--ground`), alternate with cream sections, and use kraft for hand-over bands; coral is only for actions and the city mark. Shapes stay rectangular (`--radius` 4px, `--radius-lg` 6px). Headings use `--font-heading` (Charger Pro Extended) at `--heading-weight` (700), sentence case, with `word-spacing: var(--display-word-space)`.

The look is FLAT, in the spirit of Material Design: solid colors, crisp edges, no sheen, no frosted glass, and elevation (shadow) only where something truly sits above the page.

## Tokens

Defined in `src/styles/tokens.css`. Use the variables; do not hard-code values.

REMOVED tokens must not be used anywhere: `--gloss`, `--gloss-soft`, `--edge-light`, `--glass-bg`, `--glass-blur`, `--shadow-1`, `--shadow-2`.

NEW tokens:
- `--elev-1: 0 1px 2px rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);` resting elevation for cards and for controls that float over 3D scenes or video.
- `--elev-2: 0 1px 3px rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15);` raised: hover on a card that is clickable.
- `--surface-float` (= `--ground-deep`): solid dark ink surface for controls that float over 3D or video.
- Tints: `rgb(var(--cream-rgb) / a)`, `rgb(var(--ink-rgb) / a)` and `rgb(var(--scrim-rgb) / a)`. Named ones: `--rule-on-dark`, `--rule-on-light`, `--outline-strong`, `--outline-ink`, `--state-hover-on-light`. Plus `--ink-muted`, `--paper`, `--gold`, `--gold-bright`, `--night`.
- `--outline: rgb(243 233 215 / 0.32);` 1px outline color on dark surfaces.
- `--state-hover: rgb(243 233 215 / 0.08);` and `--state-press: rgb(243 233 215 / 0.14);` the Material "state layer": a flat tint added on hover/press for controls on dark surfaces.
- `--ease-standard: cubic-bezier(0.2, 0, 0, 1);`

## Rules

1. Delete every `background-image: var(--gloss...)`, every `backdrop-filter` and `-webkit-backdrop-filter`, and every use of `--edge-light`, `--glass-*`, `--shadow-1`, `--shadow-2`. Do not leave empty declarations.
2. Controls floating over 3D or video (play/skip buttons, city buttons, caption boxes, rail labels, credits box, the scrolled nav bar): `background-color: var(--surface-float); box-shadow: var(--elev-1);`. No outlines on these. On hover, add the state layer with `background-image: linear-gradient(var(--state-hover), var(--state-hover));` (a flat tint, not a sheen).
3. Filled buttons (coral, cream): solid color, NO shadow at rest (Material filled buttons are flat). Hover: the existing hover color, or the state layer. Press: `--state-press`.
4. No hover lift. Remove `transform: translateY(...)` on hover. Press may keep `transform: scale(0.98)`.
5. Cards on flat backgrounds: solid color, `box-shadow: var(--elev-1)`, no gradient. Cards that are not clickable get no hover change.
6. No gradients on controls or cards. Full-screen readability scrims behind captions on 3D scenes (wide, soft gradients over the whole stage) may stay; they are not decoration.
7. No blur anywhere: no `filter: blur(...)` in animations, no blurred entrance effects. Text, headings, columns and lists don't animate in: they are simply there. Each page spends its motion on one thing that is its own (the Cities tour, the box opening on Past boxes, the steps on How it works, the story on the homepage). Content that swaps in place, such as a new city in the tour, may fade with a 12px rise, 0.45 to 0.6s, ease `[0.16, 1, 0.3, 1]` (`EASE_OUT` in motion.tsx). Hover and press transitions use `var(--ease-standard)`.
8. Text-shadow is allowed only on text that sits directly on a moving 3D scene or video, for legibility.
9. Transitions: 0.2s `var(--ease-standard)` on background-color, box-shadow, color.
10. Keep accessibility: focus styles, aria attributes, reduced-motion rules, 44px touch targets.
11. No outlined buttons, tabs, tags or chips, and no coloured edge on a card (team decision 2026-12-04). Quiet buttons are filled instead: `--ground-raised` on ink, `rgb(var(--ink-rgb) / 0.08)` on cream, kraft or coral, with the state layer on hover. The selected button in a group turns solid cream with ink text. Form fields keep their visible edge for accessibility, and the shipping labels on Plans keep their printed ink border.

## Type

- Headings: `var(--font-heading)` (Charger Pro Extended) at `var(--heading-weight)` (700), sentence case, `word-spacing: var(--display-word-space)` (Charger's own space is too tight). Page titles use `var(--step-display)`. Never 900 uppercase except the MARLOWBY wordmark.
- Body, ledes and controls: `var(--font-body)` (Trueno), weight 400 for body, 600 for controls and small headings.
- Small labels (badges, counters, dates): `var(--font-body)` (Trueno) at 600, `--step--1`, sentence case or uppercase with at most 0.08em letter-spacing. No DM Mono or other monospace in the interface.
- No serif in the interface. Literata is only loaded for text drawn inside the 3D scenes. Trueno has no italic, so never set italic text.

## Layout

- Lists of ideas, plans, partners and features use editorial columns: open columns separated by rules (`--rule-on-dark` / `--rule-on-light`), large Charger numerals or headings, no boxes around them. No outlined cards and no accent stripes down the side of a card.
- `.card` is only for something that truly sits above the page (a form sheet, a floating summary).
- Real photos of the featured cities are welcome: open-license only, credited in docs/CREDITS.md and on the credits page, specific local scenes over postcard skylines.

## Cursor effects

Allowed only with `(pointer: fine)` and motion allowed; off on touch and with Reduced Motion. They never carry meaning.
- Lamp light: a soft warm spot that follows the pointer on ink sections, set with one custom property on the section background (no blur filter). Both this and the button pull live in `PointerFx` (src/components/page/), mounted once in App.
- Box renders turn toward the pointer and open on hover.
- City photos shift at most 6px; a small label may follow the cursor over a photo link.
- Primary buttons may pull toward the pointer by at most 4px.

## Motion and the box (every page)

The homepage story sets the style; every page reuses its pieces from `src/components/page/`:

- `PageHeader`: the title, one plain line, the page's main action up front (`actions`), and optionally `art` beside it.
- `RuleList`, `ScrollProgress`, `EASE_OUT` in `motion.tsx`: open rule columns (instead of cards for lists of ideas; the columns follow the number of items) and the coral progress bar.
- `RouteLeg`: put it where a divider line would go between cities. It draws the dashed route from the Cities map with the real distance from the previous city ("1,360 miles from Boston"). Don't use plain horizontal rules between groups.
- `PackingList`: any list of what's in a box, ticked off like a packing slip. Add `packing--on-paper` on cream or paper.
- Plans are shipping labels (`.label` in Plans.css) stuck on a kraft sheet: postage square for the price, From and Ship to lines, a barcode drawn from the plan's id, and a "Best value" stamp in ink. Keep the slight tilt; it's what makes them look stuck on by hand.
- Thin lines stay only inside tables and the FAQ, where they separate rows people read across.
- No small label with a coral dash above headings, and no label that repeats the heading or the page's name in the nav. These read as generated.
- Don't group things in threes by habit. Use the number the content really has, and let lists be uneven (two values, four things in the box, a different number of makers per city).
- `BoxRender`: the wooden box from the homepage story, as pictures drawn from the same 3D model. It opens (`open`, or `openOnHover`), slides (`slide`) and, shut, can turn toward the cursor (`follow`). Use it where it shows something true about the page (a tier's size, a box being opened or shipped). It carries no words: anything a label would say goes in the text beside it. To redraw the pictures, open `/__box-studio` in the dev server, run `__shootAll()` in the console, then `node scripts/process-box-frames.mjs`.
- Every page ends with the same `.cta-band`: one question and the main action. People who just want to buy should never have to hunt.
- Motion is quick (0.5 to 0.8 s, ease `[0.16, 1, 0.3, 1]`), plays once, and never blocks reading or clicking. Reduced Motion turns it off.
