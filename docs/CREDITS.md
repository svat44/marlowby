# 3D model credits

Used on the `/journey` draft page. Title, creator, license and source were read from the information stored
inside each downloaded file. Copy these into the Works Cited for the BPA submission. The same list is shown
on the page itself, under "3D credits".

- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) asks for credit and a note of what changed.
- [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) asks for the same, and a changed copy of
  the model has to be shared under that same license.
- The [Sketchfab Standard license](https://sketchfab.com/licenses) lets a site show the model, but does not
  let the model file be shared with other people.

| File in `public/models/` | Original | Creator | License | What we changed |
|---|---|---|---|---|
| `nyc-lower-manhattan.glb`, `nyc-plan.webp` | [New York (Brooklyn, Lower Manhattan), USA](https://sketchfab.com/3d-models/new-york-brooklyn-lower-manhattan-usa-54cebe9b2c1745dca59bbb0c4e4b24a0) | jack.simmons | CC BY 4.0 | Buildings repacked into a smaller file; the street and land shapes redrawn as a flat map picture; the page paints its own walls, windows, water, roads and lights |
| `car-hatchback.glb` | [Dirty_car_061220](https://sketchfab.com/3d-models/dirty-car-061220-890c5f098d8e4edfaf67aa837705fd99) | 3D Error 404 | CC BY 4.0 | Textures made smaller; animation removed; the page adds head and tail lights |
| `car-taxi.glb` | [Yellow Taxi/Cab - PS1 Car](https://sketchfab.com/3d-models/yellow-taxicab-ps1-car-056735b2dc7349938089d57ee9fde738) | MoiDev | **CC BY-SA 4.0** | File unchanged; the page adds head and tail lights |
| `airplane-marlowby.glb` | [Airplane \| aircraft](https://sketchfab.com/3d-models/airplane-aircraft-6fb9a186c8884e679e56189d486169e8) | [Best top](https://sketchfab.com/ujlone786) | CC BY 4.0 | Repainted in Marlowby colours; painted lettering and logos removed; Marlowby name and lights added |
| `sky-cloud-tunnel.glb` | [Ship in Clouds](https://sketchfab.com/3d-models/ship-in-clouds-c475323dc7f24e26ba2009c08c8e1941) | Bastien Genbrugge | CC BY 4.0 | **Not used right now** (the plane scene went back to clouds drawn in code). Ship removed; shown with its painted colours only; textures combined and compressed; thin white cracks filled; the page tints and shades the clouds |
| `parachute-white.glb` | [Parachute Simple](https://sketchfab.com/3d-models/parachute-simple-030a235d6f314a86bebc33f322c0e71c) | sxnneh | CC BY 4.0 | Camouflage repainted as white sailcloth |
| `delivery-carton.glb` | [Ration cardboard box](https://sketchfab.com/3d-models/ration-cardboard-box-29e117f496344efca7ae99ad69a11468) | Sousinho | CC BY 4.0 | Military printing removed and the card warmed to kraft; the page colours the straps and adds our label and print |
| `delivery-truck.glb` | [Truck](https://sketchfab.com/3d-models/truck-eda924f23ba04cd5b1e5160abf2320fa) | [ROY](https://sketchfab.com/roy.gearloft.in) | CC BY 4.0 | File unchanged; the page shortens it, drops two axles and the spare wheel, repaints it, adds lettering, and swaps the original load box for our own with opening doors and parcels inside |
| `wooden-box.glb` | [Wooden box](https://sketchfab.com/3d-models/wooden-box-fcfae1d44a6f4b75b5f393dd374f21bf) | PrafullSingh | CC BY 4.0 | Mesh detail reduced and textures made smaller; the page opens the lid and adds a printed card, packing and sample goods |
| `loft-interior.glb` (**not in the repository**) | [Loft 16 interior](https://sketchfab.com/3d-models/loft-16-interior-6fcba30b42d94581b068b448b6da85a2) | dasy444 | **Sketchfab Standard** | File unchanged; the page hides the table's vase and plates and replaces the painting with our poster |

## The home model is kept off GitHub

`loft-interior.glb` is listed in `.gitignore` on purpose. Putting it in the GitHub repository would let
anyone download it, which its license does not allow. Without the file, the page shows the room we built in
code instead.

- To see the loft on your computer, download it from the link above and save it as
  `public/models/loft-interior.glb`.
- A built copy of the site (`dist/`) made on a computer that has the file will include it. Do not post that
  copy online until one of these is done: the creator gives written permission, or we swap in a home model
  with a CC BY or CC0 license.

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

The street, houses, trees, ramp, pop-up clouds, packing, sample goods and the backup room are drawn in code.

In the opening city scene, the Manhattan model supplies only the plain building blocks. The brickwork, windows,
rooms, shopfronts, rooftop details, street furniture, trees, steam, shadows, haze, sun rays and mountains are
all drawn by our own code, with no photos or downloaded textures. The mountains are invented for the picture:
Lower Manhattan has none, and the page makes no claim that it does.
