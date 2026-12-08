# Marlowby: editorial scale and scroll storytelling

## Direction and precedence
The user's latest direction replaces the earlier restrained wood-box / small-motion approach on the three main screens. Follow the approved cream/red concept compositions, huge typography and full-screen motion. The original team DESIGN.md remains historical context; its no-heading-motion and original font restrictions do not govern these new screens.

## Sources reviewed
- [MANA Yerba Maté](https://en.manayerbamate.com/): visually observed nearly viewport-sized sans-serif words, cream backgrounds and illustrated/product staging. Branding extraction reported Neue Montreal 2020, cream #FEF7E6 and blue #2B3D73. Those are source observations, not Marlowby's exact tokens.
- [Messenger by Abeto](https://messenger.abeto.co/): visually observed an immersive illustrated 3D environment, character and dialogue panel. This is an interactive narrative reference, not evidence that its controls are scroll-based.
- [Corn Revolution / Resn](https://cornrevolution.resn.global/#testing): visually observed a large central seed, deep full-screen environment, strong display type and chapter presentation. Adapt the object scale and narrative hierarchy, not its branding or proprietary code.
- Approved Marlowby mockups: oversized editorial serif, red-orange carton, detached lid, floating goods, cream/ink/cobalt, giant city names over photography.
- [VoltAgent awesome-design-md](https://github.com/VoltAgent/awesome-design-md): downloaded before implementation, commit 7bbe41f49bf73c902d5825b4374976c3be3f3f62. Clay reference + MIT license retained in docs/design-references. This collection is design documentation, not an installable SKILL.md.

No source-site artwork or proprietary implementation was copied.

## Marlowby design tokens
These are intentional adaptations, not measured source-site values:
- Paper #f7eee1; ink #11110e; night #12100e.
- Red-orange #e73e18; cobalt #193de4.
- Bodoni Moda Variable for editorial titles and italic city names.
- Manrope for controls, captions and oversized story typography.
- Thin rules, generous whitespace, square buttons, circular product hotspots.
- Full-width stage; 3vw desktop / 5vw mobile content margins.
- Display text spans roughly 8–26vw, with phone-specific scaling.

## Screens and choreography
### Home
A one-screen editorial introduction with staggered line reveals and a large layered carton. Native scrolling then drives a 440svh desktop / 350svh phone story:
1. Giant OPEN A / NEW WORLD words move in opposite directions. The carton grows and its lid lifts across the viewport.
2. Coffee, cup, map and explorer card spread outward. A dark layer fades in behind SMALL FINDS / Big stories.
3. Objects exit. Chicago grows from a small rotated image into a full-screen destination. Its oversized title sweeps upward.
The ending leads into a horizontally moving headline, destination photography and a red invitation.

### Cities
Full-bleed central image with angled neighboring destinations, huge italic city name and a floating postcard. Directional swipe transitions cover almost the viewport width. Drag, arrows and named city buttons all select the same URL-owned city. Explore the box jumps to that selected city's contents below.

### Experience
Dark editorial product scene, red carton, reversible lid, numbered product hotspots and keyboard-operated product tabs. The same scroll story connects the objects to their destination. A final city invitation ends the page.

## Actual library/component use
- Anime.js 4.2.2: the full scroll timeline in ScrollVoyage.tsx and interruptible object/lid animation in UnboxingScene.tsx.
- Motion: scroll progress, directional gallery transitions, typography and product-copy transitions.
- React Bits Magnet: actual source in src/components/references/Magnet.tsx, used for CTAs. MIT + Commons Clause license retained.
- Watermelon Carousel Slider: adapted actual MIT source in WatermelonCarousel.tsx. Retains drag rotation, spring motion and swipe thresholds; a continuous repeated track replaces independent enter/exit cards. Adds semantic controls, URL state and reduced motion.
- Kokonut UI: reviewed interaction reference; no copied component.
- Apache ECharts: reviewed for future account statistics; no analytical chart exists here, so it is not bundled.

Source commits: React Bits c58b18c20c0ef0e22a22b01fec3ae2ff59f5d5e3; Watermelon db38cb4f26e41202c5785cc06961ea1e0ab5892c.

## Motion contract
Native document scrolling; no wheel interception or scroll trap. One Anime.js timeline owns the story layers; Motion only supplies its normalized progress. Timeline seek is reversible and muted, with effect cleanup for StrictMode and route changes. Only transform and opacity are animated.

OS reduced motion bypasses the scroll timeline and shows a static city composition. The former Simplify/Skip toolbar was removed at the user's request. No perpetual autoplay loop.

Gallery gestures have button alternatives. Product tabs support Left/Right/Home/End. Product hotspots disable when the box closes. City, expanded row, and experience product/lid state live in query parameters; invalid values use safe defaults. The homepage lid uses local state. Picking a city opens the box with that city's four goods, postcard, linked experience and scroll photograph.

## Assets and scope
New red carton, detached lid and sample goods are generated concept artwork, delivered as local WebP. City photos retain their Wikimedia attribution and licenses. Fonts are local; credits are available at /credits.

The original 3D journey remains at /journey and is lazy loaded. The scroll story is layered 2D artwork, not a rebuilt WebGL environment. Plans, sample boxes, signup and other existing routes remain available. Signup remains a frontend demo, without a connected Flask backend or real payment processing.
