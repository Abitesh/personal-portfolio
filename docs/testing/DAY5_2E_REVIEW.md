# Day 5.2E — Developer World cinematic framework review

This is the historical first-framework review. The local spatial implementation and its current launch instructions are in [Refinement 01](DAY5_2E_REFINEMENT_01.md).

Baseline: GitHub main `041a8fd284c62c46679ead7089564540f623eef3`. Both miniature commits are present. Owner reported 44 unit passes, 101 normal browser passes and 3 intentional skips; private cinematic automated suite remains outstanding. Local Mac index/worktree was not accessible; the verifier requires exact clean main and every target preimage. No remote writes.

## Scope and asset blockers

The route now mounts a scoped illustrated Projects chapter and Technical Interests chapter. Previous workstation and Developer-only Keep Exploring are not rendered. Shared footer/WorldReturn, original three case studies, links and legacy IDs remain. No city, hub, miniature GLBs, Designer, Editor, Volleyball, About or global style changes. Old workstation source is retained but unmounted to avoid unrelated deletion.

Only the two attached rear-view characters were accessible in this environment. Both are real 852×1846 RGBA WebP images (despite the owner local filenames potentially ending in .png). Their exact poses were used in the component fixture. The local source intake never regenerates or overwrites them. The corrected stepping-stone file, gate, garden, facade, door, interior, vegetation, patterns and textures were **not** available for final artwork inspection; no earlier stone file was substituted. The actual corrected stone version remains a required owner confirmation. No private binary is included in the code ZIP.

`prepare_developer_environment.py` reads 22 named inputs, detects actual image format, accepts whitespace around character stems, handles source ambiguity explicitly, preserves source hashes, makes 24 ignored WebP derivatives and records size, alpha, dimensions, provenance and operations. It uses conservative low-alpha edge treatment, a common garden canvas (up to 2560px), normalized placement, optional normalized door crops and seam split, rectangular opening masks, a cedar backing for transparent outer-gate regions and a luminance alpha mask for Sayagata. The initial doorway rectangles and character placement are **provisional**, not measured from the absent art; inspect and tune them before acceptance. Unequal aspect ratios require explicit placement rather than arbitrary independent cropping. Pattern seams and edge halos require real artwork review. The preparation tool does not claim a validated source correction without `--confirm-corrected-stones`.

## Rendering and content

One native sticky 100svh stage, with 85ms exponential damping and a common registered image canvas. CSS transforms move architecture and clipped sliding panels as coherent groups. A shared aperture reveals the same interior image while the door opens and camera approaches; separate fixed rear-view character cutouts use scale/placement and contact shadows, never a walk cycle. Pointer parallax is secondary and bounded; touch/reduced-motion avoid it. Separate gate, foliage, background, stones, character and house transforms. Camera approach and exact contact must be tuned against actual scene artwork.

One WebGL renderer uses a procedural 28×40 UV sphere mesh (2,240 submitted triangles each; at most six = 13,440 submitted triangles/frame), a shared garden image approximation for glass/refraction, six pattern textures, bounded DPR 1.5, semantic stable-position buttons and CSS fallback if context creation fails. No per-sphere scene render or external dependency. Real WebGL rendering is **not** verified here. The isolated Chromium browser refused WebGL context. Texture upload uses 512px resampling for the orb shader; source-derived artwork stays high resolution. Glass, UV seams and pole distortion remain review items. The environment pack is fetched once and decoded before the scene mounts; later asset lazy-loading was deferred to prevent blank doorway frames in the first review. Object URLs and GPU buffers/textures/program are released on teardown.

Projects: near pair Sneak-Peek / Linkship; middle pair GeoSpatial Dispatch / reserved 04; far pair reserved 05 / reserved 06. Patterns in order Asanoha, Seigaiha, Shippo, Kikko, Sayagata, Kagome. Verified original case-study text and links are imported; no invented achievements or live URLs. Sequential architecture-study rectangles are explicitly placeholders for approved project screenshots. Ten original editorial field-study illustrations are placeholders for approved photography, and related topics are based on existing repository case studies. Original CSS spatial ring, pointer/touch and keyboard selection update center content; no remote sample assets or registry dependency. Selected orbs open native dialogs 40vw desktop, full width narrow; background dimming, non-selected retreat to 80%, no retreat opacity change, 620ms slide, 24ms heading stagger, description at 800ms, media initial 1020ms and 150ms stagger. Close by button/Escape, restore exact scroll/focus; chapter/history cancels lock. HTML-first fallback supports all project details and interests with no WebGL, no private server or reduced motion.

## Timeline (effective native travel, in svh)

| Phase | Interval | Distance |
|---|---:|---:|
| Closed gate | 0–25 | 25 |
| Gate opens | 25–125 | 100 |
| Gate pass | 125–190 | 65 |
| Garden reveal | 190–265 | 75 |
| Near pair | 265–345 | 80 |
| Middle approach | 345–405 | 60 |
| Middle pair | 405–485 | 80 |
| Far approach | 485–545 | 60 |
| Far pair | 545–625 | 80 |
| House approach | 625–725 | 100 |
| Door opening | 725–815 | 90 |
| Interior reveal | 815–890 | 75 |
| Interior hold | 890–1010 | 120 |
| Technical cover | 1010–1110 | 100 (visual complete at 1102) |
| Gallery hold | 1110–1230 | 120 |

Outer region = 1330svh including the viewport. Direct Projects and Technical Interests anchors, legacy Workbench and project IDs are preserved. No global wheel interception, snapping or automatic progress scrolling. Existing native history mechanism remains; full restoration testing pending.

## Reference inspection

Prior Holding case-study page accessible: confirms restrained animation, textures and bilingual typography direction; live animation not interactively inspected. Mirages mesh3d description accessible: glass-orb and spatial depth inspiration; not copied. Akshitr Circular Gallery documentation accessible, including ring tilt/hover/select API. Registry JSON and Seijaku URL inaccessible; licensing/source not verified, so no shadcn installation and no copied code/assets. Implemented original scoped motion. Rights to anime artwork, reference materials, and historical private Git objects remain separate release blockers.

## Actual verification vs acceptance gates

- 4/4 dependency-free timeline/pose/retreat/ring unit tests passed.
- Strict standalone TypeScript for motion and asset loader passed; TSX syntax and CSS parse checks performed. Full Next.js typecheck/lint/build not available here (Git clone and registry DNS unavailable; connector read-only).
- 6/6 Python private pack tests passed: exact allowlist, tamper, path traversal, symlink, tracked file, unconfirmed stones. Preparation smoke with generated fixtures and both actual attached character WebPs read under .png filenames produced 24 derivatives and validated their hashes. This is not final asset validation.
- Isolated actual React/Chromium component fixture with test geometry and actual character cutouts reached ten sampled scroll distances, 0,75,300,440,580,770,890,1010,1060,1110. Interior at 890 and 1010 screenshots were byte-identical. Corrected a child ref mount race and React disabled-prop click suppression during review. All six panels opened (1280×720, 512px wide, x=0 or 768), Escape restored exact scroll and focus for each, selected interest updated center, no page errors in that run. Browser context creation refused WebGL, so sphere interaction test used CSS fallback. No full Next.js/private integrated screenshot or video, no actual garden composition approval, and no measured Mac frame time/FPS or full pack transfer/memory figures. The fixture contact sheet is separately labeled as test geometry, not final visual evidence.
- Existing tests for removed workstation replaced by fallback/legacy-anchor checks. New private `developer-review.spec.ts` tests paired positions, reversible timeline, panel focus/scroll, gallery and WebGL refusal. Full normal and private browser suites remain owner-side gates.

## Owner preparation / calibration

1. Verify clean exact baseline and apply the review ZIP. `python3 tools/city/prepare_developer_environment.py --write-calibration private-assets/developer/environment-calibration.json` creates initial config without overwriting existing file. Edit the normalized `[x,y,width,height]` entries `gate`, `house`, `gardenCharacter`, `interiorCharacter` against real image pixels. `gateCrop` and `houseCrop` optionally crop combined panel sources before split; `gateSeam`/`houseSeam` default .5 (the runtime presents equal-width panels). `placements` maps any layer with differing aspect to a normalized rectangle on the common canvas. Do not guess final registration if preview shows seams.
2. Inspect the exact corrected stones in the original directory. If both png/webp are present, pass the exact corrected one via `--stones "$PWD/private-assets/developer/environment/garden/05-stepping-stones.webp"` (only if that is the actual filename). Use `--confirm-corrected-stones` only after confirming. Prepare with Pillow; use a local venv if needed. Runtime output is ignored, new directory only. For later recalibration move the previous runtime directory to a distinct ignored backup before preparing again; originals remain untouched.
3. Verify runtime, launch `python3 tools/city/launch_day3.py`, open `/developer`. Test full integration on Mac, including initial closed gate, both doors, passing cutouts, all six objects, actual patterns, panel animations, mobile, gallery, direct anchors, reversal and footer. Record real screenshots, videos and frame metrics locally. The test-only geometry is never shipped as runtime art. Do not commit until owner review.

## Fix 01 — heterogeneous image dimensions

Owner verified all 24 code file states but the initial preparation stopped at a layer with a different aspect ratio. No runtime pack was created; the missing manifest was a consequence. The single local stepping-stone filename is `05-stepping-stones.png`, so the alternate `.webp` path cannot be used. Fix 01 retains explicit calibration rectangles, registers mismatched artwork with proportion-preserving provisional containment and uses a documented centered full-bleed crop for the interior. Narrow foreground cutouts receive bounded, role-specific placement; matching-aspect canvases retain existing registration. Each layer prints source/target dimensions and records its registration method and normalized rectangle in the private manifest. The provisional positions and the existing gate/house apertures still need review against the actual artwork. Nothing is regenerated or overwritten. Tests use synthetic varied-aspect images, not the owner's absent environmental art.
