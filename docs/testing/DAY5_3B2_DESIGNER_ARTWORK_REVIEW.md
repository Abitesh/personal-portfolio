# Day 5.3B.2 — Designer artwork review

Starting commit: `9fa09c8aec1c75eac763cb94ad1036aef06d4dc5` (`feat(branding): integrate official Four Worlds Clover and Signature A`). Owner accepted the global branding and authorized artwork/content replacement only. No homepage, other world, navigation, footer, UI/UX, book motion, poster motion, apparel motion or gallery dialog controller changes.

## Source mapping

All paths below are relative to the ignored `private-assets/designer/artwork/`. The original files stay untouched. Output names are relative to ignored `private-assets/designer/runtime/`.

| Original | Runtime | Placement |
|---|---|---|
| `01-book-cover/The Designer.png` | `book.webp` | Opening book front |
| `03-posters/Poster - 01.png` | `intro.webp` | Beyond the Horizon, introduction |
| `03-posters/Poster-02.png` | `poster-01.webp` | Earned. Not Given. |
| `03-posters/Poster-03.png` | `poster-02.webp` | Go Slow |
| `03-posters/Poster-04.png` | `poster-03.webp` | Hachiman |
| `03-posters/Poster-05.png` | `poster-04.webp` | Dream Bigger |
| `03-posters/Poster-06.png` | `poster-05.webp` | Lost in Thought |
| `06-branding/1.png` | `apparel-01.webp` | Luzer deer/skull |
| `06-branding/2.png` | `apparel-02.webp` | Icarus |
| `06-branding/3.png` | `apparel-03.webp` | Fearless tiger (existing centre slot) |
| `06-branding/4.png` | `apparel-04.webp` | Discipline |
| `06-branding/5.png` | `apparel-05.webp` | Luzer skull |
| `06-branding/6.jpeg` | `apparel-06.webp` | Japanese wave |
| `06-branding/7.jpeg` | `apparel-07.webp` | Owl |
| `06-branding/8.jpeg` | `apparel-08.webp` | Japanese koi |
| `06-branding/9.jpeg` | `apparel-09.webp` | Bear |
| `08-creative-process/1.png` | `process-before.webp` | Dream Bigger, unfinished |
| `08-creative-process/2.png` | `process-after.webp` | Dream Bigger, developed |

The owner corrected the Creative Process folder after the initial specification. Expect the same numeric filenames there; never use the Creative Leadership folder as a substitute. If the filenames differ, stop and confirm the mapping; do not rename or delete the originals. The two process assets must have identical source aspect ratio, and are prepared at one common size without cropping or upscaling. Visual registration of common printed elements must be inspected by the owner. The committed process is a two-item gallery with an enlargement dialog and Previous/Next controls, not a dedicated morph animation; reuse the exact existing mechanism. The existing apparel sequence has design 03 at centre, 01/02/04/05 on the left and 06–09 on the right. Preserve this arrangement rather than reordering the animation.

## Integration decisions

- The supplied book already includes its own signature and title. The additional white Signature overlay remains on the original placeholder only, preventing duplicated branding on the real cover. The book's surrounding title, transformed surface, perspective, shadows and timing are unchanged. The intro uses the existing fixed image boundary. All real image surfaces contain the complete source image; Go Slow necessarily has paper margins within the unchanged portrait frame. No additional design concept or art generation.
- Poster environmental pairs (base / accent), in order: `#244552 / #427385`, `#304f69 / #467793`, `#273d52 / #52788f`, `#332921 / #9a5229`, `#283e31 / #57714a`. Chosen from the actual preview color samples and darkened for white metadata contrast (endpoint minimum 4.73:1). Keep the existing ceil travel index, 650 ms settling, 1.2 s arrival and circular gradient interpolation. Existing placeholder palettes still apply when the private pack is disabled. The only motion-loop edits are its stable palette dependency and choosing the existing navigation tone from the palette ink, not from a hardcoded index.
- Keep the original process figure area and dialog height limit. Both states use the same `object-fit:contain` and a fixed 1.45 figure aspect ratio, letterboxing if needed. Existing captions and controls remain in their slots. No authored motion is added. Preserve the existing leadership title, existing 2025–2027 label and tools; add the owner's NovaGRID promotional poster role, November 15, self-reported 200+ participants, and planned February Design Forge. No event photos, invented year, outcomes or UI/UX changes.
- Local preparation uses Pillow, tagged color conversion to sRGB, correct orientation, complete artwork/alpha preservation, WebP Q94 for cover/poster/process, Q92 for apparel, 2048 px and 1600 px caps respectively; no upscaling. Browser eager-loads cover/intro, later artwork uses native lazy loading in existing dimensions. The route bypasses the Next image optimizer/cache and retains the existing placeholder or explicit unavailable state on load failure. No new npm packages, no new readiness gate or delay. Physical-device loading and frame timing need measurement on the actual application.
- The private same-origin endpoint `/designer-media/[asset]` is a separate exact-name gate, patterned after the current branding route. Both `DESIGNER_PRIVATE_REVIEW=1` and `NEXT_PUBLIC_DESIGNER_REVIEW=1` are required; Host must be `127.0.0.1:3000/3100/3200`, Origin (if present) must match, cross-site fetches are rejected. No broad directory route, CORS permission, public cache or original paths. Runtime files and manifest reject symlinks/traversal; byte size and SHA-256 are checked per request. Missing or invalid manifest preserves placeholders; missing individual files fall back. Private source and runtime remain ignored. Prepare the pack before starting/building with review flags, because static route generation may read the local manifest at build time. Do not deploy with these flags. Keep the public art and licensing approval separate.

## Actual verification and limits

- Verified the latest GitHub branch and read AGENTS, roadmap, handoff, previous Designer and branding reports. All 17 source hunks were independently matched against exact committed preimage contexts; full pre/post SHA-256 values were derived from the exact committed connector source. Three log append hunks target the current committed tails. The archive verifier checks actual HEAD, Git blobs, file hashes, index and inventory before/after local application. Direct Git cloning was blocked by DNS, so a local hunk-context fixture is used for forward/reverse patch testing rather than a full checkout.
- Seven supplied poster/cover previews were WebP (not the installed PNG bytes): 1447x2048 book, 1446x2048 intro, 1446x2048 poster 01, 2047x1865 poster 02, 1537x2047 poster 03, 1446x2048 posters 04/05. All tagged ICC. Actual apparel ZIP originals were inspected: 1.png 2700x3375, 2.png 3105x3881, 3.png 1080x1350, 4.png and 5.png 3105x3881, all true alpha; 6.jpeg 688x755, 7.jpeg 1000x1000, 8.jpeg 1066x1600, 9.jpeg 1600x1600, all RGB with ICC. Exact SHA-256 checks are included for apparel. Poster preview luminance fingerprints and aspect ratio check the local PNG composition, but are not exact PNG byte hashes; the locally generated manifest records exact source and output hashes for all 18 assets.
- Actual intake fixture used the seven uploaded previews losslessly decoded to PNG, the nine exact ZIP originals, and two synthetic process canvases solely for registration testing. It prepared and then re-verified 18 WebPs totaling 3,842,846 bytes. Five alpha apparel assets retained transparency; four JPEG backgrounds remained opaque. The original process pair, supplied visually after the initial request, was not available as mounted bytes here. No substituted artwork in the delivery. Its actual resolution, profiles, hashes, common-graphic alignment and final appearance are owner-side checks. Contact sheet is an artwork/fit/palette review, not an integrated app screenshot. No private image bytes included in the patch ZIP.
- Five new Python tests and two new Node tests passed (preparation/reuse, original/derivative tampering, symlinks, path traversal, color/alpha, process registration, exact route flags/Host/Origin/allowlist, palette contrast). Five new TS/TSX files passed syntax transpilation. Full Next/React dependency-aware lint, typecheck, production build, baseline and post-change Playwright, full motion walkthrough, real mobile screenshots and frame-time comparison are pending on the owner machine. New focused Playwright tests cover actual source IDs, book opening/failure, forward/reverse arrival, palette, nine apparel slots, dialog order and private endpoint; they have not been run here. Existing ordinary regression assertions and all motion files remain untouched. Earlier private cinematic spiral regression is out of scope and not independently reverified.

## Local review

From the repository root, prepare or verify the pack with `python3 tools/city/prepare_designer.py`. Then launch:

```zsh
BRANDING_PRIVATE_REVIEW=1 NEXT_PUBLIC_BRANDING_REVIEW=1 \
DESIGNER_PRIVATE_REVIEW=1 NEXT_PUBLIC_DESIGNER_REVIEW=1 \
python3 tools/city/launch_day3.py --port 3200 --no-open
```

Open `/designer`, `/designer#the-designer`, `/designer#posters`, `/designer#interfaces`, `/designer#identity`, `/designer#leadership`, `/designer#process`. Review desktop/mobile, reverse scroll, native drag/touch and keyboard. Check complete cover/text, Go Slow paper margins, nine mockups, exact before/after fitting and no new network errors. Capture the real walkthrough and inspect contrast and registration. Stop the launcher before standalone browser tests. Run ordinary tests with Designer flags unset (the existing tests assert the placeholder titles/palettes); the new private artwork suite separately with both Designer flags set. No tests are removed or weakened. Full instructions are in the patch package. Verify private paths remain ignored and untracked; check reachable history before any publication. Hachiman/Oregairu artwork, apparel graphics/mockup rights, third-party photos/fonts/graphics and any other publication permissions remain subject to owner clearance. No commit/push/deploy performed.
