# Deepora architecture

## Current scaffold

The application is a Vite single-page React app. The app shell owns page-level
structure and accessibility. OceanCanvas owns the R3F canvas mount; Phase 1a
intentionally renders no scene objects, camera rig, or scroll behavior.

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

Phase 1c will make the scroll timeline write normalized progress from 0 to 1
to the exploration store. It will not animate the camera. The camera rig will
sample the store with getState() inside useFrame and will be the only consumer
that moves the scene. Per-frame values will not pass through React state. DOM
HUD readouts will subscribe to the store and update through refs.

Progress is transient. Discovered creature IDs are persisted to localStorage
through the store. The static creature catalogue remains in src/data and is
never written to localStorage.

## Domain data

Creature measurements use metres. Missing or unverified measurements are null,
and every record carries source entries plus an explicit verified flag. A
single depth-only temperature curve is representative and must be labeled
approximate rather than presented as location-specific.

The five zone bands are 0–200 m, 200–1,000 m, 1,000–4,000 m, 4,000–6,000 m, and
6,000–10,935 m. They are approximate ecological bands. No fish are rendered
below the cited deepest observed fish depth of 8,336 m.

## Rendering and quality

Phase 1a mounts an empty, full-viewport Canvas with a text alternative and a
WebGL fallback. Future scene placeholders use procedural primitive meshes.
Imported models, textures, and audio require a source and license entry in
assets/manifest.json before they enter the repository.

Adaptive quality presets are defined in src/config/quality.ts. High, medium,
and low presets cap device pixel ratio at 1.5, 1.25, and 1.0, use 5,000, 2,500,
and 1,000 particles, and enable shadows only at high quality. Quality changes
will use sustained frame-rate measurements and hysteresis.

## Design system

src/styles/tokens.css is the source for zone colors, surface-to-hadal depth
stops, typography, spacing, and panel radii. The surface begins at luminous
turquoise #68E8D8 and darkens through #2AA29A, #185761, #0C3742, #082530, and
#02070B at the 10,935 m cap. Warm emission colors are reserved for creature
materials.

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
