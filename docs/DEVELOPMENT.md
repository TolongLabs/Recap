# Development

| Command            | Does                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `bun run dev`      | Runs the site and the Worker together through Vite                                              |
| `bun run posters`  | Draws the templates to `packages/posters/dist`                                                  |
| `bun run previews` | Redraws the sample images the site shows. Needed when a template or the sample changes          |
| `bun run banner`   | Draws the image that link previews show: a painted sky, with dots, logo and title added in code |
| `bun run verify`   | Lint, format, house style, types, tests, floor guard                                            |
| `bun run build`    | Builds the site and the Worker into `frontend/dist`                                             |

## Deploy

The site runs on the Cloudflare account that owns the `tolonglabs` workers.dev subdomain. Wrangler's default login on the maintainer's laptop is a different account, so always name the profile:

```bash
bun run build
bunx wrangler deploy --config frontend/dist/recap/wrangler.json --profile aira
```

Stop if the address it prints does not end in `.tolonglabs.workers.dev`.

The GitHub username lookup needs a secret named `GITHUB_TOKEN`, a token with no scopes. Its owner sets it with `bunx wrangler secret put GITHUB_TOKEN --name recap --profile aira`. Without it, the site hides the Username tab and offers Ask Agent and Command.
