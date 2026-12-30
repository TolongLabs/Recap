# Recap

Turn a year of coding agents and GitHub work into one poster.

There are two posters, each with five templates:

| Poster         | Shows              | Size        |
| -------------- | ------------------ | ----------- |
| One Last Run   | Your coding agents | 1080 x 1350 |
| Still Building | Your GitHub year   | 1920 x 1080 |

![Every screen of the site](docs/design/computer.webp)

## Your data

Agent logs are read on your own computer by one command. It writes totals to `recap.json` and uploads nothing. The site opens that file inside your browser tab. The format is in [`packages/core/src/recap.ts`](packages/core/src/recap.ts), and it refuses any field it does not know.

## Run it

You need Bun 1.4.2.

```bash
bun install
bun run dev       # the site
bun run posters   # draws all ten templates from sample data into packages/posters/dist
bun run verify    # lint, types, tests and guards
```

Start with the [docs map](docs/README.md). The site is specified in [`.claude/specs/recap-site.md`](.claude/specs/recap-site.md).

## Licence

Source-available, free for personal use: [LICENSE](LICENSE). Fonts, icons and ideas from others keep their own terms: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
