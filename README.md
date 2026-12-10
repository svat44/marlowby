# Marlowby

The current city-box website: React, TypeScript, Vite, Anime.js and Motion.

## Run locally

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the address printed by Vite. The site works on its own. To turn on accounts, checkout and the dashboard, also start the demo API in a second terminal (see [backend/README.md](backend/README.md)):

```sh
cd backend
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # macOS/Linux: .venv/bin/python
.venv/Scripts/python run.py
```

Vite forwards `/api` to it on port 5000. For the presentation (no internet needed): `npm run build`, then `npm run preview` in one terminal and `python run.py` in `backend/` in another. If the API isn't running the site falls back to its local checkout demo. To check and build:

```sh
npm run build
npm run preview
```

## Current experience

- Home: choose a city or Surprise me, then scroll through the red-carton opening into city photography and interactive unboxing.
- Cities: swipe the gallery and expand the selected city's packing list.
- Experience: select products and use the corner text control to close or reopen the lid.
- Supporting pages: plans, sample boxes, how it works, about, partners, checkout and credits.
- Accounts (with the demo API running): create an account or sign in, try the mock checkout, then open the dashboard to claim a city with a demo code and tick off challenges.
- Floating frosted navigation, rounded controls, responsive layouts and reduced-motion alternatives.

## Project map

- `src/routes/`: pages.
- `src/components/page/`: scroll story, carton, unboxing and shared page controls.
- `src/components/references/`: adapted carousel and magnetic button components.
- `src/data/`: sample cities, goods and plans.
- `src/styles/`: typography, colors, shared styles and glass surfaces.
- `src/lib/`: the API client and sign-in state.
- `backend/`: the Flask demo API (accounts, mock checkout, claim codes, challenges) and its tests.
- `public/`: images, fonts and existing box frames used by supporting pages.
- `docs/CREDITS.md`, `docs/licenses/`: sources and licenses.
- [PLAN.md](PLAN.md): current direction and remaining work.

## Scope

This is a student concept. The Flask API stores demo accounts in a local SQLite file; the mock checkout checks the fields and throws the card details away, so no payment is taken and no card is stored. Without the API the site falls back to a local-only checkout demo. Sample goods and partners are not evidence of actual inventory or partnerships.

For hosting, build `dist/` and configure unknown routes to serve `index.html`. Publishing to GitHub alone does not deploy the site.

The retired 3D journey, video recording tools, Blender drafts and superseded design instructions have been removed from the current branch. Earlier versions remain recoverable through Git history.
