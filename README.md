# Abitesh — The World Within

An original cinematic personal portfolio for Abitesh Pabbulate, a CSE student at NIT Rourkela (expected 2028), exploring four identities: video editor, designer, developer and volleyball player.

The approved direction begins with a particle-driven formation of photorealistic Sakura-dori, descends to a walking character, rises from shoes to a realistic portrait, then orbits to a side-profile particle dissolve into an anatomical brain. A satin ceramic sakura-white spiral presents four animated miniature identities. Each opens into its own interactive world. Recruiters can access a fast HTML-first resume and project index without replaying the cinematic.

## Status

The Day 3 environment is accepted for this stage. The persistent-brain correction and the Developer and Designer worlds are prepared for owner review against `c9aa5fc`. See [Day 3](docs/testing/DAY3_REVIEW.md) and [Day 4](docs/testing/DAY4_REVIEW.md) for evidence and remaining assets.

## Local development

Use Node 22 or newer, npm and Python 3. From the repository root, install the locked dependencies once:

```sh
npm --prefix web ci
```

With the existing validated city cache present, launch the cinematic on macOS:

```sh
python3 tools/city/launch_day3.py
```

The launcher prints the loopback browser address, normally `http://127.0.0.1:3000/`. It can use `3100` if the first website port is occupied. Use Ctrl+C in the launcher terminal to stop its services. Add `?day3debug=1` to the website URL for the preview notice and renderer diagnostics.

The HTML-first website is available with `npm --prefix web run dev` or a regular production build. The locked font packages supply the approved fonts locally. Production rendering requires no private asset service. The recruiter route and direct identity routes remain available with reduced motion or unavailable WebGL.

## Repository guide
- `docs/design/`: creative brief, decisions, reference map, system, wireframes and animation storyboard.
- `docs/content/`: profile draft, project evidence and asset requirements.
- `docs/engineering/`: architecture, stack, performance and asset pipeline.
- `docs/testing/`: test plan and release gates.
- `ROADMAP.md`, `TASK_TRACKER.md`, `CHANGE_LOG.md`, `ERROR_LOG.md`, `HANDOFF.md`: delivery tracking.
- `AGENTS.md`: patch delivery and approval rules.

Private source assets are never tracked; publish only approved optimized derivatives. Source and asset licensing will be decided before release; no license is implied for third-party references.

Repository: https://github.com/Abitesh/personal-portfolio
