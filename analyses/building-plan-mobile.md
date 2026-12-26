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
| 2 | First, every kind of drag on the web recorded, to compare with. Then the texts and what only reads them, question mode, typed lengths and flips (their browser events become calls to the host) | Done: tried by the user 2026-12-25 (core `34725a4`, web `dbb1ef8`), on the branches, to be merged |
| 3 | The old canvas's drawing, view (zoom, pan, fit), hit tests, tools and drags, as they are, in small files, by a script that can run again on the file's latest version | Next |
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
- `cursor-images.js` (the web's own grab hands) stays. Found, not changed: while a question is open the hand is the
  browser's own, not ours. To ask in unit 3, when the canvas's cursors move.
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

A release needs form0-react's `form0-core` range raised to the version with this entry (0.12), as the other plan
work already does.
