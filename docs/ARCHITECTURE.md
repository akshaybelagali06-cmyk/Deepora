# Deepora architecture

A Vite single-page React app. One fixed full-screen canvas shows the ocean; a tall empty page behind it
gives the scroll. HTML on top holds all text and buttons.

## From scroll to depth

1. `src/lib/descent.ts` sorts the 104 animals and 8 stories by depth into `STOPS`.
2. `createLayout` (`src/lib/layout.ts`) spaces them evenly, with a longer dark gap every seventh stop, and
   returns knots that join screen distance to real depth.
3. `scrollToDepth` and `depthToScroll` (`src/lib/depth.ts`) are the only conversion. The counter, zones,
   light, pressure and temperature all use it.
4. `src/animations/scroll.ts` lets ScrollTrigger write progress (0 to 1) to the store. Nothing else.

Frame values never pass through React state. `stage` and `world` (`src/experience/world.ts`) hold them;
`world` is a set of uniform objects shared by every material, so one write reaches all shaders.

## Order inside a frame

| Priority | Module                   | Job                                                                    |
| -------- | ------------------------ | ---------------------------------------------------------------------- |
| -3       | `CameraRig`              | The only writer of the camera: scroll weight, meeting an animal, orbit |
| -2       | `WorldLight`             | Daylight, water colour, lamp, and which stops are near                 |
| -1       | `Creatures`, `PlaceView` | Behaviour and surroundings of near stops                               |
| -0.5     | `MarkerTracker`          | Moves HTML buttons onto animals and body points; writes the HUD        |
| 1        | `RenderPipeline`         | Scene, light shafts, bloom, then the final picture                     |

## Animals

- **Facts:** `src/data/creatures.ts`. **Bodies and movement:** `src/models/specs`. The two meet only through
  `creature.model` and the body point keys.
- **Bodies:** 27 are model files in `public/models` (`src/experience/models.ts` loads them). 77 are built by
  `src/models/build` in a web worker, so scrolling does not wait for them.
- **One skin shader** (`creatureShaders.ts`) lights and bends all animals. Its uniforms cover swimming waves,
  flapping, pulsing, second poses, single moving parts and body light. The dugong adds a `DUGONG_SKIN` branch
  that samples its own normal and roughness maps, lights wet skin with wrapped diffuse and two specular lobes,
  and adds a little water haze in the shader. Other animals compile the unchanged path.
- **Dugong effects:** `dugongEffects.tsx` hangs instanced suspended motes and soft haze billboards off the
  dugong's body group only. They follow its fade, reuse `world` uniforms (so reduced motion freezes them), and
  dispose on unmount.
- **Behaviour:** `actor.ts` runs idle, curious, alert, special, escape and return. A `special` list in the
  spec is a timeline of acts. `play` runs the act of one body point.
- **Schools** are instanced; the shader opens them around the lamp and away from `world.uHunter`.
- **Places:** `src/data/places.ts` gives a stop its ground, rocks, wreck, plants, extra animals and plumes.
  `PlaceView` builds them. The ground shader uses CC0 rock and mud textures from three sides.

## Loading and memory

Only stops within 1.15 screen heights exist. `prepare.ts` hands new skins and pictures to the graphics card
and waits until they are ready before showing them; without it, scrolling stopped for up to 250 ms. The
canvas is `linear` because the last pass makes screen colours itself, and so that skins prepared outside a
frame match those used inside it. Leaving disposes geometry, materials, instances and textures, including the
dugong's normal and roughness maps.

## Picture

`RenderPipeline` draws the scene to a half-float target with depth, marches light shafts at low resolution
(skipped below the light), adds bloom only in the dark, and finishes with water colour, tone mapping, a soft
vignette and grain. The low level uses 8-bit targets and no bloom.

`QualityController` measures real frames and moves between high, medium and low. A level that failed is not
tried again.

## Without 3D

`TextVersion` shows every animal and story as a normal page with pictures. It appears when WebGL is missing,
when a needed file fails, or when a lost graphics context is not back within six seconds.

## Interface

`src/ui` holds the HTML. Styles are in `src/styles/ui.css` and use only values from `tokens.css`. Hidden
buttons over each animal make everything reachable by keyboard and screen reader. The logbook is saved in
the browser. `Soundscape` makes waves, rumble and sonar with Web Audio; it is off until asked for.

With reduced motion, water, particles and camera stand still and all moves are instant.

## Checks

- `src/data/data.test.ts`: facts, depths, sources, body points, shapes, layout, and a licence entry for every
  published file.
- `scripts/check-animals.mjs`: opens every animal in Chrome, checks its panel and points, the console, and
  that graphics memory is given back.
- `studio.html`: a development page that draws one animal from five sides.

## Size

| File                    | Size     | Compressed        |
| ----------------------- | -------- | ----------------- |
| First script            | 328 kB   | 100 kB            |
| 3D scene (loaded after) | 1,256 kB | 358 kB            |
| Shape worker            | 205 kB   |                   |
| Styles                  | 24 kB    | 6 kB              |
| Models, all             | 8.7 MB   | loaded one by one |

The first script grew by 20% because it holds the texts of all 104 animals, which the version without 3D
needs too. Vite warns about the 3D scene file: three.js alone is above its limit. The dugong's PBR skin and
local effects add about 8 kB (under 1%) to the 3D scene; `public/models/dugong.glb` grew from 167 kB to
1.68 MB (85,224 vertices, 156,424 triangles, three 2048 px JPEG maps).

`@react-three/drei` is installed but not used.

React Three Fiber 9 still creates `THREE.Clock`, which prints one deprecation warning. It is not our code
([issue](https://github.com/pmndrs/react-three-fiber/issues/3741)).
