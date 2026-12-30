---
version: alpha
name: Noomo Agency
description: Minimal, editorial, and airy with a futuristic serif-free typographic voice and subtle monochrome contrast.
colors:
  primary: '#181520'
  secondary: '#5D6374'
  tertiary: '#221E2B'
  neutral: '#C2CCE2'
  surface: '#C9D2E7'
  on-surface: '#181520'
  background: '#C9D2E7'
  text: '#181520'
  error: '#A23A3A'
typography:
  headline-display:
    fontFamily: NeueMachina
    fontSize: 120px
    fontWeight: 400
    lineHeight: 144px
    letterSpacing: 0px
  headline-xl:
    fontFamily: NeueMachina
    fontSize: 73px
    fontWeight: 400
    lineHeight: 88px
    letterSpacing: 0px
  headline-lg:
    fontFamily: NeueMachina
    fontSize: 44px
    fontWeight: 400
    lineHeight: 53px
    letterSpacing: 0px
  headline-md:
    fontFamily: NeueMachina
    fontSize: 26px
    fontWeight: 400
    lineHeight: 53px
    letterSpacing: 0px
  body-lg:
    fontFamily: NeueRoman
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0.24px
  body-md:
    fontFamily: NeueRoman
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0.32px
  body-sm:
    fontFamily: NeueRoman
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0.24px
  label-lg:
    fontFamily: Source Sans Pro
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  label-md:
    fontFamily: Source Sans Pro
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: Source Sans Pro
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.06em
  caption:
    fontFamily: Source Sans Pro
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
  xl: 24px
  full: 9999px
spacing:
  xs: 6px
  sm: 18px
  md: 30px
  lg: 44px
  xl: 66px
components:
  button-primary:
    backgroundColor: 'transparent'
    textColor: '{colors.primary}'
    typography: '{typography.label-lg}'
    rounded: '{rounded.full}'
    padding: 4px 8px
    height: 29px
  button-primary-hover:
    backgroundColor: 'rgba(24,21,32,0.06)'
    textColor: '{colors.primary}'
    typography: '{typography.label-lg}'
    rounded: '{rounded.full}'
    padding: 4px 8px
    height: 29px
  button-secondary:
    backgroundColor: 'transparent'
    textColor: '{colors.primary}'
    typography: '{typography.label-lg}'
    rounded: '{rounded.full}'
    padding: 4px 8px
    height: 29px
  button-link:
    backgroundColor: 'transparent'
    textColor: '{colors.primary}'
    typography: '{typography.label-lg}'
    rounded: '{rounded.none}'
    padding: 0px
  card:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.md}'
    padding: 16px
  input:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.md}'
    padding: 12px
  chip:
    backgroundColor: 'rgba(24,21,32,0.08)'
    textColor: '{colors.primary}'
    typography: '{typography.label-sm}'
    rounded: '{rounded.full}'
    padding: 4px 10px
---

# Noomo Agency

## Overview

Noomo Agency feels like an editorial technology studio: minimal, high-contrast, and quietly futuristic. The palette is cool and restrained, while the oversized typography creates a strong, confident presence without feeling busy. Overall the interface should feel spacious, precise, and slightly experimental, suited to an audience of enterprise and innovation-focused clients.

## Colors

- **Primary (#181520):** A near-black ink used for headlines, body text, borders, and key UI affordances. It provides the strongest contrast against the pale blue background.
- **Secondary (#5D6374):** A muted lead-gray for secondary information, supporting copy, and less prominent interface elements.
- **Tertiary (#221E2B):** A deeper plum-black tone that can be used for subtle variation in dark accents and emphasis.
- **Neutral (#C2CCE2):** A soft periwinkle tint that works well for muted surfaces, cards, and tonal layering.
- **Surface (#C9D2E7):** The primary light-blue canvas color seen across the page background and large content bands.
- **On-surface (#181520):** Default readable text color on the light surface; it should match the primary ink.
- **Background (#C9D2E7):** The overall page background, airy and cool rather than white.
- **Text (#181520):** Semantic text token for body, headlines, and navigational labels.
- **Error (#A23A3A):** A reserved alert color; it should be used sparingly so it does not disrupt the calm palette.

## Typography

The system uses three distinct type voices: NeueMachina for display and section headings, NeueRoman for body copy, and Source Sans Pro for utility labels and button text. The headline family is monoline, geometric, and highly legible at large sizes, giving the brand its distinct futuristic editorial character. Body text is calmer and more traditional, helping long-form content stay readable and grounded.

Headlines should be set in `headline-display`, `headline-xl`, `headline-lg`, or `headline-md` depending on hierarchy. These styles are intentionally large with tight, clean spacing and no dramatic letter-spacing. Body styles use modest tracking and generous line height for comfort. Labels and controls should prefer `label-md` and `label-sm`, with restrained uppercase-style spacing when a compact, functional tone is needed.

## Layout

The composition is intentionally expansive, with large negative space and oversized type spanning wide horizontal bands. Use a fluid, wide container instead of a narrow centered column, and let hero text break across multiple lines to create the poster-like effect seen in the source.

Spacing follows a loose but disciplined rhythm: `xs` for micro gaps, `sm` for small separations, and `md` to `xl` for section breathing room. Cards and content blocks should use comfortable interior padding, typically 16px or more, but never feel dense or cramped. Alignment should remain clean and mostly left-anchored, with occasional right-side supporting copy to balance the composition.

## Elevation & Depth

The visual language is mostly flat, relying on contrast, scale, and layering rather than shadow. Depth appears through subtle overlaps, tonal shifts between the background and surfaces, and occasional soft translucent light effects.

Borders are minimal and light when needed, as in cards and controls, but they should not become decorative. If a component needs emphasis, prefer type size, spacing, or a tonal overlay rather than heavy drop shadows.

## Shapes

The shape language is soft and controlled. Interactive elements use rounded pills or modest radii, while cards use gentle 8px corners for a clean, contemporary feel. Overall the system feels smooth rather than sharp, but not overly bubbly.

Use `rounded.full` for pill buttons and chips, `rounded.md` for cards and inputs, and `rounded.none` only for purely typographic link treatments. Avoid exaggerated corner treatments that would conflict with the restrained editorial mood.

## Components

Buttons are understated and text-first. Primary and secondary buttons should remain transparent with a thin outline or subtle hover fill, using `button-primary` and `button-secondary`. They should be compact, with around 4px vertical padding and 8px horizontal padding, and should read more like refined controls than bold call-to-action blocks. Link-style actions should use `button-link` with no border and underlined text.

Cards should use the `card` token: light surface background, 1px neutral border, `rounded.md`, and modest padding. Keep card content sparse and well spaced; the card itself should feel like a quiet container rather than a prominent elevated panel.

Inputs should follow the same calm geometry as cards, with `rounded.md`, moderate padding, and a clear text color. Focus states should be visible through contrast or border emphasis, not shadow. Labels, helper text, and microcopy should use `label-sm` or `body-sm` so the hierarchy stays crisp.

Chips and tags may use the `chip` treatment with pill rounding and a soft translucent fill. They should be subtle, compact, and supportive rather than highly saturated. Avoid heavy iconography or dense nested controls unless absolutely necessary.

## Do's and Don'ts

- Do keep layouts wide, airy, and editorial with generous negative space.
- Do use NeueMachina for large headlines and NeueRoman for body text to preserve the brand split.
- Do keep UI controls compact and restrained, with transparent or lightly tinted fills.
- Do rely on contrast, scale, and spacing for hierarchy instead of shadows.
- Don't introduce bright saturated colors that break the muted blue-black palette.
- Don't over-round cards or make components look playful; the system should stay controlled.
- Don't crowd text blocks or compress the hero area; breathing room is part of the identity.
- Don't mix too many type families or weights, since the brand depends on a disciplined typographic voice.

---

# DEEPORA Design Adaptation

> Status: normative for all DEEPORA phases.
> The Noomo Agency specification above is preserved as a visual reference. Its YAML frontmatter values, font families, colours, radii, and component tokens are **not** DEEPORA production tokens. Production values come only from `src/styles/tokens.css`. Where the two conflict, DEEPORA wins.

## 1. Design philosophy

DEEPORA is a cinematic, scroll-driven descent from the sunlit ocean surface to the Challenger Deep at 10,935 m. The interface exists to frame that descent, not to compete with it.

From Noomo we adopt editorial discipline: generous negative space, confident typographic scale, asymmetric composition, minimal controls, restrained borders, and the confidence to leave a screen mostly empty. We do not adopt Noomo's light periwinkle palette, geometric display face, pill geometry, or soft card language. DEEPORA's subject is the ocean water column, so its palette, type, geometry, and motion come from the deep.

Core principles:

- **The canvas is the hero.** One 3D subject or scene moment owns each viewport. UI is sparse, edge-anchored, and subordinate.
- **Luminosity is earned by depth.** The surface feels sunlit and open. Darkness increases continuously with depth; it is never applied as a dark theme at the top of the page.
- **Scientific-editorial voice.** Plain, specific, measured language. Facts are sourced; uncertainty is labelled. No hype.
- **One bold gesture per screen.** Spend visual boldness on the water, light, or a creature. Keep everything else quiet.
- **Still chrome, living world.** The 3D world moves continuously with scroll and time. Interface chrome stays still until the user acts.
- **Bespoke, not templated.** Every layout and component must read as authored for an ocean descent. If it could belong to any SaaS landing page, redesign it.

## 2. Colour system

### Authoritative DEEPORA palette

All colour values live in `src/styles/tokens.css`. No hex values, rgb values, or ad hoc colour literals are permitted in components or scene code. The scene reads the tokens rather than duplicating them.

| Token                      | Value                    | Role                                                   |
| -------------------------- | ------------------------ | ------------------------------------------------------ |
| `--color-ocean-ink`        | `#02070B`                | Deepest ink; fallback background                       |
| `--color-depth-surface`    | `#68E8D8`                | 0 m surface water; luminous base                       |
| `--color-depth-200m`       | `#2AA29A`                | 200 m depth stop                                       |
| `--color-depth-1000m`      | `#185761`                | 1,000 m depth stop                                     |
| `--color-depth-4000m`      | `#0C3742`                | 4,000 m depth stop                                     |
| `--color-depth-6000m`      | `#082530`                | 6,000 m depth stop                                     |
| `--color-depth-10935m`     | `#02070B`                | 10,935 m cap                                           |
| `--color-accent`           | `#68E8D8`                | Single cyan/turquoise accent; focus ring, active state |
| `--color-text-primary`     | `#EFF8F5`                | Primary text on dark surfaces                          |
| `--color-text-muted`       | `#ADBFBE`                | Secondary text, metadata                               |
| `--color-hairline`         | `rgb(206 238 232 / 22%)` | Thin borders and dividers                              |
| `--color-glass-panel`      | `rgb(2 11 15 / 78%)`     | Glass fill for depth HUD and creature panel only       |
| `--color-emission-amber`   | `#F2BA70`                | Creature bioluminescence only                          |
| `--color-emission-magenta` | `#DB759B`                | Creature bioluminescence only                          |
| `--color-emission-green`   | `#A7D884`                | Creature bioluminescence only                          |

Zone tokens map to the same depth stops: epipelagic `#68E8D8`, mesopelagic `#185761`, bathypelagic `#0C3742`, abyssopelagic `#082530`, hadalpelagic `#02070B`.

### Colour rules

- **Continuous depth colour.** Water, fog, ambient light, and DOM backdrop shift continuously along the depth stops as the user descends. Zones are named bands, not hard colour switches.
- **One accent.** Turquoise/cyan is the only interface accent. It marks focus, active navigation, and key readouts. It does not decorate every heading or border.
- **Warmth belongs to life.** Amber, magenta, and green appear only on creature materials and creature-attached light. They never tint the water, fog, UI chrome, or panels, and any bloom is restrained and creature-scoped.
- **No raw white or pure black.** Use the text and ocean-ink tokens so text sits inside the palette.
- **The Noomo palette is reference only.** `#C9D2E7`, `#181520`, `#5D6374`, `#221E2B`, `#C2CCE2`, and `#A23A3A` are not DEEPORA colours and must not appear in application code.
- **Error states** use clear text first. Any error colour must be introduced as a token with contrast checks, not hard-coded.

## 3. Typography system

Existing DEEPORA typography is preserved until an explicit, approved decision changes it:

- **Display — Instrument Serif** (`--font-display`): large editorial headlines and zone titles. Set tight (`--line-height-tight`), sentence case, normal tracking. It is the editorial voice borrowed from Noomo's oversized-confidence layout, not their typeface.
- **Interface and body — IBM Plex Sans** (`--font-body`): navigation, body copy, labels, buttons, panel content. Body line height uses `--line-height-body` (1.55); small text uses `--text-small`.
- **Live data — IBM Plex Mono** (`--font-data`): depth, pressure, temperature, and other live numeric readouts only. Mono is never decorative, never used for headlines or eyebrows.

Type scale tokens: `--text-display` (`clamp(4rem, 10vw, 9rem)`), `--text-heading` (`clamp(2.25rem, 5vw, 4.5rem)`), `--text-body` (1rem), `--text-small` (0.875rem), `--text-readout` (`clamp(1rem, 1.8vw, 1.25rem)`), `--text-label` (0.6875rem).

Rules:

- Headlines break across lines deliberately for poster-like rhythm on wide screens; on narrow screens they wrap without clipping or overlapping the focal subject.
- **Labels use sentence case.** Do not use tracked all-caps eyebrow labels, letter-spaced kickers, or uppercase metadata strings.
- Do not append arrows or symbols to link or button text. Do not accent a single word inside a headline.
- No emoji icons, no decorative use of the mono face, no more than two weights of the body family in one view.
- Noomo's NeueMachina, NeueRoman, Source Sans Pro, and its fixed 120/73/44/26 px scale are reference values only; the fluid DEEPORA tokens govern production typography.

## 4. Layout and spacing

- **Canvas dominant.** A fixed, full-viewport canvas sits behind a document that supplies scroll height. The DOM layer holds only meaningful UI: skip link, heading, depth HUD, zone navigation, creature panel, announcements.
- **Asymmetric composition.** Place the primary subject off-centre (typically right of centre on wide screens) and reserve open water or negative space on the left for reading. Avoid centred hero stacks and centred feature sections.
- **One hero subject per screen.** Never compose a grid of competing creatures or cards. Secondary information is quiet and anchored to edges or corners.
- **Spacing tokens.** Use the 4 px-based scale in `tokens.css`: 4, 8, 12, 16, 24, 32, 48, 64, 96 px (`--space-1` through `--space-24`). Use the larger steps for section breathing room. Do not copy Noomo's 6/18/30/44/66 px scale into code.
- **Panels at the edges.** HUD and creature information anchor to viewport edges with safe-area padding; they never sit as a centred modal or a floating card grid. Keep the focal scene clear.
- **Hairlines and flat depth.** Separation comes from space, scale, and 1 px hairlines. No heavy drop shadows, no decorative elevation stacks, no ornamental frames.
- **Wide canvas, narrow text.** Body copy keeps a readable measure (roughly 45–70 characters) even when the composition spans the viewport.
- **No horizontal overflow** at any supported width from 320 px upward; target verification from 390 px to 1920 px.

## 5. Component styling

- **Glass panels** (depth HUD and creature panel only): `--color-glass-panel` fill, `--color-hairline` 1 px border, near-square `--radius-panel` (2 px), subtle backdrop blur, no heavy shadow. Never use glass on buttons, cards, toasts, nav bars, or decorative wrappers.
- **Controls and buttons:** text-first, minimal, transparent or hairline-outlined, `--radius-control` (2 px). No pill buttons, no gradient fills, no glossy effects. Minimum touch target 44 × 44 px even when the visible control is compact.
- **Links:** underlined only when the underline is the affordance; no appended arrows; one name per action everywhere.
- **Navigation:** chapter/zone navigation is quiet text or hairline geometry at the viewport edge. Active state is shown by accent plus a second non-colour cue (weight, marker, or `aria-current`).
- **Depth HUD:** the single numeric instrument cluster. Labels in sentence case; values in mono; approximate temperature explicitly labelled approximate. Readouts update through refs/store subscriptions, never React state every frame.
- **Creature panel:** restrained editorial layout: common name in display type, scientific name and measurements in body/mono, sourced facts, and explicit verified/unverified status. Missing values show as unknown, never as guesses. Unverified facts are labelled or omitted.
- **Fallback and errors:** plain text stating what happened and how to fix it. No illustration, emoji, or animated error ornament.
- **No component library or UI kit.** Build primitives directly; keep components small and single-purpose.

## 6. Interaction behaviour

- **Scroll is native.** Use a tall document with a fixed canvas; never hijack, smooth-scrub, or lock scroll. ScrollTrigger writes normalized progress only to the store.
- **Input response within 100 ms.** Focus, press, selection, and panel open states acknowledge immediately, even when the visual transition continues.
- **Hover is supplementary.** No information or action is hover-only. Keyboard and touch paths exist for every control, creature selection, orbit, zoom, and navigation.
- **Keyboard first-class.** Visible styled focus (`2px` accent outline, `4px` offset), logical tab order, skip link to the text alternative, and keyboard-operable chapter navigation and creature inspection.
- **State is never colour-only.** Selected creature, active zone, verified status, and alerts each carry text, shape, or weight cues.
- **Announcements.** Zone changes are written to a polite, throttled `aria-live` region. Per-frame depth numbers are not announced.
- **Persistence.** Only discovered creature IDs persist in localStorage; scroll progress is transient.
- **Audio** (when introduced) never starts without a user gesture and always has an explicit, accessible pause/mute control.

## 7. Responsive design

- Design for 390 × 844, 768 × 1024, 1440 × 900, and up to 1920 px wide; verify at least 390 px and 1440 px.
- The canvas always fills the viewport (`100svh` shell, fixed canvas). Account for safe-area insets on notched phones.
- Fluid typography uses the existing `clamp()` tokens; do not add per-breakpoint font sizes unless a token change is approved.
- On narrow screens, panels become edge-anchored sheets or lower-third blocks with the same hairline/2 px geometry. They must not cover the hero subject or rely on hover.
- Maintain 44 px minimum touch targets at all widths. Keep body text readable without zoom.
- Asymmetry collapses to a clear vertical hierarchy on mobile: scene first, then quiet information. Never stack identical rounded cards.

## 8. Accessibility and reduced-motion rules

- Text contrast is at least 4.5:1, including text over glass panels and over the water backdrop. Verify every new text/background pairing; do not assume the muted token passes on every zone colour.
- The canvas is decorative to assistive technology and is paired with a meaningful text alternative and a skip link. If WebGL fails, the fallback message is readable and explains how to recover.
- Visible focus is never removed. Touch targets are at least 44 px. Headings and landmarks are semantic.
- Motion never carries information alone; state changes also appear in text.
- `prefers-reduced-motion` is respected in CSS and in scene code:
  - no camera drift;
  - static marine snow and frozen environmental shaders;
  - no automatic creature locomotion or auto-orbit;
  - instant transitions instead of animated zone/panel transitions;
  - a clear, usable path to still move through depth (native scroll and chapter navigation).
- Anti-aliased, self-hosted fonts; no font-synthesis; no unintended text scaling.
- Always provide a keyboard-accessible alternative to pointer orbit, zoom, drag, or any future gestural control.

## 9. Animation and motion principles

The DEEPORA animation system is defined in full in the next section. Its non-negotiables: camera-led, continuous, slow, eased, frame-rate independent, zero per-frame allocations in `useFrame`, one easing vocabulary in `src/animations/easing.ts`, durations of 120–200 ms (micro), 300–500 ms (panels), and 800–1400 ms (zone transitions), and transform/opacity-only animation for DOM UI.

## 10. DEEPORA do's and don'ts

### Do

- Do preserve the ocean token palette, the three existing typefaces, and the 2 px panel/control geometry.
- Do let the canvas and water carry the emotional weight; keep the UI quiet and edge-anchored.
- Do start luminous and sunlit; earn darkness continuously with depth.
- Do use asymmetric editorial composition, generous negative space, thin hairlines, and a calm flat hierarchy.
- Do use sentence-case labels and reserve mono for live measurements.
- Do keep glass only for the depth HUD and creature panel.
- Do state facts plainly, attach sources, and label approximate or unverified information.
- Do animate transform and opacity for DOM, reuse one easing vocabulary, and clean up timelines on unmount.
- Do provide keyboard, touch, and reduced-motion paths for every interaction.

### Don't

- Don't copy Noomo's colours, fonts, pill shapes, soft cards, or layouts into DEEPORA.
- Don't use purple, pink, or blue-purple gradients; decorative gradient washes; gradient blobs; or glow effects on UI chrome.
- Don't use stock hero layouts, centred feature sections, card grids, one border radius everywhere, or the same soft grey shadow on everything.
- Don't use glassmorphism outside the depth HUD and creature panel.
- Don't use tracked all-caps eyebrow labels, "A · B · C" meta strings, "WORD, fragment" labels, arrows appended to actions, 01/02/03 markers unless they are a real sequence, one accented word in a headline, or decorative monospace.
- Don't use emoji icons, novelty cursors, animated gradients, shimmer loaders, or decorative scroll indicators.
- Don't fabricate species facts, depth ranges, sizes, or citations, and don't render fish below 8,336 m.
- Don't add unlicensed or undocumented assets, a UI kit, or a backend.
- Don't animate layout properties, pass per-frame values through React state, allocate in `useFrame`, or animate every section with fade-and-slide-ups.

## 11. Conflict resolution and unresolved items

| Area         | Noomo reference                           | DEEPORA decision                                        | Status                                        |
| ------------ | ----------------------------------------- | ------------------------------------------------------- | --------------------------------------------- |
| Palette      | Light periwinkle/ink palette              | Ocean depth tokens; luminous surface to abyss black     | Resolved: DEEPORA tokens only                 |
| Typography   | NeueMachina / NeueRoman / Source Sans Pro | Instrument Serif / IBM Plex Sans / IBM Plex Mono        | Resolved: existing DEEPORA fonts preserved    |
| Type scale   | Fixed 120/73/44/26 px headings            | Fluid `clamp()` display/heading tokens                  | Resolved: DEEPORA tokens                      |
| Geometry     | Pill buttons, 8 px cards, soft shapes     | 2 px panels and controls, near-square corners           | Resolved: DEEPORA geometry                    |
| Surfaces     | Light cards with modest rounding          | Dark scene; glass only on HUD and creature panel        | Resolved: DEEPORA constraints                 |
| Spacing      | 6/18/30/44/66 px rhythm                   | 4 px-based `--space-*` tokens                           | Resolved: DEEPORA tokens                      |
| Labels       | Uppercase-style tracked utility labels    | Sentence-case labels; no tracked all-caps eyebrows      | Resolved: AGENTS.md wins over SPEC.md wording |
| Motion       | Subtle translucent light effects          | Physically motivated underwater light only; no UI glows | Resolved: DEEPORA motion rules                |
| Depth/labels | None                                      | No fish below 8,336 m; sourced facts only               | Resolved: SPEC.md/AGENTS.md domain rules      |

Unresolved conflicts: none. Any future change to typography, colour tokens, radius tokens, or the glass-panel restriction requires explicit approval before implementation. Exact breakpoint values and panel width caps are not tokenised yet and should be decided within the UI phase that introduces panels, using this document as the constraint.

---

# DEEPORA Animation Design System

## 1. Philosophy

Animation at DEEPORA is the feeling of being in moving water, not an interface effect. It must be cinematic, organic, and intentional:

- **Camera-led and continuous.** Scroll moves the camera through depth. The world moves around the viewer; the interface does not perform entrance choreography.
- **Slow, eased, and heavy.** Movement has water inertia and no bounce, spring, overshoot, or elastic snap. Nothing is hurried for entertainment.
- **One vocabulary.** All eases live in `src/animations/easing.ts`. Do not invent inline cubic-bezier curves or per-component timing.
- **State-driven, not decorative.** Every animation corresponds to a change in depth, position, selection, or user input. If removing it loses no meaning or atmosphere, remove it.
- **Layered but never busy.** Environmental motion is continuous and low amplitude; creatures add local life; camera movement carries the narrative; UI motion is rare and restrained.

## 2. Environmental underwater animation

- **Marine snow:** slow downward drift with subtle lateral sway, driven by a seeded distribution and time uniform. Specks cycle seamlessly around the camera so density feels constant. They never pulse, blink, or bounce. Particle count changes with quality tier (5,000 / 2,500 / 1,000); motion character stays the same.
- **Surface canopy:** slow procedural ripple and light variation on the overhead water surface, frozen as depth removes the surface from view.
- **Light shafts:** gentle, low-frequency sway and fade. They belong to the upper sunlight zone and thin out with depth; they are not a permanent full-screen overlay.
- **Ambient behaviour:** implemented in shaders and uniform updates. Do not animate particles on the CPU per frame, allocate matrices in `useFrame`, or run GSAP loops for water and snow.
- **Depth response:** with increasing depth, light falls away, ambient motion becomes quieter and darker, and particle visibility reduces naturally. The abyss feels still and cold, not empty of atmosphere.

## 3. Camera movement and scroll-driven descent

- The document is a tall native scroll container with a fixed full-screen canvas. ScrollTrigger writes only normalized progress (0–1) to the exploration store; it does not animate the camera.
- The camera rig is the only code that moves the camera. It samples progress with `getState()` inside `useFrame`. Per-frame progress never enters React state.
- Depth mapping is a pure, tested, nonlinear function (`scrollToDepth`, `depthToZone`) with calibrated per-zone scroll weights, not a single global power curve applied blindly.
- Camera motion is smoothed with frame-rate-independent damping (`MathUtils.damp`), not fixed-factor lerp. No overshoot, no scroll-jacking, no mouse-follow parallax.
- Ambient camera drift is minimal and plays only when motion is allowed. It can never fight the scroll-driven path.
- Forward motion is continuous with scroll; zone changes are not abrupt cuts. Any authored set-piece or transition must remain camera-led and subservient to the descent.

## 4. Ocean-zone transitions

- Zone transitions last 800–1400 ms when time-based (e.g., navigation jumps); scroll-linked transitions follow the user's scroll continuously.
- Fog density, water colour, ambient light, and surface light interpolate smoothly between depth states. Avoid full-screen fades, white flashes, wipes, particles exploding, or text flying in.
- Darkness is never abrupt: the surface is luminous, and each zone earns its lower light level.
- Zone changes are announced through a throttled, polite `aria-live` region.
- Under reduced motion, zone changes are instant; depth remains navigable.

## 5. Marine creature animation

When real creature representations arrive (Phase 2 onward; procedural placeholders first, licensed GLB assets with Draco/meshopt and KTX2 later):

- **Alive, not performing.** Idle drift, gentle fin or body undulation, occasional small orientation changes. Cycles are slow, unequal, and low-amplitude so creatures do not read as looping toys.
- **No generic loops.** No constant 360° spins, no synchronized schooling bob, no bouncing, no hover-style floating, no repetitive spawn/despawn pop.
- **Respect the domain.** Creatures render only within their sourced depth range, only within a depth window around the camera, and never below 8,336 m for fish. Hadal scenes show invertebrates only. Spawn/visibility changes should be hidden by fog/distance, never visible teleports.
- **Bioluminescence is biological.** Warm emission colours stay on creature materials only and are restrained. Bloom, when introduced, does not wash the water, fog, or UI.
- **Interaction motion is user-initiated.** Selection, isolation, orbit, and zoom respond within 100 ms, with keyboard/touch alternatives. Creature idle motion quiets while the user inspects it.
- **Reduced motion:** ambient creature locomotion and auto-orbit stop; the creature holds a composed static pose; user-driven inspection still works without smooth animated camera moves.

## 6. UI transitions and micro-interactions

- **Chrome stays still.** No fade-and-slide-up on sections, no staggered text reveals, no scroll-triggered UI entrances, no animated underlines on everything.
- **Micro-interactions:** 120–200 ms for focus, press, toggle, hover feedback on interactive controls only.
- **Panels:** 300–500 ms for opening/closing the creature panel or HUD surfaces, using transform and opacity only. Do not animate height, width, top, left, margin, or padding.
- **Feedback:** acknowledgement within 100 ms. Depth readouts update via DOM refs/store subscription, not CSS-animated counters and not React state per frame.
- **Reduced motion:** instant transitions; no slide or scale; content remains immediately readable.
- **GSAP restraint:** use GSAP only where it is architecturally assigned (ScrollTrigger progress in Phase 1c, scoped UI transitions if needed). Do not build ambient scene loops, creature idle motion, particle drift, or decorative reveals with GSAP. Clean up every context and ScrollTrigger on unmount.

## 7. Timing and easing principles

- **Duration tokens:** micro 120–200 ms; panels 300–500 ms; zone transitions 800–1400 ms.
- **Scroll-linked motion:** driven directly by continuous progress and frame-rate-independent damping, not discrete timed tweens.
- **Easing roles** (to be defined once in `src/animations/easing.ts` and reused): a settle curve for camera and panels, a quiet exit curve, and linear mapping for direct scroll-linked progress. Do not add new easing constants inside components.
- **No bounce or elastic curves** anywhere, including HUD, navigation, and creature interactions.
- **Reduced-motion override:** durations collapse to instant; ambient loops stop.

## 8. Performance requirements

- Zero allocations inside `useFrame`; reuse vectors, matrices, colours, and scratch values.
- Instancing for particles and schools. One draw call for all marine snow.
- Spawn and animate creatures only within a depth window around the camera; lazy-load by zone and dispose geometries, materials, and textures on unmount.
- Prefer shader/uniform-driven environmental motion over per-frame JavaScript loops.
- Animate only transform and opacity in the DOM; never layout-triggering properties.
- Adaptive quality presets from `src/config/quality.ts` (DPR caps 1.5/1.25/1.0; particles 5,000/2,500/1,000; shadows only high) with sustained FPS sampling and hysteresis. Tier changes must not flicker or visibly recompile shaders where avoidable.
- Performance targets: 60 fps at 1080p on an RTX 3050 laptop at high tier; 30 fps or better on a mid-range phone at low tier. Report bundle size each phase and flag growth over 10%.
- A feature is not done until reduced-motion, keyboard, touch, and low-tier performance paths have been considered.

## 9. Reduced-motion behaviour

When `prefers-reduced-motion: reduce` is active:

- No camera drift and no automatic camera movement beyond direct scroll/navigation response.
- Marine snow, surface ripples, light shafts, and other ambient shader time uniforms are frozen (static particles, static water).
- Creature idle animation and auto-orbit stop; creatures hold a static pose.
- UI transitions and zone transitions are instant.
- Native scroll, chapter navigation, creature selection, and depth readouts still work; all information remains accessible without motion. The user can still move through depth by scrolling or activating a chapter.
- CSS transitions/animations are already reduced to 1 ms in `global.css`; scene and timeline code must honour the same preference independently.
- Toggling the preference at runtime takes effect without a reload.
