# Day 5.3A · About World Refinement 01

Local main and GitHub main matched `e9ff9be22028f8b0e565aa80ea0f6ffc39a509a2` at the start. The working tree and index were clean. This refinement is installed locally for owner review.

## Reproduce the private preview

```sh
python3 tools/city/launch_day3.py --port 3200 --no-open
```

Open `http://127.0.0.1:3200/about`. The installed artwork is served from the private loopback service on port 3310. The service checks the exact site origin, loopback host, fixed runtime names, signatures, sizes and hashes. When installing from the supplied originals on another checkout, run `python3 tools/city/prepare_about_countryside.py` once with Pillow before launching. Preserve any older runtime by moving it aside first. The current checkout already has the prepared runtime.

## Countryside

The originals are under ignored `private-assets/My journey/`. The inspected inventory has 41 images, including duplicate copies of clouds, skies and the mountain panorama, illustrated and photographic tree/ground variations, birds, rocks, fences, shrubs, flowers and four mascot images. The selected assets produced 20 runtime files, about 2.9 MiB including the manifest on this machine. Original pixels remain in place. The tooling writes derived transparent or cropped sources under `private-assets/about/environment/countryside-layers/`, and maps them through the existing `media-map.json`. The large panoramas retain their native width. Runtime scenery is saved at WebP quality 93.

| Source | Runtime use |
| --- | --- |
| Clouds and clear sky region of `Cluds.jpeg` | Independent sky plate and keyed cloud belt |
| `Layered Misty Mountain Panorama.png` | High and low bands with separate alpha falloff and travel |
| `Distant forest.jpeg`, `Grassy terrain-2.jpeg`, and `Painterly Ghibli Meadow Path.png` | Soft forest belt, lower ground and continuous painted road, each on its own depth band |
| Individual trees 3 and 4, shrubs, rock sheet and wildflowers | Selected cutouts from the white backgrounds or cropped sheets |
| Painted canopy, wildflower border and Memory Tree PNGs | Original alpha for overhead framing, foreground flowers and the roadside tree |
| Birds 5, Small Totoro, Small Totoro 3 and Medium Totoro | Isolated birds, original white Chibi-Totoro and blue companion cut from the same illustrated plate, front-facing blue mascot and traced seated pose |

The original path runs continuously under the book and tree. The opening mascot is the smallest white Chibi-Totoro from the supplied two-character plate. Both the white mascot and the book shadow sample a centreline measured on the dirt part of the rendered path. The mascot's subtle hop follows world travel, with its contact shadow fixed to the road. The disconnected trunk was removed, the oak and cedar gaps are keyed through to the background, and foreground flower and canopy repeats overlap without mirroring. Adjacent tiles retain matching facing edges, and viewport width and height determine their coverage. The opening camera travels from the start to the book at world position 0.94, then approaches the tree at world position 2.29. Ratios are based on the travel of grounded objects. Sky/clouds use 0.035/0.08, mountains/hills 0.16/0.30, forest 0.45, midground trees 0.66 and close foliage 1.28–1.48. Cursor motion adds at most about 12 px horizontally to the closest layers. The first nine hundred milliseconds stagger sky, clouds, mountains, hills, forest, ground, path and independent plants. The 520 ms opacity entrance for Totoro starts at 1.95 seconds. Blue and seated variants appear farther along the journey. Camera and ambient movement in the background pause during the scrapbook read.

## Scrapbook, transitions and galleries

The book approaches with one visible front lid, a spine and shallow paper block. Once centered it starts enlarging before the front lid pivots around the spine. Opaque paper surfaces remain attached through opening and closing. The left page emerges behind the opening cover and the memory rows reveal afterward. The background has 17% dimming when the book is open. Six pages each have three independent photo and text pairs. The arrangement alternates left, right, left on every page. The content reveals left before right. The two reversible turns retain the original and incoming page faces on three linked paper sections to create restrained curl, support the leaf at its bound edge and share native scroll progress. The Memory Tree heading follows the approach phrase. Smaller instant prints hang from discrete branch positions on individual strings. Previous, Next and Close are available as controls. The closing pose restores the same road coordinate that was used at arrival. The old doorway visual and motion are removed. The Memory Tree and its clipped instant photographs approach in the same direction, with a keyboard and pointer accessible viewer.

| Distance in viewport heights | Visible event |
| --- | --- |
| 0–2.35 | Landscape travel and book approach |
| 2.35–3.42 | Automatic scale and cover pivot in 990 ms, followed by the first spread reveal and hold |
| 3.42–3.98, 4.78–5.34 | First and second double-sided leaf turns, with separate spread holds |
| 5.88–6.67 | Closing at the parked road position |
| 6.67–9.40 | Continued travel to the Memory Tree |
| 9.62–10.50 | Curved cover into Classes 4–7, followed by six portrait and text passages |
| 17.02–17.80 | Curved entrance into the horizontal Classes 8–10 exhibition |
| 22.96–23.80 | Curved entrance into Intermediate |
| 23.98–28.69 | Intermediate photo exhibition and midpoint heading change |
| 28.69–29.03 | Final Intermediate hold |
| 29.03–29.93 | Letter stagger, photos slide left, mascot exits right |
| 29.90–30.85 | Rising curved BTech surface and atmospheric blend |
| 30.90–31.50 | BTech label and mascot entrance |
| 31.49–32.13 | First cover fades up alone, including when the visitor stops at the completed entrance |
| 32.13–39.73 | Finite nine-entry depth travel with 0.95 viewport heights per entry |
| 39.73–41.56 | Last photograph leaves, labels and mascot exit, atmosphere dissolves into paper |
| 41.61–42.56 | Finale mascot, title and single dot |
| 42.86–44.63 | Curve draws down to a shared junction and then extends to all four posters |

Pictures use independent coordinates in shared camera space. Native scroll moves through their depth. Each Z position is projected onto the interactive DOM frame so the clickable area stays registered. Scroll velocity modifies drift and lighting, and the cursor adds bounded parallax and individual tilt. The palette transitions with depth. For future photo-specific atmospheres, map the same photo to an additional name ending in `-mood.webp` and set that output as the photo's `atmosphere`. The preparer creates a blurred derivative with a maximum dimension of 128 pixels. The browser needs at most the nearby covers for the main sequence. Empty collection entries have no open button. A single photo has no arrows, two photos share a bounded rail with one instance of each, and larger sets loop. The expanded viewer retains drag, touch, arrows, keyboard navigation and reading-position restoration.

The finale draws its stem from the dot. It uses each path length to place the branch reveals, keeps one shared junction and obtains the endpoint of every branch from the rendered top centre of its poster slot. Resizing recalculates endpoints; each poster tilts and expands around that registered top centre. Clicking a poster runs the existing world transition. About Me is the final identity menu link in all four worlds and uses the shared expansion into the About palette. The About menu has only its chapter entries. The existing five sound slots and early-school track continuity remain.

## Visual references and content

The supplied gallery recording was inspected frame by frame. The first frame has one close photograph. Later frames show the outgoing photograph growing past the lens, the next photograph emerging independently from farther back and the surrounding color shifting continuously. The original composition follows those movement principles. The [Codrops article](https://tympanus.net/codrops/2026/03/09/building-a-scroll-reactive-3d-gallery-with-three-js-velocity-and-mood-based-backgrounds/) describes depth planes, damped travel and ambient color mixing. The [live Codrops demo](https://tympanus.net/Tutorials/DepthGallery/) returned a browser challenge in local Chromium, so live interactive fidelity could not be checked there. The [Offscript site](https://off-script.framer.website/) responded in the local browser. Its floating exhibition remained the reference for the existing Intermediate composition. No reference implementation code or photographs were copied.

The supplied collection contains environment illustrations. Personal scrapbook photos and passages, school photos, BTech photos, final posters and music remain owner inputs. Their existing empty or pending states are visibly labelled, and no fabricated personal material is used. This limits photo and audio fidelity review. The phone review uses Chromium emulation. Known private homepage spiral navigation remains a separate open baseline issue.

## Browser evidence and frame times

The ignored review directory is `private-assets/day5.3a-refinement-01-review/`. `about-walkthrough.webm` starts before the landscape reveal, records both book turns and all chapters, and reverses through the finale, BTech, school, Memory Tree and scrapbook back to the opening. `review-contact-sheet.jpg` includes the closed arrival, open cover midpoint, curved leaf and connected posters. `before-after.jpg` compares the same four stages from the old and installed local app. The accompanying desktop and phone stills include the Intermediate exit, BTech cover, initial dot and branch growth.

The final local walkthrough used headless Chrome at 1440 × 900 on Apple M4. All twenty private assets returned HTTP 200 during the capture, and the page reported no JavaScript errors. The white mascot URL returned 404 with an unlisted site origin. The removed trunk URL returned 404 from the allowed origin. Frame intervals include video and screenshot overhead.

| Sampled phase | Frames | Median | P95 | Peak |
| --- | ---: | ---: | ---: | ---: |
| Countryside | 563 | 16.7 ms | 16.7 ms | 66.6 ms |
| Scrapbook | 787 | 16.7 ms | 16.8 ms | 100.0 ms |
| Memory Tree | 397 | 16.7 ms | 16.7 ms | 216.7 ms |
| School chapters | 1,025 | 16.7 ms | 16.8 ms | 100.0 ms |
| BTech and outgoing blend | 954 | 16.7 ms | 16.8 ms | 133.3 ms |
| Finale | 436 | 16.7 ms | 16.7 ms | 33.4 ms |

There were 4,175 recorded intervals, with a 16.7 ms median, 16.7 ms P90, 16.8 ms P95 and 51 intervals above 25 ms. Some stutters were present in local capture; a sustained 60 FPS guarantee and physical device performance are still unverified.

## Verification

### ESLint and TypeScript

Both passed. Commands were `npm --prefix web run lint` and `(cd web && npm exec tsc -- --noEmit)`.

### JavaScript and Python tests

All 60 JavaScript and 81 Python tests passed. They include the road profile, folded book and chronology calculations, the end of the finite gallery, the original framework regressions and private asset validation. The Python tests verify that the mood derivative remains small and that the preparation preserves the supplied source.

```sh
node --experimental-strip-types --test web/tests/*.test.mjs
python3 -m unittest discover -s tools/city -p 'test_*.py'
```

### Production build

`npm run build` completed in an isolated copy containing the installed source. Next compiled the code, checked types and generated the About, home, contact, resume and four identity routes. The private local preview remained running separately.

### Collection fixture

A disposable About source copy used visibly synthetic fixtures to exercise real browser selection with zero, one, two and seventeen photographs. The empty entry had no open control. The single-photo viewer hid arrows. The two-photo viewer displayed each photo once and switched both ways. The 17-photo viewer wrapped via keys, responded to mouse dragging and restored focus and scroll on close. A 390 × 844 emulated phone also opened a collection by tap and moved it with a native touch swipe. The fixtures and their images are absent from the installed route and backup patch.

### Playwright browser checks

The serial background suite covered 26 desktop and emulated phone scenarios across About and shared navigation. Twenty-five passed in the full run. The phone poster test exposed a route transition timing issue. The overlay now registers before interaction and has a bounded route continuation if its animation stalls. The subsequent desktop and mobile rerun passed all four relevant tests, including taps from all four final posters and their return through About Me. The main suite also verified the framed turns and return road coordinate, chapter overlaps, stationary first BTech photo, resized layout, dots and branch endpoints, and reduced-motion reading. The separate private homepage spiral scenario remains outside the passing scope.

```sh
cd web
DAY3_CINEMATIC_URL=http://127.0.0.1:3200 npm exec playwright -- test \
  '[/](about|navigation-refinement|navigation)\.spec\.ts$' --workers=1
```

The private source ZIP contains the unified patch, target SHA-256 hashes, replay instructions and the verifier. The final patch was applied in a temporary export of the confirmed Git commit, checked in both directions and compared byte for byte with the installed source. It contains no original or runtime art, videos or Git objects.
