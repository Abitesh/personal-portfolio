# Agent and patch workflow

This project is Abitesh — The World Within. The assistant produces reviewed unified Git patches in ZIP archives; the owner applies them locally. Do not delegate implementation to a separate coding agent. Use the latest uploaded snapshot or owner-confirmed Git commit as the exact baseline; record its commit ID and target hashes. Treat the owner’s staged, unstaged and untracked work as authoritative. A new baseline is established only after successful application and verification.

## Before changing anything
- Read README, ROADMAP, TASK_TRACKER, CHANGE_LOG, ERROR_LOG, HANDOFF, VISUAL_DECISIONS and relevant files. Inspect `git status`, the index and working-tree diffs when accessible. If local data is unavailable, state the expected baseline and provide a fail-closed preflight; do not pretend to have inspected it.
- Preserve all existing changes. Never stage, commit, push, stash, reset, delete, rewrite history or deploy without explicit authorization. No destructive cleanup. Prefer `git apply --check` followed by plain `git apply` (worktree only). Do not use `--index`, `--cached`, `--3way`, `--reject` or force flags as routine workarounds.
- Each delivery is a ZIP containing a unified patch (including file additions/deletions only when justified), MODIFIED_CHANGES.md, and an appropriate verification procedure/script. Do not ship replacement source trees. Record tests actually executed, scope and limitations. Do not add tests for trivial documentation or styling unless a meaningful regression exists.

## Creative and engineering contract
- User approves city, characters, meshes, outfits, scene look, palettes, typography and other major visual decisions. Record approval status; do not silently substitute assets or compromise likeness. Technical decisions may be proposed/implemented within approved scope.
- Original implementation, readable TypeScript, purposeful components, few dependencies, comments explaining why. Avoid template copying, fake metrics, generic card grids and unnecessary effects. Keep semantic HTML, direct routes, keyboard access, mobile and reduced-motion alternatives independent of WebGL.
- Private reference photos/raw assets remain in ignored `private-assets/`. Check the index and reachable history before publishing, not only `.gitignore`. Never include private binary data or Git objects in delivery ZIPs. Do not transfer photos externally or publish unapproved likeness. Track license and attribution for all public assets; no proprietary reference code, unlicensed anime art, or copyrighted audio without permission.
- Use honest project evidence. Preview placeholders/concept renders must be labelled and removed or replaced before production. Respect existing third-party attribution; do not claim AI-assisted code is entirely human-written.
- Update project logs and handoff with real evidence. Do not log intended work as completed. No secrets, local private paths or raw photos in public docs/assets. Stop at the current phase boundary until owner approves next phase.

## Day 1 owner refinements
- Owner supplies the final A/four-leaf-clover logo and revised animation. Treat earlier morph as deferred. No unapproved logo generation or replacement.
- Canva: prefer directly authored/imported layouts rather than Canva AI generation; no quota retry or external private asset transfer without permission. Keep private share links out of public docs. Distinguish schematic review from approved high-fidelity output.

## Milestone commits (owner requirement)
- Deliver one meaningful, tested milestone at a time. The owner stages, commits and pushes approved work; verify the exact new GitHub baseline before preparing the next milestone. Do not accumulate multiple approved milestones without a commit or perform Git writes on the owner's behalf.
