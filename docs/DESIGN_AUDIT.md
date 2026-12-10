# Impeccable audit — December 10, 2026

## Follow-up: official scanner

`npx impeccable detect src/` reports 0 anti-patterns. `npx impeccable detect` against the running site passes on Plans, Sample boxes, How it works, Partners, About, Credits, Subscribe, Sign in, Dashboard and the 404 page.

Fixed in this pass:
- Removed kicker labels above headings (Cities, Experience, dashboard cards and section heads). Where a label was the card's only name (Monthly find goal, Daily city question), it is now the heading.
- Removed zero-padded numbered labels: the home hero chapter counter, the city carousel counter and city buttons, the Cities and Experience product lists and tabs, the unboxing scene badges and How it works step numbers. The week section shows "Day 7", not "07".
- Rewrote two-part slogans as single sentences: "Small finds from afar.", "Which city will you open first?", "Choose your box and we'll pick the city.", "A new city each month, sent to your door.", "Credits and sources".
- The curved red underline is drawn with an SVG mask instead of a border on a rounded box; the week section's product names are h2 under an h1 on the Experience page; dimmed How it works steps keep 4.5:1 contrast; the cardboard behind the plan labels is a surface, not a rounded card; list items wrap without single-word last lines.

Still reported on Home, Experience and Cities:
- italic-serif-display: the large Fraunces italic accents, chosen as the italic face for the site. Kept pending a decision.
- buried-raster (Home): the box objects and city photo start at opacity 0 and fade to full opacity while scrolling; checked in the browser.
- low-contrast advisory (Home): the week section's intro line, caught mid-fade while scrolling; at rest it is above 11:1.

Checked the whole site (public pages, sign-in, checkout, dashboard and its six sections, all three games) against the 68-rule Impeccable slop catalog (impeccable.style/slop) and its audit areas: accessibility, performance, theming, responsive behavior and implementation integrity. The `npx impeccable detect` scanner could not be run in this session, so the same rules were applied with scripted source scans and in-browser checks at 1280×800 and 390×844, signed in and signed out.

## Fixed

- Contrast: the Credits call-to-action title was cream on cream (1.4:1); white text on the brand red (4.1:1) now sits on deep red (5.3:1).
- Typography: interface text below 13px raised to 13px; letter spacing tighter than -0.04em eased; wide tracking on labels reduced; italic serif text from the merged sign-in, checkout and dashboard pages now uses Fraunces instead of a browser-faked Bodoni italic.
- Effects: removed radial halos and glows, repeating stripe patterns, bounce easing in the games, looping decorative animations (bobbing, twinkling, pulsing, flame) and blur glass outside navigation; removed colored side and top stripes on rounded dashboard cards.
- Layout: long lines capped near 70 characters (checkout notice, Credits, dashboard text, photo note); "Where to next?" no longer touches the edge on phones; footer links on the home page are 44px tall; checkout checkboxes are 24px.
- Accessibility: Cities accordion buttons no longer point `aria-controls` at panels that are not rendered; invisible decorative layers no longer sit on top of text for pointer input; the input focus ring is stronger.
- Performance and integrity: removed the unused Charger Pro and Trueno fonts (six font files); the Deep Dish Drop canvas uses Manrope; Fraunces credited with its license in docs/licenses.

## Intentional and kept

- Decorative text printed on stamp artwork (aria-hidden) is smaller than 13px.
- Glass on the navigation bar and dashboard sidebar, top bar and icon buttons, per DESIGN.md.
- The Sign in button's loading sweep, which only runs while a request is in progress.
- Brand choices DESIGN.md already protects: the cream palette, serif display type, the large opening headline, and the Fraunces italic accents.

## Checked and passing

No script errors, broken images, skipped heading levels, missing labels or accessible names, duplicate ids, page-level horizontal overflow, justified text or low-contrast body text on any route at either size. Production build, TypeScript and the 19 backend tests pass.

# Public-page design review — December 8, 2026

Continued the prior typography, palette, red-carton and responsive-layout cleanup. Reviewed public route source and the Impeccable checklist.

## Changes in this pass

- Preserved the requested frosted navigation; removed backdrop blur from the destination picker and simplified repeated rounded content/control groups.
- Removed active magnetic CTA and pointer-following decoration.
- Enlarged remaining small experience/city/story interface labels and eased compressed heading tracking.
- Replaced generic unboxing copy with the selected city's box and a concrete subscription action.
- Added a proper h1 on the standalone experience while retaining h2 within the homepage.
- Added DESIGN.md so future changes use the current system rather than obsolete directions.

## Verification and limits

Production build passed. At 390px, checked public routes for document overflow and broken loaded images: home, cities, plans, sample boxes, how it works, partners, about, signup, credits and experience. No problems found in those checks. Visually inspected mobile home, how it works, signup and experience, plus desktop New Orleans experience and About. This is not a full WCAG audit or a claim that every interaction was retested. Browser automation intermittently detached; desktop coverage was more limited than mobile coverage. No deployment or push in this pass.

## Remaining integration work

The separate full Flask backend already includes accounts, subscriptions, claims, challenges, XP, stamps, journal and leaderboard routes. React still uses a demo signup and static data. Connect its forms and member pages to Flask, and reconcile the four seeded backend cities with the six frontend destinations before presenting a connected experience.

The user's separate learningcenter/.venv/learn.py exercise stops at claim-code generation. Its next function is account-bound claim redemption. The generator also needs bytes for SHA-256, the assigned_user_id field, and removal of the nonexistent code model argument. Pending subscriptions are currently rejected by its activator. These are practice-file findings, not missing features in the separate full backend; the practice file was not modified.
