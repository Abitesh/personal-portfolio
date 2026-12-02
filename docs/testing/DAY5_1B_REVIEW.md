# Day 5.1B — The Living Anime City

## Review baseline

Day 5.1 is the verified baseline at `fda79c4905943a670c5d495f2a1e941d04e0b1a7`. Local HEAD and GitHub main matched at intake. The patch is for owner review. The production routes use the existing fallback experience.

The nine annotated screenshots and the supplied earlier scroll recording informed these placements. The owner subsequently specified outward-facing roof corners and selected `Hachiman.glb` as the main character. The selected portrait retains the supplied sculpt, face materials, black suit and hairstyle.

## Running the review

Apply the reviewed patch following its bundled verifier. Run `python3 tools/city/launch_day3.py` at the repository root. Keep the existing PLATEAU, Day 3 and Day 5.1 review caches in place. The new directory is `private-assets/day3-assets/living-city-runtime/`. Its manifest and 39 exact derivatives are required for this revision. Its separate preparation report records the source digest, runtime digest, size, triangle count, validation results and any extracted node indices per model. The original asset files remain intact.

The local service registers only the manifest entries. It verifies that the manifest is ignored, checks exact IDs, SHA-256, byte limits, valid GLB and supported required extensions, and keeps the existing loopback host and origin checks. An absent or rejected living city pack selects the earlier review. Add `?living=off` to compare the Day 5.1 scene at the same scroll position. Add `?day3debug=1` to expose renderer and staging diagnostics.

## Architecture and street staging

Coordinates below are along-street station and lateral offset in metres relative to the existing street origin. Heights are measured above ground unless a surveyed roof elevation is given.

- Twelve building extracts from the New York collection cover the marked tower, low storefronts, near avenue wall and skyline parcels. Runtime parcels specify fit independently of source dimensions. The surveyed tower at `(153.5, -261.8)` is replaced by a 283 m model. The marked glass wing at desktop-480 is replaced by a supplied façade on its footprint. The dark tower and the other circled block move to the commercial parcels beyond the school. Three distinct stone, grey commercial and red-brick frontages replace the repeated storefronts at desktop-413. Further city blocks use six supplied model placements. Repeated commercial models use distinct heights or rotations. Materials retain the selected models' windows and façade textures.
- The complete Athens High School scan sits across the lake at `(257, 39)`. It keeps its approximately 352 × 346 × 20 m source proportions through a single uniform scale, with the campus perimeter, buildings, grounds and parking kept together. The outer apron connects the shore to the existing district and keeps synthetic district plots out of the campus. Source photogrammetry edges and grading can be seen from the descent.
- The near commercial strip has the Japanese market at `(-21.1, -3.56)`, one menu board, and the selected Japanese machine at `(-17.3, -2.61)`. A ramen stall at `(24.3, 53.9)` and the red Nuka-Cola machine at `(15.56, 34.66)` stage the lakeside walkway. The red machine has a dedicated paved pad and faces into the path. A second Japanese vending variant serves the side street. The menu keeps its source artwork under local review.
- The Numazu source is split into a pole with crown, a signal assembly, and a low stone base. The lakeside benches use that base with cedar seating facing the pedestrian path. Totoro sits to the left of the marked bench in the sakura approach camera and faces Hachiman. The nearby lamp is on the other side of the group. Earlier procedural hardwoods and duplicate corner signal heads are removed from the living-city stage. The secondary road has trees, lamps, pavement, vending and parked vehicles at `(-67, 114.75)` and `(-43, 129.9)`. Existing taxi circulation carries through the main street.
- The original sakura canopy continues to frame the path. Planting pockets use an instanced selection of grass, ferns and shrubs, with spacing from paving, benches and the Ryuk perch. The grass source's 299-target morph animation was removed from the runtime derivative. Ground cover is static. Ordinary tree extracts fill parts of the first and secondary streets.
- The existing lake bounds support the supplied water mesh and animated normal detail. The full tier uses a bounded scene reflection near the shore. The compact tier keeps the fitted surface and cheaper material. The lighting pass lowers the sun and warms the key while keeping cool sky fill. The lake can show the two representations at different shots, which is useful to compare during visual approval.

## Cast and motion

| Performer | Placement | Implementation |
| --- | --- | --- |
| Hachiman | Existing path from `(18, 30)` to `(18, 36)` | Owner-supplied sculpt and suit. Added a 15-joint body rig, foot planting, arm swing, and head attachment. Face and hair have separate dissolve controls. |
| Pikachu | Beside Hachiman, 0.66 m lateral and 0.44 m forward in character space | Supplied skeleton with four diagonal paw phases, chest lift, shorter steps, independently held head, and ear and tail follow-through. |
| Naruto | `(19.18, 37.2)` to `(19.18, 33.5)` | Existing inverse-kinematics walk on the lakeside path. Continues into the shared exterior dissolve. |
| Gojo | `(-7.25, 39.1)` to `(-7.25, 45.7)` | Existing walk relocated to the earlier sidewalk. |
| Goku | `(-19.8, -.62)` to `(-13.4, -.62)` | Authored skeleton drives an independent runtime walk. |
| All Might | `(-9.8, 21.8)` across to `(-9.8, -.68)` | Existing skeleton with a timed crossing walk and a protected taxi phase. |
| Haruka Tenou | `(-8.9, 21.65)` across to `(-8.9, -.61)` | The supplied `sailor moon.glb` metadata identifies Haruka Tenou. The same model is rigged for walking, with a staggered crossing start. The legacy diagnostic ID is retained. |
| Jotaro | Behind the market counter at about `(-20.77, -4.00)` | Bent seated leg pose and small head movement. |
| Doraemon | On the machine at about `(-17.25, -2.47)` | Relaxed seated pose with restrained head and arm idle. |
| Totoro | `(22.62, 28.03)` to camera-left of the marked cedar bench | Supplied static umbrella pose. |
| Ryuk | `(23.7, 35.1)` on the 1.96 m Numazu perch | Existing seated pose and procedural apple gesture with hold, raise, pause and return. |
| Detective Conan | `(-31.6, 21.63)` to `(-24.6, 21.63)` | Added normalized weights and a child-scale runtime walk. |
| Yugi Muto | `(-8.86, 34.7)` to `(-8.86, 28.1)` | Supplied skeleton drives the roadside walk. |
| Chainsaw Man | `(19.2, 29.55)` toward `(19.3, 31.7)` | Casual walking rig on the approach sidewalk, 2.72 m sampled horizontal clearance from the camera. Continues into the shared exterior dissolve. |
| Hollowfied Ichigo | `(16.63, 43)` toward `(16.63, 38.52)` | Added a walk to the supplied model on the opposite path edge. |
| Evangelion Unit 01 | `(-5.9, 22.65)` to `(7.1, 22.65)` | Added a full walking rig. Scaled to 6.4 m. The route runs beyond the taxis' lateral sweep. |

The taxi phase is scheduled against the first crosswalk. The pedestrian interval includes a staggered start and a clearance buffer. Hand-authored weights and stylized rigs can show residual foot slip or source deformation under close inspection. Frustum diagnostics report projected bounds and do not measure every physical occlusion.

## Rooftop and flight

- Rathalos stands at `(-18.8, 31.0)` on the surveyed 104.819 m roof, inset at the street-facing corner. It faces diagonally toward increasing station and decreasing offset, over the corner. The support plane remains fixed during the small breathing motion.
- The rooftop Mega Wyvern stands at `(-17.0, -16.4)` on the surveyed 45.589 m roof, also inset from the marked corner. It faces diagonally toward increasing station and offset. The authored Idle plays on this instance.
- The separate flying Mega Wyvern follows a continuous loop over the vehicle road next to the sakura path. Its two lanes run between offsets 45 and 91 m, with wide banked turns at both ends. It reaches the far turn and flies back into the shot on the other lane. The entire cycle repeats while the exterior exists. Mirrored strokes drive the two wing shoulders at 1.65 Hz with slight heave.

## Portrait, brain and transitions

The 16 supplied camera keys and their timing are unchanged. During the second crossing a smooth shot adjustment adds up to 5.5° of field of view and raises the target by up to .46 m between progress .456 and .509. The adjustment gives the 6.4 m Evangelion and the roadside Wyvern more room. A 3.7 m camera envelope prevents taxi interiors from obstructing the crossing shot. The anatomical brain model uses soft pink material. The network uses deterministic interior ray sampling, 238 internal nodes, short branching lines and animated pulses. Brain surface reveal combines radial growth with the existing right-to-left emphasis. Actual face, hair, body and exterior fade overlap. The same anatomical model remains at the centre as the camera widens to the ceramic helix. The four destination routes and transition/restore state are shared with Day 5.

## Asset preparation and rights

| Source | Original bytes | Runtime extracts |
| --- | ---: | --- |
| New York Buildings | 20,480,268 | Twelve building extracts, 1,240,556 bytes combined |
| Athens High School | 83,275,020 | 2,470,264 bytes |
| Numazu Street Furniture | 69,285,644 | 371,024 bytes across pole, signal assembly and stone base |
| Japanese Market Stall | 27,848,048 | 2,319,876 bytes |
| Stylized Japanese Ramen Stall | 11,866,300 | 661,716 bytes |
| Animated Grass | 26,974,352 | 1,032,436 bytes |
| Low Poly Vegetation | 16,216,880 | 1,003,556 bytes across tree, ferns and shrubs |
| Realistic Water | 11,438,416 | 146,468 bytes |
| Human Brain | 3,851,744 | 1,652,096 bytes |
| Hachiman | 1,755,384 | 1,771,624 bytes |
| Mega Wyvern | 5,595,488 | 4,457,344 bytes shared by two instances |
| Rathalos | 14,254,092 | 1,346,108 bytes |
| Evangelion Unit 01 | 53,634,700 | 8,342,192 bytes |

The ignored review evidence includes the full source inventory with GLB author, source URL and license metadata, extraction report and Numazu contact sheet. Most inspected marketplace files declare CC BY 4.0. The supplied Mega Wyvern declares CC BY-NC-SA 4.0 and Evangelion declares CC BY-SA 4.0. The Hachiman GLB has no embedded licensing declaration. Keep these and the recognizable anime, game and branded assets as local review material pending publication approval and underlying rights clearance. The inventory records authorship metadata for attribution. No model license is inferred from the filename.

## Owner review

Review both corner perches on the descent, the approach to the market and crossings, Pikachu's paws at low camera height, and Ryuk's apple gesture. Approve Hachiman's supplied portrait under the scene lighting, the school footprint and the final lake tone. Inspect the centre brain and return from all four worlds. Desktop and emulated mobile evidence are captured in the ignored review directory. Publication decisions are pending.

## Cursor and transformation refinements

A fine mouse can shift the perspective of the actual 3D camera at rest. Both the local eye position and camera orientation respond. The full aerial range is ±1.8° horizontally and ±0.9° vertically. Portrait and street close-ups use less movement. The close anatomical shot attenuates the effect to about five percent. The hub uses ±1.13° horizontally and ±0.61° vertically.

Scrolling removes the mouse influence with damping. After 160 ms without scrolling, the idle camera can recover. The stage cursor stays concealed until new mouse movement, with controls and role previews available throughout. Touch, reduced motion, keyboard navigation and fallback use their existing interaction paths. Projected labels use the same live camera transform as the canvas. Active role previews centre the pointer offset.

Face and hair begin dissolving at .701. The neural network starts when the face reaches 25% dissolved. The outer brain surface starts when the neural network reaches 60% and reaches 30% at 90% neural formation. Face and hair finish together at .751, with the outer surface 75% formed. The last quarter completes at .773 as the exterior finishes dissolving. Node ranks and area-weighted surface thresholds approximate these percentages in the rendered model, with soft edges between stages.

The supplied brain is held at .222 m across its largest dimension throughout head formation, about 90% of the .247 m side-profile head depth. The existing pullback reveals the same mesh at the centre of the ceramic spiral. The hub presentation is 2.06 m across, ten percent larger than the previous hub, with a 1.67 m inner radius between the centre and nearest helix edge. The red vending machine was shifted slightly along its paved edge to clear the brain silhouette while remaining in the foreground approach. It dissolves with the exterior. Naruto and Chainsaw Man also stay staged until the shared exterior dissolve, leaving individual shots through normal camera framing.

## Annotated shot checklist

| Reference | What to look for | Evidence in the ignored review folder |
| --- | --- | --- |
| S-1 and campus diagram | Marked skyline, full source campus across the lake, apron and connection | `desktop-128.jpg`, `desktop-145.jpg`, `desktop-565.jpg` |
| S-2 | Two corner perches face outward. The secondary road uses parked cars, lights, trees and vending. | `desktop-182.jpg`, `desktop-198.jpg` |
| S-3 and desktop-413 | Protected crossing, walking Goku, seated Doraemon, Jotaro inside the stall, menu outside and distinct storefronts | `desktop-373.jpg`, `desktop-392.jpg`, `desktop-413.jpg` |
| S-4 and desktop-480 | Walking Evangelion, supplied avenue replacement, populated left sidewalk and returning Wyvern | `desktop-478.jpg`, `desktop-480.jpg`, recording |
| S-5 and desktop-565 | Four-paw Pikachu, Hachiman body rig, path-facing bench and left-side Totoro facing Hachiman | `desktop-536.jpg`, `desktop-545.jpg`, `desktop-565.jpg`, recording |
| S-6 and desktop-536 | Paving stays clear of grass. Foreground red vending has its own pad. Gojo moved to the second road's left sidewalk. | `desktop-480.jpg`, `desktop-536.jpg` |
| S-7 | Ichigo walks on the left edge of sakura path | `desktop-536.jpg` |
| S-8 | Lake surface and reflection, supplied pole, Ryuk uses the prior apple gesture | `desktop-525.jpg`, `desktop-536.jpg`, recording |
| S-9 | Different walking characters on separate sidewalk routes | `desktop-521.jpg`, `desktop-523.jpg`, `desktop-480.jpg` |
| Portrait through spiral | Hachiman, interior-first branching, overlapping dissolve, formed brain, enlarged brain in unchanged helix | `desktop-623.jpg`, `desktop-735.jpg`, `desktop-751.jpg`, `desktop-779.jpg`, `desktop-860.jpg`, `desktop-970.jpg`, recordings |

The model of Doraemon stays seated on the machine per the final visual direction. The original annotated checklist's walking wording predates that revision. Haruka's identity remains as declared by the supplied model. The edited gait preserves the four-paw requirement from the current checklist. The official animated short was a movement reference. [The Pokémon Company](https://www.pokemon.com/uk/pokemon-news/watch-detective-pikachu-solve-a-new-mystery-on-youtube)

## Verification results and performance

| Check | Observed result |
| --- | --- |
| Asset manifest and runtime | 39 model files, 31,805,504 bytes. Correct origin served the requested model. Missing or incorrect origins and an unlisted model returned HTTP 404. |
| Regression | 54 Python tests and six timeline tests passed. ESLint and TypeScript passed. |
| Production | Build succeeded. Eight route smoke checks returned HTTP 200. |
| Browser | The full suite on the pre-feedback candidate recorded 38 passes, one hover passed on retry and one expected mobile fine-pointer skip. Three isolated hover and navigation reruns passed. The final staging and timing revisions were captured in a background Chromium session on desktop and with the iPhone 13 profile. |
| Final browser evidence | 53 desktop frames and six mobile chapter frames. No captured page errors. Chainsaw Man remains visible through the approach until he leaves the frame. The pointer and brain capture verifies the scroll and hover states and 75% surface formation in both directions. |
| Geometry | 721 flight samples stayed over the road. The minimum sampled flight-centre clearance from the camera was 13.59 m. Moving taxi centres cleared the first crossing pedestrians by at least 22.12 m during the protected travel phase. Chainsaw Man stayed on the pedestrian surface with at least 2.72 m to the camera and 1.22 m to Hachiman's path. |
| Patch | Preflight and postflight verified 35 exact source targets and 40 exact private runtime files against the isolated owner baseline. |

The final Playwright capture used headless Chrome with ANGLE Metal on Apple M4. The ready marker arrived in 3.67 s. Of the 53 poses sampled over 34 animation frames each, the median pose interval was 33.2 ms, the median pose p90 was 33.4 ms and the highest pose p90 was 66.7 ms. The renderer reported 5–2,236 draw calls and 6,066–2,513,990 triangles. The earlier headed capture on this Mac measured a 16.7 ms median on the pre-feedback candidate. The capture modes differ. These are browser presentation intervals. The tests did not measure a physical phone or isolated GPU frame execution time.

The full and focussed recordings, three shorter movement clips, comparisons and raw browser measurements are in the ignored review directory. Hachiman's likeness, shaded source textures, campus edges and details of the authored gaits are available for the owner's visual review.
