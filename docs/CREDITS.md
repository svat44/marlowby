# No longer shipped

Removed from `public/media/` because no page uses them: `nyc-play*.mp4`, `intro-plate-*.webp`, `about-plane.webp`, `unboxing/*` and `editorial/{box,lid}.webp`, and the components `CityPhoto` and `RouteMap` (the U.S. state-outline map, drawn from us-atlas and the U.S. Census Bureau's boundary files). Their credit entries stay below as a record, and the files are in Git history. Fill in the footage owner and permission before using it again.

# Interactive design additions (December 2026)

- Latest matched carton: `public/media/editorial/box-pair-v2.webp`, generated with the built-in OpenAI image tool. Base and lid are display crops from one transparent sheet, so perspective and footprint match.
- City-specific goods: `public/media/products/{city}-{1–4}.webp`, 24 individual 627px transparent cutouts from six generated sheets. Concept packaging and maps are illustrative, not actual inventory or navigation resources. Exact prompts and original paths: `ARTWORK_PROMPTS.md`.
- Higher-resolution photo variants: `*-hd.webp`, 3200px wide for Boston, Chicago, New Orleans, Seattle and Santa Fe; 2000px for Austin, limited by its source. Chicago now uses Matthew T Rader's dusk photograph below. Resized/converted without enlargement.

- `public/media/unboxing/{coffee,cup,map}.webp`: generated with OpenAI image generation for this Marlowby concept. Prompts requested isolated, transparent product illustrations: Chicago coffee packaging, a cream/cobalt ceramic cup, and a folded Chicago map. These represent fictional sample goods, not actual inventory or partnerships. Converted to 600 × 600 WebP with transparent padding. AI-assisted implementation: OpenAI Codex.
- `public/media/editorial/{box,lid}.webp`: OpenAI-generated red-orange Marlowby carton and separate lid. The lid was generated using the approved homepage concept as a reference. Converted to transparent WebP. The original wooden box remains on older routes; the new main screens use this red carton.
- The new screens reuse the Wikimedia city photographs credited below. Public credits are available at `/credits`.
- Animation engine: [Anime.js](https://github.com/juliangarnier/anime), version 4.2.2, MIT license. Existing Motion remains in use for photo and content transitions.
- Design reference: [VoltAgent awesome-design-md](https://github.com/VoltAgent/awesome-design-md), Clay reference, MIT license. A copy and license are in `docs/design-references/`.
- [React Bits Magnet](https://github.com/DavidHDev/react-bits/blob/c58b18c20c0ef0e22a22b01fec3ae2ff59f5d5e3/src/ts-default/Animations/Magnet/Magnet.tsx), David Haz: actual source used for magnetic CTA buttons. License: MIT + Commons Clause, preserved in `docs/licenses/ReactBits-LICENSE.md`.
- [Watermelon Carousel Slider](https://github.com/WatermelonCorp/watermelon-platform/blob/db38cb4f26e41202c5785cc06961ea1e0ab5892c/src/data/contents/animated-components/carousel-slider/original.tsx): MIT source adapted into the city carousel. Drag rotation, threshold handling and spring motion informed the adaptation. A continuous repeated track now replaces independent enter/exit slides. License retained in `docs/licenses/Watermelon-LICENSE.txt`.
- Type: Bodoni Moda (SIL OFL, `docs/licenses/Bodoni-Moda-OFL.txt`), Fraunces (SIL OFL, `docs/licenses/Fraunces-OFL.txt`) and Manrope (SIL OFL, `public/fonts/Manrope-OFL.txt`).
- Visual/motion references: [MANA](https://en.manayerbamate.com/), [Messenger / Abeto](https://messenger.abeto.co/), [Corn Revolution / Resn](https://cornrevolution.resn.global/). No site artwork or proprietary source copied.
- [Kokonut UI](https://kokonutui.com/) was reviewed as an interaction reference. [Apache ECharts](https://echarts.apache.org/) was reviewed for future data views; neither has a copied/bundled component here.

# Box frame credit

The wooden box frames (removed from `public/media/box/` once the red carton replaced them everywhere; they remain in Git history) were derived from Wooden box by PrafullSingh (CC BY 4.0): https://sketchfab.com/3d-models/wooden-box-fcfae1d44a6f4b75b5f393dd374f21bf . Simplified, textured and rendered into frames. The retired 3D journey models and videos have been removed.

# City photo credits

From Wikimedia Commons, one per sample city. License and author were read from each file's Commons page and are shown beside the main photographs and on `/credits`. Original downloads are retained in `assets-src/city-photos/`, outside the repository. `scripts/process-city-photos.mjs` makes the smaller variants; `scripts/upgrade-editorial-media.mjs` prepares the newer high-resolution copies.

- [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
  ask for credit and a note of what changed, and a changed copy has to be shared under the same license.

| Files in `public/media/cities/` | Original | Photographer | License | What we changed |
|---|---|---|---|---|
| `boston-*.webp` | [Newbury Street Boston May 2018](https://commons.wikimedia.org/wiki/File:Newbury_Street_Boston_May_2018.jpg) | King of Hearts | CC BY-SA 4.0 | Resized to 480, 960 and 1600px wide; converted to WebP |
| `new-orleans-*.webp` | [Burgundy St, French Quarter, New Orleans, USA](https://commons.wikimedia.org/wiki/File:Burgundy_St,_French_Quarter,_New_Orleans,_USA2.jpg) | Diego Delso | CC BY-SA 3.0 | Resized to 480, 960 and 1600px wide; converted to WebP |
| `chicago-*.webp` | [Chicago at Dusk](https://commons.wikimedia.org/wiki/File:Chicago_at_Dusk.jpg) | [Matthew T Rader](https://matthewtrader.com) | CC BY-SA 4.0 | Resized to 480, 960, 1600 and 3200px wide; converted to WebP |
| `austin-*.webp` | [6th Street historic district Austin, Texas](https://commons.wikimedia.org/wiki/File:6th_Street_historic_district_Austin,_Texas.jpg) | Kenneth C. Zirkel | CC BY-SA 3.0 | Resized to 480, 960 and 1600px wide; converted to WebP |
| `seattle-*.webp` | [Pike Place Market Seattle](https://commons.wikimedia.org/wiki/File:Pike_Place_Market_Seattle.jpg) | Daniel Schwen | CC BY-SA 4.0 | Resized to 480, 960 and 1600px wide; converted to WebP |
| `santa-fe-*.webp` | [Santa Fe downtown](https://commons.wikimedia.org/wiki/File:Santa_Fe_downtown.jpg) | Daniel Schwen | CC BY-SA 4.0 | Resized to 480, 960 and 1600px wide; converted to WebP |

## To check

- A name stored inside the airplane file (`11803_Airplane_v1_l1.obj`) suggests it may have first come from
  somewhere else. We could not confirm that the uploader made it. Check this before submitting.
- `marlowby-box.glb`, used on the home page, has no entry here. Record where it came from.

## Not used

- "Elegant Residential Mansion (Photogrammetry)" by Real View is licensed CC BY-NC-ND 4.0. It is not in the
  project. The house on the page is our own design drawn in code; only the general style (pale walls, clay
  tile roof, dark window frames) was suggested by it.
- `mercedes-benz_slk_55_amg_2012.glb`: names inside the file point to it having been taken out of the video
  game Forza Motorsport 7, so the uploader may not have had the right to share it.
- `mercedes-benz_slk_55_amg.glb`: it carries the real Mercedes-Benz badge.
- `370_jay_st._brooklyn_new_york.glb`: not needed, since the city model already covers the area.

The shapes of the street, houses, trees, ramp, pop-up clouds, packing, sample goods and the backup room are drawn in code; the road, pavement, lawns, walls, stone and roofs wear the photographs listed below.

In the opening city scene, the Manhattan model supplies only the plain building blocks. The brickwork, windows,
rooms, shopfronts, rooftop details, street furniture, trees, steam, shadows, haze and sun rays are drawn by our
own code. The ground under the city is a real aerial photograph (below), so the land, the water and the view
out to the horizon are the real place. The invented mountains that used to stand on the horizon are gone.

# Photograph and texture credits

Filmed into the homepage story video. Shown on the page under "3D credits".

| File | Source | License | What we changed |
|---|---|---|---|
| `public/models/nyc-aerial.jpg`, `public/models/nyc-aerial-wide.webp` | USGS [National Map](https://www.usgs.gov/programs/national-geospatial-program/national-map) orthoimagery, `USGSImageryOnly` map service, Lower Manhattan, Brooklyn and the harbor | Public domain (U.S. government work) | Cropped and lined up with the city model's street plan; a land and water mask added to the wide picture; darkened and warmed in the scene for evening |
| `public/models/flight-ground.jpg` | USGS National Map orthoimagery, northern New Jersey | Public domain (U.S. government work) | Cropped; shown darkened and blue-tinted through gaps in the clouds |
| `public/textures/asphalt.jpg` | [Asphalt 02](https://polyhaven.com/a/asphalt_02), Poly Haven | CC0 | Colour evened out to match the scene; 1024px |
| `public/textures/concrete.jpg` | [Concrete Pavement](https://polyhaven.com/a/concrete_pavement), Poly Haven | CC0 | Colour evened out; 512px |
| `public/textures/lawn.jpg` | [Leafy Grass](https://polyhaven.com/a/leafy_grass), Poly Haven | CC0 | Colour evened out; 1024px |
| `public/textures/plaster.jpg` | [White Stucco](https://polyhaven.com/a/white_stucco), Poly Haven | CC0 | Colour evened out; 512px |
| `public/textures/shingles.jpg` | [Roof Slates 02](https://polyhaven.com/a/roof_slates_02), Poly Haven | CC0 | Made grey so each roof can be tinted; 512px |
| `public/textures/stone.jpg` | [Sandstone Blocks 05](https://polyhaven.com/a/sandstone_blocks_05), Poly Haven | CC0 | Colour evened out; 512px |
| `public/textures/siding.jpg` | [Wood Siding 005](https://ambientcg.com/view?id=WoodSiding005), ambientCG | CC0 | Made grey so each house can be tinted; 512px |

The aerial pictures were downloaded and lined up by a one-off script; to redo them, export the same areas from
the USGS map service and match the plan's water edges to the photograph's.

# Map data credits

The U.S. map on the Featured cities page (`src/components/page/RouteMap.tsx`) draws real state boundaries
rather than a hand-traced outline. The page credits it under the map.

| Data | Source | License | What we changed |
|---|---|---|---|
| Lower 48 state boundaries | [us-atlas](https://github.com/topojson/us-atlas) `states-10m.json`, made from the U.S. Census Bureau's [cartographic boundary files](https://www.census.gov/geographies/mapping-files/time-series/geo/carto-boundary-file.html) | Census data: public domain (U.S. government work). us-atlas package: ISC | Alaska, Hawaii and the territories left out; drawn with [d3-geo](https://github.com/d3/d3-geo) (ISC) in an Albers projection, in the site's colours |

# Footage

| File in `public/media/` | What it is | Source and permission | What we changed |
|---|---|---|---|
| `nyc-hero.mp4`, `nyc-hero.webm`, `nyc-poster.jpg`, `nyc-scrub.mp4`, `nyc-scrub-small.mp4`, `nyc-play.mp4`, `nyc-play-small.mp4` | Drone footage over New York City, the homepage opening | Supplied by the team and used with the owner's permission. **Still to fill in before submission: the owner's name, where it came from and the permission on record.** | Cut to 12 s and re-encoded at smaller sizes; `nyc-play*` is smoothed from 25 to 50 frames a second (`scripts/encode-play.mjs`) so it does not step when played slowly |
| `splash/splash-cities.mp4`, `splash/splash-cities-poster.jpg` | Five short clips of real U.S. cities played behind the Plans page splash: Chicago, Austin, a Los Angeles street, a New York crosswalk and Los Angeles at night | [Chicago City at late afternoon](https://mixkit.co/free-stock-video/chicago-city-at-late-afternoon-1773/), [Aerial view of Austin Texas power plant](https://mixkit.co/free-stock-video/aerial-view-of-austin-texas-power-plant-49827/), [The streets of Los Angeles](https://mixkit.co/free-stock-video/the-streets-of-los-angeles-4243/), [Busy street in the city](https://mixkit.co/free-stock-video/busy-street-in-the-city-4000/) (listed on Mixkit under New York), [View deck over a city at night](https://mixkit.co/free-stock-video/view-deck-over-a-city-at-night-4183/) (Los Angeles from above), all from [Mixkit](https://mixkit.co/). Each page was checked on 2026-12-09 and is under the **Mixkit Stock Video Free License** ([terms](https://mixkit.co/license/#videoFree)), which allows use in projects like this one without attribution. Clips on Mixkit marked "Restricted" (personal and educational use only) were not used | About 2.4 s taken from each clip (the Austin one cropped to the towers, which also leaves out the building's name sign), turned to one tone and mapped between the brand red and cream, cross-faded together and re-encoded to a 10 s, 1600px-wide, silent loop; poster is its first frame |
| `intro-plate-wide.webp`, `intro-plate-tall.webp` | A single frame of the recorded 3D city at evening, used as the sunset the footage fades into | Made from `public/media/story/` (the 3D models credited above) | One frame taken out and compressed |

| `public/media/about-plane.webp` | A frame of our recorded 3D story video (the plane and the box on its parachute), made from the models credited above | CC BY 4.0 / CC BY-SA 4.0 as listed for the airplane and carton models | Single frame, resized to 1280px wide; used in the about tour |

## AI use (BPA Level 2: permitted with citation)

- OpenAI Codex: implementation help and verification on the site.
- Anthropic Claude Code: implementation, the Flask demo API in `backend/`, its tests, documentation and accessibility checks.
- Google Stitch: one reference layout for the sign-in page (project "Marlowby Editorial Sign-In Page"). The final page in `src/routes/SignIn.tsx` was rebuilt in code and differs from the Stitch output (real brand imagery, motion, validation).
- OpenAI image generation: the sample product art listed above. The turntable box frames in `public/media/turn/` were rendered locally with three.js.
- OpenAI built-in image generation: `public/media/editorial/marlowby-signin.png`, a photorealistic concept image of the New Orleans subscription box, generated on 2026-12-11. Native output is 1448 × 1086, not 4K. See [the generation prompt](prompts/marlowby-signin-image.md). The separate Higgsfield 4K request was rejected for insufficient credits and produced no image.

## Fonts

- Bodoni Moda (Variable, via Fontsource) and Manrope: SIL Open Font License 1.1. Manrope's license is `public/fonts/Manrope-OFL.txt`.
- Fraunces (Variable, via Fontsource) by Undercase Type: SIL Open Font License 1.1, license in `docs/licenses/Fraunces-OFL.txt`.
