# Deepora

Deepora is a source-grounded, scroll-driven exploration from the sunlit surface
to a project depth cap of 10,935 metres. The 1a scaffold is an intentionally
blank, luminous full-screen canvas.

## Development

Use Node.js 22.12+, 24.x, or 26+ with npm.

```sh
npm install
npm run dev
```

Project commands:

- `npm run typecheck` checks the TypeScript project references with `tsc -b`.
- `npm run build` typechecks and creates a production build.
- `npm run lint` checks source and config files with ESLint.
- `npm run format:check` checks formatting without rewriting files.
- `npm run test` runs Vitest; pure depth tests arrive in Phase 1c.

Read [the architecture](docs/ARCHITECTURE.md), [creature data rules](docs/CREATURE_DATA.md),
and [the development roadmap](docs/DEVELOPMENT_PLAN.md) before changing the
project structure or adding scientific content.
