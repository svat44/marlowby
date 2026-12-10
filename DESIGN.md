# Marlowby design system

Use the existing red carton, city-specific goods and city photography to explain a monthly subscription. Preserve the scroll opening and interactive unboxing: these demonstrate the product, rather than decorate it.

- Typography: Bodoni Moda for upright editorial headings; Fraunces (--editorial-italic) for all italic accents and for the whole week section (ProductChapters); Manrope for body text and controls. Use the shared variables in src/styles/tokens.css. Avoid additional type families.
- Color: paper #f7eee1, ink #11110e, night #12100e, red-orange #e73e18 and cobalt #193de4. White text on red under 18px sits on --editorial-red-deep (#c93412, 5.3:1); white on #e73e18 is only 4.1:1. Keep text contrast at WCAG AA or better.
- Effects: no radial halos, glows, repeating stripes, bounce easing or looping decorative animation. Glass stays on navigation and its controls.
- Copy: no small kicker labels above headings, no zero-padded numbered labels ("01", "03 / 06") and no two-part slogans ("Same doorstep. Different world."). A heading says what the section is; real data (dates, coordinates, counts) goes below it.
- Materials: frosted navigation is intentional. Content and product controls use solid surfaces. Do not spread glass to cards and every section.
- Shape: rounded floating navigation; 8px action buttons; 12px grouped content. Circular product hotspots identify physical objects. Do not turn all content into pills.
- Type scale: controls and metadata should generally be at least 13px; main body copy 16px or larger. Decorative text printed on artwork is separate from interface text.
- Motion: retain scroll storytelling, carousel movement and lid/product transitions. Keep CTAs stationary and provide reduced-motion alternatives.
- Copy: name the city, contents and action. Explain that city selection previews sample boxes; the subscription visits a different city each month. Avoid invented endorsements and vague promises.
- Layout: supporting pages share typography and carton art, but keep layouts appropriate to their purpose: comparison tables for plans, steps for how it works, forms for signup, expandable lists for contents.

Reference: https://impeccable.style/slop/ . Its flags require design judgment; the approved palette, serif type and large opening headline are intentional brand choices.
