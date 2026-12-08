# Design verification

Verified locally in Chrome on December 7, 2026, after the city picker, matched carton, photo upgrade and continuous carousel refinement.

## Build
- TypeScript checking and Vite production build passed.
- Primary JS bundle: approximately 406 kB / 135 kB gzip.
- The existing 3D journey remains lazy loaded; its existing room worker is separate.
- git diff --check passed.

## Desktop browser
- Homepage composition inspected in closed/open states: matched carton/lid, clear tap target, six city choices and four products per city.
- All six homepage selectors exercised; all 24 corresponding product images loaded, with matching URL, postcard and experience link. City selection survives reload; homepage lid intentionally starts closed after reload.
- Scroll opening and exploded dark scene visually inspected. Headline overlaps only the box edge. Foreground Small finds / Big stories has stronger contrast; selected-city goods and photo replace the former fixed Chicago content.
- Reverse scrolling verified against actual changing layer transforms.
- Simplify/Skip story toolbar removed; its absence checked in the rendered page.
- Continuous city gallery: named selectors, next button, Santa Fe → Boston wraparound, actual pointer drag (Chicago → Austin), and ArrowRight (Austin → Seattle) verified. URL reflects selection. The prior implementation's reload/back behavior was tested before this refinement.
- Packing-list rows: Boston coffee description expands and collapses; URL detail=0 added/removed.
- Experience: selected city carries from homepage. End key selects the fourth product and its description. Closing disables all four product controls. Prior product click/reopen behavior was also tested before this refinement.
- Credits page exposes the actual component and inspiration sources.
- Final fresh homepage reload reported no console errors. A React 18 image-priority attribute warning found during QA was corrected and retested.
- No broken loaded images or horizontal document overflow in the checked main screens.

## Phone layouts
- 390 × 844: homepage city picker and changed products inspected. Scroll story, city gallery and experience also inspected in the preceding redesign.
- Native vertical scrolling and menu navigation exercised.
- 320 × 760: homepage picker, New Orleans goods and city carousel inspected. No horizontal document overflow or failed loaded images. Carousel pointer drag and keyboard navigation work at this width.
- Temporary viewport overrides reset before leaving the page open.

## Source and accessibility review
- System reduced motion disables object movement, story timelines and transition effects by source review. OS-level media preference emulation was not exercised in this pass.
- Native scrolling is not intercepted. The page-level Skip to content accessibility link remains; the story toolbar was removed at the user's request.
- Gallery gestures have named buttons; product tabs support Left/Right/Home/End.
- Visible focus, labelled controls and live selection announcements are present.
- New artwork has dimensions and decorative alt text; meaningful city photos have descriptive alt text.
- Animation targets are transforms and opacity. No perpetual autoplay loop.
- Font and artwork assets are local; component licenses and photo credits are retained.
- Physical touchscreen swipes, low-end device frame rates and non-Chrome browsers were not tested.

The original 3D journey and entire existing signup flow were not re-audited. The frontend is not connected to the separate Flask backend and has no real checkout. Changes remain local; not committed, pushed or deployed.

## Continuous journey update
The homepage now begins with Open a new world, a compact destination select, and Surprise me. Random selection excludes the current city and persists in the URL. The existing Anime.js scroll sequence remains the centerpiece; it flows into the shared Meet your next obsession scene with the selected city's photograph, four interactive products, expandable contents and plans. The duplicate opening hero and repeated scroll story were removed. /experience remains a direct entry to the same shared component.

Desktop and 390px phone checks: destination selection, random selection, persistent city at the inline experience anchor, opening/explosion scenes, matching product imagery, no horizontal overflow, no failed loaded images and no console errors. Fixed a nested scroll area that let focused controls displace the cinematic layers. TypeScript and production build pass. Flask integration remains separate and is not implemented by this design update.

## Apple-inspired material refinement

Installed the requested [apple-design skill](https://github.com/dickwu/apple-design-skill) into the local Codex skills directory. Applied its material guidance through `src/styles/glass.css`: floating frosted navigation, a rounded destination picker, pill-shaped active controls, and softly grouped content instead of divider lines. Existing typography, colors, city imagery and cinematic animations are retained. This is a CSS web interpretation, not native Apple Liquid Glass.

Backdrop blur is limited to navigation and the destination picker. Product imagery stays unfiltered. Reduced-transparency, increased-contrast and unsupported-backdrop-filter cases receive opaque surfaces; these fallbacks were reviewed in source, not tested with OS preference changes.

Production build and TypeScript pass. Desktop appearance inspected. At 390 × 844, verified the menu opens, its experience link closes the menu and navigates to the unboxing scene, and product controls fit in two columns. No horizontal document overflow. Restored the normal desktop viewport and left the homepage preview open.
