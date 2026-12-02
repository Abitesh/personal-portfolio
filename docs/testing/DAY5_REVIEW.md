# Day 5 integrated portfolio review

December 2, 2026 · Baseline `4e68ccfe64aa43bd80f43215902222c819f44005`

## Editor

`/editor` uses a dark frontal studio, with an editing desk, two monitors, camera, headphones, keyboard and mouse made from original Three.js geometry. Clicking a monitor or camera opens the same section as its HTML link. The timeline lets visitors move the playhead via click, touch or range input keys. Its four stages are illustrative editorial choices. The pending reel uses original poster art and an honest pending label. Typed approved media accepts MP4/WebM, poster, optional captions or transcript, or an approved external link. Native browser controls supply user-initiated playback, pause, replay and fullscreen. Selected edits can expand to cases with source comparisons and rights.

## Volleyball

`/volleyball` presents a fictional indoor court with a modelled timber surface, centre line, both attack lines, net and padded posts. The warm timber and wider camera composition followed the first Chrome pass. The original unbranded ball has six groups of three surface panels and a 0.105 m radius. Its close-up uses perspective and visitors can turn it by clicking its model or using a keyboard-ready button. The 5–1 diagram represents one rotation with two outsides, two middles, one setter and one opposite. Its replacement control swaps a libero for the back-row middle in zone 6. The display always has six active positions. FIVB indoor rules informed the 18 m × 9 m court, 5 cm lines, 3 m attack line edges, 2.43 m men's net and 65–67 cm ball circumference. [FIVB official rules](https://www.fivb.com/volleyball/the-game/official-volleyball-rules/)

No. 1 is a typographic jersey review graphic. The Outside Hitter section identifies previous setter experience and describes typical role responsibilities. Anime inspiration appears only as text in the roles. The sports gallery demonstrates keyboard and touch inspection with two original court illustrations, with no implied match results or real photos.

## Shared portfolio

The HTML-first About page and home closing section show verified milestones. Approved personal photos can populate the optional fanned gallery. The resume preserves readable headings, project references and print CSS. The PDF download appears on supplied content. Contact shows the approved GitHub link with typed intake for other channels. The shared footer links all four worlds and recruiter paths. A route reached from another world can return to the remembered cinematic position. Direct navigation with no stored hub record leads to the accessible world index.

## Configuration and owner decisions

- `web/src/components/day5/` contains the two route experiences, route-local canvas controller, original geometry, editorial components and accessible interactions.
- `web/src/content/day5.ts` owns court measurements, role and formation data, project schema, media, milestones, contact, and resume entries.
- `web/src/components/world-return.tsx` validates the remembered spot when returning from any world. The Day 3 camera, city, portrait, brain and spiral modules are byte-identical to the verified baseline.
- Exact model finishes, studio composition, court lighting, jersey graphic, timeline art and shared editorial language remain provisional.
- Owner-supplied replacements are listed in the [asset register](../content/ASSET_REQUIREMENTS.md) and the [replacement guide](../engineering/ASSET_REPLACEMENT.md).

## Verification results

| Check | Result |
|---|---|
| Python city suite | 46 passed |
| Node timeline suite | 6 passed |
| ESLint and TypeScript | Passed |
| Next.js optimized production build | Passed |
| Production routes | 200 for home, all four worlds, About, Resume and Contact |
| Headed Playwright | 30 passed in 50.4 seconds across desktop Chromium and the iPhone 13 Chromium viewport/touch profile |
| Live city payload | 16 keys and SHA-256 `3d19425aff19906f71ed1ba2b494dfdd8d950ec9b3e3c85b04d941d398495a94` |
| Native video fixture | Poster, deferred media requests, playback, pause, replay, fullscreen API availability and failed-source Retry passed with a local WebM fixture. |

The browser suite exercises live spiral entry, return and Back/Forward, scene selection, ball interaction, the six-player diagram, real emulated touch gestures, print layout, reduced motion and WebGL fallback. The fixture route and media are local test inputs and are excluded from the patch. Native fullscreen was checked for API availability. Playback of future owner masters depends on their exported format and captions.

## Local evidence and measurements

Desktop Chrome at 1440 × 900 and Chrome using a 390 × 844 mobile viewport produced 16 screenshots each. They cover openings, studio, reel, timeline, selected edits, court, roles, Outside Hitter, sports archive and dialog, About, Resume, Contact, personal journey and the shared ending. The two overview sheets are `day5-desktop-screenshots.jpg` and `day5-mobile-screenshots.jpg`. The 24-second `day5-walkthrough.webm` shows entry from the live spiral, Editor controls, the ball and court roles, the sports gallery, navigation through Designer and Developer, and return to the spiral. Editor restored 5396.5 px to 5396.5 px. Volleyball restored 6210 px to 6210 px after the intervening worlds. Review evidence is stored in ignored `private-assets/day5-review/`.

Chrome saw zero horizontal overflow in the sampled routes on both viewports. Direct Editor and Volleyball routes made no requests to the private cinematic asset service. Instrumented desktop Chrome observed zero WebGL draw calls over each 600 ms idle sample after entry settled. The ball control triggered 1806 draw calls across the subsequent animation. Draw calls count rendering operations across frames. Frame rate, physical mobile devices and Safari were outside this measurement. The visual review recorded the existing desktop favicon 404 and a clean mobile console.

## Owner review

1. Enter Editor and Volleyball from the cinematic. Verify the functional controls and cross-world return location.
2. Review the pending media treatment and the original illustrated studies on desktop and phone.
3. Check studio and court priorities and approve which original assets may remain in the refined version.
4. Supply approved media, credits, exact role details and contact channels as outlined in the asset register. Historical private-object exposure remains an open release gate.

## Launch

From the repository root, after applying the patch:

```sh
python3 tools/city/launch_day3.py
```

The default URL is `http://127.0.0.1:3000/`. The `/editor` and `/volleyball` routes work directly. The existing launcher uses the validated localhost asset service for the home cinematic.
