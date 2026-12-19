# AGENTS.md: Deepora

Deepora is a scroll-driven 3D descent from the ocean surface to the Challenger Deep, with real marine animals and sourced science. It must feel like a bespoke, cinematic creative site, not a template. SPEC.md is the product spec. This file is the working agreement. Where they conflict on labels or typography, this file wins.

## 1. Working protocol

1. Read SPEC.md, this file and docs/ARCHITECTURE.md before every task.
2. Run `git status` first. Report anything already modified that you did not touch.
3. Plan first: list the files you will create or change and why. Wait for approval. Approval covers only the phase or feature named, never the next one.
4. Implement the smallest complete change. No unrelated edits, no drive-by reformatting, no building ahead.
5. Verify (section 2), then report (section 12).
6. Write for an experienced developer. Keep explanations short and technical: what changed, why, trade-offs.

## 2. Tools and commands

Keep these scripts in package.json and use them, not ad-hoc variants:
`dev`, `build`, `lint`, `format:check`, `test`, `typecheck` (`tsc -b`).
Do not use `npx tsc --noEmit` at the repo root. The root tsconfig only holds project references, so it checks nothing.

- Search with `rg`. Read a file fully before editing it. Prefer targeted patches over whole-file rewrites.
- Dev server: start it in the background for checks and stop it afterwards. Never leave it running.
- Browser check, when a browser or Playwright tool is available: open the dev server, take screenshots at 1440x900 and 390x844 at scroll positions 0%, 10%, 30%, 60% and 100%, and read the console. Fix every error and warning. If WebGL cannot run in your environment, state "not visually verified". Never imply you looked.
- Docs: for Three, R3F, Drei, GSAP, Tailwind v4 and Vite 8, check the official docs for the pinned version before using an API. Do not rely on memory.
- Dependencies: ask before adding any package. Run `npm view <pkg> version peerDependencies` first, install with `--save-exact`, and note the reason in docs/ARCHITECTURE.md. Keep React, R3F, Drei and Three on mutually compatible versions.
- Git: do not commit unless asked. End each task with a suggested commit message. Never run `git reset --hard`, `git clean`, `git checkout -- .`, force push, or revert changes you did not make.
- Plugins: a Figma or Sketch reference attached to a task is the layout source of truth. Do not use Lovable, Replit or any app-generator plugin. Generated images or models never enter the repo without a license entry in assets/manifest.json.
- Spreadsheets and PDFs are for ingesting research. Extract facts with their source URL, never from memory.

## 3. Environment (Windows)

- Shell is Windows PowerShell 5.1. `&&` does not work there. Use separate commands or `;`. Use `Move-Item` and `Remove-Item`, not `mv` and `rm`.
- The project path contains spaces and `!`. Quote every path.

## 4. Architecture rules

- Responsibilities stay separate: components (DOM UI), experience (3D), data (static facts), stores (state), lib (pure functions), animations (scroll timeline), config, types, styles.
- ScrollTrigger only writes normalized progress to the store. The camera rig is the only code that moves the scene, and it reads progress with `getState()` inside `useFrame`.
- Per-frame values never pass through React state. The HUD updates through a store subscription and DOM refs.
- Discoveries are persisted in the store (localStorage). Progress is transient. Creature and zone facts live only in `src/data/`, never in rendering components.
- TypeScript strict. No `any`, no non-null assertions to silence errors, no `@ts-ignore`. Named constants for every number that has meaning. Components stay small and single-purpose.
- Pure logic (depth, zone, pressure, temperature, light, colour) has Vitest tests. Tests cover boundaries, monotonicity and clamping.
- Update docs/ARCHITECTURE.md in the same change as any structural change.

## 5. Domain data (never fabricate)

- Zone boundaries in metres: 0-200, 200-1,000, 1,000-4,000, 4,000-6,000, 6,000-10,935. They are approximate ecological bands. Each species has its own range.
- Constants: `DISPLAY_MAX_DEPTH_M = 10935`. `DEEPEST_FISH_OBSERVED_M = 8336` (NOAA). Render no fish below that depth. Change either only with a cited source.
- Every creature record: `depthMin`, `depthMax`, `sizeMeters` (metres), `sources[]` (NOAA, MBARI, Smithsonian, FishBase, WoRMS or a paper) and an explicit `verified` flag. Unknown means `null`. Unverified facts are shown as unverified or hidden. Never guess.
- Temperature from depth alone is a representative profile. Label it approximate and never present it as location-specific.

## 6. Design: no template output

This is the failure we are avoiding. Make deliberate choices specific to the deep ocean. Spend the boldness in one place per screen and keep everything else quiet.

- All colour, type, spacing and radius come from `src/styles/tokens.css`. No hex values in components.
- The surface must feel luminous and sunlit. Darkness is earned by depth. Do not start in murk.
- Banned: purple, pink or blue-purple gradients; gradient washes as decoration; gradient blobs; identical rounded cards in a grid; one border radius everywhere; the same soft grey shadow on everything; stock hero layouts; centred feature sections; emoji icons.
- Banned type and label habits: tracked all-caps eyebrow labels; "A · B · C" meta strings; "WORD, fragment" labels; arrows appended to link or button text; 01/02/03 markers unless the content is a real sequence; one word accented in a headline; a monospace face for decoration. Mono is for live numeric readouts only. Labels use sentence case.
- Glass panels only for the depth HUD and the creature panel. Thin hairline, subtle blur, near-square corners, no heavy shadow.
- Layout: asymmetric, generous negative space, one hero subject per screen, the canvas dominant.
- Copy: plain, specific, scientific-editorial. No hype ("unleash", "dive into the unknown", "a journey awaits"). Errors say what happened and how to fix it. An action keeps one name everywhere.
- Before building any new screen, write a short design plan: palette as named hex values, type roles, layout concept with an ASCII wireframe, principles. Check it against this list and revise any generic choice. Build it, screenshot it, critique it, and remove one decoration.

## 7. Motion

- Motion is camera-led and continuous with scroll. The world moves (water, particles, creatures). UI chrome stays still until the user acts. No fade-and-slide-up on every section, no hover transitions on everything.
- One easing vocabulary in `src/animations/easing.ts`. Durations: micro 120-200 ms, panels 300-500 ms, zone transitions 800-1400 ms. Animate transform and opacity only, never layout properties.
- Smooth the camera with frame-rate-independent damping (`MathUtils.damp`), not fixed-factor lerp.
- Clean up GSAP contexts and ScrollTriggers on unmount. No leaks across hot reloads.
- `prefers-reduced-motion`: no camera drift, static particles, instant transitions, and a clear way to still move through depth.

## 8. 3D and performance

- Zero allocations inside `useFrame`. Reuse vectors, matrices and colours.
- Use instancing for particles and schools. Dispose geometries, materials and textures on unmount.
- Spawn and render creatures only within a depth window around the camera. Lazy-load by zone.
- Adaptive quality tiers from `src/config/quality.ts`, with hysteresis so the tier does not flicker.
- Targets: 60 fps at 1080p on an RTX 3050 laptop at the high tier, 30 fps or better on a mid-range phone at the low tier. Report the bundle size each phase and flag growth over 10%.
- Models, when they arrive: GLB with Draco or meshopt, KTX2 textures, license recorded first.

## 9. Accessibility

- Visible, styled keyboard focus. Chapter navigation works by keyboard.
- Zone changes are announced in a polite, throttled `aria-live` region. The canvas is decorative with a text alternative and a skip link.
- Text contrast is at least 4.5:1, including on glass. Touch targets are at least 44 px. Never encode information in colour alone.

## 10. Feature quality bar

A feature is done only when:
- it works end to end with real data, no lorem ipsum, no mock data in shipped paths;
- it responds to input within 100 ms and its motion has intent;
- it is responsive from 390 px to 1920 px, with a keyboard path and a reduced-motion path;
- types, lint, format, tests and build pass, and the console is clean;
- docs are updated and known limitations are listed.

Do not present stubs as finished. Planned features are in docs/DEVELOPMENT_PLAN.md. Build them only when their phase is approved.

## 11. Never

- Never build ahead of the approved phase.
- Never fabricate species facts, depth ranges, sizes or citations.
- Never add unlicensed or undocumented assets.
- Never add a backend, a UI kit or a component library without approval.
- Never claim a check passed that you did not run.

## 12. End-of-task report

1. Files changed, one line each.
2. Commands run with exact pass or fail results. Paste failures verbatim.
3. Visual check: screenshots reviewed, or "not visually verified".
4. Limitations and risks.
5. Suggested commit message.
6. Proposed next step, not started.

No praise, no filler.