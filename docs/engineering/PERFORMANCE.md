# Performance strategy

Proposed targets, not results: representative desktop 60 FPS, supported mobile 30+ FPS; LCP ≤2.5 s, CLS ≤0.1, INP ≤200 ms. Report actual device/browser/network and test method. Initial compressed intro assets ~5 MB working budget, deferred per-world ~3–8 MB excluding optional video; revise by measurement and owner visual trade-off.

Use fast HTML, poster frames, progressive asset loading, one active major scene, adaptive DPR/quality, instanced pedestrians, baked lighting, limited shadows and particles, LOD, compressed geometry/textures when beneficial. Avoid loading all worlds or videos at once; pause hidden/offscreen loops and dispose GPU allocations. Avoid per-frame React state, duplicate requestAnimationFrame loops and forced scroll. Handle resize, context loss, slow connection and missing assets. Static/reduced-motion alternatives preserve all content and navigation.

Measure production-like builds, Chrome/Safari and real mobile where possible. Record FPS/frame timing, LCP/CLS/INP and asset/route sizes with context, not invented scores. Optimize largest regressions first. Audio opt-in later. If visual ambition threatens release, simplify only with owner approval; preserve usability and content.

Day 1 photorealism and close-up likeness increase cost. Prototype particle boundary on proxy geometry before final assets; budget particle count, shadow resolution, skin/hair complexity and transient overlapping scene memory. Use baked distant buildings and adaptive tiers while preserving approved visual direction. Do not guarantee photoreal quality or FPS until measured; seek approval for any material visual compromise.
