# Architecture

```mermaid
flowchart LR
  subgraph computer [User's computer]
    logs[Agent logs] --> cli[packages/cli]
    gh[gh login] --> cli
    cli --> png[Poster PNG]
    cli --> file[recap.json]
  end
  subgraph browser [Browser tab]
    file --> site[frontend]
    typed[Typed numbers] --> site
    site --> posters[packages/posters]
    posters --> download[Poster PNG]
  end
  subgraph cloudflare [Cloudflare Worker]
    api[server] --> public[Public GitHub data]
  end
  site -- username --> api
```

| Part               | Job                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `packages/core`    | The `recap.json` schema, the sample person, and which figures open each template           |
| `packages/posters` | Ten functions from a recap to an SVG string. Text becomes paths, so no surface needs fonts |
| `packages/cli`     | Reads logs and `gh`, prints the numbers, writes `recap.json` and the PNG                   |
| `frontend`         | The hero, dashboard and finish card                                                        |
| `server`           | `/api/health` and the public GitHub lookup. Stores nothing                                 |

The command is packed as `cli.tgz` during the build and served by the site as a static file, so `npx https://recap.tolonglabs.workers.dev/cli.tgz` runs it with no npm account or publish step. `bunx` cannot run a package from a web address.

The site shows the command address with a version taken from the packed file, because `npx` keeps running an old copy of an address it has seen. Model totals can add up to about 1% less than the token total: `ccusage` counts some Antigravity tokens without naming their model.
