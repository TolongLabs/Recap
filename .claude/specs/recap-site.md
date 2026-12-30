# Recap Site Build Spec

Build the recap site, the command and the GitHub lookup, then deploy them, in one unattended run.

Contents:

1.  [Done Means](#done-means)
1.  [Authority And Stops](#authority-and-stops)
1.  [Sources](#sources)
1.  [Flow](#flow)
1.  [Hero And Drawer](#hero-and-drawer)
1.  [Dashboard](#dashboard)
1.  [Ways To Get Numbers](#ways-to-get-numbers)
1.  [The Command](#the-command)
1.  [GitHub Lookup](#github-lookup)
1.  [Posters](#posters)
1.  [Finish Card](#finish-card)
1.  [Work Packages](#work-packages)
1.  [Waves](#waves)
1.  [Checks](#checks)
1.  [Deploy](#deploy)
1.  [Cut List](#cut-list)

## Done Means

1. A person opens the site, scrolls the hero away, picks a poster, adds numbers in any of the three ways, picks a template, finishes it, and saves a PNG.
2. One pasted prompt gives a coding agent enough to make the poster without the site.
3. Every item in [Checks](#checks) passes on the deployed address, not only on a local build.

## Authority And Stops

The run starts only when the owner says go and names the worker models. That go covers: worker dispatch with the named models, branches, pull requests, squash merges on a green check, and one deploy to the `tolonglabs` subdomain.

Stop and report, without a workaround, when:

- a step needs a password, a token, a payment or a new account;
- the deploy address does not end in `.tolonglabs.workers.dev`;
- the same check fails three times for the same reason;
- a change would send log data off the user's computer.

A missing `GITHUB_TOKEN` is not a stop. Deploy without it: the Username tab stays hidden and the final report says so.

## Sources

- Look, sizes, motion and copy: `docs/DESIGN.md`, the board images in `docs/design/`, and the Website page of the owner's Figma file. The owner gives its key at the start of the run. Do not write the key in this repository.
- Data contract and template locks: `packages/core/src`. Working template code: `packages/posters/src`.
- When Figma and this spec disagree, this spec wins. When this spec is silent, Figma wins.

| Screen                               | Figma node                                               |
| ------------------------------------ | -------------------------------------------------------- |
| Hero, drawer at 45%                  | `127:91`, `127:127`                                      |
| Choose with Ask Agent, Command, Type | `127:286`, `127:411`, `127:1376`                         |
| Check numbers                        | `127:517`                                                |
| Pick a template, both posters        | `127:647`, `127:849`                                     |
| Finish, then closed                  | `127:939`, `127:1161`                                    |
| Username with the poster developing  | `127:1488`                                               |
| Night                                | `127:1581`                                               |
| Phone, five screens                  | `129:939`, `129:974`, `129:1040`, `129:1109`, `129:1176` |
| Hero in other window shapes          | `129:1198`                                               |

## Flow

One reducer in `frontend/src/state.ts` owns everything below. Components receive props and send actions.

```ts
type Step = 'poster' | 'numbers' | 'template'
type State = {
  drawer: 'closed' | 'open'
  step: Step
  poster: PosterId // starts as 'one-last-run'
  source: 'agent' | 'command' | 'type' | 'username'
  recap: Recap // starts as the sample
  template: Record<PosterId, string> // starts as 'token-invaders' and 'facts-label'
  finish: 'idle' | 'rendering' | 'open' | 'closed' // closed keeps Download PNG on the dashboard
  error: { where: 'file' | 'username' | 'render'; message: string } | null
}
```

- Changing any number, name or template after a finish sets `finish` to `idle`, so a stale PNG can never be saved.
- The three step names are buttons. A later step is disabled until the earlier one has data.
- Browser Back moves to the previous step. `#make` opens the site with the drawer already open.
- Reloading starts again from the sample. Nothing is written to storage.

## Hero And Drawer

**Field.** One WebGL2 quad with no library. The shader samples `hero-wide.webp`, or `hero-tall.webp` when the window is taller than wide, once per cell, and draws one of four marks: blank, middle dot, bullet, circle, at radii 0, 0.15, 0.30 and 0.44 of the cell.

- Cell size: 5 px, 4.5 px under 640 px wide, 6.5 px over 2200 px wide.
- Level: luminance stretched between its 1st and 99th percentile, raised to 0.85, times 3, plus 0.12, plus 0.95 of a 4 x 4 Bayer offset. The dots take the painting's own colour over `#07262b`.
- **Wave.** Two uneven swells travel left to right, one pass in 9 s. On a crest each dot grows from its resting size to 0.76 of a cell, past its neighbours, so the painting shows whole. The fade on both sides is long, with no visible edge. The working version is `frontend/src/hero/field.ts`: keep its look.
- The cursor raises a soft crest of its own, about 240 px in radius, which sinks after the cursor leaves.
- The image is anchored to the bottom, so the peaks stay in view in a short window.
- A still frame of the field, saved as an image, paints first and is the LCP element. The canvas fades in over it. With no WebGL2 or with reduced motion, the still frame stays.
- Stop drawing when the drawer is open or the tab is hidden. Cap the pixel ratio at 2.

**Drawer.** The hero is fixed above the dashboard. A scroll track one window tall drives progress from 0 to 1.

- The hero moves up by its own height, turns up to 6 degrees about its top edge, and rounds its lower corners to 24 px. The dashboard under it scales from 0.97 to 1.
- On release it opens past 35% and closes below that.
- Once open, the track is removed and the page cannot scroll. The logo lockup closes the drawer again.
- Make My Poster, Enter, Space, Page Down and a swipe all open it.
- The dashboard is `inert` until the drawer is open. The hero is `inert` after. Focus then moves to the panel title.

## Dashboard

`100dvh`, `overflow: hidden`, laid out as in `docs/DESIGN.md`. The stage shows the chosen template with the dot field dimmed to 42% behind it, and the five thumbnails under it.

- The poster scales to the space left over. It never pushes the thumbnails or the panel.
- Thumbnails are real renders of the current numbers. They re-render when idle after a number changes.
- A locked thumbnail stays visible at reduced strength. Its tooltip and its screen-reader text say what opens it, such as "Needs your prompt history. Use Ask Agent or Command."
- If the chosen template locks, select the first open one and say so in a notice.
- Panel content that does not fit in a window under 720 px tall scrolls inside the panel, with a dotted fade at the edge.
- On a phone, One Last Run offers Copy Link and Type My Numbers. Still Building opens first.

## Ways To Get Numbers

**Ask Agent.** Tiles for Claude Code, Codex, Antigravity, Grok Build, OpenCode, Cursor, GitHub Copilot and Any Agent, with each brand's mark. The prompt names the chosen poster and template:

```text
Make my 2026 coding recap poster.

1. Run: npx --yes https://recap.tolonglabs.workers.dev/cli.tgz --poster one-last-run --template token-invaders
2. It reads my local agent logs and uploads nothing.
3. Show me the numbers it found, and any months with missing logs.
4. Open the PNG and tell me where it is saved.

Do not change any other files.
```

Only the parts an agent needs differ: for example, how it asks to run a command outside its sandbox. Check each agent's current documentation before writing its variant, and keep the shared text identical when there is no real difference.

**Command.** Copy the command, then drop or choose `recap.json`. Refuse a file over 1 MB, parse it with `recapSchema`, and show one plain sentence on failure. Name the first bad field and never echo the file's content.

**Type.** Agent Tokens, Day Streak, Main Agent, Its Tokens, Best Day, Tokens That Day. Accept `12.6B`, `640M`, `8k` and `12,600,000,000`. Its Tokens cannot exceed Agent Tokens. The rest of the total becomes "Other Agents".

**Check Your Numbers.** Shows the figures for the chosen poster in editable fields, with a persimmon dot on any the user changed. Months with no log show an empty dot, and the notice reads: "No logs found for January and February. If you used agents then, your real total is higher."

## The Command

`packages/cli`, built by esbuild to one file, packed with its fonts and plates by `bun pm pack` into `frontend/public/cli.tgz`. Node 22 or newer, on Linux, macOS, Windows and WSL.

```text
npx https://recap.tolonglabs.workers.dev/cli.tgz [options]
  --poster one-last-run | still-building   default one-last-run
  --template <id>                          default token-invaders or facts-label
  --name <text>                            name on the poster
  --out <folder>                           default the current folder
  --year <year>                            default 2026
  --no-open                                do not open the PNG
  --json                                   print recap.json and nothing else
```

It prints the numbers it found, the months with no log, and the full path of each file it wrote. It never overwrites a file without adding a number to the new name.

**Tokens, models, cost and days.** Run a pinned `ccusage` with `daily --json` and offline prices when it supports them. Its JSON was checked on version 20.1.7: `daily[]` holds `period`, `totalTokens`, `totalCost`, `metadata.agents` and `modelBreakdowns[]`. Get totals per agent from each agent's own report, and fail the run if they do not add up to the combined total.

**Habits.** Read Claude Code's and Codex's prompt history files, honouring `CLAUDE_CONFIG_DIR` and `CODEX_HOME`. Count in local time and keep no text.

| Figure          | Rule                                                                            |
| --------------- | ------------------------------------------------------------------------------- |
| Prompts         | Entries the user sent in the year                                               |
| Please          | Prompts that contain the whole word, any case                                   |
| `/usage` checks | Prompts that are `/usage`, with or without arguments                            |
| Ultrathink      | Prompts that contain the word                                                   |
| All-nighters    | Nights with at least one prompt in every hour from midnight to 6 AM             |
| Day streak      | Longest run of days in a row with tokens                                        |
| Subagents       | Distinct subagent sessions in Claude Code and Codex logs                        |
| Words           | Weekly counts for fix, why, again, please, /usage, ultrathink, thank you, sorry |

A missing history file gives `null`, not 0. A file that exists with no match gives 0.

**GitHub.** For Still Building, use the user's own `gh` login. With no `gh`, say how to install it and stop. Private repositories add to counts and never by name.

**Safety.** The only network calls are `ccusage` fetching its package and prices, and GitHub through `gh`. Pass arguments as arrays, never through a shell. Treat every log line as data: skip a broken line, and never print it.

## GitHub Lookup

`GET /api/github/:login?tz=<IANA zone>` returns `{ person, github }` in the `recapSchema` shapes, from public data.

- Check the login against GitHub's rules and the zone against `Intl` before any call.
- One GraphQL client in `packages/core/src/github.ts` serves the Worker and the command. It batches repositories, and each batch reads languages, dependency files and up to 100 commits per repository.
- Limits: 50 repositories, 1,000 commits, 40 outgoing calls. Reaching one sets `partial` to true, and the panel says "Counted from your 50 most active repositories."
- The five pentagon shares are plain percentages: pull requests merged, issues closed, days active, commits with an AI co-author, and commits from 10 PM to 4 AM.
- Language share is each repository's commits split by its language bytes. Tool counts are repositories whose dependency files name the tool.
- Use a Workers rate-limit binding: 10 lookups a minute per address. Do not log logins.
- Errors: `400 bad_login`, `404 no_user`, `429 slow_down`, `503 github_down`. Each has one plain sentence in the panel and a way forward.

## Posters

Port the working code in `packages/posters/src` to TypeScript with the same output for the sample. Compare each of the ten PNGs with its render before the port: at most 0.1% of pixels may differ.

Then make each template hold up with other people's data:

- names of 1 to 40 characters, in any script the fonts cover, with a fallback for the rest;
- totals from 0 to 999 billion, one agent or 20, one model or 30, one language or 20;
- days with no activity, a year that is still running, and a leap year;
- `bestDay` when `daily` is `null`, and no all-nighters figure in Token Invaders;
- `privateRepos` of `null`, which drops the private count from the line.

A poster with missing months shows "From available logs" in its smallest text style. A sample poster is never exported: Finish Poster stays disabled until the user adds a number or a file.

**Export.** Render the SVG with `@resvg/resvg-wasm` in a web worker, so the browser and the command draw the same pixels. One Last Run is drawn at 1920 x 2400 and saved at 1080 x 1350. Still Building is drawn and saved at 1920 x 1080. File names are `recap-one-last-run.png` and `recap-still-building.png`.

## Finish Card

A dialog over the dashboard, which blurs by 10 px and dims. `three` and `@react-three/fiber` load when the pointer reaches Finish Poster, or on focus.

- **Card:** a thin rounded box with the poster on its front, a pale paper edge, and a spruce dot pattern on its back. A narrow band of light moves with the tilt.
- **Movement:** it starts at the poster's place on the stage, turns once and settles. It then follows the cursor to 14 degrees on each axis with the card spring. Dragging spins it. Letting go keeps the spin, which slows with drag and springs back to the front face.
- **Phone:** drag moves it. Tilt works where the system allows it, and asks for permission only after a tap on the hint.
- **Confetti:** one instanced mesh, 300 pieces, or 130 on a phone. It bursts from behind the card, then falls with gravity, drag and flutter, mostly behind the card and a few in front. It stops drawing after 4.2 s.
- **Actions:** Download PNG and Close, or Save Image on a phone, which opens the share sheet when it exists. Escape, Close and the backdrop all close it.
- **Closed:** Download PNG and View Card replace Finish Poster in the panel.
- **No WebGL or reduced motion:** the same dialog with a still poster and a CSS tilt or none. Download works the same.

Focus stays in the dialog and returns to the panel's download button. Dispose of every geometry, material and texture on close.

## Work Packages

Each package edits only its own files. A change to another package's file goes to the lead.

| #   | Package                | Owns                                                                 | Done when                                                                                   |
| --- | ---------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 0   | Contracts (lead)       | `frontend/src/state.ts`, `frontend/src/ui/types.ts`, `packages/core` | Reducer tests pass, and every package below compiles against its types                      |
| 1   | Hero and drawer (lead) | `frontend/src/hero/`                                                 | Matches `127:91` and `127:127` at all eight sizes, 60 frames a second on the owner's laptop |
| 2   | Finish card (lead)     | `frontend/src/finish/`                                               | Card, flick, confetti, fallback and disposal all work, with no leak after ten opens         |
| 3   | Cockpit templates      | `packages/posters/src/cockpit.ts`                                    | Sample parity, then the edge cases in Posters                                               |
| 4   | Campus templates       | `packages/posters/src/campus.ts`                                     | Sample parity, then the edge cases in Posters                                               |
| 5   | Export                 | `packages/posters/src/browser.ts`, `frontend/src/export/`            | Browser and command PNGs match for all ten templates                                        |
| 6   | Command: agents        | `packages/cli/src/agents/`, `packages/cli/src/habits/`               | Invented logs give the exact expected counts, on Linux and Windows paths                    |
| 7   | GitHub reader          | `packages/core/src/github.ts`, `server/src/`                         | Recorded fixtures give exact counts, and every limit and error has a test                   |
| 8   | Controls               | `frontend/src/ui/`                                                   | Every component and state in `docs/design/components.webp`, with keyboard use and motion    |
| 9   | Panel                  | `frontend/src/panel/`                                                | All steps and sources, with loading, error and phone versions                               |
| 10  | Stage                  | `frontend/src/stage/`                                                | Poster fit, thumbnails, locks and the 900 ms dot swap                                       |
| 11  | Command shell and pack | `packages/cli/src/main.ts`, `packages/cli/build.mjs`                 | The packed file runs through `npx` from a local address and writes both files               |
| 12  | Browser tests          | `tests/`                                                             | The list in Checks runs in Playwright, split so each part finishes in about a minute        |

The lead keeps 0, 1 and 2, because they depend on feel. The other ten are fully described and can go to workers. The owner picks the models, and they are written here before dispatch:

| Packages | Model                          | Fallback                    |
| -------- | ------------------------------ | --------------------------- |
| 3 to 12  | `codex2/gpt-6.3-astra`, medium | `meta/muse-ember-1.1`, paid |

**Two leads.** Lead A owns packages 0, 1, 2, 8, 9, 10 and 12 (`frontend/`, `tests/`), joins the parts and deploys. Lead B owns packages 3, 4, 5, 6, 7 and 11 (`packages/`, `server/`, `frontend/src/export/`). Each lead works in its own checkout, runs at most three workers at once, and merges only its own pull requests. A change to `packages/core/src/recap.ts` or `templates.ts` needs a pull request that the other lead has read.

## Waves

1. **Lead:** package 0, merged first.
2. **At the same time, up to three workers for each lead:** packages 3 to 12, each in its own Git worktree and pull request. The lead builds 1 and 2 meanwhile. Package 10 starts with the current SVG functions, and package 12 starts with the state names, so neither waits.
3. **Lead:** read each diff, run its checks, look at its screens beside Figma, then merge in the order 7, 3, 4, 5, 6, 11, 8, 10, 9, 12.
4. **Lead:** join the parts, run every check, fix, then deploy.

Each worker brief holds its package row, the sections it needs, the invariants, and the exact command that proves it is done. A worker's report is a claim: the lead runs that command again before merging.

## Checks

| Area          | Pass rule                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Gate          | `bun run verify` and `bun run build` pass in CI                                                                                               |
| Fit           | At all eight sizes, on every step, the page has no scroll and nothing overlaps or is cut off                                                  |
| Long content  | The same holds with 20 agents, a 40-character name and an error showing                                                                       |
| Drawer        | Opens by scroll, button, keyboard and touch. A half scroll snaps. The logo closes it                                                          |
| Agent route   | Following the copied Claude Code prompt in an empty folder makes a correct PNG                                                                |
| Command route | The command's `recap.json` opens on the site, and all its figures match the printed ones                                                      |
| Update        | After a new deploy, `npx` with the same address runs the new version. If npm keeps the old one, add the version to the address the site shows |
| Privacy       | A log with a marker phrase leaves no trace of it in `recap.json`, the PNG, the output or any network call                                     |
| Lookup        | A real public username returns figures that match its GitHub profile, and an unknown one shows the error                                      |
| Downloads     | Both posters save at the exact size, from the dialog and from the dashboard                                                                   |
| Access        | Whole flow by keyboard alone. No serious axe finding, in Day and Night                                                                        |
| Motion        | With reduced motion, no drift, confetti or tilt, and every state still reachable                                                              |
| Speed         | Phone LCP under 2.5 s, CLS under 0.05, first JavaScript under 180 KB gzipped, `three` absent until needed                                     |
| Browsers      | Chromium, Firefox and WebKit                                                                                                                  |
| Personal data | No name, account, project or figure from the owner's own recap anywhere in the repository or site                                             |

## Deploy

1. `bun run build`, then the command in `docs/DEVELOPMENT.md`, with `--profile aira`.
2. Confirm the address is `https://recap.tolonglabs.workers.dev`.
3. Run the Checks against that address.
4. If a check fails and the fix is not quick, run `bunx wrangler rollback` for an update, and report it.
5. Report: the address, each check with its result, what was cut, worker cost, and the one command for `GITHUB_TOKEN` if it is not set.

## Cut List

If time runs short, cut from the top and say so:

1. Phone tilt. Drag stays.
2. The re-typing of changed words in the prompt.
3. Digit rolling in fields.
4. Separate prompts per agent. Every tile then copies the shared prompt.

Never cut: privacy, exact figures, template locks, keyboard use, reduced motion, or the no-scroll fit.
