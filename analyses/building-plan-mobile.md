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
| 4 | The small set of names; the web uses it. Then a page in plain JavaScript that edits a plan with those names only, to try them (local, in no repository) | Done: tried by the user 2026-12-26 (core `97459ee`, `67cfd20`, `851c95f`, `744ff0b`; web `7e51b1e`, `d6ffeb3`, `c401c63`) |

What stays in form0-react: React, styles, cursors, keyboard, tooltips, mouse handling, reading CSS colours
(`resolve-plan-theme.js`).

### Unit 1

- Moved as they were; only imports changed, plus five checks for functions an older core lacked, which can't fail
  inside core.
- The files' history before the move is in form0-react (`git log -- src/building-plan/draw/`).
- `form0-core/building-plan/canvas` said it was for form0's own packages and its names might change, until unit 4 (step 2)
  settled which are stable.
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

### Unit 4, surveyed (2026-12-26)

- The canvas entry exports 209 names. The web's source uses 11 of them, 133 only its tests, 65 nobody.
- The web calls or sets about 30 things on the canvas object, and reaches three functions beside it (`fieldTyped`,
  `fieldKey`, `fieldLeft`) plus `flipSelectedOpening` and `waitingCommands`.
- What a frontend must do today that isn't its own business, and mobile would copy: say what may be edited
  (`controller.toolbarState`, ten flags; without them nothing can be), dim what is outside the entry (the web wraps
  `controller.getSnapshot`), overwrite `setMode` to hear the tool change, read the zoom once by hand because the first
  fit came before its listener.
- One `selection` inside too: 205 lines in 29 core files and 109 lines in 20 web test files. The fields are not
  alternatives: a selected wall keeps its room selected.
- 64 of the web's test files test core's plan code (54 of them nothing else); 50 import the entry's inner names.
- A plain page can load core from its files, without a build: tried in a browser 2026-12-26. The canvas entry imports no
  package; `form0-core/building-plan` (the controller) needs `acorn`, one line in the page's import map.
- **Agreed (the user, 2026-12-26):** core works out what may be edited from the floor or room shown; a frontend listens
  with `view.on(name, listener)`; the example's page wiring is a file of the example, to copy; the inner names
  get an entry of their own, `form0-core/building-plan/canvas/internals`, for form0's packages and tests.
- **`selection`, looked at again (the user prefers the first-class change):** of the 36 places that set the seven fields
  one by one, two name all seven. So two elements can stay selected: a column clicked, then the door, and both are drawn
  selected (tried on the page, harness `mobile/move/unit-4/two-selected.sh`). **Agreed 2026-12-26:** one
  `selection` inside too, the element's room and wall worked out from it, in a commit of its own before the names.
- **The geometry commands** (a prototype, not in form0-cli: harness `form0-command-first`; notes:
  reform-backend-nestjs `docs/building-plan-command-first-record-editing.md`) are the other half, not a rival: a command
  asks for an edit, `view.on` says what changed on the screen. Both a drag and a command end as the same core operation
  (moving a wall: `resize_face`). Tried: that operation, given the id of the wall selected on an open plan, was applied,
  the plan drew itself again and the wall stayed selected. So part 4 adds no second way to edit, and the selection's ids
  are the ones commands take.
  The commands themselves go to core in a chat of their own (handoff in that harness, 2026-12-26).
- Order: the selection; the names, `view.on` and the editing rights, with the web on them; the example page. A hand test each.

### Unit 4, step 1: one element selected (2026-12-26)

- `view.selection` is `{ collection, id }` or null, in place of seven fields. What goes with it is worked out in
  `canvas/selected.js` and kept nowhere: the element's room, the wall a door or window stands in, what stays selected when
  the element is gone (a door leaves its wall, a wall or a column its room).
- Fixed by it: a column clicked, then a door, drew both as selected; a wall drawn after a column was selected, and a press on a
  room's corner with a door selected, did the same.
- Found by the recordings and fixed: a door or window added to a wall two rooms share came back as the first room's copy, so
  in the second room's entry the neighbour's was selected. `createDoor` and `createWindow` give the one on the wall
  they were asked for. On the page that door had no flip buttons and was drawn faded; now it has them.
- Changed on the screen, besides: a door or window selected from outside the plan (the issues list, Front) lights its wall, as a click
  on it does; on a locked plan with picks on, the room lit is the picked element's; a mark that ends (a hovered list row) leaves
  its room selected at once, where nothing was selected yet.
- Not changed: a door only marked (its own entry, a hovered row) lights no wall; a hovered row still takes the place of what was
  selected before it.
- Checked: 1,811 recorded cases, 142 drawn differently, each for one of the reasons above; no edit, message, cursor or
  finished plan differs. On the page, the old code against the new: harness `mobile/move/unit-4/selection-check.sh`.

### Unit 4, step 2: the stable names, `view.on`, what may be edited (2026-12-26)

- **`form0-core/building-plan/canvas` is now what a frontend counts on:** seven exports (`PlanView`, `PLAN_REPORTS`,
  `waitingCommands`, `formatLength`, `DEFAULT_PLAN_THEME`, `planText`, `planTextParts`), the view's methods and what its
  screen gives, all written at the top of `canvas/index.js`. A preview until form0's mobile runs on them.
  `form0-core/building-plan/canvas/internals` has everything (209 names), for form0's packages and tests; it may change any
  time. The web's source takes one name from it (`PILL_HEIGHT`, for Front).
- **`view.open({ floorId })`, `{ roomId }` or `null`** says what is open; what may be edited there and the dimming outside
  a room follow, in core (`canvas-scope.js`: `buildingPlanEdits`, `setScope`, `controller.edits`). `toolbarState` is gone
  from core; the web's public hook `useBuildingPlanController` still gives it, from core's rules.
- **`view.on(name, listener)`** gives the value there is at once, then each new one, and returns how to stop. The names:
  `selection`, `tool`, `zoom`, `floors`, `status`, `messages`, `lengthField`, `openingFlips`, `tooltip`. It takes the place
  of `onSelect`, `onZoomChange`, `onFloorTabs`, `onStatus`, `onMessages`, the overwritten `setMode` and `tell`.
- `selection` carries `wallId`, `openingId` and `beamId` as core's operations name them, so a selected element can be
  given to a command as it is.
- **Renamed:** `setMode` `setTool`, `selectElement` `select`, `fitToContent` `fit`, `receiveIssues` `showIssues`,
  `handleFloorTabClick(index)` `showFloor(floorId)`; `lengthFieldTyped`, `lengthFieldKey`, `lengthFieldLeft` and
  `flipOpening` are methods of the view.
- `setLayers` also turns the pulls to the floor below off with its drawing; a frontend had to tell the controller too.
- **Nothing for the CLI and mobile:** they have canvases of their own on `BuildingPlanCanvasController` and open no
  scope; without one nothing is dimmed and their rules stay theirs.
- **Left for the example page to judge:** which entry a double-click opens is still worked out in the web's
  `entry-chain.js`; a frontend passes the controller's `reportIssues` to `view.showIssues` by hand.
- `building-plan-canvas-frontend.test.js` (core) pins the names, each report and what may be edited with each thing open.
- **Checked:** nothing a user of the plan sees or does changes. All 1,811 recorded cases the same as step 1's; on the page, old
  code against new, 139 steps on the toolbar, zoom, hints, refusals, Show, Front and list marks, 103 on three storeys and
  view-only plans (harness `mobile/move/unit-4/names-check.sh`), and `page3-check.sh`.

### Unit 4, step 3: tried by a page in plain JavaScript, two gaps closed (2026-12-26)

- **How it was tried:** a small page with no React and no bundler, a house on two floors drawn and edited with the stable
  names only. **It is in no repository, decided by the user 2026-12-26:** form0-core has no UI, and form0-react is the
  plan for the web. A local reference for mobile: harness `mobile/example-page/` (`plan-on-page.js`: mouse, keys, size).
- **Two gaps it showed, closed in core** and used by the web too. `pointerDown` answers what the press became, 'pan',
  'press' or null (the web read three inner fields; three answers rather than yes or no, since only core knows which keys
  and buttons pan), and `pointerCancel` without a gesture changes nothing. A double-click with the building or a floor
  open asks for the room's row, whatever it hit (`controller.focus`; the web's `doubleClickTarget` is gone).
- `start()` opens the whole building when nothing else is open, as `canvas/index.js` said.
- **`canvas/index.js` says the record's side too:** `createBuildingPlanEditor` keeps the record, its undo and its
  questions; the controller stands between it and the view.
- **Left for mobile's units:** two fingers (pinch, pan) are not the view's yet; Front and 3D have no stable names.
- **Checked:** of the 1,811 recorded cases 170 differ only in the row a double-click asks core for (the room's; the web
  opened that one before too), one in an empty list of issues no longer sent; the web page, old code against new, 297
  steps, none different (harness `mobile/move/unit-4/example-checks.sh`).

A release needs form0-react's `form0-core` range raised to the version with this entry (0.12), as the other plan
work already does.

### An element's entry, and 3D (2026-12-28, done, hand-tested on the Pixel 8a)

- **An element's entry** (a wall, an opening, a band, a column, a beam) opens on its fields as before. Pulled down, they
  leave the whole plan, on Plan and Front, with all its lengths, to look at only, over a low bar: the name, "View only",
  the measures, Details. Android's back brings the fields back first, then leaves. In core the `panel` report names the
  entry's own element, whatever is selected, and has nothing to let go of.
- **3D**: `building-plan-3d.md`, "3D-5". The preview names added to core: `setScene`, `show3d`, `set3dMargin`, the report
  `view3d`, `planScene`.
- **First hand test**: "everything works", with three things to put right first. "View only" was cut below (a phone gives a
  text less than its line in a row that is too low; a browser doesn't). The low bar didn't come up when pulled. And in 3D
  on 5 floors of 12 rooms, closing Details after a change was "not very smooth at all".
- **A value typed, on several floors**: it goes to the plan when its field is left, and that was just as the sheet set
  out. Now the edit waits until the sheet and the plan are at rest, two seconds at most (`when-still.js`, core's
  `isMoving()`), and costs its own floor: the other floors' rows are kept, not copied, read, written or drawn in 3D again
  (core: `currentRecord`, `view-3d/kept-views.js`, `evaluated-record.js`). Measured in a browser without a compiler, 5
  floors of 12 rooms: 1,302 ms, 854 of it at a stretch, while the sheet moved; now 407, 201 at a stretch, after it. What
  is left is mostly the edit's own floor, its undo and the form's evaluation of the whole record.
- **Second hand test, 2026-12-28**: "the rest works ok"; the keyboard over the fields didn't. The sheet with the fields
  was laid out higher once Android said that the keyboard was there, and lower once it said that it had gone, in the
  middle of its slide; the keyboard's bar (previous, next, Done) was on the sheet and moved with it; and a sheet put
  away with the keyboard open left the bar there, at the bottom of the fields, the next time they were opened. Now the
  sheet keeps one size and glides over the strip and back (`use-raised-sheet.js`, `rise`), the bar stands on the
  keyboard (`fields-keyboard-bar.jsx`), and the fields are a list of their own (`sheet-list.jsx`) that glides back as
  the keyboard leaves. Everything of ours leaves as typing is ended (`onEndTyping`), not when Android says so. The
  ordinary form's list and bar are as they were. Android from version 16 draws an app under the phone's bars: the
  keyboard's top is read from `screenY` there (`keyboardTopInWindow`), its height would put the bar 24 points too low.
- **A number typed quickly** stays as typed, in every number field of the phone: the field took the form's first answer
  for the last one, and dropped a comma just typed (`field-components/numeric-text.js`).
- **Third hand test, 2026-12-28**: "Everything works".

Left on the phone, in the order proposed on 2026-12-28: a wall that follows the finger at once, or holds on to its line
as now; faster wall drags on 12-room floors, which is core's geometry; the public docs (Skia, `buildingPlanGLView`; done
2026-12-29, form0-docs-zudoku `9c0917b`);
before the release, the app's bundle (core's `index.js` exports everything; measured 2026-12-30, roadmap chunk 14) and Reform's app, which needs Skia and
`expo-gl`; an iPhone.

### What Front says, taken back (2026-12-29, form0-react-native `4932d1f`, not hand-tested)

The screen test that failed about one time in six ("Native says on a floor where Front works") had found a fault in the
app, not only in itself. A tap on Front just after a floor opens says "Front: open a room's or a wall's entry…"; a moment
later the plan tells that 3D is available, and that cleared the words. They are cleared now when another view or wall is
shown, not when 3D only comes to be available (`plan-top.jsx`). Traced in three failing runs; a test that taps at that
very moment fails every time without the fix. Both tests 32 times with it, none failed (3 of 32 before). Phone: 243 and
93 screen tests. On the local branch `feat/building-plan-to-test`, new in form0-react-native, from `feat/ui-refresh`.
