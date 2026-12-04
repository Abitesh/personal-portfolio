# Day 5.2A — Designer world review

This review implements the owner's book opening, five-poster presentation, deferred interface case studies and apparel mockup exhibition. It does not change the city, camera, other worlds, global navigation, existing Designer hero content, creative leadership, creative process or gallery dialog. Owner approval of the visual implementation and all final artwork remains pending.

## Interaction
- Direct `/designer` entry offers an original CSS-perspective book with drifting print texture. Open the cover, hold the blank spread briefly, then zoom through the pages into the existing hero. Escape and Skip opening bypass it. Reduced motion and deep links bypass the intro.
- Chapter 02 has five poster slots. A sticky viewport with native scroll advances through five equal dwell intervals; reverse scroll reverses the sequence. No wheel event is intercepted. Drag horizontally, click a poster or use the arrow controls to select another. The keyboard responds within the pinned section, or within its controls in reduced-motion mode. Native fast scroll may skip intervals, so visitors are not trapped.
- Chapter 03 lists the three owner-named future interface case studies without invented evidence.
- Chapter 04 uses a five-slot overlapping mockup deck. Clicking or using arrow controls changes the foreground item. The quantity is provisional; replace with the actual approved apparel collection.
- Original illustrative placeholders are clearly labelled. They are not claimed as owner artwork.

## Artwork replacement
The `bookCover`, `posters` and `shirts` arrays/objects are in `web/src/components/worlds/designer-exhibits.tsx`. Assign approved local image paths and real alternative text/titles when available. The five poster backdrops use the existing paper/ink/red/grey palette and a darker red derivative. The shirt source may be a transparent PNG/WebP or a full mockup image. Do not track raw private images or unapproved work. Store approved optimized public derivatives according to the repository asset policy. Keep source originals private. No external image requests or new packages are introduced by this patch.

## Verification and acceptance
Run lint, typecheck, timeline tests, build, and `npm --prefix web run test:e2e -- designer-exhibits.spec.ts day4-worlds.spec.ts`. The new browser tests cover the opening, skip/deep links, scroll direction, arrow controls, drag (desktop), reduced motion and retained content. These are authored regression tests, not a claim that the full application has been executed in the patch environment.

Launch `python3 tools/city/launch_day3.py` from the repository root and open `/designer`. Review the book before clicking; verify blank pages before zooming into the existing hero; scroll through all five posters and backwards; use neighbouring posters, arrows and drag; continue to UI/UX; inspect the overlapping shirt cards; verify the existing chapters and spiral return. Review touch, keyboard, reduced motion, and bright/dark contrast. Final owner approval and production asset rights remain pending.

## Refinement 02 — full-viewport review (December 4, 2026)

Baseline: `2c8ade64876a9b1b0a6eba39aaa375dfb02d3c87`. The owner reported 16/16 browser tests passing for the preceding milestone, then requested the refinements below. These supersede the earlier interaction details above.

- Shared header is a fixed transparent overlay, with the hamburger close to the safe top-right edge. The navigation labels, menu behavior and shared world-transition controller are retained. Neutral white lines and shadow maintain contrast across changing backgrounds; text pages use dark ink.
- Designer intro fills the viewport. The title and enlarged cover arrive from the left; the cover floats over moving procedural light/texture. Scroll is locked while the gate is active. Click anywhere on the opening (except the shared navigation), or use the opener with Enter/Space. The visible skip and Escape bypass are removed. Reduced motion, no script and deep links remain accessible without the opening.
- The Contents panel is removed. The original hero links to Posters; the old `#chapters` anchor aliases that exhibition. All later content remains.
- The five posters retain native reversible scroll, drag, keyboard and selection. The moving circular gradients use the red/paper/ink palette. Posters are larger, thicker and have increased depth and pointer response. Only the side arrows are visible as navigation; the selection status is still accessible to assistive technology.
- Branding is full bleed: the original centre slot stays fixed, four side slots on each side move outward continuously, with three visible and the fourth recycling. No selection arrows. A small playback-pause control and static nine-item reduced-motion grid preserve accessibility. Nine provisional image slots are not finished owner artwork.
- No changes to the cinematic, camera track, city assets, hub, shared geometric world-entry controller, UI/UX case-study data or remaining worlds beyond the header overlay.

Verification: source blobs matched the current GitHub file hashes; isolated Chromium layout checks at 1440×900, 1280×720, 390×844, 320×568 and 844×390 cover the opening viewport and scroll lock, side arrow layout, central mockup stability, side movement, reduced motion and overflow. This is a CSS fixture with representative HTML and a small gate driver, not the running Next.js application. Dependency-aware tests and owner visual acceptance remain pending.

Run lint, typecheck, timeline, build and `npm --prefix web run test:e2e -- designer-exhibits.spec.ts day4-worlds.spec.ts navigation-refinement.spec.ts day5.spec.ts`. The asset-dependent `day3-review.spec.ts` requires the validated local launcher; its existing hub restoration test now opens the gated Designer book before returning.
