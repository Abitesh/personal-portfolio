# City vegetation and water — Change-05B

Verified baseline `736eb8b44ffbe406d9557aa45f1da142bc1bb3c4`; owner reported clean local status and 35 Python tests after Change-05A/Fix, seven verified downloads (6,758,079 bytes) and generated material preview. GitHub confirms the milestone commit; no private source or Python caches in current tree. Owner has approved all 16 camera keys and the 3.6 m path, three tree rows, fictional lake, people and cars. No changes to their placement, timing, the app, branding or identity transitions.

## Candidate assets and visual approach

- [Sakura Bark](https://polyhaven.com/a/sakura_bark), Charlotte Baglioni, 1.6 m tile, and [Leafy Grass](https://polyhaven.com/a/leafy_grass), Charlotte Baglioni, 2 m tile: Poly Haven CC0, 1k diffuse, OpenGL normal and roughness maps. Use the documented [API](https://polyhaven.com/our-api) with the existing credit, user agent, HTTPS host allowlist, file/total budgets (12 MiB and 48 MiB), and integrity checks. Live downloads were unavailable in the authoring environment; catalog map names confirmed by prior owner response; exact asset records unverified until local acquisition. Existing material cache remains untouched.
- [Innerscene flowering cherry tree](https://www.innerscene.com/tools/library/3d-parts/flowering-cherry-tree-6d80049e) is a published CC0 candidate (6 m nominal height, 5.1 MB GLB per source page). No download, import, visual approval or optimization of that model was performed. Do not claim it is used. A future asset evaluation may compare this or other suitable detailed trees against the owner's canopy reference.
- Original procedural review trees replace coarse spherical blossom proxies with tapered trunks, primary and secondary branches, and five-petal clusters. Blossom radii are deliberately exaggerated for a readable composition study; not a botanical reconstruction or final photorealistic mesh. All 15 tree anchors unchanged. Two grass strips have real material UV scales, 2,000 small grass triangles and 360 scattered petal triangles. The 240 animated petals use the existing independent ambient clock and pause/reduced-motion controls.
- Lake retains exactly the prior fictional quad. Multi-frequency animated normals, Fresnel and HDR sky sampling create a water material; no planar reflections of the surrounding buildings/trees, ray tracing, shoreline geometry or physically verified elevation. Cast shadows, detail textures for architecture, asset LOD/instancing, final character/crowd/vehicle models and production integration remain pending. No external transfer or asset publication.

## Local commands

```sh
python3 -B -m unittest discover -s tools/city -v
python3 -B tools/city/vegetation_assets.py --download
python3 -B tools/city/vegetation_review.py
open private-assets/raw-3d-models/sakura-dori-2024/vegetation-review/vegetation-review.html
```

The six new maps and generated HTML live in a separate ignored `vegetation-review` cache. Preserve existing review outputs and reject conflicting outputs. Original seven maps are validated/reused. The PBR branch reports 13 maps loaded only after all required textures load. Software fallback explicitly does not render PBR/HDR. If a command fails, stop and inspect the error instead of disabling TLS, changing asset IDs or overriding the manifest.

## Evidence and acceptance

38 Python regression tests passed locally, including six-file selection using observed API key names, separate cache integrity and camera/ambient-code preservation. Generated HTML from the actual uploaded building OBJ and road plan with synthetic test texture maps; JavaScript syntax passed; Chromium software fallback exercised opening, narrow path, front at leg height and face framing without JavaScript errors. Observed 16 keys, 15 trees, 97,200 blossom petal-surface triangles, 2,000 grass triangles, about 135k total triangles including moving proxies at sampled shot. No live WebGL2 or measured FPS: policy blocks WebGL2 in authoring environment. Triangle count alone is not a performance guarantee. Owner needs to run live asset retrieval, inspect material status, WebGL and visual fidelity, pause ambient motion to check stability, and assess responsiveness. No new browser automation or app build claim. Preserve approved route; if final asset placement or performance needs a major compromise, seek owner approval. Commit milestone only after owner review, and verify next remote baseline. Dataset-specific PLATEAU rights and historical privacy remediation remain outstanding.
