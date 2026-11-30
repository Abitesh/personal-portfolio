# Day 2 prototype review — 30 November 2026

## Evidence and approval
Owner applied Change-03 against `895d21565e45e026779bbb381cf3bcc75b494869`. Owner terminal output: npm install added 372 packages; audit reported 0 vulnerabilities; 4/4 timeline tests passed; TypeScript route generation/typecheck and production build passed; ESLint reported two internal footer anchor violations. Next.js automatically set `allowJs: true` in tsconfig. Development server ran and desktop recording (29.55 s) showed proxy city, character, brain/helix, world routes and recruiter content. This is owner evidence, not independent browser automation; Playwright, mobile/Safari and production visual quality remain unverified. Preserve generated package-lock.json and framework tsconfig change; do not regenerate or overwrite them in this correction.

Owner approves typography/fonts and remaining prototype direction. Proxy geometry is explicitly not final. The following requirements supersede earlier conflicting transition descriptions. Record in storyboard and tests when implementing Day 3.

## R-01 — Right-side face-to-brain reveal (required)
- Move camera ahead of character, rise from shoes to realistic frontal face, then orbit toward the character's right side (anatomical right, not screen right). Zoom toward/into that profile before brain formation. Final near plane and face framing to be tested; avoid clipping through visible skin or a hard jump.
- Character keeps physical dimensions: no shrinking human, no brain rising from below, no whole-brain scale-up. Current proxy CharacterProxy scale and BrainAndHelixProxy group scale are known temporary behavior to replace.
- Face/body/background dissolve independently using fine particles, aligned to one continuous camera and coordinate space. Brain forms in place within the head at anatomical scale with stable position and orientation. Right-to-left directional formation as seen in the intended reveal view: fine connected neuron-like filaments establish structure, then anatomical surface appears behind the moving reveal boundary. Artistic metaphor, not a claim of biological anatomy. Natural pink brain, no gore.
- After formation finishes, camera pulls back to show brain, continuous satin ceramic Sakura White (#FFF5F7) helix and miniature identities. Perceived scale changes through camera framing, not mesh inflation. Match lighting and preserve reversible scroll, no visible jump, and reduced-motion alternative.
- Prototype acceptance: scrub both directions, verify no group-scale transition, continuous framing, visible directional formation, no brain motion from below, and no premature spiral appearance. Test final model alignment separately.

## R-02 — Interactive miniature and title selection (required)
- All four spiral identities are selectable in the actual scene, not only the existing HTML list below. Provide anchored semantic HTML controls with keyboard focus and touch access. Do not make the canvas the sole navigation mechanism.
- Hover/focus a miniature or title: restrained highlight and an angled preview of its associated world opens, without navigation; pointer leave/focus loss closes unless another target is active. Only explicit click/Enter (or touch activation) enters that world. Touch must not depend on hover.
- On activation expand the preview frame smoothly to viewport, then hand off to the matching route. Use the Zentry-inspired visual direction, original implementation. Returning should restore selected level/progress; avoid duplicate navigation, stale hover and scroll lock. Direct routes and reduced-motion fallback remain available.
- Acceptance: all four roles map to correct routes; hover alone never navigates; keyboard focus and activation work; touch can enter; reverse/return restores location; animation cancellation and reduced motion work. Final miniatures, preview artwork and actual route transition remain pending.

## Status
Change-03A fixes two footer lint errors and records this review only. R-01/R-02 are not implemented by this correction. No asset generation, privacy remediation, or deployment. Owner must rerun lint, typecheck, build and Playwright before Day 2 sign-off. Owner-supplied logo and animation still pending. Keep repository private while residual historical exposure is unresolved.
