# Developer World — Refinement 02

The working baseline was the installed, uncommitted Refinement 01 tree on `041a8fd284c62c46679ead7089564540f623eef3`. Local and remote main matched. Work continued in place, without reapplying the preceding patch. The source-only archive compares the exact Refinement 01 preimages with this refinement. All original and runtime art remains private.

## Doorway and genkan

The facade and door group used to disappear at world depth 22.10. The opaque room enclosure was delayed until depth 21.95, the garden backdrop and ground followed two different cutoffs, and the photo plane could render before its room textures arrived. Those independent thresholds let the forward camera see exterior past the side of the room, and allowed a disjoint frame near the same cutoffs in reverse.

The facade, pivots, front wings, jambs, gabled ceiling and stone foundation share one house assembly. The room is present before the leaves open. The threshold, side wall returns and gable close the view through the structure. The facade and doors have no camera-depth visibility cutoff. Depth occlusion and the camera frustum apply in both directions. The outdoor scenery can remain behind the structure since the room encloses the exterior-facing sight lines.

The lowered entry floor is separated from a raised timber step. The shoe cabinet and small bonsai sit by the raised boundary, with two pairs of indoor slippers on the lowered side. Hachiman keeps his shoes on the entry side, with his original rear-view artwork and reveal. These are original lightweight geometry and sampled materials. They did not require a new private asset or an update to the validated image pack.

## Camera and garden

The garden appearance and its seven exact dependencies and durations retain the Refinement 01 values. The garden settles at depth 3.10. Oikawa is at depth 8.85, two units closer to the house than before. A 65svh on-axis advance from 307 to 372 ends at depth 4.74. The first circle cue starts at 380svh. The hold ends at 545svh and the exit at 610svh. The camera then clears Oikawa's left side and keeps the old house and room timings. The full 1460svh travel remains unchanged. The two matched lanterns sit at x ±1.56 and depths 11.80 and 12.20. Both use grounded shadows and the original lantern artwork.

The neutral indoor camera ends its approach at depth 24.40 and pushes to 24.92. Hachiman moves from depth 28.14 to 27.392. His original height and silhouette are unchanged. The depth ratio targets a 25% increase. With the tilt adjusted to include his feet, the full perspective projection measured 54.4% of desktop view height in Refinement 01 and 66.7% in the new neutral pose, about 23% larger. His feet remain visible at the end of the push on desktop and on the emulated phone. A cabinet edge may leave the narrowest phone framing as the camera advances.

## Technical Interests

The ten rectangular field studies keep independent fixed outward rotations of up to 25 degrees. A normalized ellipse and the resting card positions define a continuous distance falloff. At an exact resting card centre the closest card reaches 1.42×, neighboring cards about 1.16× and the next pair about 1.03×. A bounded radial displacement pushes the closest card outward by up to 22 pixels without changing its angle. One damped transform writer updates only while the cards are moving. The ring itself has no pointer tilt, popup, or layout morph. Clicking or tapping changes the central title, description and supporting information. Keyboard focus uses the same movement model, arrows move focus and Enter or Space selects.

The live source index includes the prior generated forward and reverse videos and screenshots. The Refinement 02 attachment folder contained the pasted brief only. The separate owner recording, Dock reference recording and Japanese entrance reference were not available for direct comparison. The genkan and Dock work follows the described composition and motion. Existing exhibition field studies are still placeholders for owner-approved photographs.

## Evidence and performance

Local evidence is under `private-assets/day5.2e-refinement-02-review/delivery/`. The recordings are `forward-walkthrough.webm`, `reverse-walkthrough.webm` and `radial-gallery.webm`. The first two also supply the focused `doorway-forward.webm`, `doorway-reverse.webm` and `oikawa-approach.webm` excerpts. The gallery recording follows all ten cards and makes three consecutive selections. The `before-after.jpg` comparison pairs Refinement 01 captures with the new garden, doorway, interior and gallery. Individual placement images and the `desktop-review.jpg` and `mobile-review.jpg` sheets show the cinematic camera on both viewports. The motion data and frame intervals are in `browser-measurements.json`, `dock-travel.json` and `ring-samples.json`. Project selection and the original 40% media composition were retained.

The private pack now decodes the essential room images with the garden. Room textures are uploaded and shared room shaders prepared at scene setup. In the recorded headless Chromium run on Apple M4 with ANGLE Metal, the 1980 × 1140 canvas was ready in 987 ms. Sampled phases had 16.7 ms median and 90th percentile frame intervals. The largest recorded interval in the sampled garden reveal was 33.3 ms. The measured approach to the sill peaked at 16.8 ms over 88 samples. Scene complexity ranged from 13 to 139 draw calls in that capture. These are local capture measurements, not a guarantee on other devices. There were no recorded page or WebGL errors. Phone screenshots are emulated.

## Separate homepage regression

A headless repro on an isolated clean export of the Git baseline reproduced the desktop race before any world route loaded. Clicking Home and issuing the test's scripted 0.62 scrub before the next animation frame moved the page to 3251 px, then the queued Home landing reset it to 0. A probe executed after the queued landing held at 0.61995. The mobile test also waits for `Spiral stops` and a Developer button. The committed markup already exposes `Spiral identities` with projected links, including the Developer link. A separate homepage change should await an explicit completion signal before issuing the scrub and exercise the current touch preview and link contract. No homepage or spiral implementation changed in this refinement.

## Launch

```sh
python3 tools/city/launch_day3.py --port 3100 --no-open
```

Open `http://127.0.0.1:3100/developer` or append `#technical-interests` for the gallery. Use the current preview if it is already running.

## ESLint, TypeScript and unit checks

ESLint and TypeScript passed. All 51 JavaScript tests and 72 Python tests passed.

```sh
npm --prefix web run lint
(cd web && npm exec tsc -- --noEmit)
(cd web && node --experimental-strip-types --test tests/*.test.mjs)
python3 -m unittest discover -s tools/city -p 'test_*.py'
```

## Playwright checks

All 36 scoped checks passed with one background worker across desktop Chromium and an emulated iPhone. The run included the complete Developer suite, Day 4 worlds, navigation, and the ordinary homepage navigation checks. The separately reproduced private homepage/spiral case was outside this passing set. With the private preview running, use the repository’s default settings or the local review configuration for the observed Chrome and Metal setup.

```sh
cd web
DAY3_CINEMATIC_URL=http://127.0.0.1:3100 npm exec playwright -- test \
  --config ../private-assets/day5.2e-refinement-01-review/playwright.review.config.mjs \
  --output ../private-assets/day5.2e-refinement-02-review/playwright-results \
  'developer-review\.spec\.ts$' 'day4-worlds\.spec\.ts$' 'navigation-refinement\.spec\.ts$' \
  '[/]navigation\.spec\.ts$' '[/]homepage-navigation\.spec\.ts$'
```

## Production build

`npm --prefix web run build` completed in an isolated copy of the working source. After starting that build, home, Developer, Designer, Editor, Volleyball, About and Resume all returned HTTP 200. The application is still a review build. It has no `robots.txt` or `sitemap.xml` route.

## Source inventory

- `web/src/components/developer/developer-assets.ts` and `developer-scene.tsx` preload and prepare the room.
- `developer-space.ts` and `developer-genkan.ts` supply the house enclosure, entry geometry and furniture.
- `developer-motion.ts`, `interest-gallery.tsx` and `developer.module.css` implement the new framing, scroll allocation and gallery controls.
- `web/tests/developer-motion.test.mjs` and `web/tests/developer-review.spec.ts` cover the motion and browser regressions.
- `CHANGE_LOG.md`, `ERROR_LOG.md`, `HANDOFF.md`, `TASK_TRACKER.md`, `docs/design/VISUAL_DECISIONS.md` and this report record the implementation and review.

HEAD, the index and remote refs were left as found. Owner visual acceptance and publication rights remain open.
