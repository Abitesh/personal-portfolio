# Developer World — Refinement 01

The private `/developer` scene was implemented directly in the local working tree against `041a8fd284c62c46679ead7089564540f623eef3`, the observed local and remote main. The earlier Developer framework was already present as unstaged and untracked work. The reconstruction includes that framework’s intended navigation and case studies. The index was left as found.

## Original art and corrections

The old CSS scene enlarged and moved a common registration canvas. A provisional mask cut through the measured artwork, and padded door textures left visible gaps. Several foliage sheets overlapped, the stones moved as one image, and the old project detail took the garden out of view.

The spatial intake uses the installed gate frame and doors, garden, exterior and doors, room, rear-facing Oikawa and Hachiman, maple leaves, moss sheet, lantern, corrected installed stepping-stone PNG, cedar, ground and six motifs. The source contact sheet records the artwork inspected. Derivatives cut the four leaves individually, isolate one shrub and one complete stone, preserve original frame alpha and use native-size lossless WebP. The installed stone PNG was the single matching source in the directory. Both character images retain their supplied poses and native pixels. All 24 derivatives and the private manifest occupy approximately 27.3 MiB. The old source and runtime remain available locally.

| Assembly | Source frame | Measured opening with jamb overlap | Hinge travel |
| --- | --- | --- | --- |
| Outer gate | 1672 × 941 | x 499–1173, y 378–941 | 1.58 rad inward per leaf |
| House | 1774 × 887 | x 725–1049, y 456–775 | 1.58 rad inward per leaf |

The scene uses one camera, depth testing, geometric floors, individually turned leaves with thickness, threshold steps, a connected room and projected floor textures. The garden ground and distant plane sample the same source artwork at their join. The near room floor continues the floor from its supplied photograph and the walls and ceiling reuse separate crops. Individual soft contacts ground the stones, shrubs, house and characters.

The camera begins 5.3 units outside the gate, settles at 2.55 in the garden, passes just over one unit left of Oikawa at 6.85, approaches the house opening at 22 and settles at 24.4 before pushing in to 24.92. Hachiman stands at 28.14. Both characters begin on the optical axis and use natural human dimensions. Neutral projection targets about 47% and 55% of desktop viewport height respectively, with the room push increasing Hachiman's projected height by about 16%. Both depth placements preserve the original cutouts.

The pointer shifts the actual view with 155 ms damping. Touch uses the main path and reduced motion uses direct HTML content. Room textures load after the outer gate opens. A few independent low-amplitude rotations animate the upper branches and bushes. Sixteen warm, small world-space dust motes sit on the window side of the room. Idle ambient draws are capped near 30 Hz and pause offscreen, under the project modal or when the document is hidden. Shadow strength and footprint were tuned separately for the house, stones, foliage and characters.

## Timing

Garden cues use normalized progress before easing. At the designed speed the reveal takes 3,245 ms. Forward scroll can advance it. Stopping after the gate opens allows it to finish. Reverse travel samples the earlier layer states.

| Cue | Start | Duration | Trigger |
| --- | ---: | ---: | --- |
| Background | 0 ms | 1,180 ms | Gate reaches fully open |
| House | 826 ms | 1,200 ms | Background 70% |
| Left maple | 1,426 ms | 1,110 ms | House 50% |
| Right maple | 1,648 ms | 1,070 ms | Left maple 20% |
| Bushes | 1,648 ms | 850 ms | Left maple 20% |
| Stones | 1,903 ms | 780 ms | Bushes 30% |
| Oikawa | 2,605 ms | 640 ms | Stones 90% |

Native scroll distances are in viewport-height percent. Gate opens 25–140, gate pass 140–220, garden scroll budget 140–300, circle entrance 320–405, viewing through 545, then exit through 610. House approach 610–770, door opening 770–875, threshold 875–945, room then Hachiman 945–1015, push through 1100, stationary through 1230, Technical cover 1230–1340 and gallery hold 1340–1460. The six patterned Japanese numeral seals retreat by a full viewport width and scale to 80%, so their labels leave with them. The media occupies a flush 40% desktop rail on either side, with only thin vertical joints between independent rectangles. Each rectangle enters 155 ms after the previous one and grows to 106.5% from its anchored edge on hover. Text rectangles use the supplied washi texture, and future photographs can fill the rail width at their native aspect ratios. Title letters rise every 24 ms and the description follows. Both sides keep the canvas at the recorded scroll and camera position. Escape returns focus to the originating circle. The gate, room, project and gallery headings use the same Barlow Condensed display family as the other worlds.

## Technical Interests

The [Akshit Rana demo](https://www.akshitr.com/components/circular-gallery) was opened in hidden Chromium. Hover, click, Escape and the Code tab were exercised. The registry was subsequently retrieved over the browser request path. Its source uses springs, perspective rotations and shared-layout transitions. The registry did not declare a license. The local implementation uses its own damped ring transforms and Web Animations to expand a card and morph it back. It preserves pointer, keyboard and touch access and the selected central text. No registry source or demo media was copied. The topic list derives from the existing verified case study content. The field studies, project media and room copy remain provisional.

## Local review

```sh
python3 tools/city/launch_day3.py --no-open
```

Open `/developer` on the printed loopback address. `/developer#technical-interests` lands directly on the gallery. On this machine the spatial pack is already in place. On a fresh checkout with the same originals, prepare the spatial pack once with `python3 tools/city/prepare_developer_spatial.py --confirm-corrected-stones` and Pillow installed.

Final screenshots, forward and reverse recordings, reference observations and timing JSON are in the ignored `private-assets/day5.2e-refinement-01-review/final-refinements/` directory. The request attachment directory contained the brief only, so the original-state comparison was captured from the running local website.

## Measurements

Local headless Chromium on Apple M4, ANGLE Metal and a 1980 × 1140 drawing buffer at DPR 1.5. The final recording collected browser frame intervals across the door motions, garden reveal, forward walk, project details, the interior push and gallery interaction. Each measured phase showed a 16.7 ms median and 90th percentile. Individual frames reached 83.4 ms during the garden reveal and 99.9 ms during threshold and room entry. Eight to 100 scene draw calls were recorded. The measurements include capture overhead and represent the local machine only. No browser page or WebGL errors were recorded in the final visual session.

Gallery capture measured near 2° pointer-driven tilt, 1.19× hovered card enlargement, and a visible selected topic in the ring centre after the expanded artwork closed. The desktop project checks measured 40% width at rest and 106.5% hover with the anchored edge and adjacent rectangle unchanged.

## Verification

- ESLint and TypeScript passed. All 49 JavaScript unit tests and 72 Python tool and asset tests passed.
- The production build passed in an isolated source copy. All eight portfolio routes responded with HTTP 200 from the production server.
- The scoped Playwright run covered 34 desktop and mobile-emulated scenarios. It passed 33 initially. The desktop gallery focus assertion failed during animated close, and passed on a targeted rerun after focus restoration was moved after native dialog cleanup. The normal reduced-motion and no-JavaScript direct route checks passed on both viewport classes.
- The separate exploratory private homepage navigation check failed on desktop and timed out on mobile before Developer mounted. That broader run was stopped after the Developer scenarios. Those homepage/spiral paths were outside this refinement.
- The forward and reverse videos run approximately 43 and 23 seconds. They cover gate and house movements, both project sides, the indoor hold and gallery interaction.

## Known review limits

The perspective is composed from illustrations and supporting geometry. Painted character profiles, architecture and far garden can still read as layered artwork at some angles. Hachiman and Oikawa use the supplied single views. Project photos, final technical-interest artwork and copy, publication rights and the owner’s visual approval remain open. The phone check uses Chromium device emulation. No deployment or Git write is part of this delivery.
