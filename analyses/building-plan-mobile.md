# The building plan on mobile, and what it shares with the web

Step 5 of `building-plan-roadmap.md`. Its own chat since 2026-12-25, beside the geometry work. Working notes,
probes and the mockup are in the harness (`form0-building-plan-20261102/mobile/`, log in
`handoff-2026-12-25-mobile.md`).

## Decided (the user, 2026-12-25)

- **Layout A:** tools in a bar at the bottom; a selection turns the same panel into its sheet. Mockup: "Building
  plan on a phone" (harness `mobile/mockup/`).
- The bar holds the five drawing tools (Select, Room, Wall, Column, Beam). Door, Window, Split and Pin are in the
  selected wall's sheet.
- Cancel and Save per entry, as everywhere else in a form. No "Done" for the whole editor.
- A tap selects; a drag then moves only the selected element; a drag elsewhere moves the view.
- Undo and Redo sit on the plan (the header has no room at 390 px). A door's flips are in its sheet only.
- **Shared code goes to form0-core**, as an entry of its own: `form0-core/building-plan/canvas`. Not a new
  package, not a copy.
- **The drawing and hit tests may leave the old canvas file** (`legacy/building-plan-canvas.js`) for that entry,
  with no change on the web. The move goes in the release; mobile's new canvas comes after it.
- **Others should be able to build frontends on the shared code**, so the object that holds the plan's state is
  tidied and its names become stable.
- **Core gets the whole plan view:** drawing, zoom, finding what is under the pointer, tools, selection and drags. A
  frontend writes its buttons and panels and passes the presses on. Not chosen: drawing only (each frontend would write
  its own drags, over 1,100 lines on the web), and a rewrite (the most risk before the release).
- Only a small set of names is stable, with one `selection` in place of today's seven fields; the helpers stay
  internal. **The names ship as "preview" and are promised once mobile runs on them.**
- **All the plan's words live in core** (`plan-text.js`, 125 texts), the web's panels' too: mobile has the same panels, and
  the localization plan keeps one catalog in core. 23 of them name a mouse, keys or a browser; a phone's versions are
  added beside them with mobile's units.
- **The plan reports to the screen around it one way: `tell(name, detail)`.** It only informs, speaks only when
  something changed (a null detail: gone), and gives places from the canvas's top left. Unit 2: a typed length's
  field, a door's or window's flip buttons, tooltips. Unit 4: the status line, messages, selection, zoom, floor tabs
  and the tool, which are callbacks today (the tool: a function the web overwrites).

## The shared move

Branches `feat/building-plan-shared-canvas` of form0-core and form0-react, in worktrees
(`_paqu-io/.worktrees/building-plan-mobile/`), local only. Merged between the geometry chat's units, asked first.

| Unit | What moves | Status |
|---|---|---|
| 1 | `draw/` and the length, pick, snap and placement modules: 42 files | Done: tried by the user, merged 2026-12-25 (core `a714fe3`, web `7185745`) |
| 2 | First, every kind of drag on the web recorded, to compare with. Then the texts and what only reads them, question mode, typed lengths and flips (their browser events become calls to the host) | Done: tried by the user 2026-12-25 (core `34725a4`, web `dbb1ef8`), merged the same day |
| 3 | The old canvas's drawing, view (zoom, pan, fit), hit tests, tools and drags, as they are, in small files, by a script that can run again on the file's latest version | Done: tried by the user 2026-12-25 (core `fb1d450`, `696e45b`, `7f4f350`; web `17c5f16`, `2d22fe9`, `a47ea65`) |
| 4 | The small set of names; the web uses it. Then an example page in plain JavaScript that edits a plan with those names only | After 3 |

What stays in form0-react: React, styles, cursors, keyboard, tooltips, mouse handling, reading CSS colours
(`resolve-plan-theme.js`).

### Unit 1

- Moved as they were; only imports changed, plus five checks for functions an older core lacked, which can't fail
  inside core.
- The files' history before the move is in form0-react (`git log -- src/building-plan/draw/`).
- `form0-core/building-plan/canvas` says it is for form0's own packages and its names may change. True until unit 4
  settles which names are stable.
- The web's tests of these modules stay in form0-react for now, unchanged but for their imports, so they check the
  move. They go to core once unit 3 is done.
- Checked: 184 states of the survey template's flat, drawn by the web's canvas into a recorder, are the same byte
  for byte before and after (harness `mobile/move/`).

### Unit 2

- 11 files moved (typed lengths, Split, drawing by typing, the field, flips, the read-only length's tooltip, plaster
  values, cursors' names, question mode, the view's glide, texts), 56 names in core's entry. As they were, but for what
  tied them to a page.
- What the shared code asks of the canvas object it works on is written at the top of core's `canvas/index.js`: `tell`;
  `setCursor`, `holdPointer`, `releasePointer`; `nextFrame`, `cancelFrame`, `lessMotion`. The web's answers are in
  `src/building-plan/plan-page.js`, which raises the same events as before, so the React parts didn't change.
- A plan question takes a pointer as `{ pointerId, button, x, y }`, not a browser event. Unit 3 gives the press and the
  drag the same shape.
- Tooltips: core gives the box from the canvas's top left, the web adds the canvas's place on the page.
- `cursor-images.js` (the web's own grab hands) stays. Found: while a question is open the hand is the browser's own,
  not ours (changed in unit 3).
- Tests: core's entry test now also refuses an element's members (`style`, `dispatchEvent` ...); a new one runs the
  seam on an object with no page (`building-plan-canvas-seam.test.js`). On the web, nine tests that stand in for the
  canvas take the web's answers (`...PLAN_PAGE`), and two that replaced a module replace core's entry.
- Core's rule that every sentence in the plan code has fr, it and es met these texts for the first time: they are
  exempt by name in `building-plan-refusal-texts.test.js` until the localization phase.
- Checked: all 1,594 recorded drags the same before and after (harness `mobile/move/drags/`, `rec2-*`); web 776 tests;
  core 1,518 plan tests and 37 scripts, CLI 388, mobile 205. On the real page, old code beside new, 27 steps the same
  (where the field, the flip buttons and the tooltips land, cursors, the drawing, a plan dragged under a question:
  harness `mobile/move/seam-drive.mjs`).

### Unit 3, surveyed (2026-12-25)

The old canvas's class has 159 methods, 4,909 lines (harness `mobile/move/dom-use.mjs`):

| | Methods | Lines |
|---|---|---|
| Nothing of the browser: drawing, hit tests, snapping, view, release of a drag | 133 | 3,177 |
| Only a key held (Alt, Shift) | 6 | 102 |
| The browser: 893 lines of them the press and the drag, which need only the pointer's position, button and keys | 20 | 1,630 |

- The press and the drag call the typed lengths, Split's mark and drawing by typing (`length-typing.js`,
  `split-typing.js`, `draw-typing.js`): if they move, those move first (unit 2).
- 27 of the web's test files reach into the class (`Object.create(BuildingPlanCanvas.prototype)`): kept working, they
  check the move.
- **What the recorded drags never reach, sorted.** About two thirds can't run any more: the old toolbar and floor tabs
  (the only mount always passes `externalToolbar` and `onFloorTabs`), snapping for a core without `interaction` (the
  controller always makes one), a rectangle room's corner handles (`findRoomHandle` returns null when the controller has
  `getCornerPlacement`, which it always has). The rest runs but isn't recorded, or only guards against missing data: a
  door dragged along a free wall, a free wall's split point dragged, "This side" in a free wall's own entry, a wall
  picked by its name.
- `handleMouseDown` (400 lines), `handleMouseMove` (493) and `handleMouseUp` (234) hold every kind of drag in one method.
- **Decided (the user, 2026-12-25):**
  1. What can't run is dropped, in a commit of its own before the move, only where it is certain; the rest moves.
  2. Our own hand while a plan question is open.
  3. In core a class whose methods sit in one file per subject, their text unchanged; the web's canvas extends it with
     the page's part (the element, mouse, keyboard, resizing).
  4. After the move, those three methods split by what is dragged, if it proves safe, in a commit of its own.
- Order: cases recorded for what runs but isn't recorded; the drop; the move; the split. Each compared with the
  recording; one hand test at the end, before any commit.

### Unit 3, built (2026-12-25)

- **Dropped** (613 lines of the class, and its styles): the old toolbar and floor tabs, snapping for a core without
  `interaction`, a rectangle room's handles, and the same fallbacks in core's `beam-placement.js` and
  `column-placement.js`. Two web tests of a canvas without core's snapping went with them.
- **Our hand:** every cursor name core gives goes through `PLAN_PAGE.setCursor`, which shows our own `grab` and
  `grabbing`, so a plan question's too.
- **Moved:** the class is core's `PlanView` (`canvas/view/plan-view.js`), its methods in one file per subject beside it
  (zoom, rooms, walls, openings, columns, beams, names, lengths, status, hover ...). The web's `BuildingPlanCanvas`
  (`src/building-plan/plan-canvas.js`, 150 lines; `legacy/` is gone) extends it with the element, its size and the
  page's mouse, wheel and keys. What `PlanView` needs from a frontend is written at its top.
  - A pointer is `{ pointerId, pointerType, button, x, y, shiftKey, altKey }`, in screen pixels from the canvas's top
    left, read when the event comes (the browser's event was kept and read a frame later). A frontend calls
    `pointerDown`, `pointerMove`, `pointerUp`, `pointerCancel`, `pointerLeave`, `doubleClick`, `wheelZoom`, `dragKey`,
    `escapeKey`, `setSize`, `start`, `destroy`.
  - The text over an empty plan is in `plan-text.js` (`plan.floor.addFirst`).
- **Split:** `handleMouseDown`, `handleMouseMove` and `handleMouseUp` (`view/tool-gestures.js`) say who takes the
  pointer; what each does is in `room-`, `wall-`, `opening-`, `column-` and `beam-gestures.js`, a thing's press, drag
  and release together.
- **How it was checked** (harness `mobile/move/unit-3/`): the move and the split are scripts, and two more compare the
  code itself: 133 of the class's 144 methods are the same code in core, the other 11 are those that touched the page
  (`same-methods.mjs`); with each new method put back in the place of its call, the three handlers are the old ones,
  statement by statement (`same-branches.mjs`).
- All 1,811 recorded cases (1,594, and 217 more for what ran unrecorded) the same after the drop, the move and the
  split. Web 775 tests, core 1,523 plan tests and 37 scripts, CLI 388, mobile 205. On the real page, old beside new
  (harness `mobile/move/page3-check.sh`): 71 steps; besides our hand under a question (4 steps), one differs:
- **Found, then fixed in a commit of its own:** the canvas's bitmap was 2 px wider and taller than the canvas shown,
  since it was sized from its container with the border (before unit 3 too): slightly soft lines, a pointer up to 2 px
  off at the far edges, and since the move a drag held at the right or bottom edge moved the view 2 px later. It is now
  sized from the canvas's own box, as the pointer is. Measured the same on the plan page and in an entry, at five window
  sizes and 1x, 1.5x and 2x (harness `mobile/move/unit-3/size-drive.mjs`).
- Core's `building-plan-canvas-view.test.js` opens a plan with no browser: fits, draws, drags a column, Esc, wheel, pan.
- The web's tests of the canvas stay in form0-react, unchanged but for the import.

A release needs form0-react's `form0-core` range raised to the version with this entry (0.12), as the other plan
work already does.
