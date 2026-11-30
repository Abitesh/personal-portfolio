# Abitesh — The World Within | Portfolio Development Roadmap

**Version:** 0.2 — Day -1 foundation, pending local verification and Day 1 approval
**Sprint:** November 30–December 5, 2026
**Feedback day:** December 6, 2026
**Goal:** A distinctive, recruiter-ready, cinematic anime-inspired personal portfolio with four explorable worlds.
**Status:** Repository created; Day -1 documentation patch prepared. No Canva design, application, 3D model or deployment delivered. Dates are original targets, subject to Day -1 sign-off.

## 1. Creative contract

- Approved title: Abitesh — The World Within. Proposed tagline: One mind. Four worlds (pending approval).
- Start with an Igloo-inspired circular reveal into a bright springtime Yokohama, not outer space. Kishamichi Promenade (A) is the preferred candidate, with Sakura-dori (B) as alternative; exact scene and tall-building composition require visual review. Bright 4 PM daylight, not golden hour.
- Descend from an aerial view toward the walking character; follow, stop and turn toward camera. Pursue a highly recognizable realistic digital human only if likeness meets owner approval; otherwise use an approved original anime alias in the supplied art direction. Navy open overshirt, T-shirt, silver chain and stylish casual trousers (not formal pants).
- Present the owner's name and concise professional introduction with oversized editorial typography.
- Zoom into the face and dissolve into a shaded anatomical 3D brain. Reveal a continuous architectural spiral, very pale sakura, with four miniature identity versions of the approved avatar and visible names. Scroll orbits the spiral; exact tint/mesh await review.
- Reveal Editor, Designer, Developer and Volleyball worlds. Use a Zentry-inspired geometric zoom transition into each.
- Each world must have its own palette and visual language, yet share consistent navigation, typography hierarchy and accessibility.
- Make real projects and verified achievements central; no invented experience, skill scores, clients or statistics.
- Offer a fast, HTML-first recruiter route and resume download without requiring 3D, sound or the intro.
- Use reference principles, not copied assets, source code, or branded layouts.

## 2. References and their implementation targets

All 23 provided screenshots (November 30, 2026; times below are PM) were visually inspected. Live page text was opened, but precise animation timing and original implementations were not independently verified.

| Reference | Screenshot times | Adaptation |
|---|---|---|
| [Lando Norris](https://landonorris.com/) | 2:36:24, 2:36:36, 2:36:41, 2:36:45, 2:36:51, 2:36:59, 2:37:04, 2:37:14 | Contrasting identities, staggered galleries, achievement editorial, signature, organization strip, fanned photo collection, character-led footer |
| [Dennis Snellenberg](https://dennissnellenberg.com/) | 2:38:08 | Oversized personal name, portrait hero, minimal navigation, readable project listing |
| [Lusion About](https://lusion.co/about) | 3:10:51, 3:10:55 | Atmospheric scene, white display typography and split text composition |
| [Igloo Inc.](https://www.igloo.inc/) | 3:13:15, 3:13:20, 3:13:23, 3:13:28 | Circular aperture, camera push-through, opening city reveal |
| [Igloo Inc.](https://www.igloo.inc/) | 3:13:34, 3:13:41, 3:13:47, 3:13:49 | Rotating object display, skill/brain selection and smooth orbital motion |
| [Zentry](https://zentry.com/) | 3:16:20, 3:16:51, 3:17:43 | Tilted-frame-to-full-screen transition, condensed typography, selective highlight |
| [Ponpon Mania](https://ponpon-mania.com/) | 3:18:46 | Layered illustrations, comic storytelling, character-to-mind sequence |

## 3. Information architecture and scene specification

| Route | Content and interactions | Proposed palette |
|---|---|---|
| `/` | Opening reveal → city → character/name → brain → four worlds → personal journey → contact | Sky blue #BBDFF4, ink #17283D, white #FFFFFF |
| `/editor` | 3D editing desk, monitor, camera, timeline, showreel, selected edits, project detail | Lavender #D9D2F5, violet #7254C6, charcoal #201C32 |
| `/designer` | Manga chapters for posters, branding, UI/UX, club leadership; motion panels, gallery, case studies | Paper #F7F3EA, ink #171717, red #D62937 |
| `/developer` | Bright technical studio, laptop/screens, flagship project, project index, stack, code and demo links | Ice #EAF4FF, cobalt #2459D3, navy #152848 |
| `/volleyball` | Court fly-in, six-position formation diagram, outside-hitter profile, role selection, match/achievement photos | Cream #FFF4DF, orange #F47721, navy #182E4E |
| `/about` | Education, timeline, club leadership, interests and approved photos | Neutral paper/ink with subtle chapter accents |
| `/resume` | Accessible HTML summary, technical projects, education, experience, skills, PDF link | White/ink, high contrast |
| `/contact` | Email, GitHub, LinkedIn, selected creative links, resume, return to top | Sky/ink or cream/ink |

### Home timeline
1. Circular reveal with skip control; short, replay optional.
2. Yokohama aerial-to-street traversal with sakura, waterfront/urban skyline, pedestrians, clouds and wind.
3. Follow the walking character, stop, turn toward camera; reveal name, role statement and CV button.
4. Non-graphic stylized face-to-mind transition (mask, match cut or camera move).
5. Rotating anatomical brain surrounded by a pale-sakura spiral with four miniature characters; no anatomical localization claims.
6. Scroll orbits each spiral level, revealing miniature, title and preview; route preview expands into chosen world.
7. Photo/achievement editorial, education and contact. Direct navigation always available.

### Editor
Interactive creative desk: laptop/monitor (editing projects), camera (filmed content if available), timeline (motion breakdown), headphones (optional sound), showreel. Actual user videos play on demand with poster frames and captions where appropriate. Each case study records context, role, tools, process and outcome. No fictional projects.

### Designer
Original manga editorial: chapter covers, black-and-white panels, selective red accents, page numbers, panel masks. Real designs shown unaltered and large enough to inspect. Separate Posters, UI/UX, Branding if supported by supplied work; leadership case study includes role, responsibilities and outcomes. Gallery and readable detail views independent of animation.

### Developer
Bright studio, interactive laptop, selected project cards; flagship Sneak-Peek only if owner approves public details. Case studies: problem, role, approach, architecture, decisions, tests/results (verified), limitations, GitHub/demo links. Provide HTML project cards and filter only if useful. Keep code snippets purposeful.

### Volleyball
Court approach with floating volleyball and optional rotation/orbit control. Six active players in a 5–1 formation: two outside hitters, two middle blockers, one setter, one opposite; libero is a defensive replacement for a back-row player, not an extra seventh on court. Court labels are role selectors, not fixed rotational rules. Outside hitter / Bokuto is the owner's highlighted identity. Setter / Oikawa; middle blocker / Suna; libero / Nishinoya; proposed opposite / Ushijima; optional second outside / Iwaizumi and second middle / Kuroo, subject to approval. Use original role icons/illustrations and text references by default; actual Haikyu artwork requires appropriate rights/permission. Show real owner photos, team, role, tournaments and achievements only when supplied. Make selectors work by keyboard/touch and offer a 2D accessible diagram.

### Footer and recruiter flow
Fanned personal photos inspired by Lando Norris, original signature/monogram, clear email, GitHub, LinkedIn, approved creative socials, resume and a back-to-top action. No contact form unless a real delivery mechanism and spam controls are implemented. No private phone number/address by default. Recruiter mode directly accessible from all pages; no WebGL needed.

## 4. Technical decisions

**Core:** Next.js App Router, React, TypeScript, CSS Modules or well-scoped CSS with design tokens, Three.js, React Three Fiber, Drei, GSAP/ScrollTrigger, Lenis (one scroll controller, integrated with GSAP), GitHub, Vercel. Confirm compatible stable versions at setup; lock dependencies.

**Assets:** Blender-compatible GLB/glTF models; glTF-Transform for optimization; Meshopt/Draco only as justified; KTX2/Basis texture compression when beneficial; WebP/AVIF imagery; optimized MP4/WebM video. Original/approved asset register records source and rights. Canva is an editable UI/storyboard workspace, not the 3D renderer or final website source.

**Optional only:** GLSL custom shaders for aperture or particles if necessary; @react-three/postprocessing for selective effects with measurable cost; no extra animation library by default. Use browser audio only after a user gesture. No backend unless a real requirement arises.

**Architecture:** semantic server-rendered HTML pages; client-only/lazy-loaded scene islands; content typed in local data modules; scene-specific components; centralized motion tokens and shared navigation; separate route bundles. One active major WebGL scene at a time when practical. Dispose GPU resources on navigation, pause offscreen work, handle context loss. Scroll progress drives reversible camera tracks rather than hijacking scrolling. Use accessible buttons/links outside canvas. Avoid unnecessary abstraction and packages.

**Tests:** TypeScript, lint, production build, focused component/unit tests where useful, Playwright smoke tests and manual browser/physical-device checks. Lighthouse or equivalent on production-like builds; do not invent performance scores.

**Performance targets, not promises:** target smooth 60fps on representative modern desktop, useful 30fps on supported mobile, reduced DPR/effects or static fallback when needed. Aim for LCP <=2.5s, CLS <=0.1 and INP <=200ms under reasonable test conditions; measure and document device/network. Load initial HTML quickly, lazy-load worlds, use poster previews and quality tiers. Set an initial working asset budget of ~5 MB for intro assets compressed, per-world deferred assets ~3–8 MB where feasible, excluding optional videos. Revise with measurements and visual needs. Never preload every world or force autoplay. No long blocking loader.

## 5. Six-day sprint

### Day -1 — Foundation (before Day 1)
- [x] Owner reports installed tooling, local Git initialization, structure and public GitHub repository creation; GitHub repository previously inspected read-only.
- [x] Owner supplied photo references, anime style, spiral reference, profile and latest visual choices.
- [x] Prepare documentation patch and verification procedure; this is not evidence of local application.
- [ ] Owner verifies actual remote, index safety, ignored private assets and patch applicability; applies patch to worktree only.
- [ ] Review documentation and unresolved visual choices; explicitly approve start of Day 1.

Assistant prepares each ZIP patch directly; owner applies it locally. Preserve the existing index. No external coding agent, commits or remote writes without authorization. Documentation-only checks now; focused tests once behavior exists.


### Day 1 — Monday, November 30: Direction, content and Canva
**Goal:** Approve a coherent visual/storyboard system and realistic MVP.
- [ ] Collect name, bio, resume, approved links, availability and privacy choices.
- [ ] Collect photos for character (front, 3/4, side, optional full body; outfit preference).
- [ ] Collect representative developer projects, design assets, editor reel, volleyball photos/details; record rights.
- [ ] Finalize title/tagline, original city art direction, typography, palettes, routes, navigation and intro skip.
- [ ] Create Canva editable desktop/mobile layout frames and transition storyboard: intro, city, portrait, brain, identity hub, four worlds, about, footer, resume.
- [ ] Agree on asset quality tier: stylized custom avatar and limited low-poly/baked scenes are MVP; detailed likeness requires more time.
- [ ] Approve reference-to-feature mapping and decide which optional features to defer.
- [ ] Confirm GitHub repository name, visibility and Vercel deployment destination (no writes until authorized).

**Deliverables:** approved design brief, Canva design link when created, content inventory, asset register, final MVP backlog and wireframes.
**Acceptance gate:** user approves visual direction before implementation. Missing assets get clearly marked placeholders in preview only.

### Day 2 — Tuesday, December 1: Engineering foundation and prototype
**Goal:** Establish stable implementation, fast recruiter pages and signature transitions.
- [ ] Initialize approved repository with package lock, README, license/asset policy, lint, typecheck, CI configuration, gitignore.
- [ ] Implement shared semantic layout, navigation/world switcher, theme tokens, responsive type, focus states and skip links.
- [ ] Build HTML-first resume, about, contact and project-data foundation from approved content.
- [ ] Set up R3F canvas, client-only loading, quality tiers, reduced-motion and WebGL fallback.
- [ ] Prototype aperture shader/mask, GSAP camera track and route-frame expansion with placeholder assets.
- [ ] Integrate Lenis with GSAP without duplicate tick loops; validate keyboard, wheel and touch behavior.
- [ ] Add first smoke tests; check direct routes, navigation and resume access.
- [ ] Commit reviewable changes only with repository authorization.

**Deliverables:** functioning base app and animation prototype.
**Acceptance gate:** build, typecheck, lint and basic navigation pass; no intro lockout.

### Day 3 — Wednesday, December 2: Main cinematic experience
**Goal:** Build the opening story and four-world hub.
- [ ] Prepare original modular Japanese-inspired city assets (baked lighting, low-poly or layered depth).
- [ ] Prepare stylized character mesh from approved reference photos, or clearly approved substitute; test GLB and likeness.
- [ ] Create intro reveal, city path, character composition and name animation.
- [ ] Implement non-graphic face-to-mind match cut; optimize anatomical brain and pale-sakura spiral, including four miniatures and labels.
- [ ] Build four identity previews and Zentry-inspired route transition with back navigation.
- [ ] Add static fallback, skip/replay controls and mobile camera framing.
- [ ] Test reversible scrolling, refresh, browser Back, no duplicate canvas and asset disposal.

**Deliverables:** complete core home journey.
**Acceptance gate:** a visitor can enter each world and return; reduced-motion/non-WebGL users can reach identical content. If avatar assets are not ready, use approved illustrated portrait/2.5D proxy rather than claiming a finished 3D likeness.

### Day 4 — Thursday, December 3: Developer and designer worlds
**Goal:** Prioritize recruiter evidence and creative portfolio.
- [ ] Build bright technical studio with laptop/screen interaction and HTML project index.
- [ ] Populate two or more selected developer projects if available; prioritize flagship case study, code/demo, honest limitations.
- [ ] Implement manga designer chapter layout, panel reveals, poster/UI gallery and project details.
- [ ] Add club design-leadership story with approved examples.
- [ ] Verify image rights, readable text, keyboard interactions, touch gallery and project links.
- [ ] Test mobile and optimize route bundles/assets.

**Deliverables:** `/developer` and `/designer` usable with real work.
**Acceptance gate:** project evidence remains available without 3D; no invented metrics.

### Day 5 — Friday, December 4: Editor, volleyball and final content
**Goal:** Complete all four identities and prepare release candidate.
- [ ] Build editing workspace with interactive monitor/camera, optional timeline and user-initiated showreel.
- [ ] Add selected edits, production role, tools and captions/posters.
- [ ] Build court, floating volleyball, role selectors and outside-hitter highlight.
- [ ] Implement original role visuals with approved Haikyu inspiration text; no unlicensed artwork.
- [ ] Add real sport photos, verified achievements and position information.
- [ ] Finalize about, gallery, contact footer, social links and approved resume PDF.
- [ ] Verify end-to-end navigation, content accuracy, fallback and route accessibility.
- [ ] Cut optional visual effects if they threaten Day 6 readiness.

**Deliverables:** complete content and feature release candidate.
**Acceptance gate:** all routes function, all core content verified, no broken placeholder links.

### Day 6 — Saturday, December 5: QA, optimization, deployment and post-deploy testing
**Goal:** Complete and deploy a reliable MVP if release gates pass.
- [ ] Audit package dependencies, asset rights, secrets, public metadata and privacy.
- [ ] Run lint, typecheck, production build, tests and Playwright route smoke checks.
- [ ] Test Chrome/Safari, desktop/mobile, keyboard, reduced motion, WebGL failure and slow network.
- [ ] Measure FPS, bundle/asset sizes and performance metrics; optimize biggest regressions.
- [ ] Verify resume PDF, external links, email, project pages, route transitions and responsive typography.
- [ ] Verify GitHub repository readiness and Vercel account/project authorization; deploy preview first.
- [ ] Inspect deployment build logs, preview behavior and actual live asset URLs.
- [ ] Fix release-blocking bugs; repeat tests, then promote/deploy production when approved.
- [ ] Check production direct routes, refresh, Back/Forward, social preview, 404, favicon and accessibility.
- [ ] Record deployment URL, commit SHA, test results, known limitations, rollback instructions and pending enhancements.

**Deliverables:** production or explicitly labeled preview URL, source repository, release notes, test evidence, remaining backlog.
**Acceptance gate:** no release-blocking issues. If an essential gate fails, keep preview and communicate the blocker rather than publishing a broken portfolio.

### Day 7 — Sunday, December 6: Friend feedback (owner-led)
- [ ] Share production or approved preview with friends; include mobile and desktop viewers.
- [ ] Ask: Can you find resume/projects quickly? Does the character feel authentic? Is scroll smooth? Which world is strongest? Which animation feels unnecessary? Any bugs?
- [ ] Collect device/browser, URL, screenshot or screen recording, expected vs actual behavior.
- [ ] Triage P0 broken navigation/security; P1 missing content/performance/accessibility; P2 visual polish; P3 optional ideas.
- [ ] Agree on a follow-up change list before modifying production; preserve rollback path.

## 6. Content and asset checklist

- Public name/initials, tagline, short and long bio, education details, approved resume, public email, GitHub/LinkedIn/creative social links.
- Character: sharp front, 3/4 and side face photos, optional full-body, hair/clothing notes, preferred anime realism, approval of public likeness. No biometric/photogrammetry claims; photos alone do not guarantee accurate 3D facial geometry.
- Developer: 2–4 public projects, URLs, screenshots, role/stack, challenges, evidence/results, public/private boundaries.
- Designer: 5–10 representative posters/UI/branding pieces if available, role as design head, club name, work permissions and outcomes.
- Editor: short showreel or selected clips, thumbnail, role, software, context, music/video rights.
- Volleyball: position outside hitter, jersey number if desired, team, tournaments, role, actual photos/results and preferred character inspirations.
- Optional: portrait, signature artwork, favicon/monogram, domain, contact preferences, preferred fonts and sound permissions.

## 7. Quality and coding contract

- Original code with meaningful names, focused modules and comments explaining why; avoid unnecessary abstractions, packages, fake stats and generic repetitive cards.
- Owner must be able to explain code, architecture and trade-offs. AI-assisted source must not be misrepresented as entirely human-written.
- Git history should reflect actual changes, not fabricated chronology; never commit secrets or personal reference photos without explicit permission.
- Keep accessible semantic content outside WebGL; keyboard/focus support, reduced motion, color contrast and mobile fallback.
- Use one coherent scroll timeline, avoid hijacking and blocking loaders; optimize motion before adding effects.
- No unlicensed anime frames, character renders, music or copied proprietary assets. Original art and text inspirations are the default.
- README records local setup, scripts, architecture, asset licenses, performance limits and deployment.
- Define done with evidence, not visual impressions alone.

## 8. Scope, risks and stretch work

Six days is an ambitious MVP target, not a guarantee of award-studio production quality. The largest dependency is original optimized character/city/court/desk assets. Canva cannot create a rigged, production-ready GLB by itself; Blender or another appropriate 3D workflow is required. An owner-approved original anime alias or illustrated portrait/2.5D proxy, layered city and compact 3D scenes are fallback options; never quietly substitute a poor likeness. Detailed rigging, facial likeness, photoreal environments, custom shaders, extensive audio and every optional interaction are stretch goals. Prioritize coherent transitions, authentic work, accessibility and recruiter usability. User must approve content, likeness, repository/deployment changes and production publication. Work starts only when the user says ready; there is no automatic background work.

## 9. Latest owner decisions and remaining approvals

- Preferred location A (Kishamichi); B (Sakura-dori) remains a comparison candidate if tall-building composition is stronger. Do not select/download a final scene yet.
- Realistic likeness is a quality gate, not a promise. Original anime alias only with owner approval; use the same base for four miniatures.
- Navy overshirt, casual stylish pants (no formal trousers), silver chain. Exact fabric/cut and T-shirt/pants colors pending.
- Very light sakura spiral (not ivory). Exact swatch pending render review.
- Sound selection deferred until the project is visually complete.
- Resume, contact, designs, video work, volleyball details and final project selection remain pending; use labelled preview placeholders only.
- No tests or application implementation during Day -1. Local status must be verified after patch application.
