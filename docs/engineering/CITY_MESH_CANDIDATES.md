# Change-05C.1 — actual mesh quality gate

Baseline `c2e2f4183f91828be016af065f2275e64ec65c2d`. The owner reported 39 passing vegetation tests, six successful material downloads, and explicitly rejected the procedural vegetation's visual quality. Preserve all 16 approved camera keys and the three-row 3.6 m footpath/lake scene. Change-05B is a working prototype, not visual acceptance. Do not present the current scene as photorealistic.

## Candidate sources (source claims CC0; no final quality approval)
- [Tevy cherry blossom tree](https://tevy.dev/models/cherry-blossom-tree), v1 LOD0 and LOD1, 25,042/6,780 triangles according to the provider.
- [Tevy casual walker](https://tevy.dev/models/casual-walker), v1 LOD0, published rig and walk cycle. Background pedestrian only, never the owner's likeness.
- [Tevy mid-engine supercar](https://tevy.dev/models/supercar), v2 LOD0 and LOD1. Generic car, not a licensed Lamborghini representation.
- [Free Game 3D Assets Tokyo taxi](https://3d.freegameui.net/en/models/tokyo-taxi-sedan-kit), direct GLB from source page, CC0 per its [licence page](https://3d.freegameui.net/en/license).
- Alternate tree [Innerscene flowering cherry](https://www.innerscene.com/tools/library/3d-parts/flowering-cherry-tree-6d80049e); inspect separately if first candidate fails. [Renderpeople free 3D people](https://renderpeople.com/free-3d-people/) for higher quality scanned pedestrians, conditional on browser redistribution rights.

No file download or native rendering could be verified in the authoring environment. Tevy's documented metadata contains versioned file hashes, and the script requires these and validates exact byte counts. The taxi has no source checksum available in the inspected page; record the downloaded hash for provenance, not source authentication. GLB checks are structural, not a full glTF validator. Local viewer loads existing Three.js with local Meshopt, KTX2 and Draco decoders; native compatibility remains to be tested.

## Local procedure
Run `python3 -B tools/city/mesh_candidates.py --download` then `python3 -B tools/city/mesh_candidates.py --preview`. Stop local server with Ctrl+C. The server binds loopback and serves only candidate files, viewer and installed Three.js modules. No assets enter web/public or Git. No new npm dependencies. Do not stage raw assets. Candidate files are not integrated into the scene; reject models that look stylized, sparse, badly lit, or have poor walking cycles. Need actual full-bloom canopy, high fidelity background people, realistic cars, cast shadows, landscape detail, building LOD2 or convincing façade geometry, and full sky/water lighting before final acceptance. Do not purchase assets or upload private photos without permission.

## Owner review and compressed GLB correction — Change-05C.1 Fix
- Owner selected Tevy cherry blossom, Tokyo taxi and Tevy generic supercar; do not acquire the alternative tree or Casual Walker. Background anime NPCs may be supplied by the owner; inspect rigging, motion, style and redistribution rights before approval. Main realistic portrait unchanged.
- The actual uploaded Tevy v1 LOD0 cherry GLB matches published SHA256 `47ca17561d08a92bb61777dcd524657ef94b85be1d0a29980c2dceeae1815482` and size 1778124 bytes. Required extensions: EXT_meshopt_compression, KHR_mesh_quantization, KHR_texture_basisu. The second buffer is a URI-less meshopt fallback placeholder. The original one-buffer guard rejected valid data.
- Support only bounded declared fallback buffers, validate compressed source ranges and decoded sizes, reject URI resources as before. Existing local viewer already configures Meshopt, KTX2 and Draco. Structural validation is not full decompression or browser rendering. Other model downloads and native decoding remain pending. No scene changes.
