# Deepora architecture

## Current scaffold

The application is a Vite single-page React app. The app shell owns page-level
structure and accessibility. OceanCanvas mounts the R3F canvas and OceanScene;
Phase 1b renders a hybrid sunlit surface scene: a caustic-lit rippling water
surface and instanced marine snow, rendered into a manual WebGL pipeline with
depth-aware water absorption, an analytic water-column background, and a
low-resolution volumetric light-shaft pass. Four deterministic, project-baked
textures supply surface normals, caustics, noise fields, and snow sprites.
Scroll progress, depth navigation, HUD chrome, and creatures remain Phase 1c
and Phase 2 work.

Responsibilities stay separated:

- DOM components live in src/components and contain no scene facts.
- R3F scene code lives in src/experience.
- Static creature and zone facts live in src/data.
- Transient progress and persisted discoveries live in src/stores.
- Pure depth, environment, and color math lives in src/lib.
- ScrollTrigger setup lives in src/animations.
- Shared domain types live in src/types.
- Design tokens and global rules live in src/styles.

## State and scene flow

Phase 1b CameraRig is the only code that writes the camera transform. It sets
the base framing and applies slow, frame-rate-independent drift with
MathUtils.damp; drift and camera motion stop under prefers-reduced-motion.

Phase 1c will make the scroll timeline write normalized progress from 0 to 1
to the exploration store. It will not animate the camera. The camera rig will
sample the store with getState() inside useFrame and extend its existing sole
writer role to depth movement. Per-frame values will not pass through React
state. DOM HUD readouts will subscribe to the store and update through refs.

Progress is transient. Discovered creature IDs are persisted to localStorage
through the store. The static creature catalogue remains in src/data and is
never written to localStorage.

## Phase 1b scene modules

- OceanCanvas configures the R3F Canvas camera (`near 0.1`, `far 1200`),
  initial DPR cap from `detectInitialQualityTier`, renderer options
  (`shadows={false}`), accessible canvas handling (`aria-hidden="true"`,
  `tabIndex={-1}` on `gl.domElement`), `webglcontextlost` recovery notice, and
  WebGL / texture-load fallbacks, and mounts OceanScene.
- OceanScene composes the scene, subscribes to the runtime reduced-motion
  preference, and renders nothing until the baked textures resolve.
- useSceneTextures loads the four project-authored textures once per attempt,
  configures filtering/wrapping, disposes them on unmount or failure, exposes
  `status` (`loading` | `ready` | `error`) plus `retry`, and handles cancelled
  StrictMode loads without touching state.
- WaterSurface is the overhead wave plane. Its 96×96 grid is radially remapped
  in the vertex shader (extent 420 m, centered at z = -14 m, edge expansion
  1.9) so vertices stay dense above the camera while the far edge sits beyond
  the range where water extinction hides it, removing any visible plane
  boundary. The vertex shader sums five analytic directional swells (smoothly
  attenuated toward the far edge) for height and base normal; the fragment
  shader applies subtle noise domain warping, three scrolling normal-map
  samples, a Snell-window split between total internal reflection and refracted
  sky, two scrolling layers of the caustic tile, sun glow and distance-faded
  glints, and a noise haze multiplier. All colours resolve from design tokens.
- MarineSnow is one instanced draw call using an InstancedBufferGeometry and a
  4×4 sprite atlas inside a 30×22×30 m camera-wrapping box. Seeded offsets
  place 32% of particles in local clusters across three organic size tiers;
  the vertex shader drifts and tumbles them along gentle current eddies,
  modulates density with a scrolling noise field, samples a sprite cell, and
  pre-attenuates tint by depth and distance with a non-zero deep-water floor.
  Instance count follows the quality tier, capped at 5,000, and alpha fades out
  from 14 to 23 m.
- RenderPipeline takes over rendering from R3F (`useFrame` priority 1) and
  owns the three passes: scene → render target with depth texture, volumetric
  ray march → low-resolution target, and a fullscreen composite → canvas.
- CameraRig is the sole camera transform writer. It frames the scene slightly
  upward (target height 0.85) and applies slow damped drift, both stopped under
  reduced motion.
- `src/lib/environmentOptics.ts` holds pure, zero-allocation depth-optics math
  (`createDepthOpticsState`, `updateDepthOpticsState`, `computeSunStrength`,
  `computeShaftStrength`, `computeSnowAmbientFloor`, `computeExtinctionScale`,
  `computeTurbidityStrength`) mapping `0–10,935 m` continuously across the CSS
  depth tokens, covered by `src/lib/environmentOptics.test.ts` (defaulting to
  `0 m` in Phase 1b until Phase 1c connects scroll progress).
- `src/lib/quality.ts` holds the pure hysteresis state machine and
  `detectInitialQualityTier` (conservative `'medium'` default, `'low'` fallback
  when `hardwareConcurrency <= 2`, `deviceMemory <= 2`, or HDR float render
  targets are unavailable).
- `src/config/underwaterOptics.ts` holds art-directed optical constants (sun
  direction, surface height/extent, per-channel extinction, volumetric range,
  atlas grid). They shape visibility and falloff and are not presented as
  measured site data.
- `src/config/sceneQuality.ts` holds per-tier scene settings: HDR target flag,
  volumetric resolution scale (0.36 / 0.28 / 0.20), and ray-march step count
  (22 / 14 / 8).
- `src/lib/designTokens.ts` reads CSS custom properties at runtime so scene
  code contains no colour literals. `tokens.css` uses `@theme static` so every
  token is emitted for runtime lookup, not only those detected in JSX classes.
- `usePrefersReducedMotion` uses matchMedia through useSyncExternalStore so
  runtime preference changes apply without reload.

Ambient shader time (pipeline, surface, snow), camera drift, and particle
motion all freeze when reduced motion is active; the capture pair at 1440×900
is pixel-identical outside the dev FPS overlay. No useFrame callback allocates
vectors, colours, matrices, or state objects; QualityController mutates a
preallocated state record and only triggers a React update when hysteresis
changes tier.

## Stage 1b rendering pipeline and assets

The pipeline exists because the look depends on additive linear-light
compositing that the default R3F render path cannot express without a
post-processing dependency. In order:

1. Scene pass: WaterSurface and MarineSnow render into an offscreen render
   target with a sampling depth texture, cleared to transparent black
   `(0, 0, 0, 0)` so open-water pixels do not add ink clear radiance onto the
   water background.
2. Volumetric pass: a fullscreen fragment shader marches up to `uStepCount`
   samples per pixel along each view ray at low resolution, stopping at the
   scene depth. At each sample it projects the point back up the sun direction
   onto the surface plane and samples two scrolling `detail-noise` fbm fields
   coupled with `caustics-tile` to shape soft diagonal shafts, modulated by
   breakup noise, exponential vertical falloff, `uShaftStrength`, depth tint,
   and a two-lobe forward-scatter phase term. The pass is skipped when
   `uShaftStrength <= 0.001`.
3. Composite pass: for geometry pixels, per-channel Beer–Lambert extinction
   (`exp(-extinction * extinctionScale * distance)`) blends the linear scene
   colour over a depth-parameterized `waterBackground` gradient with directional
   sun scattering and three-layer parallax turbidity wisps built from the depth
   tokens; open-water pixels add the pre-attenuated snow over that background.
   The tent-filtered volumetric result is added when active, then a single ACES
   tone map, linear-to-sRGB conversion, and per-pixel hash dither (1/255)
   produce the final 8-bit output. There is no bloom pass.

HDR render target rationale: surface glints, the sun glow, and additive
shafts exceed 1.0 in linear light, and the composite adds them before tone
mapping. An 8-bit intermediate target clamps those highlights before the
composite and quantises the smooth background gradient before dithering,
flattening the sunlit window and banding the deep-water falloff. Half-float
targets keep the unclamped linear radiance so ACES compresses it once.

Memory cost at 1440×900 (DPR 1): the scene target is RGBA16F (8 B/px,
~10.4 MB) plus a 32-bit depth texture (~5.2 MB); the medium volumetric target
(0.28 scale, 403×252) is RGBA16F (~0.8 MB). That is ~16.4 MB of GPU memory
against ~10.6 MB for the 8-bit fallback (scene 5.2 MB, depth 5.2 MB,
volumetric 0.2 MB) at the same size. At the medium DPR cap of 1.25 the HDR
path is ~25.6 MB. Bandwidth scales with resolution; the volumetric pass runs
at a fraction of canvas pixels to keep its cost bounded.

Lower-tier behaviour: HDR is used only when the tier enables it (high and
medium) and the context exposes `EXT_color_buffer_half_float` or
`EXT_color_buffer_float`. Without that extension, or on the low tier
(`hdrTarget: false`), the pipeline builds RGBA8 scene and volumetric targets
and drops the volumetric pass to 0.20 scale and 8 steps. Shaders, tone
mapping, and composition are unchanged, so the scene stays functional with
clamped highlights and coarser gradients. A tier change rebuilds the targets
only when the HDR flag actually flips, and otherwise only resizes the
volumetric target; targets are disposed on unmount.

Baked textures (`scripts/bake-water-assets.mjs`, Node only, no dependencies)
are deterministic and recorded in `assets/manifest.json` with source, license,
creation method, resolution, and intended use:

| File                       | Resolution | Use                                        |
| -------------------------- | ---------- | ------------------------------------------ |
| `water-surface-normal.png` | 1024×1024  | Tiling surface detail normals              |
| `caustics-tile.png`        | 512×512    | Scrolling surface caustic light modulation |
| `detail-noise.png`         | 512×512    | Volumetric shafts, haze, snow density      |
| `marine-snow-atlas.png`    | 512×512    | 4×4 marine snow sprite silhouettes         |

Together they are 2.62 MiB of PNG transfer size and roughly 9.4 MB of decoded
RGBA8 GPU texture memory including mip chains (the snow atlas uses no mipmaps
and clamps to edge; the other three repeat with mipmaps and small anisotropy).
No colour token was added to `tokens.css`: the existing surface-to-hadal depth
tokens, `--color-ocean-ink`, and `--color-text-primary` cover every scene
colour, so components and shaders keep resolving tokens through
`createTokenColor` with no new palette entries.

## Domain data

Creature measurements use metres. Missing or unverified measurements are null,
and every record carries source entries plus an explicit verified flag. A
single depth-only temperature curve is representative and must be labeled
approximate rather than presented as location-specific.

The five zone bands are 0–200 m, 200–1,000 m, 1,000–4,000 m, 4,000–6,000 m, and
6,000–10,935 m. They are approximate ecological bands. No fish are rendered
below the cited deepest observed fish depth of 8,336 m.

## Rendering and quality

OceanCanvas mounts a full-viewport Canvas with a text alternative and a WebGL
fallback. Scene geometry is procedural and shaders drive all motion; the only
image assets are the four project-authored bakes above. Imported models,
textures, and audio require a source and license entry in assets/manifest.json
before they enter the repository.

Adaptive quality presets are defined in src/config/quality.ts. High, medium,
and low presets cap device pixel ratio at 1.5, 1.25, and 1.0, use 5,000, 2,500,
and 1,000 particles, and record shadow availability. The presets are preserved
intact, but real-time shadows are disabled for Stage 1 across every tier
(`Canvas shadows={false}`, `quality.ts` entries all false, and no
shadow-casting lights or meshes); the shadow settings will be revisited when a
later phase approves real-time shadows.

Quality starts at `'medium'` on capable devices and falls back to `'low'`
immediately when safe browser capability hints indicate constrained hardware or
missing HDR render-target extensions (`detectInitialQualityTier`). After a 2 second
warm-up, QualityController samples frame deltas and uses sustained-FPS
hysteresis from QUALITY_THRESHOLDS: 5 second downgrade windows (below 50 FPS
moves high to medium, below 30 FPS moves to low) and 10 second recovery
windows at 55 FPS or above (low steps to medium, medium to high). Every tier
change resets the sampling window, ignores tab-return frame gaps above one
second, and updates only DPR, particle instance count, volumetric settings,
and target format through a low-frequency React update. FPS sampling itself
stays in refs.

The Stage 1b production build (after remediation) is 1,171.86 kB raw /
320.57 kB gzip for the main JS bundle (+7.86 kB / +0.68% over the earlier Stage
1b build); CSS is 13.47 kB raw / 3.70 kB gzip. The build also ships 2.62 MiB of
PNG textures copied from `public/textures/` to `dist/textures/`. The Drei Stats
FPS counter is loaded through a development-only dynamic import and does not
appear in the production asset list. The existing Vite chunk-size warning
remains because Three.js and R3F exceed 500 kB minified.

### Visual QA (Stage 1b)

Captured from a hardware-GPU headless Chrome (ANGLE D3D11, AMD Radeon 740M,
1440×900 and 390×844, medium tier): the surface reads as a rippling,
caustic-veined ceiling, diagonal soft shafts descend from the upper centre,
the water column darkens from teal to near-ink toward the bottom, marine snow
appears as sparse drifting specks, and no horizon seam, dither hatch, or
console error is present. Measured 135–137 FPS on medium and 132 FPS
(124–140) on high after the 17 s capture window stepped the tier up, both at
1440×900 in the dev overlay. Reduced motion is pixel-identical across two
captures 1.2 s apart outside the dev overlay. Unverified: RTX 3050 laptop and
mid-range phone hardware FPS, and the low-tier LDR path was only rendered on
a software rasteriser.

## Design system

src/styles/tokens.css is the source for zone colors, surface-to-hadal depth
stops, typography, spacing, and panel radii. Its `@theme static` block emits
all tokens so scene code can resolve them at runtime. The surface begins at
luminous turquoise #68E8D8 and darkens through #2AA29A, #185761, #0C3742,
#082530, and #02070B at the 10,935 m cap. Warm emission colors are reserved
for creature materials.

Instrument Serif supplies display headings. IBM Plex Sans supplies interface
and body text. IBM Plex Mono is reserved for measurements. Font files are
self-hosted from Fontsource packages and their licenses are recorded in the
asset manifest.

## Dependencies

All direct packages are pinned exactly in package.json. Runtime packages:

| Package                      | Version | Responsibility                                 |
| ---------------------------- | ------- | ---------------------------------------------- |
| react, react-dom             | 19.3.1  | DOM application and renderer                   |
| @react-three/fiber           | 9.8.2   | React renderer for Three.js                    |
| @react-three/drei            | 10.7.9  | R3F helpers and future development FPS display |
| three                        | 0.187.0 | 3D engine                                      |
| gsap                         | 3.15.1  | Phase 1c ScrollTrigger timeline                |
| zustand                      | 5.1.0   | Exploration store and persistence middleware   |
| @fontsource/instrument-serif | 5.3.1   | Self-hosted display type                       |
| @fontsource/ibm-plex-sans    | 5.3.1   | Self-hosted interface type                     |
| @fontsource/ibm-plex-mono    | 5.3.2   | Self-hosted measurement type                   |

Development packages:

| Package                        | Version         | Responsibility                           |
| ------------------------------ | --------------- | ---------------------------------------- |
| tailwindcss, @tailwindcss/vite | 4.3.5           | CSS-first Tailwind v4 integration        |
| vite                           | 8.4.4           | Dev server and production build          |
| @vitejs/plugin-react           | 6.3.1           | React transform and Fast Refresh         |
| typescript                     | 6.0.3           | Strict type checking                     |
| @types/three                   | 0.187.0         | Three.js declarations aligned with three |
| @types/react, @types/react-dom | 19.3.4, 19.3.0  | React declarations                       |
| @types/node                    | 26.6.12         | Vite configuration declarations          |
| vitest                         | 5.1.2           | Pure-function tests planned for Phase 1c |
| eslint, @eslint/js             | 10.17.0, 10.0.1 | Linting                                  |
| typescript-eslint              | 8.76.0          | TypeScript lint rules                    |
| eslint-plugin-react-hooks      | 7.1.1           | Hook rules                               |
| eslint-plugin-react-refresh    | 0.5.8           | Fast Refresh rules                       |
| globals                        | 17.15.0         | Browser globals for ESLint               |
| prettier                       | 3.10.3          | Formatting and format checks             |

The peer ranges were checked before installation. Fiber 9.8.2 accepts React

> =19 <19.4 and Three >=0.156. Drei 10.7.9 accepts Fiber ^9, React and React DOM
> ^19, and Three >=0.159. React 19.3.1 and Three 0.187.0 satisfy those ranges.
> Tailwind's Vite plugin 4.3.5 accepts Vite ^5.2, ^6, ^7, or ^8; Vite 8.4.4
> satisfies that peer range. Node 24.14.0 satisfies the Vite and Vitest engines.

Tailwind v4 is configured through @tailwindcss/vite and CSS imports. The
project theme is defined in CSS with @theme in tokens.css; there is no
tailwind.config.js or separate PostCSS/Autoprefixer setup.

## Commands

- npm run dev starts the local Vite server.
- npm run typecheck runs tsc -b against both TypeScript project references.
- npm run build runs typecheck followed by the Vite production build.
- npm run lint runs ESLint.
- npm run format:check runs Prettier without changing files.
- npm run test runs Vitest; depth tests are added in Phase 1c.

The Vite starter DevTools packages were removed because this scaffold does not
use the optional Vite inspector or build analyzer. No UI kit or component
library is included.

Space Grotesk was the initial sans-serif option. Manrope was considered for its
variable weights and crisp legibility, but its geometric product-interface
character risks making the UI feel like a generic dashboard. IBM Plex Sans was
the second alternative and is selected: it gives the interface a measured,
technical voice, pairs naturally with IBM Plex Mono for numeric readouts, and
keeps the serif display role distinct.

The pinned Fiber v9 renderer still creates `THREE.Clock`, which Three.js marks
deprecated since r183. This is an upstream development-console warning rather
than application code; revisit it when moving to a Fiber release that replaces
the internal clock. See the [Fiber issue](https://github.com/pmndrs/react-three-fiber/issues/3741).
