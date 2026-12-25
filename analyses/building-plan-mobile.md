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

## The shared move

Branches `feat/building-plan-shared-canvas` of form0-core and form0-react, in worktrees
(`_paqu-io/.worktrees/building-plan-mobile/`), local only. Merged between the geometry chat's units, asked first.

| Unit | What moves | Status |
|---|---|---|
| 1 | `draw/` and the length, pick, snap and placement modules: 42 files | Built, to try by hand |
| 2 | Texts and what only reads them, question mode, typed lengths and flips (their browser events become calls to the host) | To plan |
| 3 | The old canvas's drawing, view (zoom, pan, fit) and hit tests | To agree: its shape in core |

What stays in form0-react: React, styles, cursors, keyboard, tooltips, mouse handling, reading CSS colours
(`resolve-plan-theme.js`).

### Unit 1

- Moved as they were; only imports changed, plus five checks for functions an older core lacked, which can't fail
  inside core.
- The files' history before the move is in form0-react (`git log -- src/building-plan/draw/`).
- `form0-core/building-plan/canvas` is for form0's own packages: its names may change in any version.
- The web's tests of these modules stay in form0-react for now, unchanged but for their imports, so they check the
  move. They go to core once unit 3 is done.
- Checked: 184 states of the survey template's flat, drawn by the web's canvas into a recorder, are the same byte
  for byte before and after (harness `mobile/move/`).

A release needs form0-react's `form0-core` range raised to the version with this entry (0.12), as the other plan
work already does.
