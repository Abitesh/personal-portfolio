# Day 3 cinematic review

December 2, 2026 · Owner review milestone

## Baseline and source

Local HEAD and GitHub `main` matched `65fdbe4ed16befee4186d9d0a0ffd36fd0cffd31` (`feat(city): taxi , Car , city`). Tracked and staged baseline files were clean. The validated scene JSON digest was `3d19425aff19906f71ed1ba2b494dfdd8d950ec9b3e3c85b04d941d398495a94`. All 16 camera keys, the approved wide hold and lens interpolation, 3.6 m path, 15 sakura positions, six stationary vehicle anchors and the spiral's radius, width, thickness, pitch, color and role positions are preserved.

The 30.23-second owner recording and three screenshots were reviewed locally. Chrome test runs captured matched scroll positions across the old and new scenes. Evidence remains in the ignored local review directory.

## Environment and rendering

| Area | Implementation |
|---|---|
| PLATEAU | The approved building and road triangles remain the geographic core. Walls now use four facade families, roofs use a textured finish, and all original geographic placement data stays in the validated asset service. |
| Original extension | Fictional surrounding blocks, plazas, roads and skyline follow the first street's local axes. Four authored families provide glazed office bays, masonry commercial bays, residential balconies and cladded mixed-use façades. Near buildings have textured walls, podium ledges, roof lips and mechanical equipment. Distant sectors use instanced colored volumes. The extensions are an art-directed composition. |
| Roads | The aerial defects involved the 15 mm gap between the ground and asphalt and a 5 cm near clip at aerial distances. A lower terrain bed, height-dependent near clip and upward face winding remove the unstable overlap. Fine asphalt grain, low normal strength, curbs, Japanese crossings, lane markings and utility covers clarify the roadway. The wider surveyed second-road polygon still reads as broad in some frames. |
| Street detail | Original storefronts and kiosks, benches, signage, streetlights, traffic lights, planters, shrubs, railing and ordinary street trees. Central anchors remain fixed. |
| Traffic | Two closed-loop taxis use left-hand lanes, deterministic spacing, continuous turns and independent ambient time. The path samples vehicle corners against mapped asphalt and parked/tree clearances. Named wheel and tyre mesh parts rotate. Traffic pauses with the render loop when offscreen or the document is hidden. Traffic is an art-directed circuit with no network-wide traffic simulation. |
| Planting | The approved Tevy sakura remain in place. Narrowed canopy spread at the path's portrait rows clears the face. A distant canopy proxy reduces draw calls high above the city. Tapered bent grass, phase-offset wind, deposited petals and low planting replace the upright strips. The existing blossom cards remain discernible at some close angles. |
| Daylight and water | Neutral spring HDR reflections, revised sunlight and shadow settings, depth haze and textured roofs. Correct face winding makes the lake read from the air. Moving normals and a bounded low-angle reflection pass are used at path height on the full tier. |
| Formation and portrait | Area-weighted position samples, generated district/road samples and edge geometry form in a reversible sequence. The home canvas fills the dynamic viewport. HTML navigation sits over the canvas and the portrait keeps Barlow Condensed and Bodoni Moda with text-only shadow. |
| Brain and hub | The post-portrait camera moves to the anatomical right and enters the preview head. Fine pixel dissolve, independently timed face/body/city, head-space directional mesh reveal and neural traces lead into the ceramic helix. The replacement brain slot accepts an owned mesh in head-local metres. The four existing routes and independent HTML fallback remain in place. |
| Lifecycles | One visible rendering loop, bounded DPR adaptation, sector batching, vegetation and vehicle LOD, in-tab reuse of encoded assets and per-renderer disposal. The restricted service still responds with no-store and uses its original allowlisted origin/Host policy. |

The provisional composition was informed by the [Yokohama official Sakura-dori guide](https://www.yokohamajapan.com/en/article/hanami/), [Minato Mirai urban guide](https://www.welcome.city.yokohama.jp/spot/area/area03.php), and the project references [Igloo](https://www.igloo.inc/), [Lusion](https://lusion.co/about/), [Zentry](https://zentry.com/), [Lando Norris](https://landonorris.com/), [Dennis Snellenberg](https://dennissnellenberg.com/) and [Ponpon Mania](https://ponpon-mania.com/).

## Configuration

- `web/src/experience/cinematic.ts` defines the frozen city camera interpolation, chapter anchors and spiral dimensions.
- `city-streets.ts`, `city-districts.ts`, `city-street-detail.ts` and `city-traffic.ts` handle layout coordinates, generated districts, street props and taxi circulation.
- `detailed-environment.ts` handles the approved data, asset placement, textures, terrain winding, reflections, light and LOD.
- `cinematic-canvas.tsx`, `scene-particles.ts`, `review-actors.ts` and `inner-world.ts` handle the renderer, reversible particle effects, model slots and brain/helix framing.
- `opening-experience.tsx` and its CSS handle viewport presentation, retry, scroll chapters and world entry. `review-asset-cache.ts` owns the tab-local encoded resource cache.

## Local preview

From the repository root with dependencies installed and the validated assets present:

```sh
python3 tools/city/launch_day3.py
```

The default website is `http://127.0.0.1:3000/`. The launcher can choose port 3100 and prints the actual URL. The asset service stays on `127.0.0.1:3310`. Use Ctrl+C in the launcher terminal to stop it. Add `?day3debug=1` for the review notice and frame diagnostics. To run the review browser suite against the active launcher, set `DAY3_CINEMATIC_URL=http://127.0.0.1:3000` when running `npm run test:e2e` from `web`.

## Remaining work

The generated architecture, street vegetation and surface finish are coherent across more of the flight and remain stylized. They require owner art review before a photorealism sign-off. Detailed asset replacements stay deferred in the [asset register](../content/ASSET_REQUIREMENTS.md). The historical private-object exposure remains an open release gate. Day 4 requires owner approval after the verified milestone commit.

## Browser evidence and measured performance

Chrome on Apple M4, native desktop and mobile viewport emulation, 1× device pixel ratio. The canvas occupied the complete 1440×900 desktop and 390×844 mobile viewports. Desktop footage at the same progress captured the opening, overhead and street descent, profile and brain approach, the brain hero, the ceramic handoff and the four-world hub. The original footage and screenshots contain local review details and remain in the ignored directory.

| Stationary sample | Desktop FPS / draw calls | Mobile-emulated FPS / draw calls |
|---|---:|---:|
| Wide scene, 0.109 | 60 / 202 | 60 / 117 |
| Street, 0.426 | 60 / 480 | 60 / 70 |
| Portrait, 0.630 | 60 / 316 | 60 / 120 |
| Brain, 0.780 | 60 / 219 | 60 / 106 |
| Hub, 0.900 | 60 / 193 | 60 / 87 |

Each result is a 70-frame `requestAnimationFrame` sample. The table run measured a 16.7 ms median and 17.7 ms p95. A later desktop pass measured 30 FPS at the same stations (33.3 ms median, 34.2–34.4 ms p95). These measurements are stationary samples at selected frames on this Mac. Intermediate angles can cost more. A separate first-street chapter probe reported 1,519–1,633 draws; the renderer lowered desktop DPR to 0.85 under that load. Mobile emulation exercises the compact tier and layout. Physical phone and sustained thermal measurements remain pending. The desktop procedural district generator produced 3,391 surrounding volumes and the compact tier 2,296. The final desktop and mobile browser captures each requested the scene JSON once. The captures recorded one favicon 404, with no application exceptions or asset-service failures.

## Verification

- Python city suite passed 46 tests.
- Asset verification validated all 24 routes and the exact source scene SHA-256. Five live HTTP probes checked the allowed scene response, private cache headers, restricted root, denied Host and origin, and encoded traversal.
- Frozen camera poses, lens/timeline interpolation, anchors and ceramic spiral configuration matched the confirmed baseline. The existing five timeline tests passed.
- ESLint, TypeScript and the production build passed using the locked local fonts. The production build used the regular application configuration.
- The launcher started both services and opened the website on port 3000. The occupied asset port produced a clear error while the existing service kept running.
- The final headed Playwright run passed 10 tests across desktop Chromium and mobile Chromium emulation. It exercised full viewport sizes, stationary traffic, forward and backward chapter jumps, four world entries, hover/focus and touch, repeated activation, Escape interruption, browser Back and Forward, refresh and restoration, in-tab GLB reuse, fallback and retry, and HTML routes without JavaScript.
- Occupied website port fallback succeeded on 3100. A Ctrl+C-equivalent signal stopped the launcher's site and asset services and left the unrelated listener on 3000 running. A separate production smoke check returned HTTP 200 for the homepage, four worlds and resume.
- Recorded and checked a 51.72-second 1280×800 Chrome WebM sweep from formation through the four-world hub.

## Final correction on `c9aa5fc`

The owner accepted the prior environment and requested a continuous portrait-to-spiral transition. After the original frontal shot and an opacity fade on the title, the camera reaches the anatomical right and approaches the dissolving head. The brain starts forming right-to-left during the face and hair dissolve. Neural activity begins alongside it. Body and exterior dissolve later and finish as the brain becomes solid. One camera pullback reveals the existing ceramic helix at its established dimensions and opens the four-stop orbit. The same brain remains on the central axis throughout. The brain scales continuously during the pullback to maintain its apparent framing and stops scaling by the first hub orbit. All state is driven by scroll progress in `mindFrame`, so forward and reverse traversal use the same poses and visibility.

The original camera evaluator, spiral dimensions and approved scene payload were verified against the baseline. Additional test and browser evidence are recorded in [Day 4 review](DAY4_REVIEW.md).

## Day 5.1B follow-up

See [The Living Anime City](DAY5_1B_REVIEW.md) for the detailed local stage and review pack. The same launcher serves it when the validated pack is available.
