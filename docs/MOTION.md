# Marlowby interaction motion

The supplied transition list is applied to existing interactions. The home carton and product scroll timelines are preserved.

| Reference effect | Where to try it |
| --- | --- |
| 3D tilt | Public plan cards and sample boxes with a mouse |
| Number pop-in | City-unlock reward; dashboard totals stay still |
| Text state swaps | Mobile Menu/Close, checking a box code, next city fact |
| Confetti burst | Redeem a city code successfully |
| Plus reveal / icon swap | Mobile menu plus becomes a close icon; product accordions rotate their plus |
| Success check / checkbox check | Tried products, missions and success toasts |
| Avatar hover | Public-page avatars; member avatars stay still |
| Card stack hover | The sealed city's existing product preview fans on hover |
| Error shake | Newly invalid fields after a pointer submission; existing error text remains |
| Input clear dissolve | Box-code clear control fades away after clearing; focus returns to the input |
| Skeleton reveal | The dashboard's lazy-load boundary shows placeholders while its code loads |
| Text reveal | Supporting page headings and selected marketing sections enter once |
| Shimmer / sheen | A single sweep on primary call-to-action hover, plus genuine loading placeholders |
| Dropdown morph | Mobile navigation expands from its menu button and reverses on close |
| Toast open/close | Dashboard feedback enters and exits along the same path |
| Like button | Want-to-go map hearts and city preference hearts |
| Learn-more hover | City exploration and footer-of-journey links |

Most interaction transitions use 160–220 ms and the existing `--ease-out` token. Toasts use Motion for a 250 ms entrance/exit. The city-unlock celebration is a one-off 900 ms effect. No extra animation dependency was added.

Mouse tilt is disabled for coarse pointers. New motion respects the device's reduced-motion preference and the dashboard setting. Keyboard navigation skips decorative entrance/error movement. Content stays visible if an observer or animation does not run. No synthetic loading delay is added.

The screenshot identifies effect names, not their full motion paths; these are Marlowby-specific interpretations rather than frame-matched recreations of the reel. Gooey blur and continuous shimmering text are represented by a clean plus morph and a brief sheen so reading and scrolling stay clear.

## Soft, immediate controls

Public action buttons use rounded ends and immediate press feedback, with a 160 ms release. Mobile menus, city-detail disclosures and dashboard dialogs appear fully visible immediately and settle from a near-full-size shape in 160 ms. No delayed opacity entrance is used on these opening controls. Native select menus remain native for keyboard and phone support.

## Member dashboard refinement

The member area uses 6px controls, 10px panels, a light sidebar and flat progress sections. Work Sans leads the interface; the wordmark keeps Young Serif. Frequent navigation, collection cards and numeric totals stay still. Pointer presses respond immediately with a restrained 140ms release; keyboard actions skip that movement. The public opening and scroll sequences are unchanged.
