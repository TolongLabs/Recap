# Design

The posters' December light, spruce and persimmon, drawn with three marks from ascii.rest: a middle dot, a bullet and a circle. Dots carry progress, amounts, borders, loading and the hero. Nothing else decorates.

The source is the Website page of the owner's private Figma file. Ask the owner for access. Copies of its boards: [computer](design/computer.webp), [phone](design/phone.webp), [components](design/components.webp), [foundations](design/foundations.webp), [motion](design/motion.webp).

## Colour

Tokens live in `frontend/src/globals.css` with the Figma names. Day and Night follow the system setting. There is no theme switch.

- One filled button per view.
- Persimmon (`accent/mark`) marks what is chosen or changed. It is never body text. Use `text/accent` for words.
- Dots never sit behind small text without a shade.
- Text contrast is 4.5:1 or better, and 3:1 for large text and control edges.

## Type

| Style   | Font                | Size and line | Tracking |
| ------- | ------------------- | ------------- | -------- |
| Hero    | Public Sans Medium  | 104 / 100%    | -5.5%    |
| Title   | Public Sans Medium  | 38 / 108%     | -4.2%    |
| Heading | Public Sans Medium  | 22 / 125%     | -3%      |
| Body    | Public Sans Regular | 16 / 150%     | 0        |
| Label   | Public Sans Medium  | 15 / 135%     | -0.5%    |
| Small   | Public Sans Regular | 14 / 145%     | 0        |
| Code    | Geist Mono Regular  | 14 / 160%     | 0        |
| Number  | Jersey 10 Regular   | 44 / 90%      | 0        |

The hero scales as `clamp(2.75rem, 7.2vw, 6.5rem)`. Titles, buttons and labels use Title Case. Sentences use sentence case.

## Size

Space: 4, 8, 12, 16, 24, 32, 48, 72. Radius: 10 control, 14 card, 24 stage. Controls are 48 px tall. The panel is 432 px wide.

## Layout

The hero covers the whole window at any size or ratio, with `svh` units. The dashboard sits under it and fills the window exactly.

| Window                             | Dashboard                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| 1024 px and wider                  | Panel on the left, stage on the right with a 12 px gap. No page scroll          |
| Under 1024 px, or taller than wide | Stage on top at 39% of the height, panel below, main button fixed at the bottom |
| Under 720 px tall                  | The panel body may scroll. The header and main button stay in place             |

The logo lockup is the only thing in the top left, in the same place on the hero and the dashboard: mark, Re:26, ×, the round TolongLabs picture, TolongLabs. The top right stays empty.

Check these sizes: 320 x 568, 390 x 844, 768 x 1024, 1024 x 1366, 1280 x 600, 1440 x 900, 1920 x 1080, 2560 x 1080.

## Motion

Motion answers a touch or shows a change. Nothing loops at rest except the hero.

| Part          | When                  | What moves                                                                                                                                                            | Timing                                       |
| ------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Hero field    | Always                | A swell rolls through the dots. On its crest they grow until they join and the painting shows, then fade back into dots. It ignores the cursor and pauses when hidden | 9 s a pass                                   |
| Drawer        | Scroll or main button | Hero lifts off the dashboard on a 6 degree hinge, shadow below. Scrolling up, swiping down or Page Up brings it back                                                  | Follows scroll, snaps at 35% down and 12% up |
| Hero arrow    | Scroll                | An arrow in a circle points the way the page is moving. It dips three times after load                                                                                | 420 ms                                       |
| Panel step    | Step change           | Old content leaves 16 px left, new content arrives line by line                                                                                                       | 260 ms, 45 ms apart                          |
| Step dots     | Step change           | The next leg fills dot by dot, then the circle swells                                                                                                                 | 45 ms apart                                  |
| Button        | Hover, press, busy    | Fill warms, scales to 0.97, icon becomes the ramp                                                                                                                     | 180, 120, 900 ms                             |
| Source tab    | Select                | The white pill slides, stretching slightly toward the new tab                                                                                                         | control spring                               |
| Poster choice | Hover, select         | The CRT flickers on, or the campus windows light in order                                                                                                             | 420 ms                                       |
| Agent tile    | Hover, select         | Mark lifts 3 px. The prompt re-types only the words that change                                                                                                       | 180, 420 ms                                  |
| Code box      | Copy                  | Icon draws a tick, a line of light sweeps once                                                                                                                        | 260, 900 ms                                  |
| Drop zone     | Drag, drop, read      | Dotted border marches, file lands with one bounce, dots count up                                                                                                      | control spring                               |
| Field         | Focus, new value      | Ring grows from the caret, digits roll                                                                                                                                | 180, 420 ms                                  |
| Month dots    | Enter                 | Pop in from January to December                                                                                                                                       | 45 ms apart                                  |
| Template swap | Select                | Poster breaks into dots, then develops as the new one from the clicked side                                                                                           | 900 ms                                       |
| Poster swap   | Other poster chosen   | The old poster turns away to one side, the other lands from the opposite side, then its templates arrive one by one                                                   | 380 and 640 ms, 45 ms apart                  |
| Finish card   | Finish Poster         | Poster leaves the stage, turns once, settles. Follows the cursor to 14 degrees, keeps spin when flicked                                                               | card spring                                  |
| Confetti      | 320 ms after finish   | Dots and paper burst from behind the card, then fall with drag                                                                                                        | 4.2 s, then stops                            |
| Close         | Close or Escape       | Card flies back to its place on the stage, blur clears                                                                                                                | 420 ms                                       |
| Notice        | Saved or failed       | Rises 12 px, waits 4 s, leaves the same way                                                                                                                           | 260 ms                                       |

Card spring: stiffness 170, damping 18, mass 1. Control spring: stiffness 420, damping 32, mass 1.

With reduced motion on, every item jumps to its end state, the poster swap is a 180 ms fade, and there is no confetti or hero drift.

## Sample data

Every picture on the site uses the invented person in `packages/core/src/sample.ts`, "Yourname", until the user adds their own numbers.

Animate only `transform` and `opacity`. The one exception is the halftone template swap. Posters on the stage are images, not live drawings, because a moving drawing is redrawn on every frame.

Agent marks are one colour: black by day, white by night.
