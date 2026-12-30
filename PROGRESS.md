# Progress

## Part 1: what I found (30 December 2026, before any fixes)

**Stack:** Vite 8, React 19, TypeScript 6, React Three Fiber 9, three.js 0.187, GSAP, Zustand, Tailwind 4.
**Start:** `npm install`, then `npm run dev`.

**Done: about 15%.** The water at the surface is finished and looks good. But the site is one still
view. There is no scrolling, no depth, no zones and no animals, and those are most of the project.

| State     | What                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Works     | Water surface, light shafts, drifting particles, quality levels, reduced motion, build, lint, 10 tests |
| Half done | Design rules and colours for all zones (written down, not used). Types for animals and zones (no data) |
| Broken    | See the table below                                                                                    |
| Missing   | Scroll, depth counter, zones, all animals, info cards, search, menu, sound, lamp, seabed, 2D version   |

Checks at the start: build passed, lint passed, 10 of 10 tests passed, format check failed on 39 files.
In Chrome at 1440x900 and 390x844: no 404s, no page errors, one warning.

| #   | Error                                                     | Where                              | Real cause                                                                                       | Fix                                              |
| --- | --------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| 1   | The page cannot scroll (page height = window height)      | `src/app/App.tsx:3`                | No scroll container was ever built                                                               | Tall page and one scroll-to-depth function       |
| 2   | Blank page when WebGL is off                              | `src/experience/OceanCanvas.tsx:8` | The `fallback` text sits inside the canvas, but the renderer throws first and nothing catches it | Check for WebGL first and show a 2D version      |
| 3   | Dead canvas after the graphics card resets                | `src/experience/OceanCanvas.tsx:8` | Nothing listens for `webglcontextlost`                                                           | Listen, show a message, recover, or switch to 2D |
| 4   | Blank scene if one texture fails to load                  | `src/hooks/useSceneTextures.ts:88` | The error is logged but the scene waits for ever                                                 | Pass the failure on to the 2D version            |
| 5   | Quality can jump up and down for ever on slower computers | `src/lib/quality.ts:66`            | After a drop from high, 10 good seconds bring high back, which drops again                       | Remember the level that failed                   |
| 6   | Format check fails on 39 files                            | no `.gitattributes`                | Git on Windows changes line endings to CRLF, Prettier wants LF                                   | Add `.gitattributes`                             |
| 7   | Two three.js versions installed (0.187 and 0.170)         | `package.json`                     | `stats-gl`, used by drei, brings its own copy. It was not loaded in the browser                  | Force one version                                |
| 8   | 1 moderate security notice                                | `package-lock.json`                | Old `minimatch` in a developer tool                                                              | `npm audit fix`                                  |
| 9   | Warning: `THREE.Clock` is deprecated                      | inside React Three Fiber           | React Three Fiber still uses the old clock                                                       | Not our code. Harmless                           |

I also checked these and found no problem: import paths, upper and lower case names, number of
renderers (one), animation loops (one), resize handling, and clean-up of textures and render targets.
There are no 3D model files yet, so no Draco decoder is needed.
