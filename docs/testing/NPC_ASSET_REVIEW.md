# Day 5.1 city character review

Baseline `b1f98fc52e793349a879de3a64c95ef5574fa429`, verified on both local and GitHub main. The cinematic now has a private, opt-in NPC asset layer. The launcher serves the reviewed derivatives alongside the city. It accepts a complete pack with nine exact entries and disables the older background extras only after that pack has loaded. The main portrait actor, camera track, vehicles, exterior dissolve, brain, spiral and world routes still use their existing implementations.

## Source inspection

Each supplied GLB was opened in Three.js from three directions and checked against its embedded JSON, BIN chunk and image bytes. Each is self-contained glTF 2.0 with embedded resources. The ignored `source-inventory.json` records individual mesh and material names, full image dimensions, creator and license declarations, and parent for each skin joint. `source-view.json` has the rendered bounds, geometric dimensions, hierarchy positions and runtime animation lengths. Units below are the dimensions in the original scene after applying its own hierarchy and axis conversions.

| Supplied GLB | Bytes | Vertices / triangles | Meshes / materials / textures | Largest map | Skin and authored data | Source bounds size X × Y × Z |
|---|---:|---:|---:|---|---|---|
| Naruto | 237,232 | 4,368 / 3,537 | 4 / 4 / 3 | 256 × 256 | No skin or clips. T-pose. | 1.601 × 1.735 × 0.443 |
| Satoru Gojo | 15,359,204 | 185,913 / 296,182 | 22 / 20 / 3 | 2048 × 2048 | 66 joints. No clip. Posed rig, black source material factors. | 0.832 × 2.023 × 0.566 |
| Goku | 616,704 | 2,582 / 3,770 | 5 / 5 / 5 | 512 × 512 | 67 joints. `goku_skeleton\|fly_idle`, 1.208 s. | 724.528 × 2096.120 × 589.186 |
| All Might | 2,782,708 | 15,448 / 25,460 | 5 / 5 / 4 | 2048 × 2048 | 196 joints. No clip. A-pose. | 0.223 × 0.253 × 0.050 |
| Sailor Moon file | 46,376,684 | 855,247 / 1,578,867 | 36 / 19 / 1 | 256 × 256 | No skin or clip. Haruka Tenou posed sculpt from *Sailor Moon Eternal*. | 0.617 × 1.920 × 0.564 |
| Doraemon | 363,660 | 4,640 / 6,218 | 5 / 5 / 0 | Material colours | 34 joints. `mixamo.com`, 0 s. | 1.080 × 1.259 × 0.810 |
| Totoro | 11,773,572 | 231,370 / 77,652 | 4 / 3 / 3 | 2048 × 2048 | No skin or clip. Includes umbrella. | 0.907 × 1.430 × 1.226 |
| Jotaro Kujo | 1,077,252 | 2,979 / 3,846 | 1 / 1 / 2 | 1024 × 1024 | 66 joints. `mixamo.com`, 0 s. T-pose. | 1.934 × 1.975 × 0.613 |
| Ryuk | 5,232,984 | 95,448 / 146,826 | 34 / 25 / 9 | 8192 × 4096 | 56 joints. No clip. Authored crouch, wings, old support and apple. | 11.648 × 13.813 × 5.184 including props |

The original Goku, Doraemon and Jotaro exports report strided animation accessor errors under the Khronos validator. Their derivatives repack the data. Gojo and Goku use unlit materials in the source, Ryuk uses the specular extension and the Haruka export uses archived specular-glossiness, which rendered without its intended colours in Three.js. Materials, normal maps and alpha settings were retained where compatible. The model packages and derivatives remain private.

## Runtime preparation

Local preprocessing repacked the GLBs, resized large images to a maximum of 1024 pixels where useful, and applied Meshopt compression to Gojo, Haruka, Totoro and Ryuk. Gojo received individually repaired skin, uniform and blindfold factors and redundant black shell pieces were removed. Haruka’s specular-glossiness data was converted to compatible PBR. Naruto’s derivative adds a 14-joint, individually weighted rig to the supplied mesh, with corrected sleeve weights verified on the path. Ryuk's supplied prop geometry was removed from the derivative and his crouched mesh rig was retained. The current runtime art is subject to owner review.

The derivatives total 11,872,180 bytes and 262,454 mesh triangles, compared with 83,820,000 source bytes and 2,142,358 source triangles. This is an 85.8% reduction in bytes and an 87.7% reduction in model triangles. The Khronos validator reported zero errors in all nine derivatives. Some supplied skins retain the non-root skinned-mesh warning. Both source and derivative packs rendered in Three.js locally.

Each model has an individual uniform scale, centred X/Z, a grounded Y offset and a heading in the city-stage coordinate system. Encoded city and NPC bytes are cached per tab and the decoded meshes belong to each renderer. NPCs begin loading at 27% scroll in groups of three. The stage culls whole actors by conservative envelope and per-placement distance before updating articulation. The early street and sakura encounters remain distinct. It uses shared soft contact shadows and avoids a separate real-time shadow pass for each skinned model. The exterior dissolve is reversible and the NPC stage is hidden at its end. Scene teardown releases textures, materials, geometry and skeleton resources.

## Placement and motion

Positions are in metres in the existing `streetCoordinates` system, expressed as (along the first street, across toward the sakura path). Runtime heights are full model bounds, including wings or umbrella when present. `npc-placement.ts` is the edit point for each anchor, ground level, scale, heading and path. `npc-motion.ts` owns the bone names and poses.

| Actor | Placement / height | Motion |
|---|---|---|
| Naruto | (19.18, 37.2) to (19.18, 33.5), 1.69 m, sakura path | Original local skin and distance-driven two-bone walking step. Uses the lakeside half of the path, about 1.18 m from the main avatar centreline. Fades at the portrait to clear the title composition. |
| Gojo | (12.5, 24.45) to (15.35, 27.62), 1.92 m, paved approach spur | Uses the supplied skin with a custom relaxed gait and lower-leg solve. |
| Goku | (−19.75, −0.56), 1.78 m, far sidewalk | Standing source pose. The flight clip is unsuitable for ground contact. |
| All Might | (−16.95, 21.24), 2.31 m, near sidewalk | Relaxed shoulders applied to the original skin. |
| Haruka Tenou | (−12.9, 21.77), 1.75 m, near sidewalk | Static supplied pose. The file name was retained in intake; the embedded identity is recorded here. |
| Doraemon | (−21.15, −0.55), 0.96 m, beside Goku | Grounded stance with a subtle head and arm idle on the existing skin. Locomotion awaits a short-legged gait. |
| Totoro | (22.24, 29.65), 2.48 m, lakeside lawn | Static umbrella pose. |
| Jotaro | (−27.4, −0.33), 1.93 m, earlier storefront sidewalk | Grounded arm-down pose using the supplied skin. |
| Ryuk | (21.35, 42.05), 2.59 m of model height above a 1.67 m platform. Existing bench about 1.3 m away. | Authored seated crouch with an original hand-to-mouth gesture. Chewing and fruit bite-state are deferred. |

The original low-maintenance pole with a reinforced two-sided crown supports the crouch. The existing lakeside bench was reused. The apple uses an original lathed mesh, a separate stem, and a red vertex tint. It is parented to the original wrist joint and moves with it. The face and wings can be partly screened by the existing trees from some angles. Camera trajectory and tree placement were treated as fixed.

## Model attribution and rights

The GLBs declare CC BY 4.0 and the following creator handles in their embedded export metadata. These declarations describe the supplied model files. Rights to publish each underlying anime character and the production use of the models remain unresolved. Access is restricted to the local review origin and the files remain in ignored storage.

- [Naruto, #Anime resource!!!](https://sketchfab.com/3d-models/naruto-shippuden-naruto-ea2e5dff481243b9973f2bb34a384031)
- [Gojo, Godfrey](https://sketchfab.com/3d-models/satoru-gojo-1cf90882c2e64074ab62d766ad77d6c4)
- [Goku, Nemix](https://sketchfab.com/3d-models/goku-1b2295e1d5f84bb5aaab2ea711299417)
- [All Might, 20062020year](https://sketchfab.com/3d-models/all-might-0f9f56926b3d4597ae56bbcc8b92bb98)
- [Haruka Tenou, NestaEric](https://sketchfab.com/3d-models/sailor-moon-eternal-haruka-tenou-1-b800901a1b834410aed93f7cd22ab792)
- [Doraemon, AG Models](https://sketchfab.com/3d-models/doraemon-7908e7f5c0ee417ba4476c87a323fa32)
- [Totoro, Xolotl_Mx](https://sketchfab.com/3d-models/totoro-9b9e7aea95dd4378b4436e5dc84ca4e0)
- [Jotaro Kujo, Maxime66410](https://sketchfab.com/3d-models/jotaro-kujo-idle-unity-03309a5dd9bc413fa0105597a7755ae9)
- [Ryuk, syamharto](https://sketchfab.com/3d-models/ryuk-c75b0c1df5d24114a6338782fa7006e3)

## Review and verification

- Compared the base scene SHA-256 `3d19425aff19906f71ed1ba2b494dfdd8d950ec9b3e3c85b04d941d398495a94`, all 16 camera keys, and the renderer camera function to the verified baseline.
- Sampled 71 points on the original camera and inspected the initial and revised placement frames. Tested the perch against multiple bench and tree gaps with the same camera. Twenty-five centerline samples on each walk stayed in their intended sidewalk polygons. The path report `placement-coordinates.json` records world anchors and measured centerline-to-trunk gaps.
- Reviewed all nine characters and both scroll directions in headed desktop Chrome at 1440 × 900. The 1280 × 800 cinematic recording shows the full formation-to-spiral journey, a hold for Ryuk's gesture, and the backward return. Individual camera stills, the portrait and fruit poses are in the ignored `verified-scenes/` folder of the Day 5.1 review directory.
- Verified one index and nine exact GLB downloads, both walks, grounded idle, the gesture, missing asset fallback, portrait release, interior disappearance, and backward restoration. Ran 50 Python tests, six Node timeline tests and 34 headed Playwright tests across desktop and mobile profiles. ESLint, TypeScript, a standard production build and all eight production route smoke checks passed.
- Verified exact asset hashes and eight blocked HTTP cases covering absent or invalid origin, foreign Host, traversal, private path exposure, manifest exposure and query aliases. Source GLB hashes still match intake. The existing desktop favicon returns 404 in browser review.
- The walkers and gesture are provisional poses. Naruto and Gojo use planted-stance timing and simple turn-in-place transitions. Doraemon currently idles on the spot. Some city foliage crosses Ryuk's wings in projection. The apple gesture reaches toward the mouth and does not model chewing or remove a bite.

### Measured rendering

Desktop Chrome sampled 40 requestAnimationFrame intervals at each camera hold after settling. The baseline view used the same renderer and `day3npc=off`. Draws and triangles are an entire-scene counter sample, so traffic, shadows and camera-dependent LOD contribute to the numbers.

| Scroll | Median rAF before / with NPCs | Draw calls before / with NPCs | Triangles before / with NPCs |
|---|---:|---:|---:|
| 39.2% | 16.6 / 16.7 ms | 1,481 / 1,422 | 868,646 / 985,734 |
| 40.8% | 16.7 / 16.7 ms | 1,353 / 1,303 | 1,037,194 / 1,162,574 |
| 52.1% | 16.7 / 16.7 ms | 273 / 258 | 466,088 / 600,693 |
| 53.6% | 16.7 / 16.7 ms | 352 / 288 | 490,498 / 518,086 |
| 56.8% | 16.7 / 16.7 ms | 168 / 188 | 306,096 / 468,108 |
| 62.3% | 16.7 / 16.6 ms | 181 / 215 | 302,402 / 544,024 |
| 73% | 16.7 / 16.7 ms | 1,833 / 1,619 | 1,360,744 / 1,389,214 |
| 84% | 16.7 / 16.7 ms | 200 / 200 | 125,574 / 125,574 |

The worst per-hold p90 interval was 17.5 ms before and 17.5 ms with NPCs in these runs. These measurements describe one local browser and display. They are not a cross-device performance target. The regular production build kept its HTML-first routes.

### Launch

The source and derivative directories remain ignored. Once the patch is applied and verified, from the repository root use:

```sh
python3 tools/city/launch_day3.py
```

Open [the local cinematic](http://127.0.0.1:3000/). Add `?day3debug=1` for diagnostics. Owner approval of the appearances and separate rights clearance are required for any later public character use.

## Day 5.1B changes

The current local preview can load the expanded cast from the validated living city pack. The old names and timing remain available via `?living=off` for the baseline comparison. See [Day 5.1B placements and animations](DAY5_1B_REVIEW.md).
