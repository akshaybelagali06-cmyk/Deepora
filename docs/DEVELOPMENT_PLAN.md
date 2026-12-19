# Deepora development roadmap

Deepora is a source-grounded, scroll-driven descent from sunlit water to the
10,935 m project depth cap. The canvas remains fixed while the document provides
the scroll timeline. The scene is camera-led; UI state never drives per-frame
scene motion.

## Phase 1 — foundation and first descent

### 1a. Tooling, config, folders, tokens, and blank canvas — implemented

Deliverables:

- Pin the React, R3F, Drei, Three.js, GSAP, Zustand, Tailwind, font, and
  development-tooling packages.
- Configure Vite, CSS-first Tailwind v4, strict TypeScript, ESLint, Prettier,
  Vitest scripts, and an exact-pin dependency lockfile.
- Add the app shell, an empty full-screen R3F canvas, a WebGL fallback, the
  screen-reader description, and a keyboard skip link.
- Establish the zone palette, typography, spacing, and glass tokens.
- Add architecture, creature-data, asset-provenance, and roadmap documents.

Acceptance criteria:

- Typecheck, lint, format check, and production build pass.
- Canvas fills the viewport at 390 px and 1440 px widths without horizontal
  overflow; the WebGL fallback and text alternative remain available.
- The canvas is still blank: no camera motion, particles, scene subject, scroll
  timeline, navigation, or creature panel is included in 1a.
- The repository contains no downloaded model or texture assets.

Design plan for the 1a shell:

- Palette: luminous surface #68E8D8; 200 m #2AA29A; 1,000 m #185761;
  4,000 m #0C3742; 6,000 m #082530; 10,935 m #02070B; ink #02070B; accent
  #68E8D8.
- Type roles: Instrument Serif for future display headlines, IBM Plex Sans for
  interface/body text, and IBM Plex Mono only for live numeric readouts.
- Layout: the empty canvas owns the viewport; the skip link appears on keyboard
  focus and the scene description stays visually hidden.

Wireframe:

┌──────────────────────────────────────────────────┐
│ │
│ luminous, empty ocean canvas │
│ │
│ │
└──────────────────────────────────────────────────┘
(keyboard focus reveals “Skip the 3D scene”)

Keep the first frame luminous and quiet. Do not add a decorative gradient,
placeholder headline, panel, or scene object merely to fill the space.

### 1b. Scene and particles — planned, not started

Deliverables:

- Build the procedural water-column environment and particle system with
  primitive meshes only.
- Add the camera rig, lighting, scene fallback, and a non-species placeholder
  subject for composition tests.
- Add high, medium, and low adaptive quality settings, with sustained FPS
  sampling and hysteresis; show the Drei FPS counter in development only.
- Implement reduced-motion behavior: no camera drift, static particles, and
  instant transitions.

Acceptance criteria:

- No downloaded or unlicensed model, texture, or audio asset is present.
- Particles are instanced and frame-loop work allocates no per-frame objects.
- Quality changes do not flicker; low quality targets at least 30 FPS on a
  mid-range phone and high quality targets 60 FPS at 1080p on an RTX 3050
  laptop.
- Reduced-motion mode disables camera drift and particle animation.
- Record production bundle size and explain growth over 10%.

### 1c. Scroll, depth indicator, and navigation — planned, not started

Deliverables:

- Use a tall scroll container with a fixed canvas. GSAP ScrollTrigger writes
  normalized progress only to the exploration store.
- Start with per-zone scroll weights of 18/20/26/14/22 for epipelagic
  (sunlight), mesopelagic (twilight), bathypelagic (midnight), abyssopelagic
  (abyssal), and hadalpelagic (hadal). Normalize weights into cumulative scroll
  intervals; map each interval linearly across its fixed depth band. These are
  calibration starting points; do not replace them with one global power curve.
- Add pure scroll-to-depth, depth-to-zone, pressure, representative temperature,
  light, and continuous depth-to-color functions with adjacent Vitest tests.
- The camera samples store progress inside useFrame and is the only consumer
  that changes scene transforms. The HUD subscribes through DOM refs; per-frame
  values do not enter React state.
- Keep progress transient and persist discovered creature IDs in localStorage.
- Add chapter navigation, keyboard paths, a throttled polite zone announcement,
  and reduced-motion behavior.

Acceptance criteria:

- Weight intervals are monotonic, total 100%, and map to the configured depth
  boundaries; the 18/20/26/14/22 distribution is present as the initial
  configuration.
- Tests cover progress endpoints/clamping, every zone boundary, monotonic
  values, pressure units, environmental-function bounds, and color continuity.
- Scrolling changes store progress; only the camera rig moves the scene.
- No per-frame scroll value passes through React state.
- Keyboard navigation, skip link, zone announcements, and reduced-motion paths
  work at mobile and desktop widths.
- A discovered creature ID survives reload; scroll progress does not.
- Record production bundle size and explain growth over 10%.

## Phase 2 — creature exploration and discovery

Deliverables:

- Populate the catalogue with sourced, verified species records and implement
  the creature panel and viewer.
- Support click-to-select, isolate, orbit, and zoom with touch and keyboard
  alternatives.
- Add flashlight control, creature-only bioluminescence with restrained bloom,
  sonar, and a scale-comparison view.
- Build a discovery codex backed by persisted creature IDs; keep biological
  facts and citations in the static catalogue.

Acceptance criteria:

- Every shown depth and size value is supported by its attached source; unknown
  facts remain null or are marked unverified.
- Selecting a creature opens its sourced panel; isolation, orbit, and zoom
  respond within 100 ms and have keyboard/touch paths.
- Flashlight, sonar, scale comparison, and bloom can be understood without
  color alone; emission colors are limited to creatures.
- Codex entries persist through reload and can be cleared without affecting
  static catalogue data.
- Responsive layout, reduced-motion behavior, typecheck, lint, format, tests,
  build, console, and bundle-size acceptance pass.

## Phase 3 — cinematic environments and asset pipeline

Deliverables:

- Create the introduction and refine camera-led zone transitions.
- Add authored set-pieces and hidden environments that reward exploration.
- Add ambient audio with an explicit user control and respect browser playback
  restrictions.
- Establish the licensed GLB pipeline, including Draco or meshopt geometry
  compression and KTX2 textures where appropriate.

Acceptance criteria:

- Audio never starts without an allowed user gesture; pause/mute controls are
  accessible and reduced-motion mode does not require audio.
- Every imported asset has a source and license entry in
  assets/manifest.json before it is added.
- GLB assets load only in their depth window, are disposed correctly, and do
  not cause a >10% bundle increase without an explanation.
- Intro, transitions, set-pieces, and hidden environments preserve the
  camera-led motion vocabulary and verified-species constraints.
- Final responsive, accessibility, performance, test, lint, format, build, and
  console checks pass.

## Cross-phase constraints

- Species placement and measurements are source-backed; do not guess.
- The five zone bands are approximate, fixed project boundaries:
  0–200 m, 200–1,000 m, 1,000–4,000 m, 4,000–6,000 m, and 6,000–10,935 m.
- The 8,336 m deepest-fish cutoff is a conservative rendering rule. The deepest
  hadal scene segment shows invertebrates only.
- Per-frame scroll values remain outside React state. ScrollTrigger writes the
  store; the camera alone moves the scene.
- Reduced motion removes camera drift, freezes particles, and keeps depth
  navigation available.
