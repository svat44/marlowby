# Marlowby design system

Use the existing red carton, city-specific goods and city photography to explain a monthly subscription. Preserve the scroll opening and interactive unboxing: these demonstrate the product, rather than decorate it.

- Typography: Bodoni Moda for upright editorial headings; Fraunces (--editorial-italic) for all italic accents and for the whole week section (ProductChapters); Manrope for body text and controls. Use the shared variables in src/styles/tokens.css. Avoid additional type families, apart from the kraft theme below.
- Color: paper #f7eee1, ink #11110e, night #12100e, red-orange #e73e18 and cobalt #193de4. White text on red under 18px sits on --editorial-red-deep (#c93412, 5.3:1); white on #e73e18 is only 4.1:1. Keep text contrast at WCAG AA or better.
- Effects: no radial halos, glows, repeating stripes, bounce easing or looping decorative animation. Glass stays on navigation and its controls.
- Copy: no small kicker labels above headings, no zero-padded numbered labels ("01", "03 / 06") and no two-part slogans ("Same doorstep. Different world."). A heading says what the section is; real data (dates, coordinates, counts) goes below it.
- Materials: frosted navigation is intentional. Content and product controls use solid surfaces. Do not spread glass to cards and every section.
- Shape: rounded floating navigation; 8px action buttons; 12px grouped content. Circular product hotspots identify physical objects. Do not turn all content into pills.
- Type scale: controls and metadata should generally be at least 13px; main body copy 16px or larger. Decorative text printed on artwork is separate from interface text.
- Motion: retain scroll storytelling, carousel movement and lid/product transitions. Keep CTAs stationary and provide reduced-motion alternatives.
- Copy: name the city, contents and action. Explain that city selection previews sample boxes; the subscription visits a different city each month. Avoid invented endorsements and vague promises.
- Layout: supporting pages share typography and carton art, but keep layouts appropriate to their purpose: comparison tables for plans, steps for how it works, forms for signup, expandable lists for contents.

## Kraft and forest theme (preview)

Home, Cities, Sign in and the signed-in dashboard use this theme. Other public pages retain their existing palette until separately revised.

- Opening hierarchy: the large “Open a new world” headline leads, followed by the approved “Small finds. Big stories.” slogan, then the city selector and coordinates. Keep the slogan grouped with the selector and clear of the carton.
- Product storytelling: each animated item has a name, a short bold introduction, its full description, and a separate paragraph explaining its place in the Marlowby experience. Keep the existing scroll motion and distinguish sample concepts from confirmed products.

- Typography: Young Serif for headings and display numbers; Work Sans for body text and controls. Young Serif has a single weight and no italic, so the theme turns off synthesized bold and italic (`font-synthesis: none`) and sets accents upright.
- Color: paper #f3ead8, ink #1f2a22, forest #2f6b4f, mustard #d9a521, night #16201a. Ink on paper is 12.4:1, forest on paper 5.3:1, mustard on night 7.4:1 and ink on mustard 6.6:1. Mustard is never text on paper (1.9:1): it is an accent there, and the accent color on dark surfaces. Where mustard has to read as text on a light card (the postcard stamp), use #8a6a10.
- Where it lives: src/styles/theme-kraft.css maps the editorial variables for the home preview (Home puts `.theme-kraft` on `<html>` while it is open). The dashboard's tokens and styles are in src/routes/dashboard/app.css and games/games.css, and every rule there is scoped under `html.dash-theme`, so nothing leaks into the public pages. Keep new dashboard rules scoped the same way.
- Member dashboard: pale neutral #f7f8f6 ground, white content surfaces, light sidebar and restrained forest actions. Work Sans leads headings and controls; Young Serif stays on the wordmark. Controls use 6px corners and panels 10px. Prefer flat sections and separators over nested cards. The scoped refinements live in src/routes/dashboard/home-layout.css. Public marketing pages retain their existing type and motion.
- Games: P or Esc pauses, and the game pauses itself when the window loses focus. The sound toggle is remembered. Reduced motion (the device setting or Settings → Reduce motion) turns off screen shake and animated card flips, and cuts particles to a third. Every game is playable by keyboard; Pin Drop and Postcard Pairs are fully playable without a pointer.

Reference: https://impeccable.style/slop/ . Its flags require design judgment; the approved palette, serif type and large opening headline are intentional brand choices.
