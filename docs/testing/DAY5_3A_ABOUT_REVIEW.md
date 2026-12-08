# Day 5.3A — About World: creative framework review

The installed follow-up is documented in [About World Refinement 01](DAY5_3A_REFINEMENT_01.md). This report preserves the earlier baseline and verification record.

Baseline: `3e7425bdc6f5e7bbffe328a7fe0d09a3924e6ff0` (GitHub main independently read). Developer through Refinement 03 is owner-accepted. About is a new provisional implementation, not accepted or release-ready. No remote writes. The local repository index and private sources were not accessible here; the delivered verifier requires the exact clean baseline before application.

## Scope and implementation

`web/src/app/about/page.tsx` mounts `AboutExperience`; `world-navigation.ts` adds About-only chapter anchors using the existing navigation and `WorldTransition`. `web/src/content/about.ts` owns all asset references, copy and chronology. `web/src/components/about/` contains the experience controller, motion helpers, art, book, viewer, audio, source validation and scoped CSS. The approved Volleyball `damp` helper is imported unchanged; the exhibition uses its native scroll, stationary stage, independent photo motion and reversible covering principles without altering Volleyball files. The existing homepage, Developer and other identities remain untouched. Shared loopback service integration adds optional About routes only.

The stage follows native scroll, measured in viewport heights, with 85 ms exponential damping and no document wheel interception. Direct chapter anchors land within the corresponding viewing interval. The original reduced-motion document remains available as an ordered static narrative (also used in very short windows). The complete motion travel is 42.5 viewport heights for the initial nine BTech entries; the visible stage is additional.

| Chapter | Distance (viewport heights) | Composition |
|---|---:|---|
| Countryside | 0–2.35 | Five depth layers, floating captions, approaching book |
| Childhood | 2.35–5.95 | Centered album, three spreads, timed book and page-turn animations |
| Door / Memory Tree | 5.95–10.0 | Closing, restored travel, opening doorway, three hanging photos and viewer |
| Curved cover | 10.0–10.8 | Rising school composition; landscape remains behind it |
| Classes 4–7 | 10.8–17.8 | Fixed portrait frame, six alternating passages, scroll cross-dissolve and upward exit |
| Classes 8–10 | 17.8–23.4 | Three horizontal exhibitions and archive, independent image offsets and final hold |
| Intermediate | 23.4–30.2 | Ten moving photo slots, clipped midpoint heading change |
| BTech | 30.2–39.0 | Nine perspective planes, palette/image atmosphere, collection viewer |
| Four Worlds | 39.0–42.5 | Drawn stem and branches, four linked posters, final hold |

Book spans six independent pages. The open/close transition and double-sided rotating leaf are time-based; the spread selection follows distance. Controls move to the adjacent spread without intercepting global wheel input. A large native jump can skip a spread or its animation; precise physical trackpad gesture acceptance is pending. The photo viewer opens a native dialog with shared-position scale/translation, restores scroll and focus on close, and uses circular damped positions, 1.20 central scale and 1.00 at adjacent resting slots. Drag, touch, arrows and keyboard are implemented. Photo backgrounds are palette-configurable and can use a blurred approved image. The BTech scene uses CSS 3D perspective planes, not a copy of the reference Three.js renderer or its shaders. The reference's exact photographic atmosphere, depth velocity and photo-specific parallax fidelity require owner review with the final photography. The transition to the finale is a chapter change to warm paper; continuous photoreal background blending is not yet established. Gallery slot counts are configurable; initial 15 slots per entry are placeholders rather than actual memories.

Five optional music references map to countryside/childhood, early school (one shared track), secondary, Intermediate and BTech. Finale can continue or fade the fifth track. Two audio elements use a 180 ms boundary debounce and 700 ms crossfade, opt-in sound and adjustable volume. With no configured audio, silence is intentional. No copyrighted audio is distributed. Actual supplied audio playback/crossfade has not been tested.

## References and evidence

Reviewed all three supplied recordings using extracted frames: Offscript instructor (fixed portrait), Offscript Stories (floating photos), Atmospheric Depth Gallery (depth and color transitions). The live Offscript page was unavailable. The Codrops demo and article were inspected; the linked source repository identifies an MIT license. No reference code, photography or shaders were copied. Firewatch textual reference was accessible; Aimee/Ironhill did not return useful page content. Original SVG landscape/paper illustrations and a leaf mascot placeholder are explicitly provisional. Real personal photos are never stylized or replaced by unrelated people. Final Ghibli-inspired art, mascot artwork, exact copy and rights remain owner inputs.

## Asset contract

Keep all originals under ignored `private-assets/about/`. Suggested folders: `environment/opening`, `environment/trees`, `environment/doorway`, `environment/paper`, `mascots`, `childhood/book`, `childhood/photos`, `school/classes-01-03`, `school/classes-04-07`, `school/classes-08-10`, `intermediate`, `btech/semester-01` through `semester-05` with the named winter and summer break directories, `identity-posters`, `music`, `references`. Only create folders when needed.

Use `private-assets/about/media-map.json` to map exact output names to paths relative to `private-assets/about`, for example:

```json
{"opening-sky.webp":"environment/opening/sky.png","childhood-1.webp":"childhood/photos/01.jpg","music-01.mp3":"music/01.mp3"}
```

Run `python3 tools/city/prepare_about_media.py --mapping private-assets/about/media-map.json` (Pillow required). This creates a separate ignored runtime folder, with explicit filename inventory, SHA-256, source hashes, optimized WebPs capped at 2400 pixels, and copied audio. It rejects existing runtime, symlinks, traversal and tracked files. Keep originals and previous runtime packs; move the previous runtime aside before preparing a new pack. The optional service validates a maximum of 600 entries and 256 MiB; each image is capped at 8 MiB and each audio file at 32 MiB. The existing loopback host/CORS checks remain. The pack is read into the local server's memory, not a production CDN; client images are lazy/nearby-loaded and collection images only render after selection. No real media is bundled. In `web/src/content/about.ts`, set `src: 'private:childhood-1.webp'` (or environment/mascot/music values to the analogous string). Use approved local public paths only after rights review. Private URLs resolve only in the opt-in localhost review at ports 3000/3100. The standalone dev route uses the placeholders. Configure `alt`, caption, date, width/height, focal point and palette per photo. Calibrate final image layer placement, book/page layout and text lengths against actual media.

## Actual checks and limitations

Five new JS motion/content/source unit tests passed. Seven Python tests passed with synthetic assets and the exact baseline `safe_file` helper copied into an isolated test module (not a complete private service integration). Standalone strict TS checks of pure motion/content, TSX syntax and CSS parsing performed in the isolated environment. The actual React components were mounted in a Chromium fixture using React 18 and minimal Next/shared style adapters; desktop 1280x720 reached all major chapters, captured 28 frames, visited all three spreads plus a reverse turn, exercised tree viewer Escape/scroll/focus restore, wrapped the final BTech collection in both directions with 1.200 central scale, and checked document width and page errors. The first mobile samples were attempted; the combined run timed out during subsequent responsive checks. The contact sheet is real component browser output from an earlier near-final build, not the complete Next app and not final artwork. Final page-turn refinements and media pipeline are not covered by that entire earlier run. No representative continuous video recordings were completed. No dependency-aware full Next lint/typecheck/build or full Playwright suite was executed here: the local dependency tree and private cache are unavailable. No measured frame-time distribution, physical phone verification or final fidelity approval is claimed. The new `web/tests/about.spec.ts` is provided for local integrated verification. The known private homepage race/outdated selector remain open and unrelated. No final content is marked complete.

## Owner checks

Apply with the ZIP verifier. Then run lint, typecheck, `node --experimental-strip-types --test web/tests/*.test.mjs`, applicable Python tests, build, and the About and shared browser regression suites. Launch ordinary dev for placeholder review, or the established private cinematic launcher after supplying media. Inspect all chapter transitions, rapid reversal, trackpad page turns, touch carousel, final link transitions, direct hashes, reduced motion and final artwork. Do not commit or advance to branding until owner approves the framework.

## Fix 01 — lint and narrow-screen geometry

Baseline `e91462086dc49725870762ddeb2909fcc85d6b21` independently matched to GitHub main. The owner reported an exact 22-file application, three ESLint errors and one warning, and 31 of 34 targeted browser tests passed. All three browser failures measured 323px document width at 320px; the chained lint command stopped before subsequent typecheck, unit, Python and build checks.

- `about-experience.tsx`: retain the mutable pointer binding, but make the damped mouse vector binding constant; its coordinates are still mutable. No change to motion.
- `about-viewer.tsx`: use the originating pointer event's monotonic `timeStamp` for both down and move. Keep the existing velocity formula, minimum 1ms delta, clamped momentum, circular wrapping and 1.20 central scale; no purity rule suppression.
- `about-audio.tsx`: capture a stable generation counter object in effect setup. Cleanup increments that same live counter before canceling the animation and releasing audio nodes, so outstanding play promise callbacks remain invalidated even after later requests. No track, volume, crossfade or chapter mapping change.
- `about.module.css`: the mobile Memory Tree used `96vw` inside a section with 16px padding on each side; its auto-sized grid track could exceed the available 288px. A Chromium fixture using the committed stylesheet and matching tree markup measured x=16, width=307.1875, right=323.1875, document width=323 at both 320×568 and 320×620. Bound the grid track and composition to the available inline space, retaining the existing viewport/height caps. The same fixture then measured x=16, width=288, right=304, document width=320. 390×844, 700×700 and 768×1024 also fit. No root clipping or global overflow rule.
- `web/tests/about.spec.ts`: retain existing checks and add narrow tree bounds/width before opening the viewer, then retain the post-close width assertion; also test a real drag from photograph 1 to photograph 2 and return to 1.

Executed in the correction environment: all six changed-file preimages matched the verified GitHub tree (recovered from the previous ZIP); five About motion/content/source tests passed, TypeScript/TSX syntax transpilation and CSS parse passed; isolated Chromium tree geometry reproduced and corrected the exact overflow, and a native pointer fixture using the extracted actual viewer motion and pointer handlers passed four drags including both wrap directions. These are isolated checks, not full React/Next.js execution. Git clone failed due to DNS and the complete dependency tree/React ESLint plugin is absent, so dependency-aware lint/typecheck/build, full app Playwright, actual music and physical device verification are pending. No visual design changes, assets, dependencies or remote writes. About remains under owner review.
