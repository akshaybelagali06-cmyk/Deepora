# Rules for the agent
- Read SPEC.md, design.md, AGENTS.md and docs/ARCHITECTURE.md before doing
  anything.
- Work on one phase or feature at a time. Never build ahead.
- Before coding: inspect the repo, then explain your plan and list the files
  you will create or change. Wait for my approval.
- After coding: run `npm run typecheck` (`tsc -b`), lint, tests and
  `npm run build`, plus `npm run format:check` when files change, and report
  the results honestly, including anything that failed. Do not use
  `npx tsc --noEmit` at the repo root; the root tsconfig only holds project
  references and checks nothing.
- Never invent scientific facts, depth ranges or citations.
- Never add unlicensed assets.
- Keep components small. No creature data inside rendering components.
- Write production-quality code for an experienced developer. Do not simplify
  or use tutorial-style patterns. Keep explanations short and technical:
  what changed, why, and any trade-offs.
- Update ARCHITECTURE.md after each feature.
- Read design.md before creating or modifying any UI,
  visual component, layout, typography, or animation.
- Follow design.md consistently across all phases.
- Never generate generic AI-template frontend designs.
- Preserve DEEPORA's underwater visual identity.
- Explain visual and animation decisions before implementation.
- design.md is the authoritative UI, visual and animation reference. Only
  its "DEEPORA Design Adaptation" and "DEEPORA Animation Design System"
  sections are normative; the Noomo frontmatter and Noomo sections above
  them are reference only. Never copy Noomo colours, fonts, pill shapes,
  cards or layouts into DEEPORA.
- src/styles/tokens.css is the single source for colour, type, spacing and
  radius values. Preserve the existing ocean palette, Instrument Serif /
  IBM Plex Sans / IBM Plex Mono and 2 px panel/control geometry unless the
  user explicitly approves a token change. No hex/rgb literals in components
  or scene code. Warm emissions are creature-only; glass only on the depth
  HUD and creature panel; labels are sentence case; mono only for live
  numeric readouts.
- Never produce generic SaaS or AI-template UI: no stock heroes, centred
  feature sections, card grids, decorative or purple/pink/blue-purple
  gradients, gradient blobs, unnecessary glassmorphism, excessive cards,
  emoji, novelty cursors, shimmer loaders, tracked all-caps eyebrows,
  arrows appended to actions, accented words in headlines, decorative mono,
  fade-and-slide-up on every section, hover transitions on everything,
  bounce/spring, mouse-follow parallax or meaningless animation.
- Motion is camera-led, continuous, slow and eased; the world moves while UI
  chrome stays still until acted upon. Use only the easing vocabulary in
  src/animations/easing.ts. Durations: micro 120–200 ms, panels 300–500 ms,
  zone transitions 800–1400 ms. Animate only transform and opacity in the
  DOM; acknowledge input within 100 ms.
- GSAP is limited to ScrollTrigger progress and scoped UI transitions where
  architecturally assigned. Never use GSAP for particle, water, ambient or
  creature-idle loops. Clean up every GSAP context and ScrollTrigger on
  unmount.
- prefers-reduced-motion: no camera drift; static marine snow and frozen
  environmental shaders; no automatic creature motion or auto-orbit; instant
  transitions; depth stays navigable via native scroll and chapter
  navigation. Runtime preference changes apply without reload.
- ScrollTrigger writes normalized progress only to the exploration store.
  The camera rig is the only code that moves the camera and samples progress
  with getState() inside useFrame. Per-frame values never pass through React
  state; HUD readouts update through store subscriptions and DOM refs.
- Zero allocations inside useFrame: reuse vectors, matrices, colours and
  scratch values. Use instancing for particles and schools; drive
  environmental motion with shader uniforms; spawn creatures only within a
  depth window around the camera; lazy-load by zone; dispose geometries,
  materials and textures on unmount.
- Use the quality presets and sustained-FPS hysteresis in
  src/config/quality.ts. Performance targets, not guaranteed acceptance
  criteria: 60 fps at 1080p on an RTX 3050 laptop at high tier and 30 fps or
  better on a mid-range phone at low tier. Report actual measured
  performance and the test environment. Report bundle size each phase and
  flag growth over 10%. TypeScript stays strict: no any, non-null assertions
  to silence errors or @ts-ignore; pure logic is covered by Vitest tests.
  Ask before adding dependencies, a UI kit or a backend.
- Accessibility: contrast at least 4.5:1 including on glass; visible keyboard
  focus and keyboard paths for navigation, creature selection, orbit and
  zoom; canvas decorative with a text alternative and skip link; touch
  targets at least 44 px; never colour-only information; polite throttled
  aria-live for zone changes. Support 390–1920 px without horizontal
  overflow; mobile panels stay edge-anchored and never cover the hero
  subject; hover is never required.
- All creature and zone facts live in src/data. Every creature record has
  depthMin, depthMax, sizeMeters, sources[] and verified; unknown is null;
  unverified facts are labelled or hidden. Never infer facts from memory or
  illustrations. Temperature from depth alone is approximate and never
  location-specific. Zone bands: 0–200, 200–1,000, 1,000–4,000, 4,000–6,000,
  6,000–10,935 m. DISPLAY_MAX_DEPTH_M = 10935. The DEEPEST_FISH_OBSERVED_M =
  8336 (NOAA) reference is used as the current deepest-fish cutoff: verify
  the source and evidence before enforcing or changing this domain boundary,
  and do not treat it as an unquestionable permanent scientific constant.
  No fish below the verified cutoff; deepest hadal scenes show invertebrates
  only. Change depth constants only with a cited source.
- Placeholders use procedural primitives only. No downloaded or generated
  model, texture, image or audio enters the repo without a source and license
  entry in assets/manifest.json first. Blender is not required. No mock data
  or lorem ipsum in shipped paths.
- Browser verification is proportional to the change: run focused checks for
  individual features, and the full 1440×900 and 390×844 regression at scroll
  positions 0%, 10%, 30%, 60% and 100% (reading the console) at integration
  milestones. If WebGL cannot run, state "not visually verified". Never
  claim visual verification without actually inspecting the rendered result,
  and never claim a check passed that was not run.