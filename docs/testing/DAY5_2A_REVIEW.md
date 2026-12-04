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
