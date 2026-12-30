# Deepora

Scroll from the surface of the ocean to its deepest point, 10,935 metres down, and meet 104 animals at the
depth where they really live. Point the lamp, open an animal, turn it, touch its body to see what each part
does, and read facts that link to their source.

## Start

Use Node.js 22.12+, 24.x or 26+.

```sh
npm install
npm run dev
```

Then open the address it prints, normally http://localhost:5173.

## Commands

| Command                | What it does                                       |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Runs the site on this computer while you change it |
| `npm run build`        | Checks types and makes the finished site in `dist` |
| `npm test`             | Tests facts, sources, licences, bodies and layout  |
| `npm run lint`         | Checks the code                                    |
| `npm run format:check` | Checks the code style                              |

`scripts/check-animals.mjs` opens and closes every animal in a real browser. Its first lines say how to
run it.

## Read more

- [CREDITS.md](CREDITS.md): who made the free models, textures and recordings
- [PROGRESS.md](PROGRESS.md): what is done and what is weak
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code works
- [docs/CREATURE_DATA.md](docs/CREATURE_DATA.md): rules for facts, how to add an animal, all sources
- [design.md](design.md): how it should look
