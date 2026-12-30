# Contributing

1. Branch from `main` as `<type>/<short-topic>`, such as `feat/finish-card`.
2. Use Conventional Commits. Commitlint checks them.
3. Run `bun run format`, `bun run verify` and `bun run build`.
4. Open a pull request with the template. Show UI changes as before and after images, with sample data only.
5. Squash-merge once CI is green.

Use Bun 1.4.2 exactly, and commit `bun.lock` with every dependency change.
