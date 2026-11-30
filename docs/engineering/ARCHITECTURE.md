# Proposed architecture

No implementation yet. `web/` is Next.js App Router root; Vercel root directory later set to `web` after authorization. Use semantic server-rendered route content with lazy client-only 3D scene islands. Core content remains navigable with JavaScript/WebGL restrictions where feasible.

Proposed paths (create only at implementation): `web/src/app/` for routes; `components/navigation`, `components/sections`, `components/ui`; `experience/scenes`, `experience/camera`, `experience/materials`, `experience/transitions`; `content/` typed data; `styles/` tokens; `public/` approved optimized assets. Avoid empty abstractions and split only when useful.

One scroll authority: Lenis integrated with GSAP/ScrollTrigger, one tick source, cleanup on navigation. Normalized progress drives camera tracks, avatar animation blend, brain/spiral orbit and text. Keep route transitions separate from scene state; restore previous scroll on Back. Use React state for UI, refs for frame updates; avoid per-frame React rerenders. Lazy-load world assets; keep one major active canvas when practical, dispose resources on unmount, handle context loss. HTML identity buttons mirror canvas interactions.

Routes: `/`, `/editor`, `/designer`, `/developer`, `/volleyball`, `/about`, `/resume`, `/contact`; project slugs if useful. Metadata and direct links; no unnecessary backend, database or external analytics. Contact via approved mail/social links. Recruiter route no canvas dependency. Add targeted tests when behavior exists; no application scaffolding during Day -1.

## Day 1 design implications
Home scene phases: particle formation, aerial camera, walking character, frontal vertical camera, side orbit/dissolve, brain and helix. Use deterministic normalized scroll progress and a small scene-specific track module; no duplicate animation ticker. Keep camera/pose transitions independent from ambient time loops. Use lazy scene boundaries and proxy geometry first; select final meshes only after owner review. Identity route entry preserves prior hub location with accessible direct links. Logo uses neutral text until owner provides asset; do not implement unapproved morph. Canva review board is not runtime source.
