# Candidate meshes for the central Petersburg walk

Presence in a public viewer is not download or redistribution permission.
The inventory below records the model publisher's API metadata, not visual
acceptance. On 2026-12-12 the official model API was queried at
`https://api.sketchfab.com/v3/models/<id>`; no viewer-only model was extracted.
Candidate counts are not scene coverage and cannot be added to the building
inventory until placement, fidelity, and performance are verified.

| Asset | Publisher / faces in API | Status |
| --- | --- | --- |
| [PHOTOMOD city aerial mesh](https://sketchfab.com/3d-models/saint-petersburg-8e79c32f87804f8f9bce791717a81444) | roman-permyakov / 3,547,722 | No download or open license reported. The author describes imagery from Meridian; actual data rights not established. |
| [Older PHOTOMOD city aerial mesh](https://sketchfab.com/3d-models/saint-petersburg-0975d415000a495a9dfab2b8157f914d) | roman-permyakov / 648,512 | No download or open license reported. |
| [St Isaac's Cathedral](https://sketchfab.com/3d-models/st-petersburg-st-isaacs-cathedral-366e1f563ff04d7b88b3fcb0037f0704) | martinwaters / 5,000,000 | No download or open license reported. |
| [Old-building facade raw scan](https://sketchfab.com/3d-models/raw-scan-of-old-building-facade-st-petersburg-7177e5deb18a4b3b8acb5820e9ecfdce) | martinwaters / 5,244,196 | No download or open license reported; no matched address. |
| [Residential courtyard scan](https://sketchfab.com/3d-models/scan-of-residential-building-in-st-petersburg-d4c7974b8b0f4295a64f7bacfd7ab3b6) | martinwaters / 3,499,988 | No download or open license reported; no matched address. |
| [Hermitage](https://sketchfab.com/3d-models/the-hermitage-st-petersburg-58094249966743be97273a79048a237d) | Piter3D / 640,271 | No download or open license reported. |
| [Singer Building](https://sketchfab.com/3d-models/singer-building-cccab10cee574818862e0c0d6619e0e2) | cih.ru / 332,074 | No download or open license reported; independent reconstruction remains required. |
| [Nicholas Palace](https://sketchfab.com/3d-models/ada3e315ba4241bdbc35de6879204d03) | Slawa_L / 844,129 | No download or open license reported. |
| [Old Building](https://sketchfab.com/3d-models/old-building-3d-scan-f220479855da4aa0a5bbfda99e5a86e4) | MrUnityCreations / 49,997 | Downloadable CC Attribution; no location from the author's card, so cannot be assigned to any place on the walk. |
| [Theatre building](https://sketchfab.com/3d-models/saint-petersburg-theatre-building-b21868fd7b944a9cbe1273c0a8f94dbf) | lavaslow / 52,840 | Downloadable CC Attribution, but the author explicitly identifies it as an approximation of the Mariinsky Theater rather than a reconstruction. |
| [Conservatory](https://sketchfab.com/3d-models/konservatoria-e0a9920829c74dc389ee232c45083c81) | DEnton1 / 69,364 | Downloadable CC BY-NC-SA, interior rather than target exterior. Not included. |
| [Red Bridge Shop facade](https://sketchfab.com/3d-models/saint-petersburg-red-bridge-shop-fasade-2eb0e3c1b495498aab9124675e4f7dc0) | trolleway / 1,000,000 | Downloadable [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); inspected, **not installed**. |

## Red Bridge Shop: an actual source, not a finished replacement

[State cultural heritage protection order No. 570-рп, 6 May 2024](https://base.garant.ru/408999342/5633a92d35b966c2ba2f1e859e7bdd69/)
identifies the protected building as Moika 73 lit. A and describes its corner
tower and street elevations. A checked point in its OSM footprint
[`w49832671`](https://www.openstreetmap.org/way/49832671) is approximately
**x −90 m, z +640 m** in the project (the point is a location anchor, not a survey control).
Compare street elevations with the
[Commons photograph collection](https://commons.wikimedia.org/wiki/Category:Building_of_S._Esders_and_K._Scheefhals_Merchant_House).

The [Objaverse copy of trolleway's GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-018/2eb0e3c1b495498aab9124675e4f7dc0.glb)
was downloaded and checked independently. Size **43,915,836 bytes**, SHA-256
`8fbde5a92ff1885369f5ff22517317fff9d57b25f7de9b0b8bdc4c01455e3b4a`.
The original GLB embeds author attribution, CC BY 4.0, **15 mesh primitives**,
one JPEG texture, and an indexed count of **1,000,000 triangles**. Four
orthographic views in Blender show recognisable ornament and the tower but
also filled voids, stray fragments of the roadway and other facades, ragged
roof boundaries and unseen surfaces. The complete file is not appropriate
for import. Isolate the target facade and tower, align to public control
points, and compare the refined exterior to street photography before
considering use as a near-detail level. Build the unobserved roof and back
separately and mark them as such; preserve the attribution in any derivative.

## Institutional model

Geoscan's [heritage portal entry for St Isaac's Cathedral](https://heritage3d.ru/models/isaakievskiy-sobor)
and the company's [publication notice](https://www.geoscan.ru/ru/press-releases/kronshtadtskiy-morskoy-nikolskiy-sobor-opublikovali-na-portale-3d-nasledie-sokhranyaya-kulturu)
confirm that a detailed digital model exists. No downloaded asset or
redistribution license was established from the public entry and project
description. It was not included; a viewable map or a public project page is
not itself permission to export the data into this walk.
