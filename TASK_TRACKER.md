# Task tracker

Status legend: verified = supported by owner checks and/or connector evidence; approved = owner direction, not implemented; prepared = patch deliverable, not local verification; pending = not done. Dependencies are task IDs. Dates follow ROADMAP, subject to start approval.

| ID | Task | Status | Depends on | Acceptance |
|---|---|---|---|---|
| F-01 | Tooling, local folder and Git | verified | — | Owner output matches macOS ARM64, Node/npm/Git; no install needed |
| F-02 | GitHub repository | verified | F-01 | Repo exists; actual local origin and main verified locally |
| F-03 | Approved creative choices and content inventory | verified | — | Latest decisions and unresolved approvals recorded |
| F-07 | Residual privacy remediation | pending | F-02 | Current root verified clean; old object still resolvable at prior check; privacy/support follow-up before public release |
| F-04 | Documentation patch | verified | F-03 | All 22 target docs populated; archive and checks supplied |
| F-05 | Apply and verify locally | verified | F-04 | Preflight, worktree-only apply, post-check; index unchanged, privacy probes pass |
| F-06 | Owner foundation sign-off | verified | F-05 | Owner explicitly starts Day 1 |
| D1-01 | Sessions 1–4 city, character, outfit, brain | approved | F-06 | Sakura-dori photorealism; realistic likeness gate; particle dissolve; helix approved; actual meshes pending |
| D1-02 | Sessions 5–6 typography/palettes and layouts | approved | F-06 | Hybrid type, palettes, layout direction approved; 11-page Canva schematic import verified, owner visual review pending |
| D1-03 | Session 7 scope and Change-02 | verified | D1-01,D1-02 | Consolidated storyboard and docs; owner applies, reviews and approves Day 2 |
| D1-04 | Owner logo and animation | pending | D1-02 | Owner supplies final A/clover asset and revised motion; not a Day 2 prototype blocker |
| D1-05 | Canva review | pending | D1-02 | Review actual board fidelity and editable elements; final asset frames later |
| D2-01 | Initialize web app and baseline checks | verified | D1-03 | Locked compatible deps, lint/typecheck/build pass |
| D2-02 | HTML routes, nav, recruiter flow and animation prototype | verified | D2-01 | Direct routes, intro skip, fallback and focused smoke tests pass |
| D3-01 | City and avatar | in progress | D2-02 | Approved asset pipeline, walk-stop-face sequence, mobile framing |
| D3-02 | Brain and spiral hub | prepared | D3-01 | Four accessible identities, reversible timeline, route entry and restoration |
| D4-01 | Developer world | prepared | D3-02 | Approved project evidence, real case studies, accessible index |
| D4-02 | Designer world | prepared | D3-02 | Approved artwork, manga chapters, keyboard/touch support |
| D5-01 | Editor world | prepared | D3-02 | Approved videos, workspace, user-initiated playback |
| D5-02 | Volleyball world | prepared | D3-02 | Court, ball, role selectors and accurate content |
| D5-03 | About, gallery, contact and resume | prepared | D4-01,D4-02,D5-01,D5-02 | Public content approved; no broken placeholders |
| D6-01 | QA and optimization | pending | D5-03 | Release checklist and measurements recorded |
| D6-02 | Vercel preview and production | pending | D6-01 | Owner authorizes deploy; preview/live smoke pass; rollback documented |
| D7-01 | Friends' feedback and triage | pending | D6-02 | Reproducible issues prioritized; no unapproved production changes |

Day 2 owner terminal evidence: npm installation, audit (0 reported vulnerabilities), 4 timeline tests, ESLint, typecheck, build and 4 Playwright runs passed after Change-03A. GitHub main confirmed b35fc2a, then ad43c2f (ignore rules). Day 3 Session 1 approved for work: composition study and private acquisition/conversion tool prepared; actual GML/HDR download, rights, browser render and final city approval pending. Follow-up: Lenis, directional brain reveal, geometric entry and hub restoration remain pending.

## Day 3 owner review queue

| ID | Task | Status |
|---|---|---|
| D3-03 | Review original surrounding city, traffic, street presentation, particle formation, viewport overlay and brain-to-ceramic transition | Prepared and rendered locally. Owner application and visual approval pending |
| D3-04 | Realistic digital human, detailed anime NPCs and compatible natural humanoid animations | Deferred |
| D3-05 | Final anatomical brain GLB | Deferred |
| D3-06 | Four independent miniatures for Video Editor, Designer, Developer and Volleyball Player | Deferred |
| D3-07 | Editing equipment, design equipment, developer workstation and volleyball assets, including owner jersey #1 | Deferred |
| D3-08 | Owner's integrated A/four-leaf-clover mark and revised logo animation | Deferred |

Technical evidence and configuration are in [Day 3 review](docs/testing/DAY3_REVIEW.md). Day 3 visuals remain open for owner review.

## Final Day 3 and Day 4 milestone

| ID | Task | Status |
|---|---|---|
| D3-09 | Synchronized face-to-brain reveal and persistent central brain | Implemented and rendered in local Chrome. Owner review pending |
| D4-01 | Developer studio, direct route, project index, architecture and HTML fallback | Implemented and rendered locally. Project role credits, original screenshots and demos pending |
| D4-02 | Designer publication, chapter index, gallery and case-study schema | Implemented and rendered locally. Original owner artwork and case notes pending |

Owner acceptance of the earlier environment is recorded on the `c9aa5fc` baseline. The Day 5 routes continue to use their current previews.

## Day 5 integration review

| ID | Item | Status |
|---|---|---|
| D5-01 | Studio, timeline, showreel and editing project schema | Implemented and browser-reviewed. Final edits and equipment pending |
| D5-02 | Court, playable formation, jersey identity and media gallery | Implemented and browser-reviewed. Final sports assets and records pending |
| D5-03 | About, journey, printable resume, contact, shared footer and world return | Implemented and browser-reviewed. Personal media and public contact approvals pending |

See the [Day 5 review](docs/testing/DAY5_REVIEW.md) for verification and the [asset register](docs/content/ASSET_REQUIREMENTS.md) for outstanding inputs.

## Day 5.1 private city NPC review

| Task | Status |
|---|---|
| Inspect and prepare nine owner-supplied GLBs | Prepared and rendered from source and reviewed derivatives |
| Integrate the nine character placements and remove duplicate background pedestrians | Prepared against the verified Day 5 commit |
| Naruto and Gojo walk, Doraemon idle, Ryuk wrist-bound fruit gesture | Prepared for owner animation review |
| Approve the supplied appearances and resolve public character rights | Owner review pending |

See the [NPC review](docs/testing/NPC_ASSET_REVIEW.md).

## Day 5.1B review

- [x] Inspect and prepare the supplied city, cast and brain GLBs for private preview.
- [x] Integrate the outfitted Hachiman rig and the outward-facing rooftop corner perches.
- [ ] Owner approves the Day 5.1B appearance, animation and asset rights. See [the review record](docs/testing/DAY5_1B_REVIEW.md).

## Navigation refinement

- [ ] Verify the clean cinematic controls.
- [ ] Verify the animated navigation drawer.
- [ ] Verify world-index, footer, drawer and cross-world entry transitions.
- [ ] Verify reduced motion, keyboard navigation and hub restoration.

## Day 5.2D miniature identities

- [x] Inspect the seven owner-supplied sources and prepare separate private posed/placed derivatives.
- [ ] Owner verifies the full private cinematic, poses, role visibility, navigation, performance and rights. See [Day 5.2D review](docs/testing/DAY5_2D_REVIEW.md). Designer, Editor and Volleyball creative frameworks were accepted; the owner reported 41 unit passes and 101 browser passes with three intentional skips before this milestone.

## Day 5.2E — Developer World

- [x] Prepare the scoped cinematic controller, private image intake, six project positions, detail panels, circular interest exhibition and HTML alternative.
- [ ] Owner prepares the actual gate, garden, house and pattern artwork, calibrates apertures, runs integrated browser/performance checks and approves the composition. The corrected stone version remains unconfirmed in the assistant environment.

### Refinement 01

- [x] Inspect the installed artwork, measure both apertures, build the private spatial pack and integrate the new Developer scene and exhibitions.
- [ ] Owner reviews the private browser evidence and confirms the visual composition, final media and release rights. See [Refinement 01](docs/testing/DAY5_2E_REFINEMENT_01.md).

### Refinement 02

- [x] Connect the entrance shell, ground the genkan, add the second lantern and stage Oikawa and Hachiman through the existing scroll.
- [x] Replace the interest modal with the radial magnification and centre selection. Isolate the previous homepage navigation failure from Developer.
- [ ] Owner reviews the private [Refinement 02 evidence](docs/testing/DAY5_2E_REFINEMENT_02.md) and pending final media.

### Refinement 03

- [x] Build the private interior overlay and integrate the detailed genkan layers in the existing enclosure.
- [x] Replace the technical ellipse with an outward-facing ten-card ring, exact Dock targets and reversible scroll choreography.
- [ ] Owner reviews the private [Refinement 03 evidence](docs/testing/DAY5_2E_REFINEMENT_03.md).

## Day 5.3A — About World

- [x] Prepare the chronological About framework, replaceable media configuration and private intake.
- [ ] Owner completes integrated regression checks, visual approval, personal content and publication rights. See [About review](docs/testing/DAY5_3A_ABOUT_REVIEW.md).

### Refinement 01

- [x] Integrate the private countryside, six scrapbook pages, same-road return and Memory Tree, and remove the doorway.
- [x] Rebuild About chapter overlaps, BTech chronology and connected finale. Add the identity menu entries.
- [ ] Owner reviews the local preview and supplies personal photographs, text, final posters and music. See [Refinement 01](docs/testing/DAY5_3A_REFINEMENT_01.md).

### About corrections 02

- [x] Timed scrapbook arrival, opening, forward and reverse page turns, and exact roadside return.
- [x] Separate Memory Tree collections and shared viewer controls.
- [x] Perspective BTech camera, restrained pointer motion, and shorter chapter handoffs.
- [ ] Owner reviews the new composition and supplies the final autobiographical photographs and text.

## Day 5.3B.1 — Global branding

- [x] Prepare scoped logo placements, private preparation and same-origin asset validation.
- [ ] Verify the installed kit, full browser behavior, visual collisions, performance and owner acceptance before final asset integration. See [Branding review](docs/testing/DAY5_3B1_BRANDING_REVIEW.md).

## Day 5.3B.2 — Designer final artwork

- [x] Prepare scoped artwork bindings, source mapping, complementary poster palettes and validated private intake.
- [ ] Verify the installed local originals, Dream Bigger registration, full browser interaction and owner visual acceptance. See [Designer artwork review](docs/testing/DAY5_3B2_DESIGNER_ARTWORK_REVIEW.md).
- [ ] Await approved UI/UX case content, NovaGRID artwork and event photographs, and publication rights.

## Day 5.3C — Developer final content

- [x] Verify project visibility, document qualified technical copy, and prepare private content intake and existing-slot bindings.
- [ ] Owner verifies all fourteen actual artwork files, diagrams, project panels, radial gallery and integrated regression checks; review publication permissions. See [Developer content review](docs/testing/DAY5_3C_DEVELOPER_CONTENT_REVIEW.md).
