# Developer World — Refinement 03

## Baseline

The exact starting point was the installed Refinement 02 working tree on `041a8fd284c62c46679ead7089564540f623eef3`. Local and GitHub main matched, the index was empty, and the worktree contained earlier tracked edits and untracked Developer code, tests and documentation. The source backup uses the captured preimages of those local files. The garden, exterior doors, project exhibition, character positioning and other portfolio routes retain their approved choreography.

## Interior

The new primary plate is `traditional Japanese genkan entrance.png`, registered to the room’s lower stone floor, one raised wooden threshold, upper floor, walls and ceiling. Its light and timber grain come from the artwork. The cabinet uses the supplied `Getabako.png` including its painted side face. A separately cropped bonsai sits on the cabinet. The lantern is attached to an overhead support above it, with restrained warm spill. The three slipper pairs were separated from the group in `Slippers.png` and placed individually to Hachiman’s left with their own contact shadows. The older `09-house-interior.png` remains available in the previous pack for archival review.

The existing perspective camera moves among independent meshes. A calibrated room projection registers the painted step to its physical riser and keeps one matched stone floor. A recessed projection stabilizes long wall and ceiling lines through the wider entry view. The final view uses the calibrated projection and the original Hachiman placement, artwork and camera push. The measured character height is 66.7% of the desktop viewport at the neutral stop and 79.9% at the end of the push. The reference vase and tabletop lamp were optional and omitted. The narrow mobile shot crops the far-right cabinet and lantern during the close push to preserve Hachiman’s approved framing.

The interior overlay contains seven WebPs, a source hash and crop dimensions for each derivative, and SHA-256 file validation before serving. The full genkan plate retains its 1672 × 941 pixels. Furniture uses lossless transparent cutouts. The overlay totals 2.83 MiB, and all new textures are decoded and warmed before the house is reached. The loopback server serves the fixed asset inventory. Originals and references stay in their source directories.

## Gallery and motion

All ten rectangular field studies occupy one circle with equal horizontal and vertical radius and 36° intervals. The cards point outward and their caption edges face the centre. Space for the 135% outer corners is included in viewport fitting. Narrow or short viewports offer a compact selection layout if the ring cannot keep usable button widths. Reduced motion offers a static selectable gallery alongside the existing semantic fallback.

The owner’s Dock recording shows size transferring continuously between neighbors and retreating as the pointer leaves the icon strip. Here, wrapped angular distances of zero, one, two and three card intervals map to 1.35, 1.15, 1.05 and 1.00. Smooth interpolation between those values and a radial activity band produce continuous transfer as the pointer crosses gaps. Growth is anchored at the inner caption edge, with at most 10.5% of a card width in additional outward movement. The 105 ms exponential damping is frame-rate independent. Rotation remains stable and the controller stops when targets settle. Selection updates the centre text, including with touch, Enter or Space. A selection replaces the previous animation immediately and its description follows its heading.

| Distance in viewport percentages | Visual change |
| --- | --- |
| 1015–1100 | Existing interior push |
| 1100–1230 | Stationary interior view |
| 1230–1340 | Incoming curved panel, using 90 ms scroll damping |
| 1340–1450 | Circular scale and opacity entrances, starting at 73% scale |
| 1444–1500 | Japanese label, heading, description and link |
| 1500–1640 | Stationary interactive gallery hold |

The cover borrows Volleyball’s translated panel and flattening elliptical edge, with a maximum 7.5% vertical radius halfway through travel. The camera stays in place as this section rises. Each card retains its base position and orientation. The ten starts are offset by 0.065 of normalized reveal progress, with each card’s reveal taking 0.34 of that progress. A single scroll sample drives the panel, card entrance and copy timings in either direction. The gallery becomes interactive after the sequence, and its direct link lands in the hold.

## Visual evidence

The private review directory is `private-assets/day5.2e-refinement-03-review/`. Its `delivery/` folder includes:

- `developer-refinement-03.webm` with the full forward walkthrough through the gallery and the reverse passage from the gallery back to the doorway.
- `interior-camera.webm`, `forward-curved-reveal.webm`, `reverse-curved-reveal.webm` and `dock-interaction.webm` with the focused clips, including a 360° pointer sweep, rapid adjacent reversals and four selections.
- `desktop-review.jpg`, `mobile-review.jpg` and the original browser captures, including the genkan props, halfway cover, exact hover targets and center-only selection.
- `reference-comparison.jpg` and `dock-comparison.jpg` with the supplied reference and actual result. Phone results use emulation.

## Tests and performance

ESLint, TypeScript, the production build, all 53 JavaScript tests and all 73 Python tests passed. The headless Developer suite passed all 12 checks with one worker across desktop Chrome and an emulated iPhone. Both doorway checks passed again after the final projection adjustment. The suite verified 10 unique cards, ring coordinates and rotation, exact neighbor scales and restoration, center-only selection, curve reversal, camera continuity, the seven runtime textures, keyboard and touch controls, narrow reduced-motion layout, WebGL fallback and the retained project interactions.

The final capture ran on Apple M4 via ANGLE Metal at a 1980 × 1140 canvas size. The private scene became ready in 1048 ms in that local run. Sampled frame intervals had 16.7 ms medians. The sill crossing measured 136 intervals with a 16.8 ms maximum. The Dock sweep measured 224 intervals with a 16.8 ms maximum. Two garden intervals exceeded 20 ms, with a 33.4 ms maximum. These are browser frame callbacks from one local run. The recording is encoded at 25 fps. The page and WebGL reported no errors, and every requested private derivative returned HTTP 200. The development mount canceled two initial index requests that subsequently succeeded.

## Preview and checks

With the existing spatial pack present and the preview stopped, run from the repository root:

```sh
python3 tools/city/prepare_developer_interior.py
python3 tools/city/launch_day3.py --port 3100 --no-open
```

The first command is only for a missing interior overlay. The installed pack is already prepared. Use `http://127.0.0.1:3100/developer` or `http://127.0.0.1:3100/developer#technical-interests` for direct entry.

```sh
npm --prefix web run lint
(cd web && npm exec tsc -- --noEmit)
node --experimental-strip-types --test web/tests/*.test.mjs
python3 -m unittest discover -s tools/city -p 'test_*.py'
npm --prefix web run build
(cd web && DAY3_CINEMATIC_URL=http://127.0.0.1:3100 npm exec playwright -- test \
  --config ../private-assets/day5.2e-refinement-01-review/playwright.review.config.mjs \
  --output ../private-assets/day5.2e-refinement-03-review/playwright-results developer-review.spec.ts)
```

The previously recorded private homepage spiral race and outdated selector remain separate from these checks. The gallery artwork is the ten existing field studies pending final photography. Owner acceptance, physical iPhone testing and publication rights remain open.

## Source inventory

- `tools/city/developer_environment.py`, `prepare_developer_interior.py` and `test_developer_environment.py` implement, prepare and validate the private overlay.
- `web/src/components/developer/developer-assets.ts`, `developer-space.ts` and `developer-genkan.ts` load the new plate, register the room and position the props.
- `developer-experience.tsx`, `developer-scene.tsx`, `developer-motion.ts`, `interest-gallery.tsx` and `developer.module.css` implement the scroll choreography, circular layout and interaction.
- `web/tests/developer-motion.test.mjs` and `web/tests/developer-review.spec.ts` cover geometry, timings, interaction and asset loading.
- `CHANGE_LOG.md`, `ERROR_LOG.md`, `HANDOFF.md`, `TASK_TRACKER.md`, `docs/design/VISUAL_DECISIONS.md` and this report record the work.
