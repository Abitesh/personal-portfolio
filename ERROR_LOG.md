# Error log

| ID | Observation | Cause | Suggested fix | Status |
|---|---|---|---|---|
| E-01 | `zsh: command not found: #` while pasting shell commands | Interactive zsh did not interpret comment lines as comments | `setopt interactivecomments` or use comment-free commands | Owner output shows Git init succeeded; warning resolution not independently verified |
| E-02 | Local remote previously printed `YOUR_USERNAME` example URL | Placeholder copied into remote setup | `git remote set-url origin https://github.com/Abitesh/personal-portfolio.git`; confirm `git remote -v` | Corrected origin verified in uploaded archive |
| E-03 | `gh` command not found | GitHub CLI not installed | No action needed for Git workflow | Non-blocking |

| E-04 | Prior preflight rejected tracked private-assets/ | Ignore rules do not untrack existing entries; initial root committed 15 private paths | Make remote private, untrack locally without deleting originals; owner-approved root amendment and guarded remote update; review residual exposure | Current root corrected and verified; old object still resolvable through connected account at prior check; residual exposure pending |

At Change-01, application was not initialized. If patch baseline differs, stop; record offending files and obtain a context-aware patch rather than forcing application.

| ID | Observation | Cause | Suggested fix | Status |
|---|---|---|---|---|
| E-05 | Canva design creation returned quota_exceeded | Canva AI credit quota | Do not retry AI generation; author layout manually and import | Manual import succeeded, 11 pages; visual review pending |

| E-06 | npm registry request failed with EAI_AGAIN in patch environment | DNS/network access unavailable | Run npm install on owner Mac; review lockfile, lint/typecheck/build and browser tests | Open; no claim of dependency-aware verification |

| E-07 | Change-03 footer anchor lint violations | Internal anchors instead of Next Link | Change-03A footer correction | Owner lint and build passed; corrected commit verified |
| E-08 | PLATEAU and Poly Haven asset host DNS errors | Patch environment network unavailable | Run bounded local acquisition script; retain failed cache; do not bypass limits | Open; real model and license review pending |
