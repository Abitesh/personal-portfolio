# Abitesh — The World Within

An original cinematic personal portfolio for Abitesh Pabbulate, a CSE student at NIT Rourkela (expected 2028), exploring four identities: video editor, designer, developer and volleyball player.

The approved direction begins with a particle-driven formation of photorealistic Sakura-dori, descends to a walking character, rises from shoes to a realistic portrait, then orbits to a side-profile particle dissolve into an anatomical brain. A satin ceramic sakura-white spiral presents four animated miniature identities. Each opens into its own interactive world. Recruiters can access a fast HTML-first resume and project index without replaying the cinematic.

## Status
Day 1 Change-02 verified at `895d21565e45e026779bbb381cf3bcc75b494869`; owner authorized Day 2. Change-03 introduces the Next.js application and a labelled proxy-motion study. Final 3D assets, logo, audio and content remain pending. Canva visual review remains separate. Day 2 install, lint, typecheck, build and Chromium navigation tests passed on the owner's Mac; no deployment. Day 3 Session 1 introduces an original Sakura-dori composition study and private acquisition tool; final geographic meshes and visual approval remain pending (see docs/engineering/SAKURA_DORI.md).

## Local development
Use Node 22 and npm. From the repository root:

```sh
cd web
npm install
npm test
npm run lint
npm run typecheck
npm run build
npm run dev
```

Open http://localhost:3000. First install generates `package-lock.json`; review and commit it to lock resolved dependencies. Subsequent installs should use `npm ci`. The build needs network access to fetch the approved Google Fonts. For browser checks: `npx playwright install chromium` then `npm run test:e2e`. Direct routes and recruiter mode work independently of the intended cinematic. All temporary 3D geometry is a motion study, not final city/likeness/brain art.

## Repository guide
- `docs/design/`: creative brief, decisions, reference map, system, wireframes and animation storyboard.
- `docs/content/`: profile draft, project evidence and asset requirements.
- `docs/engineering/`: architecture, stack, performance and asset pipeline.
- `docs/testing/`: test plan and release gates.
- `ROADMAP.md`, `TASK_TRACKER.md`, `CHANGE_LOG.md`, `ERROR_LOG.md`, `HANDOFF.md`: delivery tracking.
- `AGENTS.md`: patch delivery and approval rules.

Private source assets are never tracked; publish only approved optimized derivatives. Source and asset licensing will be decided before release; no license is implied for third-party references.

Repository: https://github.com/Abitesh/personal-portfolio
