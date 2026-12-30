---
paths:
  - 'frontend/**'
---

# Frontend

- Read `docs/DESIGN.md` first. Use the tokens in `globals.css`. Never write a raw colour, radius or duration.
- The page never scrolls once the drawer is open. Only the panel body may, and only in a window under 720 px tall.
- Every control has default, hover, press, focus, busy and disabled states, and each change is animated.
- Every animation has a reduced-motion end state, and stops when its element is hidden or the tab is in the background.
- Load `three` only when the finish card opens.
