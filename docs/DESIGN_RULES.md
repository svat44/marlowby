# Design rules (current)

These rules are the current look of the site: flat, Material-style, rectangular, with serif headings. They replace the earlier extended-uppercase display headings and the brief glossy/glass experiment. Where DESIGN.md disagrees, this file wins.

Marlowby is a monthly city subscription box. The site is built with Vite + React + TypeScript and plain CSS files.

The palette stays as it is (deep teal, coral, cream, ink). Shapes stay rectangular (`--radius` 4px, `--radius-lg` 6px). Headings use `--font-heading` (a serif, Literata, at weight 500).

The look is FLAT, in the spirit of Material Design: solid colors, crisp edges, no sheen, no frosted glass, and elevation (shadow) only where something truly sits above the page.

## Tokens

Defined in `src/styles/tokens.css`. Use the variables; do not hard-code values.

REMOVED tokens must not be used anywhere: `--gloss`, `--gloss-soft`, `--edge-light`, `--glass-bg`, `--glass-blur`, `--shadow-1`, `--shadow-2`.

NEW tokens:
- `--elev-1: 0 1px 2px rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15);` resting elevation for cards and for controls that float over 3D scenes or video.
- `--elev-2: 0 1px 3px rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15);` raised: hover on a card that is clickable.
- `--surface-float: #0a3634;` solid dark teal surface for controls that float over 3D or video.
- `--outline: rgb(243 233 215 / 0.32);` 1px outline color on dark surfaces.
- `--state-hover: rgb(243 233 215 / 0.08);` and `--state-press: rgb(243 233 215 / 0.14);` the Material "state layer": a flat tint added on hover/press for controls on dark surfaces.
- `--ease-standard: cubic-bezier(0.2, 0, 0, 1);`

## Rules

1. Delete every `background-image: var(--gloss...)`, every `backdrop-filter` and `-webkit-backdrop-filter`, and every use of `--edge-light`, `--glass-*`, `--shadow-1`, `--shadow-2`. Do not leave empty declarations.
2. Controls floating over 3D or video (play/skip buttons, city buttons, caption boxes, rail labels, credits box, the scrolled nav bar): `background-color: var(--surface-float); box-shadow: var(--elev-1);`. For outlined variants, use `box-shadow: inset 0 0 0 1px var(--outline), var(--elev-1);`. On hover, add the state layer with `background-image: linear-gradient(var(--state-hover), var(--state-hover));` (a flat tint, not a sheen).
3. Filled buttons (coral, cream): solid color, NO shadow at rest (Material filled buttons are flat). Hover: the existing hover color, or the state layer. Press: `--state-press`.
4. No hover lift. Remove `transform: translateY(...)` on hover. Press may keep `transform: scale(0.98)`.
5. Cards on flat backgrounds: solid color, `box-shadow: var(--elev-1)`, no gradient. Cards that are not clickable get no hover change.
6. No gradients on controls or cards. Full-screen readability scrims behind captions on 3D scenes (wide, soft gradients over the whole stage) may stay; they are not decoration.
7. No blur anywhere: no `filter: blur(...)` in animations, no blurred entrance effects. Entrance animations are a plain fade plus at most a 12px upward move, 0.4 to 0.6s, `var(--ease-standard)`.
8. Text-shadow is allowed only on text that sits directly on a moving 3D scene or video, for legibility.
9. Transitions: 0.2s `var(--ease-standard)` on background-color, box-shadow, color.
10. Keep accessibility: focus styles, aria attributes, reduced-motion rules, 44px touch targets.

## Type

- Headings: `var(--font-heading)` weight 500, sentence case.
- Body and controls: `var(--font-body)` (Trueno), weight 400 for body, 600 for controls.
- Small labels (eyebrows, coordinates, chapter tags): `var(--font-mono)` (DM Mono), small, uppercase is fine, letter-spacing at most 0.12em.
- `--font-display` (Charger Pro Extended) is only for the MARLOWBY wordmark and printed box art.
- No other fonts. No italic display headings.
