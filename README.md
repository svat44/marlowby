# Marlowby

An animated React + TypeScript + Vite website for the Marlowby city-box student concept.

## Run it
```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open **http://127.0.0.1:5173/** on this workstation. The development server updates the browser when you save a file.

If npm is unavailable on PATH here:
```sh
node .tools/package/bin/npm-cli.js run dev -- --host 127.0.0.1 --port 5173
```

## Try the design
- **Home /?city=chicago**: choose one of six cities or use Surprise me. Scroll through Open a new world into the selected city's photograph and inline unboxing scene. Use the corner text control to close or reopen the lid.
- **Cities /cities?city=chicago**: drag the continuous gallery, use arrows or choose a city. The last city wraps to the first. Explore the box jumps to an expandable packing list; click a row for its description.
- **Experience /experience?city=seattle&open=1&item=seattle-3**: click products or use the four product tabs. Left/Right/Home/End work on tabs. Pack or reopen the selected city's box.
- **Journey /journey**: the preserved original 3D story.
- **Credits /credits**: asset, font, component and inspiration sources.

The design uses Anime.js for the large scroll timeline and object animation, Motion for transitions, React Bits Magnet for CTAs, and an adapted Watermelon carousel. Full-screen scenes use native scrolling. The operating system's reduced-motion preference provides a static alternative automatically. The former Simplify/Skip story toolbar has been removed.

City selections, expanded packing-list rows, and experience product/lid selections are reflected in the URL. Floating frosted navigation and rounded controls preserve the existing brand typography and cinematic story. No new assets or fonts depend on a CDN.

## Build
```sh
npm run build
npm run preview -- --host 127.0.0.1
```

The build includes TypeScript checking. Output is in dist/. A static host must route unknown paths to index.html for React Router deep links.

## Main files
| File | Purpose |
| --- | --- |
| src/routes/Home.tsx and Home.css | Editorial homepage and moving headline |
| src/components/page/ScrollVoyage.tsx and .css | Main native-scroll Anime.js timeline |
| src/components/page/UnboxingScene.tsx and .css | Shared red box, lid and product layers |
| src/data/cityProducts.ts | Four distinct illustrated goods for each city |
| public/media/products/ | 24 transparent WebP product assets |
| docs/ARTWORK_PROMPTS.md | Exact image prompts and asset paths |
| src/routes/Cities.tsx and Cities.css | City explorer and packing list |
| src/components/references/WatermelonCarousel.tsx | Adapted draggable city carousel |
| src/components/references/Magnet.tsx | React Bits magnetic CTA interaction |
| src/routes/Experience.tsx and Experience.css | Interactive product page |
| src/styles/editorial.css and tokens.css | Typography, colors and common controls |
| docs/FRONTEND_DESIGN.md | Reference observations and implementation decisions |
| docs/DESIGN_VERIFICATION.md | Checks performed and limits |
| docs/CREDITS.md | Works Cited and license notes |

The VoltAgent design reference is saved in docs/design-references/. Component licenses are retained in docs/licenses/.

**Scope:** this is a frontend concept. The existing signup is a demo and is not connected to the separate Flask account backend. It does not take real payments. Product artwork and destinations illustrate the idea; no goods have shipped.

Publishing this repository does not by itself configure website hosting or connect the Flask backend.
