# Sakura-dori environment — Day 3 Session 1 (Change-04A)

## Art direction and scope
Approved location: Sakura-dori, Minato Mirai, Yokohama, Japan. Photorealism, bright spring afternoon around 4 PM, not sunset. The official visitor guide describes a roughly 500 m cherry-lined avenue from Sakuragicho toward Landmark Tower and PACIFICO Yokohama. Reference: https://www.yokohamajapan.com/events/detail.php?id=124. Reference photography is for visual research only; no third-party photographs are included.

The new browser scene is an original **composition study**, not an accurate city reconstruction or final photorealism. The central pedestrian corridor and flanking carriageways are an art-directed approximation; actual street layout, building heights, detailed blossom meshes, HDR lighting, pedestrians and final asset alignment need review. Twenty modeled building envelopes, instanced glass strips/mullions, paved ground/markings, 16 branched trees and 120 scroll-driven petals are authored in code. All original geometry stays separate from future licensed city data. The camera path is unchanged; 701 sampled positions through the city phase were checked against conservative building envelopes. Not a guarantee of continuous camera clearance, visual quality, performance or real-device behavior.

## Candidate data register (checked 2026-11-30)
| Candidate | Source | Use/status |
|---|---|---|
| Project PLATEAU Yokohama 2024 | https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024 | Official CityGML dataset listed; full archive reported 2.8 GB. Specific terms must be checked before publishing; direct dataset page returned 403 here. |
| PLATEAU CityGML API | https://docs.plateauview.mlit.go.jp/datasets/citygml/ | Geographic selection of building GML rather than full city archive; experimental service; live endpoint download failed DNS here. |
| API schema | https://docs.plateauview.mlit.go.jp/api/rest/operations/datacatalogcitygmlconditions/ | Documented bounds, type filter, city/year/files/size fields. |
| Poly Haven Kloofendal 48d Partly Cloudy (Pure Sky) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | CC0 candidate for daylight environment/reflections; actual HDR not downloaded or selected. |
| Poly Haven asphalt 02 | https://polyhaven.com/a/asphalt_02 | Candidate road material, not downloaded; CC0 asset-library terms https://polyhaven.com/license. |
| Sakura tree geometry | Original procedural preview in this patch | Final photoreal branches, leaf/blossom textures and scale remain pending. |

Do not redistribute PLATEAU data, textures or derived geometry until exact dataset-specific terms and any third-party rights are verified, source attribution and modification notices prepared, and owner approves actual composition. No data is requested by the browser. No private photographs leave the machine.

## Local technical acquisition
From repository root, `python3 tools/city/prepare.py` queries only the documented building catalog, filters municipality 14100 and year 2024, and prints selected files. To acquire: `python3 tools/city/prepare.py --download`. The proposed bounding rectangle is W=139.629, S=35.453, E=139.636, N=35.459; it covers the approximate Landmark Tower/Minato Mirai area. It is a review crop, not an approved precise route. The script limits to eight tiles, 80 MiB per file and 240 MiB total, validates HTTPS hosts and year, and refuses unexpected data. No automatic retries, no full-city archive. Files and checksums remain under ignored `private-assets/raw-3d-models/sakura-dori-2024/`.

The converter accepts CityGML 2.0 LOD1 solids with EPSG:6697 3D coordinates, selects buildings by approximate polygon-vertex centroid and writes a private, untextured OBJ (local approximate metres, X east, Y up, Z south, original source heights) plus provenance. It skips polygons with holes and unsupported ring encodings, does not resolve external/XLink surfaces, does not weld or triangulate and may produce incomplete shells; no empty model is written. This is a candidate for Blender inspection, not a browser-ready GLB or surveyed georeferencing workflow. The API's actual returned schema and actual files have not been tested here; offline synthetic fixtures pass. If acquisition stops, retain the cache and share the console error, not photographs. Do not bypass guards or overwrite cache.

## Next technical gate
Inspect actual OBJ bounds, topology, source year and rights; select textured LOD2 where available, align surveyed geometry/road and avatar-scale corridor, decimate/bake distant architecture, prepare original or licensed close-up sakura, PBR road surfaces, reflections and shadows. Export reviewed GLB with explicit asset manifest and file-size/triangle budgets before integration. Final models require owner visual sign-off; no final city mesh or texture has been acquired. Session 2 develops formation; Session 4 implements independent directional dissolve and brain formation per DAY2_REVIEW.md. Existing character/brain remain proxies. No logo or typography changes.
