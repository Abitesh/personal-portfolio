# Day 3 — road alignment preparation (Change-04C)

## Evidence
Owner reported Change-04A/Fix/04B application and all 9 Python tests passing; previous 5 timeline and 4 browser checks passed on the Mac. Actual private GLB generated: source SHA-256 `a8730c6521fb1df2701f88692826df4f4f3c7cf5e534a3e026ab02e6921ef74d`, GLB SHA-256 `684e7632f6e42f6aab12282d421a0549f9e7066fb2424b991d4a904b3f12c52f`, 3,128 triangles, 162,444 bytes. Matches assistant-side conversion. Review-only; six source polygons were skipped upstream. No final public asset approved.

## Why road data is next
- Yokohama 2024 data inventory includes `tran`, `dem`, `veg` and building models: https://cir.nii.ac.jp/crid/1690585095053506432
- Official city guide describes Sakura-dori as an approximately 500 m cherry-lined avenue in the Sakuragicho–Landmark Tower–PACIFICO area: https://www.yokohamajapan.com/en/events/detail.php?id=124
- PLATEAU road specification distinguishes planar LOD1/2 road surfaces from elevated LOD3: https://www.mlit.go.jp/plateaudocument02/tocD/tocD_02/_007b6849-33c2-5206-74a3-025bfbf0bdcd/

`python3 -B tools/city/align_roads.py --download` requests the same reviewed crop and year from the catalog using `types=tran`. It accepts supported explicit LOD1 polygons in CityGML 2.0; EPSG:6697/6668 coordinates use the existing approximate local east/up/south projection. It writes private road source files, a north-up `road-alignment.svg` and `road-alignment.json` to `private-assets/raw-3d-models/sakura-dori-2024/road-alignment/`. No overwrite of existing review outputs. Downloads capped at 80 MiB per file and 160 MiB total. No new package, public asset, application source or Git write. Synthetic road fixtures tested; live road catalog/GML not retrieved in this execution environment. The existing building model was checked for source consistency and SVG projection tested offline.

The overlay is a horizontal projection of source geometry, not a terrain survey, pedestrian sidewalk model or camera collision test. Missing surfaces, source omissions, unsupported XLinks and coverage at crop edges remain possible. Road names may be absent. Do not invent the actual camera path: inspect overlay, identify a sidewalk corridor, verify heights against terrain or detailed road geometry, align the avatar and test clearances. Confirm dataset-specific licensing and owner visual approval before publishing. Preserve all Day 2 facial and interactive world requirements. No final logo work or deployment.
