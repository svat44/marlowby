# Building a page

Marlowby is a monthly subscription box. Each month a subscriber gets a box of local goods, small-business products and a cultural experience from a different U.S. city. Audience: adults 22 to 45 who like travel, food, gifts and supporting small businesses; some buy it as a gift. The site is a student team entry for the BPA Website Design and Development event. Official slogan, verbatim: "Marlowby: Explore Your City, One Box at a Time."

Stack: Vite + React 18 + TypeScript, react-router-dom (v6), `motion/react` for animation, plain CSS files.

Visual rules are in `docs/DESIGN_RULES.md`. Follow them.

## Existing pages

| Route | Component | Notes |
| --- | --- | --- |
| `/` | `src/routes/Home.tsx` | Home story |
| `/how-it-works` | `src/routes/HowItWorks.tsx` | |
| `/plans` | `src/routes/Plans.tsx` | Sample tiers |
| `/cities` | `src/routes/Cities.tsx` | Featured cities |
| `/partners` | `src/routes/Partners.tsx` | Sample partner profiles |
| `/about` | `src/routes/About.tsx` | |
| `/subscribe` | `src/routes/SignUp.tsx` | Sign-up demo form |
| `/boxes` | `src/routes/PastBoxes.tsx` | Previous city boxes |
| any other | `src/routes/Upcoming.tsx` | "Page not found" catch-all |

`/journey` redirects to `/`. `src/routes/Journey.tsx` exists but is not routed.

Sample data lives in `src/data/`: `plans.ts`, `partners.ts`, `pastBoxes.ts`.

## Honesty rules

These are strict. They come from the team's product brief (see `PRODUCT.md`).

- Tier names, prices, featured cities and partner businesses are NOT decided yet. Use clearly labelled sample content. Put a visible note on the page, e.g. "Sample plans for illustration. Final pricing coming soon."
- Never invent testimonials, quotes, reviews, ratings, subscriber counts, press mentions or statistics.
- Never name a real business as a partner. Describe partners by kind ("a family bakery", "an independent coffee roaster") and the city.
- No real payment: sign-up is a front-end form with validation and a confirmation screen only.

## Shared building blocks

Use these; they already exist.

- `src/components/page/PageHeader.tsx` exports `PageHeader({ eyebrow, title, lede, note?, actions?, art? })`, the standard page top: chapter label, h1 with rising words, one line, the page's main action (`actions`) and optional `art` (usually a `BoxRender`). Use it once at the top of each page.
- `src/components/page/motion.tsx` exports `Words`, `Chapter`, `Reveal`, `RuleList` and `ScrollProgress`; `src/components/page/BoxRender.tsx` exports the wooden box pictures. See docs/DESIGN_RULES.md, "Motion and the box".
- End every page with a `.cta-band` (title in `.cta-band__title`, buttons in `.cta-band__actions`; use `btn--ink` for the outlined button on cream).
- `src/components/page/usePageTitle.ts` exports `usePageTitle(title: string)`: sets `document.title` to "<title> · Marlowby" and scrolls to top on mount. Call it first in each page component.
- `src/styles/page.css` (imported globally) gives you:
  - `.page`: outer section, warm ink background, padding `8rem var(--gutter) var(--section)`.
  - `.page__section`: vertical rhythm between sections, `margin-top: clamp(3rem, 6vw, 5rem)`.
  - `.page__h2`: section heading in the heading font.
  - `.page__grid-2`, `.page__grid-3`: responsive grids that collapse to one column on small screens.
  - `.card`: flat cream card, ink text, radius `var(--radius-lg)`, `var(--elev-1)`.
  - `.card--dark`: `var(--ground-raised)` card with cream text.
  - `.page__note`: small muted note.
  - `.page__actions`: row of buttons with gap.
- Buttons: `className="btn btn--primary"` (coral, the one main action per view) and `"btn btn--ghost"` (outlined).
- `src/components/Icons.tsx` exports `ArrowRight` (an inline svg) for "go" buttons.
- Colors as CSS variables: `--ground` (ink page), `--ground-raised`, `--ink`, `--ink-muted`, `--cream`, `--cream-muted`, `--paper`, `--coral`, `--coral-ink` (coral text on cream), `--kraft`, `--gold`, and tints via `rgb(var(--cream-rgb) / a)` and friends (see tokens.css). Fonts: `--font-heading` (Charger Pro Extended at `--heading-weight`), `--font-body` (Trueno, also for small labels at 600). No monospace in the interface. Steps: `--step--1` through `--step-4`.
- Entrance animation (optional, keep it calm): `motion.div` with `initial={{ opacity: 0, y: 12 }}`, `whileInView={{ opacity: 1, y: 0 }}`, `viewport={{ once: true, amount: 0.3 }}`, `transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}`. No blur, no bounce.

## Writing

Sentence case for headings and buttons. Buttons start with a verb ("See plans", "Start my box"). Plain, warm, curious, local. Short paragraphs. Never use "we" in error messages.

## Accessibility

Real headings in order: one h1 from PageHeader, then h2, h3. Lists as `<ul>` or `<ol>`. Every form field has a visible `<label>`. Text contrast: cream on ink, coral on ink and ink on cream are fine; never put coral text on cream (use `--coral-ink`). Touch targets at least 44px tall.

## Creating a page

Create only the files the page needs: usually `src/routes/<Page>.tsx`, `src/routes/<Page>.css`, and maybe `src/data/<name>.ts`. Export the page component as the default export. Call `usePageTitle` first, and use one `PageHeader` at the top.

## Wiring a new page

1. Add the route in `src/App.tsx`, inside `<Routes>`, above the `path="*"` catch-all.
2. If it is a top-level page, add a `NavLink` in `src/components/Nav.tsx`.
3. Add a `Link` in `src/components/Footer.tsx`.

## Before you finish

Run `npx tsc -b --noEmit` in the repo root and fix any errors. Then check the page in the browser at desktop and phone widths: no horizontal scroll, and keyboard focus is visible.
