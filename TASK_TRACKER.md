# Task tracker

Status legend: reported = owner or prior read-only observation; prepared = patch deliverable, not local verification; pending = not done. Dependencies are task IDs. Dates follow ROADMAP, subject to start approval.

| ID | Task | Status | Depends on | Acceptance |
|---|---|---|---|---|
| F-01 | Tooling, local folder and Git | reported | — | Owner output matches macOS ARM64, Node/npm/Git; no install needed |
| F-02 | GitHub repository | reported | F-01 | Repo exists; actual local origin and main verified locally |
| F-03 | Approved creative choices and content inventory | prepared | — | Latest decisions and unresolved approvals recorded |
| F-07 | Privacy remediation | pending | F-02 | Remote private; private assets excluded from index; reviewed clean replacement history and guarded publication; residual exposure considered |
| F-04 | Documentation patch | prepared | F-03 | All 22 target docs populated; archive and checks supplied |
| F-05 | Apply and verify locally | pending | F-04 | Preflight, worktree-only apply, post-check; index unchanged, privacy probes pass |
| F-06 | Owner foundation sign-off | pending | F-05,F-07 | Owner explicitly starts Day 1 |
| D1-01 | Compare Yokohama A/B, outfit, avatar and spiral concepts | pending | F-06 | Approved candidate visuals; realistic likeness vs alias decision based on samples |
| D1-02 | Content, rights, design tokens and Canva frames | pending | F-06 | Desktop/mobile frames and storyboard approved; missing content marked |
| D1-03 | MVP and final visual scope | pending | D1-01,D1-02 | Approval recorded and release scope feasible |
| D2-01 | Initialize web app and baseline checks | pending | D1-03 | Locked compatible deps, lint/typecheck/build pass |
| D2-02 | HTML routes, nav, recruiter flow and animation prototype | pending | D2-01 | Direct routes, intro skip, fallback and focused smoke tests pass |
| D3-01 | City and avatar | pending | D2-02 | Approved asset pipeline, walk-stop-face sequence, mobile framing |
| D3-02 | Brain and spiral hub | pending | D3-01 | Four accessible identities, reversible timeline, route entry and restoration |
| D4-01 | Developer world | pending | D3-02 | Approved project evidence, real case studies, accessible index |
| D4-02 | Designer world | pending | D3-02 | Approved artwork, manga chapters, keyboard/touch support |
| D5-01 | Editor world | pending | D3-02 | Approved videos, workspace, user-initiated playback |
| D5-02 | Volleyball world | pending | D3-02 | Court, ball, role selectors and accurate content |
| D5-03 | About, gallery, contact and resume | pending | D4-01,D4-02,D5-01,D5-02 | Public content approved; no broken placeholders |
| D6-01 | QA and optimization | pending | D5-03 | Release checklist and measurements recorded |
| D6-02 | Vercel preview and production | pending | D6-01 | Owner authorizes deploy; preview/live smoke pass; rollback documented |
| D7-01 | Friends' feedback and triage | pending | D6-02 | Reproducible issues prioritized; no unapproved production changes |

No application tests exist at Day -1. Do not mark F-05/F-06 complete before owner supplies evidence.
