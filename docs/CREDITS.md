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
- Type: Bodoni Moda (SIL OFL, `docs/licenses/Bodoni-Moda-OFL.txt`) and Manrope (SIL OFL, `public/fonts/Manrope-OFL.txt`).
- Visual/motion references: [MANA](https://en.manayerbamate.com/), [Messenger / Abeto](https://messenger.abeto.co/), [Corn Revolution / Resn](https://cornrevolution.resn.global/). No site artwork or proprietary source copied.
- [Kokonut UI](https://kokonutui.com/) was reviewed as an interaction reference. [Apache ECharts](https://echarts.apache.org/) was reviewed for future data views; neither has a copied/bundled component here.

# 3D model credits

Filmed into the homepage story video (`public/media/story/`, made by `scripts/record-story.mjs`). Title, creator, license and source were read from the information stored
inside each downloaded file. Copy these into the Works Cited for the BPA submission. The same list is shown
on the page itself, under "3D credits".

- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) asks for credit and a note of what changed.
- [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) asks for the same, and a changed copy of
  the model has to be shared under that same license.

| File in `public/models/` | Original | Creator | License | What we changed |
|---|---|---|---|---|
| `nyc-lower-manhattan.glb`, `nyc-plan.webp` | [New York (Brooklyn, Lower Manhattan), USA](https://sketchfab.com/3d-models/new-york-brooklyn-lower-manhattan-usa-54cebe9b2c1745dca59bbb0c4e4b24a0) | jack.simmons | CC BY 4.0 | Buildings repacked into a smaller file; the street and land shapes redrawn as a flat map picture; the page paints its own walls, windows, water, roads and lights |
| `car-hatchback.glb` | [Dirty_car_061220](https://sketchfab.com/3d-models/dirty-car-061220-890c5f098d8e4edfaf67aa837705fd99) | 3D Error 404 | CC BY 4.0 | Textures made smaller; animation removed; the page adds head and tail lights |
| `car-taxi.glb` | [Yellow Taxi/Cab - PS1 Car](https://sketchfab.com/3d-models/yellow-taxicab-ps1-car-056735b2dc7349938089d57ee9fde738) | MoiDev | **CC BY-SA 4.0** | File unchanged; the page adds head and tail lights |
| `airplane-marlowby.glb` | [Airplane \| aircraft](https://sketchfab.com/3d-models/airplane-aircraft-6fb9a186c8884e679e56189d486169e8) | [Best top](https://sketchfab.com/ujlone786) | CC BY 4.0 | Mesh thinned to about a third and compressed; repainted in Marlowby colours; painted lettering and logos removed; Marlowby name and lights added |
| `sky-cloud-tunnel.glb` | [Ship in Clouds](https://sketchfab.com/3d-models/ship-in-clouds-c475323dc7f24e26ba2009c08c8e1941) | Bastien Genbrugge | CC BY 4.0 | **Not used right now** (the plane scene went back to clouds drawn in code). Ship removed; shown with its painted colours only; textures combined and compressed; thin white cracks filled; the page tints and shades the clouds |
| `delivery-carton.glb` | [Ration cardboard box](https://sketchfab.com/3d-models/ration-cardboard-box-29e117f496344efca7ae99ad69a11468) | Sousinho | CC BY 4.0 | Military printing removed and the card warmed to kraft; the page colours the straps and adds our label and print |
| `delivery-truck.glb` | [Truck](https://sketchfab.com/3d-models/truck-eda924f23ba04cd5b1e5160abf2320fa) | [ROY](https://sketchfab.com/roy.gearloft.in) | CC BY 4.0 | Compressed for the web; the page shortens it, drops two axles and the spare wheel, repaints it, adds lettering, and swaps the original load box for our own with opening doors and parcels inside |
| `wooden-box.glb` | [Wooden box](https://sketchfab.com/3d-models/wooden-box-fcfae1d44a6f4b75b5f393dd374f21bf) | PrafullSingh | CC BY 4.0 | Mesh detail reduced and textures made smaller; the page opens the lid and adds a printed card, packing and sample goods |

The airplane, truck, wooden box, carton and hatchback files are compressed for the web by
`scripts/optimize-models.mjs` (meshopt geometry compression, WebP textures). The originals are kept in
`assets-src/models/`, outside the repository.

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
