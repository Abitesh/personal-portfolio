# Day 5.3A · About World corrections 02

Continued from the clean, owner-confirmed `65e680c51ab0e9a1e3ab4132b4abd13221c0f962` baseline. The existing private preview is on port 3200. To launch it from an installed checkout, run `python3 tools/city/launch_day3.py --port 3200 --no-open`, then open the About route. The existing ignored countryside media pack is used as prepared for [Refinement 01](DAY5_3A_REFINEMENT_01.md).

## Childhood and Memory Tree

The roadside book keeps a single scale of 0.29 while travelling and floating. The next deliberate gesture at the central stop starts a fixed-timing sequence. The spine opens first, the open book holds briefly at its original scale, then the book moves toward the viewer. The left and right pages reveal in order. The same bound leaf turns both ways, with local wheel and touch handling and accessible buttons. The content fades before the book moves back and shrinks, then the spine closes at the roadside scale. Both approaches use the same world coordinate.

Each hanging photograph opens its own collection through the same viewer used by BTech. Covers and collection photographs are independently configurable. Each class starts with five labeled slots. The center photograph is 1.2 times the neighbor scale. The carousel wraps and supports arrows, keyboard, mouse drag and touch swipe. Closing returns the cover to the tree and restores document scroll and focus. Supplied countryside artwork retains the white Chibi-Totoro, the painted road and the improved tree.

## BTech reference and implementation

The public demo returned a browser challenge. The original demo ran locally from revision `28190e0920df887f069524c3863db397af34c1c8`, and the owner's BTech motion recording was reviewed separately. The adapted camera starts five units from the first plane with a 45-degree field of view and five units between planes. Each plane has a stable physical size and vertical position. The same damped About scroll position updates the camera in both directions. Only a small damped pointer offset moves individual planes. The entrance reveals the first photograph on its own, then each succeeding plane becomes visible as the camera approaches it. A short handoff clears the outgoing plane and its text before the incoming text settles. The background interpolates from the assigned palette or colours sampled from an approved photograph. The gallery has nine entries and a readable equivalent without WebGL or motion.

The source attribution, tutorial and demo are available upstream. The [MIT notice](../licenses/CODROPS_DEPTH_GALLERY.txt) accompanies the adaptation. [Source](https://github.com/houmahani/codrops-depth-gallery/tree/28190e0920df887f069524c3863db397af34c1c8) · [Tutorial](https://tympanus.net/codrops/2026/03/09/building-a-scroll-reactive-3d-gallery-with-three-js-velocity-and-mood-based-backgrounds/) · [Demo](https://tympanus.net/Tutorials/DepthGallery/)

Personal photographs, written memories and optional BTech collections are awaiting owner content. Review frames compare camera travel, relative perspective and visibility using labeled placeholders. Final image-derived grading remains for review against the owner's images. The Chromium phone captures are emulated.

## Review evidence

Local evidence is in the ignored Corrections 02 review folder. It includes a full forward-and-reverse walkthrough, contact sheets, a side-by-side BTech reference comparison, desktop and phone captures, and measured browser frame intervals. The private source patch is separate from the review media.

## Verification

### ESLint and TypeScript

ESLint and TypeScript passed for the installed source.

### Regression tests

All 60 JavaScript tests and 81 Python tests passed. The scope includes finite depth visibility, tree collection sizes, the road profile, reduced-motion reading geometry, asset validation and existing world regressions.

### Production build

Next.js completed the production build in an isolated copy, including About, home, the four identity routes, contact and resume.

### Browser review

The desktop walkthrough captured the fixed-size approach, fully opened book before enlargement, all three spreads, forward and reverse turns, the return to the roadside, three class collections, circular navigation, dragging, BTech movement and the finale. A physical-style touch input in emulated Chromium opened the album, and a swipe advanced the class collection. Desktop and emulated phone checks measured the finale branches against their poster anchors, including after resizing. The desktop hover check retained the poster's top-center anchor.

All 28 scenarios across About and shared navigation passed across the serial suite and targeted reruns. The browser suite initially caught a page-control timing issue. Controls now remain unavailable through the full page reveal. The later test pass checks the return against the settled camera position. The existing development favicon request returned 404. The preview art requests used in the walkthrough returned 200.

### Camera and frame measurements

The first BTech frame displayed one plane. Moving the desktop cursor offset the active plane by about 20 pixels horizontally and 9 vertically without changing its width. A wheel input moved the camera from about −5.6 to −12.4 scene units, continuing to approach its new depth after input stopped. The recording sampled 1,068 BTech frame intervals in the local background Chrome run. The median was 16.7 ms and the 95th percentile was 16.8 ms. These are local frame callback intervals, with no measurement on a physical phone.

### Patch replay

The source ZIP records the exact baseline and SHA-256 hashes before and after the patch. It contains no private or runtime artwork, recordings, reference checkout or Git objects. The patch applies to a temporary export of the recorded baseline and the resulting files match the installed source byte for byte.
