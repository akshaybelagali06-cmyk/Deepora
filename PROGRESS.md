# Progress

Last update: 30 December 2026. Branch: `finish-deepora` (not yet merged into `main`).
Start: `npm install`, then `npm run dev`.

This replaces the phases in `docs/DEVELOPMENT_PLAN.md`: all of them are done.

## Done

- One smooth scroll from 0 to 10,935 m with a live depth, pressure and temperature display
- 104 animals in 3D: 27 from free models, 77 built in code. 23 live in the Indian Ocean
- Every animal has its own movement, a special behaviour, 2 or more body points (286 in all) and sources
- 89 behaviours come from a source; 15 are marked "not yet observed" on the site
- 8 true stories: whale skeleton, Titanic, Bismarck, Endurance, Samuel B. Roberts, bathysphere, Trieste, deepest scuba dive
- Reef, kelp, slopes, hot vents with smoke, deep plains and trench walls
- Lamp, search, zone menu, size comparison, logbook, sound with three real whale recordings
- Mouse, touch, keyboard, reduced motion, a text version without 3D, recovery after a graphics crash

![Before](docs/screenshots/before.jpg)

![After](docs/screenshots/after.jpg)

## Checked on 30 December 2026

Laptop with Intel Arc graphics, Chrome, finished build.

| Check                                                         | Result                         |
| ------------------------------------------------------------- | ------------------------------ |
| Types, lint, format, build, 209 tests                         | Pass                           |
| Open and close all 104 animals, 1440x900                      | No problems, no console errors |
| The same at 390x844                                           | No problems                    |
| Graphics memory after 26 animals and two very fast dives      | Back to the start value        |
| Frames per second while scrolling, five zones                 | 60, slowest single frame 24 ms |
| The same at phone size on this laptop                         | 60, slowest single frame 34 ms |
| No WebGL, lost graphics, keyboard, touch, 390 to 1920 px wide | Pass                           |

**Not checked:** a real phone, Safari, Firefox and a real screen reader.

## Weak points

- Six animals use a scan of a close relative: devil firefish, oil sardine, both grenadiers, deep-sea
  lizardfish and hadal prawn. CREDITS.md says which
- Simple bodies: elephant seal, xenophyophore, ram's horn squid (its inner shell is drawn on the outside),
  hatchetfish (eyes)
- The three deep sea cucumbers look alike
- Trieste and the Titanic bow are simplified
- Some source pages give no size; 11 animals say "Not given by our sources"
- The first script is 20% bigger than before because it holds all animal texts

## Ideas for later

- Test on a real phone
- Better models that need a login, if their licence allows it (see the list in the final report):
  Cystisoma and Nanomia by MBARI; kitefin shark, squat lobster and carrier crab by ffish.asia
