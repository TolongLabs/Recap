# Invariants

- **Logs stay on the user's computer.** The command makes no upload. `recap.json` holds totals, dates and names only, and its schema refuses unknown fields.
- **No invented figures.** A figure that cannot be counted is `null` and its template locks. Missing months are named.
- **No real person's data in this repository.** Fixtures, screenshots and mock-ups use the sample person.
- **`GITHUB_TOKEN` stays in the Worker.** It never appears in a response, an error, a log or the bundle.
- **No em dash and no emoji** in code, docs or text the site shows. `scripts/house-style.ts` checks it.
- **Do not** force-push, rewrite published history, or commit a secret.
- **Original characters only.** Never add sprites based on someone else's art.
