# Test plan

Day -1 is documentation-only: external ZIP preflight, unified patch application check, post-apply content/index/privacy checks; no application or unit suite needed. Do not add ceremonial tests for static copy or CSS. Add focused automated tests for meaningful behavior and regressions once implemented.

| Phase | Checks |
|---|---|
| Day 2 | lint/typecheck/build; Playwright direct routes, skip, recruiter access, keyboard and reduced motion |
| Day 3 | reversible scroll, walk-to-idle transition, spiral labels, world entry/return, refresh and Back/Forward, context loss, no duplicate canvas |
| Day 4 | project/detail links, semantic content independent of WebGL, design gallery keyboard/touch |
| Day 5 | editor video controls, court roles and 2D alternative, contact/resume, real content |
| Day 6 | Chrome/Safari, desktop/mobile, slow network, accessibility/contrast, performance and asset sizes, deployed smoke tests |

Test visual composition manually with owner-approved screenshots; do not assert pixel-exact dynamic WebGL frames unnecessarily. Use targeted unit tests for logic (e.g., scroll segment mapping or route restoration) if worthwhile. Never claim tests passed without running them. Record command, environment, result, failure and scope; distinguish emulator from physical devices. Production verification requires actual deployment authorization.

Day 1 Change-02: docs-only patch integrity, exact baseline and worktree/index checks. Canva import page count and sampled text/dimensions verified, visual review remains pending. Future Day 2/3 tests: deterministic camera progress and reverse path, no title before portrait, walk-stop blend, non-graphic side dissolve alignment, helix role access, no motion lockout, direct route/back restoration. Logo animation test only after owner supplies requirements.

Change-03: `cd web && npm test` passed four pure tests (clamp, shot boundaries, portrait window, finite/reversible camera) in Node 22.16.0. Global TypeScript 5.8.3 parsed 17 TS/TSX files without syntax errors; this is not a dependency-aware typecheck. `npm view next` failed EAI_AGAIN; install/lint/typecheck/build/Playwright not run. Owner runs npm install, npm test, npm run lint, npm run typecheck, npm run build, npx playwright install chromium, npm run test:e2e. Playwright cases cover reduced motion, skip/direct navigation and JS-disabled recruiter/routes; actual WebGL and Safari manual checks remain required.
