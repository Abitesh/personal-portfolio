# Day 3 — private city camera review (Change-04D)

Owner ran Change-04C checks: 13 Python tests passed, 2 official 2024 road tiles downloaded (1,192,753 bytes), 54 road polygons in crop, no named features. Uploaded alignment plan and report inspected. The actual LOD1 building model was previously verified at 3,128 triangles. No road or building bytes are tracked or approved for publication.

## Candidate corridor (review only)
The candidate follows the diagonal open corridor in the southern/eastern portion of the north-up road plan, then offsets 9 metres from the chosen reference line toward a proposed road-side position. Sakura-dori's district is confirmed by the official visitor guide, but this particular road and sidewalk are not named in the downloaded data. This is not a verified sidewalk. Camera keys are in the same local approximate metre coordinate system (X east, Y up, Z south), no arbitrary city scaling. Camera height starts at 330 m above an assumed 3.45 m reference plane, descends to 18 m, then 0.65 m and 1.68 m; final character marker walks 8 m. Character dimensions remain constant. The 3.45 m plane is a modelling assumption, not surveyed road or sidewalk elevation.

Continuous straight segments between camera keys tested against rounded plan building projections: minimum 2.760 m horizontal clearance; proposed walk 11.526 m. These are 2D checks, not a full 3D collision proof, and exclude vegetation, street furniture, terrain and missing data. The view is a composition study only.

## Local review
`python3 -B tools/city/review_camera.py` checks pinned source hashes, generates a private, self-contained `camera-review/camera-review.html` and `camera-review.json` in the ignored model directory. No downloads, dependencies or website edits. Browser shows actual building triangles with simple shading, flat ground, road outlines and an abstract height marker; slider scrubs six framing keys and displays the plan position. WebGL2 attempted; software fallback uses approximate painter sorting and is not final rendering. Existing different outputs are not overwritten.

Next gates: verify named street and walkable terrain/sidewalk; review local framing; confirm dataset-specific licensing; choose and prepare approved textured architecture, road materials, cherry blossoms and people. Integrate into application only after placement and asset review. Maintain owner-approved portrait, right-to-left brain reveal and world previews. No private asset or share-link publication. No production deployment.
