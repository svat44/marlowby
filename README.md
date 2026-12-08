# Marlowby

The current city-box website: React, TypeScript, Vite, Anime.js and Motion.

## Run locally

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the address printed by Vite. To check and build:

```sh
npm run build
npm run preview
```

## Current experience

- Home: choose a city or Surprise me, then scroll through the red-carton opening into city photography and interactive unboxing.
- Cities: swipe the gallery and expand the selected city's packing list.
- Experience: select products and use the corner text control to close or reopen the lid.
- Supporting pages: plans, sample boxes, how it works, about, partners, demo signup and credits.
- Floating frosted navigation, rounded controls, responsive layouts and reduced-motion alternatives.

## Project map

- `src/routes/`: pages.
- `src/components/page/`: scroll story, carton, unboxing and shared page controls.
- `src/components/references/`: adapted carousel and magnetic button components.
- `src/data/`: sample cities, goods and plans.
- `src/styles/`: typography, colors, shared styles and glass surfaces.
- `public/`: images, fonts and existing box frames used by supporting pages.
- `docs/CREDITS.md`, `docs/licenses/`: sources and licenses.
- [PLAN.md](PLAN.md): current direction and remaining work.

## Scope

This is a student frontend concept. Signup is a demo; Flask accounts, subscription checks and mock checkout are not connected yet. No real payments are taken. Sample goods and partners are not evidence of actual inventory or partnerships.

For hosting, build `dist/` and configure unknown routes to serve `index.html`. Publishing to GitHub alone does not deploy the site.

The retired 3D journey, video recording tools, Blender drafts and superseded design instructions have been removed from the current branch. Earlier versions remain recoverable through Git history.
