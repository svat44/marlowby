# Marlowby: instructions for Claude

Marlowby is the official website for a monthly city subscription box, built as a student team entry for the BPA Website Design and Development event (Vite + React + TypeScript, react-router, Motion, plain CSS). Submission deadline: April 1, 2027.

## Read before changing UI or copy

- PRODUCT.md (brand, audience, honesty rules)
- docs/DESIGN_RULES.md (current visual rules; wins over DESIGN.md where they differ)
- docs/PAGE_GUIDE.md (how pages are built and wired)

## Non-negotiables

- In UI code (CSS, page and overlay components), colors and other values come only from the tokens in src/styles/tokens.css. No hard-coded colors or fonts. 3D scene materials, lighting and canvas textures under src/components/journey/ are exempt.
- Team fonts only: Charger Pro Extended for headings (700, sentence case; 900 uppercase only for the MARLOWBY wordmark); Trueno for body text and ledes; DM Mono for small labels. No serif in the interface (Literata is only for text inside the 3D scenes), and no italics.
- Every page reuses the homepage's motion kit and box (src/components/page/: PageHeader, motion.tsx, MiniBox) and ends with the `.cta-band`. Don't invent new effects or layouts per page.
- Flat UI: no backdrop-filter or glassmorphism, no gloss gradients, no blur effects on interface elements, no pill shapes. (Blur, bloom and fog inside the 3D scenes and the footage hand-off are fine.)
- Sentence case for headings and buttons.
- Never invent testimonials, quotes, reviews, ratings, subscriber counts, press mentions or statistics. Never name a real business as a partner.
- Sample content (plans, prices, cities, partners) must be labelled as sample on the page.
- Keep accessibility: labelled form fields, visible focus styles, 44px minimum touch targets, reduced-motion support.
- Third-party models and assets: credit them in docs/CREDITS.md and in the on-page 3D credits.

## Workflow

- Before committing, run `npx tsc -b --noEmit` and check the changed page in the browser.
- Keep commits focused: one change per commit.
- Pull before starting work. Two people commit to main, so expect changes you did not make.

## 3D camera work

- docs/CAMERA_SPEC.md is the spec for the 3D camera work. Read it before changing camera behavior.
