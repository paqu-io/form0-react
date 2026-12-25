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

## The shared move

Branches `feat/building-plan-shared-canvas` of form0-core and form0-react, in worktrees
(`_paqu-io/.worktrees/building-plan-mobile/`), local only. Merged between the geometry chat's units, asked first.

| Unit | What moves | Status |
|---|---|---|
| 1 | `draw/` and the length, pick, snap and placement modules: 42 files | Done: tried by the user, merged 2026-12-25 (core `a714fe3`, web `7185745`) |
| 2 | First, every kind of drag on the web recorded, to compare with. Then the texts and what only reads them, question mode, typed lengths and flips (their browser events become calls to the host) | Next |
| 3 | The old canvas's drawing, view (zoom, pan, fit), hit tests, tools and drags, as they are, in small files, by a script that can run again on the file's latest version | After 2 |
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
