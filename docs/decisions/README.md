# Decisions

| Decision                                         | Because                                                                                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Logs are read by a command, not the site         | A browser cannot read agent logs, and uploading them would expose private prompts                         |
| The command is served as `cli.tgz` from the site | `npx` runs a tarball from a web address, so there is no npm package to publish or keep in step            |
| Token counts come from a pinned `ccusage`        | It already reads more than 20 agents and removes repeated log lines                                       |
| Posters are plain functions that return SVG      | The site, the command and the tests draw the same poster from the same code                               |
| No physics engine                                | One card and a few hundred falling pieces need springs, spin and drag, which is a few lines of maths      |
| The drawer stays open once opened                | Scrolling up inside a full-window dashboard must not bring the hero back by accident. The logo reopens it |
| Cloudflare's Vite plugin stays on version 1      | Version 2 needs the `cf` command. The login for the `tolonglabs` account is a Wrangler profile            |
