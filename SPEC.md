## Corrections and additions (these override anything above)
- Pin versions: use the latest mutually compatible versions of React, R3F,
  Drei, GSAP and Tailwind; verify peer dependencies before installing.
- Scroll: use a tall scroll container with a fixed full-screen canvas.
  GSAP ScrollTrigger writes progress (0 to 1). Never put per-frame scroll
  values in React state; read them with useStore.getState() or a ref inside useFrame.
- Depth: scroll maps to depth with a nonlinear pure function
  (scrollToDepth, depthToZone) covered by Vitest tests.
- Placeholders: use procedural primitive meshes only, no downloaded models.
  Keep an assets/manifest recording every asset's source and license.
- Data: each creature has depthMin, depthMax, sizeMeters, sources[], and
  verified:boolean. Leave unverified values empty or marked, never guess.
- Zones: giant squid and barreleye fish belong mainly in the twilight zone,
  vampire squid around the twilight/midnight boundary. The deepest fish are
  about 8,000+ m, so the deepest hadal scenes show only invertebrates.
- Phase 1 is split into 1a scaffold, 1b scene and particles,
  1c scroll, depth indicator and navigation.
- Include reduced-motion support, ESLint, Prettier, a dev FPS counter,
  and an ARCHITECTURE.md from Phase 1.
  ## Design direction (non-negotiable)
This must look like a bespoke, award-level creative site, not a template.
- Never use: purple or pink-blue gradients, generic gradient blobs, default
  Tailwind card grids, emoji icons, stock hero layouts, centered
  "feature section" patterns, or evenly rounded cards everywhere.
- Palette: near-black navy base with one cyan/turquoise accent. Depth changes
  the colour continuously (surface teal to abyss black). Warm
  bioluminescent colours (amber, magenta, green) appear only on creatures.
- Type: large editorial display type (a refined serif or a tight grotesque)
  paired with a monospaced face for depth and pressure readouts. Self-host
  fonts (e.g. via Fontsource). No default system look.
- Layout: lots of empty space, asymmetric composition, thin hairlines,
  one hero 3D subject per screen, tiny uppercase labels for metadata.
- Glass panels: use sparingly, only for creature info and the depth
  HUD. Subtle blur, thin border, no heavy drop shadows.
- Motion: slow, eased, camera-led. Nothing bounces. Every effect
  reinforces the story of descending into darkness.
- Reference mood: Noomo's cinematic, scroll-driven storytelling, with
  our own visual identity. Do not copy their assets or layouts.