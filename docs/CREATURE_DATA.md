# Creature data rules

Creature catalogue records belong in src/data/creatures.ts. Rendering code
must consume those records rather than embedding biological facts in JSX or
scene components.

Every creature record includes:

- depthMin and depthMax in metres
- sizeMeters in metres
- sources, with the source title, publisher or organization, and a direct URL
- verified, an explicit boolean

Use null when a measurement is unknown. Do not infer values from an illustration
or from another species. Unverified content must be identified as unverified or
omitted from visitor-facing claims. A record is not verified merely because it
has a source link; the linked material must support the facts shown.

Prioritize NOAA, MBARI, Smithsonian, FishBase, WoRMS, and primary research
papers. Record source links alongside the record so that panels can expose
evidence to visitors.

The zone table is maintained separately in src/data/zones.ts. Fixed project
bands are approximate: epipelagic 0–200 m, mesopelagic 200–1,000 m,
bathypelagic 1,000–4,000 m, abyssopelagic 4,000–6,000 m, and hadalpelagic
6,000–10,935 m. Each species retains its own cited depth range.

Known project placement rules from SPEC.md:

- Giant squid and barreleye fish are placed mainly in the twilight zone.
- Vampire squid are placed around the twilight/midnight boundary.
- No fish are rendered below 8,336 m, the project’s cited deepest observed
  fish depth; this is a conservative scene rule, not a claim that fish cannot
  occur deeper.
- The deepest hadal environments show invertebrates only.
