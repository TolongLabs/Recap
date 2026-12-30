---
paths:
  - 'packages/**'
  - 'server/**'
---

# Data

- `packages/core/src/recap.ts` is the only contract. Change it first, with its tests, then the readers and posters.
- A figure that cannot be counted is `null`. Never estimate it, and never write 0 for "unknown".
- Test fixtures are invented. Never copy a real log, name or repository into this repository.
