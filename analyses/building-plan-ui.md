# Building plan UI: plan, approach and status

The building plan part of the UI refresh: step 5 (web plan on the theme), step 10 (mobile
editor) and the second phase (dimensions), plus the items added while aligning (handles, plaster,
beams, door swing). The day-by-day log stays in `analyses/ui-refresh.md` ("Building plan round");
this file is the plan and the current state.

- Mockups: https://claude.ai/artifact/GPW3m7Tiq9XvEERPMoxYVB (private; today next to the
  proposals, working demos, decisions D1 to D21)
- Branches: form0-react and form0-react-native `feat/ui-refresh`; form0-core
  `experiment/building-plan-model`
- Harness: `.local-test-harnesses/form0-ui-refresh-20261116` (`node preview.mjs`, form "Building
  plan fixture"; `node native-web-preview.mjs` for mobile)

## Rules

1. UI first. form0-core logic is not changed unless agreed; anything that needs new data or a new
   operation is listed under "Data proposals" and waits for a go-ahead.
2. Every step is split into small units, one commit each, so a unit can be reverted on its own.
   Nothing is committed before the maintainer has tested it by hand.
3. Refactoring the legacy canvas (`src/building-plan/legacy/building-plan-canvas.js`) is limited
   to the parts a unit touches: drawing code moves into small modules under
   `src/building-plan/draw/`; event and interaction code stays where it is.
4. New UI texts go in `src/building-plan/plan-text.js` (and its mobile twin later) with the keys
   the localization phase will use (`analyses/localization.md`), English only for now.
5. Heavy commands one at a time, pinned and lowered (see "WSL crashes" in `ui-refresh.md`).

## Decisions

| Topic | Decision | Date |
|---|---|---|
| Web layout | A · Aligned: tool rail, canvas, list panel on the right | 2026-11-18 |
| Right panel | Stays the RepeatableSection list panel: title with the count pill, rows that open and delete like every list, nothing extra on the rows (a "2 rooms" pill was tried and dropped: entry rows elsewhere carry no count). No extra "Add", no fixed description | 2026-11-18 |
| Grid | magicplan style: a cross on every metre at every zoom, finer dots in between. Only density changes with zoom: dots every 10 cm, 50 cm or none (at least 14 px apart, so 100% shows crosses only); crosses one device pixel wide with 3 px arms, fading below 18 px per metre and gone below 6. No origin axes, no "0,0", no scale bar (a cross is a metre) | 2026-11-18 |
| Sharp canvas | The canvas bitmap follows `devicePixelRatio` (lines and text were stretched and soft on scaled screens); pan, zoom and pointer maths stay in CSS pixels | 2026-11-18 |
| Plan dialogs | Wider, with navigation, canvas and the whole entry form side by side; the canvas on top only on small screens (to be measured) | 2026-11-18 |
| Undo / Redo | Where the canvas edits (floor and room entries today), as icon buttons in the floor tab row | 2026-11-18 |
| Shortcuts | Plan actions are Alt+Shift+key, never plain Alt (the form's), matched on the physical key (`event.code`) | 2026-11-18 |
| Handles | Visible handles for every existing drag, web and mobile; the lengths that change are drawn while dragging; clicking a length types it | 2026-11-18 |
| Plaster | Shown on the canvas, read only, as a sand-coloured band on each plastered face, its thickness drawn to scale | 2026-11-18 |
| Doors | Drawn as a plain cut in the wall until the swing fields exist | 2026-11-18 |
| Legacy canvas | Move out only the drawing parts a unit touches; no logic changes | 2026-11-18 |
| Commits | One per unit, so each can be reverted on its own | 2026-11-18 |
| Step 2 layers | A Show menu (Lengths, Plaster, Floor below), the plaster's real thickness to scale, the selected room's lengths: S1 to S12, see "Step 2: decisions" | 2026-11-22 |

Still open (mockups page, "Open decisions"): D3, D5 to D7, D12 to D15, D17, D18, D21 (D8 settled
by step 2's S2 and S8; D9 and D10 by step 4's T1 and T3, 2026-11-30; D11 done 2026-12-21, see
"D11"; D12 later), and the questions at the end.

## Approach

| Step | What | Logic touched | Status |
|---|---|---|---|
| 1 | Look only, web: chrome and canvas on the theme tokens, grid, symbols, the list panel, one tooltip, shortcut matching | None | Done, **to test by hand** |
| 2 | Read-only layers, web: plaster band, the selected room's lengths, a Show menu | None in records (reads resolved values through `fieldState()`); a core controller setting turns the floor below's pulls off | Done (2026-11-23): 2a, 2a-2, 2b, 2c committed |
| 3 | Handles and live lengths, web: handles and cursors for today's drags, lengths while dragging, Pin in the rail, hints in a status line, fit on open | None (same calls) | Done (2026-11-22): see "Step 3: wrap-up" |
| 4 | Typed values, web: click a length to type it (openings, columns, beams, wall lengths) | Core: a `set_length` command by ids, translated to existing operations; a whole side moved in line (4b); typed lengths' text (see "Step 4: decisions") | Done (2026-12-01): 4a to 4g committed |
| 5 | Mobile: steps 1 to 4 on react-native-svg (handles replace the Resize mode), then the full-screen editor with the bottom sheet (step 10) | None in core | To do |
| 6 | New data: door swing, wall beams and beam height, wall front view, run and rise | Core fields and operations, after agreement | Proposals |

## Step 1 (web): what was done

Three units, planned as three commits (after the hand test):

1. **Chrome on tokens, one tooltip, shortcut matching.**
   - `toolbar.css`, `zoom-controls.css` and `canvas.css` are replaced by vanilla-extract files
     (`toolbar/toolbar.css.js`, `zoom-controls.css.js`, `canvas-host.css.js`) on `vars` and
     `derived`, keeping every class name (`globalStyle`), so the legacy canvas's own DOM (floor
     tabs, Pin / unpin, hints, split distance) and the host's Undo / Redo row follow the theme.
     The canvas ground is the theme's section colour.
   - The rail keeps its groups and loses the "alt+shift+x" captions; `plan-tooltip.jsx` is one
     delegated tooltip for everything in the plan host with `data-tooltip` / `data-shortcut`
     (rail, zoom, the legacy "No floors" chip), showing the name and the keys (⌥ ⇧ on a Mac).
     Buttons get `aria-keyshortcuts`. The three CSS `::after` tooltips are gone.
   - Zoom is one horizontal pill: out, level, in, reset; the pan hint is the level's tooltip.
   - `plan-shortcuts.js`: the rail matches `event.code` (KeyD …) with `event.key` as the
     fallback. Before, Option+Shift+letter on macOS typed another character and didn't match.
   - `plan-text.js`: new texts with their future keys (`plan.zoom.panHint`, `plan.rooms.count.*`).
   - Files: `toolbar/building-plan-toolbar.jsx`, `toolbar/toolbar.css.js`, `zoom-controls.jsx`,
     `zoom-controls.css.js`, `canvas-host.css.js`, `plan-tooltip.jsx`, `plan-tooltip.css.js`,
     `plan-shortcuts.js`, `plan-text.js`, `canvas-host.jsx` (stylesheet import, tooltip, host
     ref); removed the three `.css` files. Test: `tests/building-plan-shortcuts.test.js`.
2. **Canvas drawing on the theme.**
   - `plan-tokens.css.js`: the canvas colours as custom properties on the host, derived from the
     theme with `color-mix` (no new keys in `vars`). `draw/plan-theme.js` resolves them to
     concrete colours through a hidden probe; the host passes them to the canvas
     (`setTheme`) when it is created and whenever the theme class changes. Defaults (light) are
     used until then and in tests.
   - `draw/grid.js`: crosses and dots (see Decisions); `draw/symbols.js`: a door is a cut with
     jambs and a dashed threshold, a window a cut with two glass lines, a column filled like a
     wall, a beam a dashed outline as wide as the beam (hit testing unchanged); names are plain
     text with a halo (room names in the label colour, the others muted).
   - `legacy/building-plan-canvas.js`: every colour literal replaced by the theme (rooms are the
     room surface with a faint tint of their colour, walls in wall ink, every selection, handle,
     guide and draft in the accent); its grid method calls `draw/grid.js`; the "no floors" veil
     follows the theme. 4,204 → 4,087 lines.
   - Files: `plan-tokens.css.js`, `draw/plan-theme.js`, `draw/grid.js`, `draw/symbols.js`,
     `legacy/building-plan-canvas.js`, `canvas-host.jsx` (token class, theme effect). Test:
     `tests/building-plan-canvas-theme.test.js`.
3. **List panel.** `section-view.jsx` drops its "Add" button and the fixed description (the
   field's own description still shows). Test: `tests/building-plan-editor.test.jsx` (no "Add",
   no fixed description). The rooms pill tried here was removed again (1b).

`canvas-host.jsx` carries lines of units 1 and 2; the commits will be cut so each unit has its
own lines.

Tests: web 294 of 300 with the local core (`vitest.local-core.config.mjs`, `--maxWorkers=2`);
the 6 failures are the known worker tests. Screenshots in the harness, light and dark: rail,
tooltip, zoom pill, floor tabs, list panel, grid, the door cut, a selected room.

### Hand test (web harness, form "Building plan fixture", light and dark)

1. Plan page: rail without captions; hover a tool for the tooltip with its keys; Alt+Shift+D
   picks Door, Alt+Shift+S Select (on a Mac too, if one is at hand).
2. Zoom pill: out, level, in, reset; hover the level for the pan hint; wheel and Shift-drag as
   before.
3. Canvas: crosses every metre, dots appearing as you zoom in, fading crosses when zoomed far
   out; walls in ink, rooms white (dark: light walls on dark rooms), selection in the accent;
   the door between the bedrooms as a cut; names without boxes.
4. Floors panel: count pill in the title, "2 rooms" on the row, chevron and trash as in other
   lists, no "Add", no fixed description; "Add Floor" in the header still adds a floor.
5. Floor and room entries: Undo / Redo, Pin / unpin and the hint row on the theme; drawing,
   dragging corners and walls, split and rejoin behave as before.

### Not in step 1

Pin as a rail tool, hints in a status line on the canvas, "+" in the floor tabs, fit on open,
handles, lengths, plaster, room areas, labels that keep their size on screen.

## Step 1b to 1d (web, agreed 2026-11-18)

**1b, done, to test by hand.**

- Sharp canvas: `resizeCanvas` sizes the bitmap by `devicePixelRatio`, `getViewSize()` gives
  the CSS box, a media query re-sizes it when the density changes; render maps CSS pixels onto
  the bitmap. Pan, zoom and pointer maths unchanged.
- Finer grid (see Decisions); after the hand test the dots were made a little more visible
  (30% ink, 1.25 px).
- Rooms pill dropped; `RepeatableEntryRows` back as committed.
- Entry titles, the clean way (form0-core, `experiment/building-plan-model`, not committed):
  the expander gives every plan section a `title_field` on its name field
  (`BUILDING_PLAN_TITLE_FIELDS`, exported from `building-plan/row-title.js`), so list rows,
  the entry dialog's header and stored records read it through `resolveDatasetRowTitle`. A
  `title_field` a node already has keeps its references, mapped to the expanded keys. Floors,
  rooms, doors, windows, physical walls, columns, beams and objects get one. **Wall faces
  don't**: their label is projected from the physical wall, and dataset titles (and the schema
  validator) only accept the section's own fields, so a wall's entry keeps "Walls 1". Test:
  `tests/building-plan-title-fields.test.js` (in `npm test`); core suite green. No change in
  form0-react: the floor dialog now shows "Ground floor" (asserted in
  `building-plan-editor.test.jsx`).

**1c, done, to test by hand.**

- Rail in the mockup's groups: Select, Clear selection | Draw room, Wall, Column, Beam | Door,
  Window | Split, Rejoin, Pin walls (Alt+Shift+N). Same per-mode rules as before
  (`toolbar-config.js`); Pin uses the canvas's existing `pin` mode. Lucide icons where they
  fit, `toolbar/plan-icons.jsx` for wall, column, beam and rejoin (Room and Column no longer
  share a square). "Clear" is now "Clear selection".
- Floor tabs are React (`floor-tabs.jsx`): the canvas reports its floors (`onFloorTabs`) instead
  of building the tabs; a tab calls the canvas's own `handleFloorTabClick`. "+" (the existing
  `addFloor`) only on the plan page. Undo / Redo as icon buttons at the row's right where the
  canvas edits (an entry's editor), with Alt+Shift+Z / Alt+Shift+Y; the old text row is gone.
  The card moved from the canvas panel to its wrapper, so tabs and canvas share it.
- With the external toolbar the legacy canvas no longer builds the Pin / unpin row: its hints
  are a status line over the canvas's bottom-left corner (`building-plan-status`; texts in
  `plan-text.js` with key caps: select, view, split, rejoin, pin; nothing for drawing tools),
  and the split distance is a small bar floating over the top-left corner
  (`building-plan-cut-bar`), shown while Split is the tool.
- Tests: rail order, Pin, unique keys away from Z / Y, status text parts
  (`building-plan-shortcuts.test.js`); tabs, "Add floor", Pin, Undo / Redo, no "+" in an entry,
  the status line (`building-plan-editor.test.jsx`). Web 297 of 303 (the six worker tests).

Hand test, in addition to step 1's: the rail's new icons and tooltips (Pin walls, Alt+Shift+N
in a room); floor tabs and "+" on the plan page; Undo / Redo icons and Alt+Shift+Z / Y in a
floor or room entry; the status line changing with the tool; Split showing its floating bar;
the floor dialog's header "Ground floor"; the grid's dots.

Committed after the hand test (2026-11-18): form0-core `7babcdf`; form0-react `7694985`
(chrome, tooltip, shortcuts), `5d647da` (canvas drawing, sharp canvas, grid), `f611cc3` (floors
panel), `c8f114a` (1c), `f124f3b` (docs). Each form0-react commit was built and passed the plan
tests on its own.

After the commits (not committed, to test by hand): the split distance is shown to the
centimetre (`Math.round(... * 100) / 100`). Known problem, to revisit with dimensions on the
canvas: typing a distance and pressing "Split at distance" doesn't split; only clicking the wall
does.

**1d, decided 2026-11-18** (mockups page, "Dialogs (1d)"): plan entry dialogs wide, with the
canvas between navigation and the whole form, considered up to 2,560 px screens; stacked only on
small screens; the canvas fills its column; every plan entry and list shows the canvas (floor and
room edit as today, dimension quotes to come; wall, door, window, column, beam and object entries
only highlight); in lists, a row and its element mark each other, and a double-click on the canvas
opens that wall's, door's, window's, column's or beam's own entry; top labels in the plan
dialogs' form column only (the form-level `labelPosition` stays for everything else); wall
entries titled by their label (core).

Done, to test by hand (not committed):

- **Wall titles (form0-core).** Dataset descriptors keep a BuildingPlan projection as
  `projected_fields` (not a dataset field, so exports don't change); `resolveDatasetRowTitle`
  and the schema validator's title check read them; the expander no longer skips projected
  names. Wall faces are titled by their label ("W4"), in the dialog header, lists and stored
  records. Files: `src/utilities/dataset-descriptors.js`, `src/schema/schema-validator.js`,
  `src/schema/building-plan-expander.js`, `tests/building-plan-title-fields.test.js`. Core suite
  green.
- **Layout (form0-react).** `src/plan-entry-layout.css.js` and the dialog body in
  `form-renderer.jsx`: plan entries (floor, room) are `min(96vw, 2460px)` wide; from a 1,105 px
  viewport (dialog ≥ 1,060 px) three columns, navigation 200 px, canvas ≥ 420 px filling its
  column (the rail scrolls if taller), form `clamp(380px, 26%, 560px)`, each column scrolling on
  its own (the navigation's sticky offset reset inside); below that the body scrolls as one
  column with the canvas 360 px high above the form; under 768 px navigation hides as before.
  The canvas column stays for the entry's list pages (a floor's Rooms, a room's Walls). Record
  Metadata and the entry form use top labels in plan entries. Measured: 2560×1300 → dialog
  2,458, canvas 1,514×1,038, form 560; 1536×740 → 1,475 / 711×495 / 380; 1366×650 → 1,311 /
  547×408 / 380; 1024×650 → stacked, canvas 615×358.
- **Split distance** shown to the centimetre.
- Tests: `building-plan-editor.test.jsx` (wall entries titled by their label, also when opened
  from a validation issue). Web 295 of 303 in a full run: the six worker tests plus one worker
  test that passes alone (timing under load).

Second part (2026-11-18, done, to test by hand, not committed):

- **Exported records unchanged (form0-core).** The committed title change (`7babcdf`) had made
  stored records carry an `@title` on 23 plan rows of the example (values untouched). Plan
  datasets are now marked (`building_plan: true`, from `getBuildingPlanProjectionNames().rows`)
  and the three places that write `@title` (two in `record-transformer.js`, one in
  `structured-record.js`) give plan rows what they had before (no key, or `null`). Checked by
  diffing the example's stored record, its normalized form and its snapshot against the previous
  core: identical apart from timestamps. The titles stay for display (dialog headers, lists).
  Regression test in `tests/building-plan-title-fields.test.js`; core 611 of 611. Projected
  fields exist only inside BuildingPlanSection (`getBuildingPlanProjectionNames` reads the plan
  metadata), so other forms' descriptors are untouched.
- **Scale.** 100% is now 100 px per metre (was 20): a 1,000 to 1,500 px canvas shows 10 to 15 m.
  It is the canvas's units per metre (`DEFAULT_GRID_SIZE`, passed to the controller with
  `setGridSize`), so geometry stays in metres and handles and pointer tolerances keep their
  screen size at 100%.
- **Fit.** The view fits the rooms in scope on open and after a floor switch (`fitToContent`,
  margin 48 px, at most 250%); the zoom pill's last button is "Fit plan" (was "Reset zoom to
  100%"). Zoom is usable in read-only forms too (it was disabled).
- **Names keep their screen size** at any zoom; room names 14 px, other names 12 px.
- **Canvas in every plan entry.** Wall, door, window, column, beam and object entries show their
  room's canvas view only (no rail, no undo, a "View only" chip), their element marked (walls by
  face, openings by face and opening, columns and beams by their own id), the view fitted to
  the room; while an element is marked its room doesn't draw as selected. Double-click opens the
  element's own entry, as before.
- **Lists and canvas.** In a plan entry's list (a floor's Rooms, a room's Walls…) hovering or
  focusing a row marks its element; clicking an element on the canvas marks its row (accent bar)
  and scrolls it into view (`RepeatableEntryRows` `onHighlight` / `markedId`, generic).
- **Fix.** A double-click on the canvas opened the element as if it belonged to the current
  entry even when it didn't (a wall of another room from a room entry); `focusRow` now opens
  only the entry's own rows.
- **Plan page.** `section-view.css.js`: the canvas as the wide column, as tall as the screen
  allows, the Floors list 320 to 520 px beside it; stacked when the section is under 820 px
  (container query).
- Tests: web 297 of 303 (the six worker tests); plan tests and list tests green.

Hand test: the plan page and floor / room entries at a few widths (fit on open, 100% showing 10
to 15 m, Fit plan, names readable when zoomed out); a room's Walls list (hover a row, click a
wall); a wall, a door and a column entry (view only, marked, double-click a door from its wall);
read-only form (zoom works).

Not in 1d (later steps): handles, dimension quotes and typed values on the canvas; mobile.

## After the 1d hand test (agreed 2026-11-19)

Done (tested by hand, committed 2026-11-19):

- **Plan page width.** A BuildingPlanSection page is as wide as the plan dialogs
  (`PLAN_WIDE_WIDTH` in `building-plan/plan-width.js`, `min(96vw, 2460px)`) instead of the host's
  `formWidth`; a host can set another width with `buildingPlanPageWidthOverride`. A host page
  container narrower than that still limits it, so the form root now centres itself
  (`marginInline: auto`) and the web template's form page no longer caps its container at the
  form width: the header, messages and buttons keep it (`FormPage.jsx`, form0-web-tmpl-react-vite).
  The local harness does the same in page view.
- **Source tag inside dropdowns.** The building plan source tag ("Form default", the Reset
  button) sits inside a single or multiple choice dropdown, before the clear button
  (`ChoiceDropdown` `adornment`, passed as `endAdornment` by the choice fields). Radio buttons
  and checkboxes keep it below (not used in BuildingPlanSection).
- **Hit areas keep their screen size.** Handle sizes and hit distances are screen pixels at
  any zoom (`px()` in the legacy canvas). With 100 px per metre, the old canvas-unit tolerances
  had shrunk to centimetres. Room corner handles are 8 px (were 6).
- **Openings.** A door or window is hit anywhere on its band through the wall, or 6 px around
  it. A click there selects it and starts a move, as its centre handle does (`grabOpening`):
  before, only the centre handle selected an opening that wasn't selected yet, which is why it
  was easy zoomed out and hard zoomed in. A click doesn't move it (3 px before a drag starts) and
  a drag keeps the grabbed point under the pointer (`grabOffset`). While dragged, the canvas sends core's existing
  `previewOpening` each frame, as rooms, corners and walls already did, so the wall closes behind
  it and opens under it live; the drop sends the same updates (`openingDragUpdates`).
- **Wall grip.** A selected wall shows a 28 px grip on its middle (on the band's axis): two-way arrows
  at right angles to the wall, four-way for a partition drawn with the wall tool (core moves a
  room wall along its normal, a partition any way). It has a matching cursor and takes the
  drag over an opening under it. Not shown while an opening, column or beam is selected, or in
  read-only and view-only canvases.
- **Fix.** Clicking a wall now clears an opening, column or beam selected before (the wall-end
  handles already did); the list row of the wall is marked again.

Decided 2026-11-19 (mockups, section "Messages · scope (1e)"), to build:

- Canvas messages: M1 and M2. Refusals in the status line (red, icon, ×, "1 of 2"), the refused
  position as a red dashed ghost and the element in the way outlined; stored issues as red or
  amber markers on their elements, listed from "n issues" in the floor row (an item selects the
  element and marks its list row). The text row under the canvas goes (no layout shift).
- Out of scope: V1. Three levels: the entry's element in full colour, its room at half strength
  (walls), the rest faded (faint walls, no fill, grey names); a shared wall takes the level of
  the room in scope, openings follow their wall; no hover and an arrow cursor over faded
  elements.

Remaining in step 3: lengths while dragging; handle and cursor review for columns and beams.
Decided 2026-11-21, see "Step 3, rest: handles, cursors and lengths".

## 1e: canvas messages and scope (2026-11-19)

Plan agreed on the frames artifact "Building Plan 1e Frames":

- **M2 sources.** Shared-property conflicts are never stored (core refuses such a record and asks
  at edit time), so the only stored source is the form's validation of plan rows: red only, no
  amber for now. A record that fails to load shows as a red status with ×.
- **M2 timing.** Markers after the first Save attempt, then live, like the Validation tab and the
  form's own required fields. A one-line switch if live from the start is wanted later.
- **M2 count.** The chip counts what is in scope: the room in room and element entries, the floor
  on the plan page and in floor entries.
- **Ghost lifetime.** The ghost and the outline stay with the message after the drop, until the
  next gesture, × or Esc. (Today's behaviour, message only, was fine too; this one is to try.)
- **V1 focus.** A separate `focus` input, the entry's own element (`buildingPlanModalContext
  .highlight`), so hovering a list row doesn't move the levels.
- **Refactor.** `makeAdapters` and the key lookup moved to `canvas-adapters.js` (move only), so
  `canvas-host.jsx` went from 671 to 410 lines.
- **Dialog banner.** The red banner at the top of an entry dialog (core refusing an edit made in
  the form part: a typed value, "Reset to inheritance", removing a nested row) stays as it is.
  Showing it under the refused field is a candidate for step 4. Confirmed after the M1 hand
  test, where it showed "The opening height and sill must fit the accepted wall height."
- **Nested rows (M2):** a click on an element one level below the list (a window, under the
  Walls list of a room entry) marks the nearest row the list has (its wall), from the issues list
  and from the canvas alike. Today it marks no row.

### M1: refusals in the status line (hand-tested 2026-11-19, committed)

- The status line is React now (`plan-status.jsx`, `plan-status.css.js`), over the canvas's
  bottom-left corner as before. The legacy canvas reports its hint key (`onStatus`) instead of
  building DOM. A refusal turns it red, with an icon, "1 of 2" (steps through several messages)
  and ×. One live region throughout. The row under the canvas (`.building-plan-conflict`) is gone.
- The canvas keeps the messages, since the ghost belongs to the gesture: the controller's
  `reportIssues` goes to `canvas.receiveIssues` (issues reported before the canvas exists are
  handed over), and Undo / Redo results too. Messages are grouped by text (twin faces report
  one refusal twice). The host renders what the canvas reports (`onMessages`).
- Ghost (`draw/refusal-marks.js`): read from the drag state before each preview, because core
  keeps the last allowed preview. Room move (its outline moved, with an arrow), room resize (the
  rectangle), corner (the two edges to the dragged corner, arrow), wall (the dragged line,
  arrow), opening (a box across the wall). Columns and beams don't preview, so they have none.
- Outline: the elements the shown message names (`plan-messages.js`): its subject (room, room
  face by its physical wall, physical wall, opening, column, beam), plus `roomIds` (rooms that
  overlap or stand in the way) and `openingIds` (openings a cut would remove). Floors, cuts,
  edges and vertices name nothing drawn; several derived-engine refusals carry no subject
  (for example "An opening no longer fits its wall"), so they get the ghost and the message only.
- Cleared together by the next pointer-down on the canvas, ×, Esc, or a floor tab change. Esc
  only acts on the canvas last touched, so a stale message on the plan page under a dialog
  doesn't swallow the dialog's Esc. A first Esc dismisses the message, a second one reaches the
  dialog.
- New plan token `error` (the theme's error colour). New texts `plan.message.position`,
  `plan.message.next`, `plan.message.dismiss`.
- Logic unchanged: on drop the canvas still commits the pointer's position; a refusal leaves the
  element where it was before the drag, as before.
- Tests: `tests/building-plan-refusal.test.js` (grouping, targets, each ghost, outlines, drawing,
  the canvas's message state). The editor test still finds the hint in a floor dialog. Web 310
  of 317 with the local core (the six worker tests and the numeric setters timing flake).
  Checked in headless Chromium, light and dark: a room dragged onto its neighbour shows "The
  proposed rooms overlap.", the dashed ghost with its arrow and both rooms outlined, all of it
  still there after the release, gone after Esc with the dialog still open.

After the hand test: the arrow started where the drag began, which while dragging can be behind
where the element stopped. It now starts where the element is shown at each redraw
(`refusalArrowStart`): where it stopped while the drag goes on, where it went back after the
drop. It grows as the pointer pulls past the limit and shows from 16 px. Openings got the arrow
too (along their wall). To test by hand.

Hand test (form "Building plan fixture", a floor or room entry):

1. Drag a room onto another: red status line, dashed ghost and arrow, both rooms outlined; no
   row appears under the canvas and nothing below moves.
2. Release: the room goes back; ghost, outline and message stay. Click the canvas, or ×, or
   press Esc: all three go. Esc again closes the dialog.
3. Drag a wall or a corner so it cuts an opening; drag an opening onto another: ghost and
   outline where core names the element.
4. A refusal that names several things or has twin messages: "1 of 2" steps, the outline
   follows.
5. The hint still shows with key caps; in dark mode the red reads well.
6. Undo / Redo still work; a refused one shows its message without a ghost.

### M2: findings on the canvas (hand-tested 2026-11-19, committed)

- Source: the root form's findings on plan rows, the Validation tab's list (after a Save
  attempt, then live). The root turns them into id paths from the floor (`plan-findings.js`,
  `buildingPlanFindings`) and provides them to every plan canvas below it
  (`plan-findings-context.jsx`): the plan page's and the dialogs'.
- Scope: the plan page lists the floor shown (the canvas's floor tab now reports its row id); a
  floor entry its floor; room and element entries their room (`findingScope`, from the entry's
  path).
- Drafts: a dialog's edits reach the root record only when its floor is saved, so a dialog
  drops the findings its draft has fixed since. `editor.evaluate` writes `required` and
  `errors` on each draft row; a finding whose row is gone, or whose field is now filled and
  without error, is not shown. New rows a dialog adds are not listed until saved (as in the
  Validation tab).
- Markers: one per row, red with "!", a fixed size on screen (`draw/issue-markers.js`), up and to
  the right of the element: halfway along a wall face, an opening's, column's or beam's centre,
  the top right of a room's name. A row is matched to its element by index path (every canvas
  entry carries `path`), so the plan page needs no row resolver. Floor findings have no marker.
- "n issues" (`plan-issue-list.jsx`) in the floor row's end group, with "View only" and
  Undo / Redo. The list names each finding by the rows below the scope, innermost first
  ("W1 · Bedroom" in a floor entry, "W1" in a room entry), then the field and its messages. A
  click selects the element (`canvas.selectRow`, reported as a canvas click is), a double-click
  opens its entry (`focusRow`, as a canvas double-click). Esc or a click elsewhere closes it.
- Nested rows: the list marks the nearest row it holds (`markPlanRow`): a wall in a floor entry
  marks its room, a window in a room entry its wall. Canvas clicks do the same now.
- Test page: the preview has a new form, "Building plan, required notes" (`form=plan-issues`):
  the fixture with its room and wall text notes required, built in memory. The fixture itself
  has no findings after Submit (every required plan field has a default), and a dialog won't
  save with one of its own required fields empty. Restart `preview.mjs` to get it.
- Found on the way: an exterior wall lists the same text twice, here and in the Validation
  tab. Core's contract copies a wall-face field for the outside face (`finish` and
  `finish_outside`) with the same label; the form tells them apart by the tag after the label
  ("Room side", "Exterior"), which the findings don't carry. Core's example schema also labels
  the field "Room-side finish", which is wrong on the outside copy. Proposed fix under "Open
  questions".
- Tests: `tests/building-plan-findings.test.js` (findings, scope, the draft check, items,
  markers, `selectRow`), two editor tests (no chip before Submit; a floor dialog lists the
  findings and marks the room row of the wall picked). Web 324 of 332 with the local core (the
  six worker tests and the numeric setters flake, both variants this run; they pass alone).
  Checked in headless Chromium, light and dark, on the new form: 20 issues on the plan page and
  in the floor entry, 10 in the room entry; picking a wall marks its room's row, then its own.

Hand test (form "Building plan, required notes"):

1. Before Submit: no chip anywhere. Submit: "n issues" on the plan page, markers on the walls
   and rooms of the floor shown; another floor tab shows its own.
2. Open the floor, then a room: the count narrows to the entry's floor, then room; the list
   names the rows below it.
3. Click an item: the element is selected on the canvas and its row (or its room's, its wall's)
   is marked in the list. Double-click: its entry opens.
4. Fill a note in a wall entry and save the wall: its marker and item go before the floor is
   saved.
5. Esc closes the list and not the dialog; dark mode reads well.

Outcome: works. Follow-up: the "!" a little bigger (done with V1).

### V1: scope levels (hand-tested 2026-11-19, committed)

Before V1 the canvas faded what lay outside the entry's room with transparency (rooms at 55 %,
wall lines at 35 %), but drew the thick walls in one pass at full strength, so a room entry
still showed every other room's walls fully dark ("the fading is not very visible").

- Levels (`draw/scope-levels.js`): the plan page and floor entries have none. A room entry draws
  its room and everything in it in full and fades the rest. An element entry (wall, door,
  window, column, beam) draws the element in full, the rest of its room at half strength (its
  walls, openings, columns and beams, and the room's outline; the surface and name stay), and
  fades the rest. A wall in focus is drawn whole, past this room's side of it (decided
  2026-11-19), with the openings in it. A wall shared with a faded room takes the level of the
  room in scope; an opening follows its room side.
- Focus: a new `focus` input on the canvas host, the entry's own element
  (`buildingPlanModalContext.highlight`), so hovering a list row doesn't move the levels.
- Tones, not transparency: new plan tokens, as colour mixes resolved like the others: `ground`
  (the canvas behind the rooms), `wallHalf` and `symbolHalf` (50 % over the room surface),
  `wallFaint` and `symbolFaint` (24 % over the ground), `labelFaint` (30 %). Faded rooms have
  no surface (the ground shows through), and an opening's gap there shows the ground.
  Overlapping walls don't stack.
- Thick walls in three passes (`draw/walls.js`, moved out of the legacy canvas): faded, half,
  full, so the stronger level wins at junctions.
- Names: grey for faded rooms, walls, columns and beams; faded openings keep hiding theirs.
- Cursor: a plain arrow over faded rooms and walls, also on view-only canvases; elsewhere as
  before. Faded elements already ignored hover and clicks.
- The "!" markers are larger (disc radius 9.5 px, "!" 13 px).
- Tests: `tests/building-plan-scope-levels.test.js` (levels per entry, tones, footprint order,
  faded hit test, cursor, a faded room's drawing). Checked in headless Chromium, light and
  dark: floor, room, wall and door entries; the arrow over faded areas in room and wall
  entries; no page errors.

Hand test (form "Building plan fixture", then "Building plan, required notes"):

1. Plan page and a floor entry: nothing fades.
2. A room entry: the room in full, the other rooms without surface, their walls faint and
   names grey; the wall shared with the room in scope stays dark. Arrow cursor over the faded
   part; editing in the room works as before.
3. A wall entry (from the room's Walls list): the wall dark and whole, the rest of the room's
   walls mid grey, the rest faint. Hovering rows in the Walls list still marks them on the
   canvas, without changing the levels.
4. A door or window entry (double-click it): the opening in full, its room at half strength.
5. Dark mode reads well. The "!" markers after a Save attempt are larger.

### Same label on both faces of a wall field (hand-tested 2026-11-19, committed)

Open question 3, agreed 2026-11-19.

- form0-react: the findings tag the outside copy of a wall field with the tag the form shows
  after its label, so the Validation tab, the issues list and an entry's own Validation list
  read "Finish" and "Finish · Exterior" (or "Opposite face"). Only outside copies are tagged.
  The tag comes from the plan's field state (`editor.fieldState`): the root reads it through
  an editor of the plan, made only when such a finding comes (`planSideStates` in
  `plan-findings.js`); an entry uses its own editor. The form's tag texts stay where they were
  (`buildingPlanFieldTag` in `form-renderer.jsx`, shared by the form and the lists).
- form0-core: the example's wall field is labelled "Finish" (it was "Room-side finish"),
  in `create-example.js` and `schema.json`. The test page's plan fixture comes from it.
- Tests: `locatePlanRow` and `planSideStates` in `tests/building-plan-findings.test.js`; the
  M2 editor test checks "Wall note · Exterior". Checked in headless Chromium on the required
  notes form: exterior walls list "Finish" and "Finish · Exterior"; a wall entry's Validation
  tab too.

Hand test: on "Building plan, required notes", Submit, then the Validation tab and "n issues":
each exterior wall lists "Finish" and "Finish · Exterior". In a wall entry the fields read
"Finish" with "Room side" and "Exterior" tags. Restart `preview.mjs` to get the core label.

### After the V1 hand test (2026-11-19)

V1 and the label fix work. Raised during the test, to align on:

1. **Long decimals in opening values** (a door: width 0.9000000000000001, distance from wall
   start 0.7314717950526478). Two causes. (a) A bug in core: an opening entry opened from a
   wall edits the face's copy of the opening (`face_doors`, `face_windows`), and the
   presentation only knows system fields, not those copies, so their values are shown raw
   (`toPrecision(14)` would trim 0.9000000000000001), their labels keep "(m)", and imperial
   would show metres. (b) Opening drags don't snap, so a position is whatever the pointer gave.
   `ROUND()` doesn't apply: it is a calculation builtin, and these are stored values.
2. **W3 can't be moved** ("The wall does not reach the changed room corner…", then it goes
   back). The refusal is core's `capturedBoundaryIssues` (`incomplete_boundary_binding`): after
   a room's outline changes, each of its edges must be covered by the walls bound to it. The
   first reading (the fixture's shared W3) was wrong: replayed in core, that move is accepted.
   The hand test's plan was another one (R#1 with R#3 and R#2 against its right wall, R#2
   reaching lower; R#1's bottom wall moved down to R#2's), and a rebuild of it from the
   screenshot is accepted too, also past R#2's bottom. The cause lies in that plan's history,
   so it needs the plan itself: see "Capturing a plan" below. Not decided until then. The
   hand tester couldn't reproduce it afterwards; the "Save state" button stays for next time.
3. **Name the selected element.** Only room names show on the canvas (since 1d); a selected
   wall, door, window, column or beam should show its name.

Agreed 2026-11-19: a 1 cm step; the order below; W3 decided once its cause is known.

### The selected element's name (hand-tested 2026-11-19, committed)

- A selected wall, door, window, column or beam shows its name in the selection colour, while
  names other than rooms' stay hidden. A wall's or opening's name goes beside the middle of its
  line, on the room's side, clear of the wall (`draw/selection-name.js`); a column's and a
  beam's above it, as before. A selected wall isn't named while one of its openings is the
  selection. In an entry, the element is selected, so it is named too.
- Tests: `tests/building-plan-selection-name.test.js`. Checked in headless Chromium: a wall
  entry names its wall, a dragged door is named.

### Openings on a 1 cm step (hand-tested 2026-11-19, committed)

- form0-core, a bug: a door or window entry opened from a wall edits the face's copy of the
  opening (`face_doors`, `face_windows`), which the presentation now treats as the field it
  copies (the same unit, label and conversion; `presentation.js`). The entry shows
  "Width [m]" and 0.9, not "Width (m)" and 0.9000000000000001, and imperial converts.
- form0-react: a dragged, resized or placed opening keeps its distance from the wall start and
  its width in whole centimetres (`opening-snap.js`), in the preview and on the drop alike. The
  step is taken in metres along the physical wall, where the values are stored.
- form0-core: the canvas controller stores an opening's width and distance from the wall start
  to the millimetre (ratios times the wall's span carry float noise), kept within the room
  side's portion of the wall.
- Existing values aren't changed until the opening is moved or resized.
- Tests: `tests/building-plan-opening-snap.test.js` (both directions along the wall, a move
  keeps the width, a resize, the ends of the room side); core
  `tests/building-plan-measures.test.js` (the face copies, millimetres). Core's building plan
  tests 613 of 613; web 344 of 350 (the six worker tests). Checked in headless Chromium: a
  dragged door reads width 0.9 and distance 1.1 in its entry.

Hand test (form "Building plan fixture"):

1. Select a wall, a door, a window, a column and a beam on the plan page or in a floor entry:
   each shows its name in blue; clicking elsewhere hides it. Wall and door entries name their
   element.
2. Drag a door along its wall, resize it from an end, add a new window: in their entries,
   "Width [m]" and "Distance from wall start [m]" show whole centimetres.
3. Dark mode reads well.

### Free walls and room contents (2026-11-19, to align)

Raised at the hand test of the two units above. Agreed: free walls lock to horizontal and
vertical only; a free wall's centreline stays inside its room (its ends may touch the outline);
a room edit that would leave one of its free walls outside is refused, naming it; free walls are
drawn by their centreline; a free wall's two sides are tagged "This side" and "Other side";
columns after free walls; beams wait for step 6. Order: the fading fix, free walls inside their
room and drawn by their centreline, selection as a whole with the wall's own side marked,
snapping, columns.

Found while checking: core accepts a free wall drawn outside its room (the canvas only lets a
drawing start inside the room, and keeps its ends within the room's bounding box, not its
outline), one moved outside, and a room shrunk past its free wall. A free wall has a single row
(its drawn face; the thickness goes to one side); the row holds both sides' answers (plaster on
this side, and "Opposite face"). Core runs two geometry engines today, and the derived one
replaces the current one at "the switch" (4f-2, planned in the core redesign track,
`reform-backend-nestjs/docs/building-plan-derive-step-3-item-4.md`).

Raised next, to think through as a whole before any core change: when a room wall moves, the
free walls, columns and beams touching it should follow it (a beam lengthens or shortens),
unless something would end up outside the room.

**Room contents: rules (agreed 2026-11-19).** For everything a room holds: free walls, columns,
beams (later objects); doors and windows stay on their wall as today.

1. Ownership: an element belongs to its room, lies inside its outline (touching it is allowed),
   and no edit may leave it outside: the edit is refused, naming the element. For columns, the
   outline is widened to include the room's own walls, so a column may sit in them (decided
   2026-11-20, unit 3).
2. Attachment from contact (decided): whatever touches a wall is attached to it (a free wall's
   end, a column's side, a beam's end); nothing new is stored, core finds the contacts when an
   edit starts; snapping makes contacts exact.
3. What moves: what isn't attached keeps its place relative to the parts of the room that don't
   move, and moves with the room when the whole room moves; what is attached follows its wall (a
   free wall's end, so the wall gets longer or shorter; a column; a beam's end, so the beam
   lengthens or shortens); a free wall touching a moving free wall follows it too; at a corner
   move, attached points keep their relative position along their wall (decided). Then rule 1.
4. Splits, rejoins, removals: nothing to update (contacts are derived).

Checked on both engines (probe, the fixture's first bedroom): moving its left or right wall
leaves a window on the top wall, a column and a free wall where they were (the column's stored
fraction of the room's box is rewritten so it stays put); moving the whole room moves all three
with it. So the "relative to the room" part of rule 3 is today's behaviour; what is new is
attached contents following their wall, and rule 1.

Where and when (decided): in the derived engine, before the switch (today's engine retires at
4f-2 and is not changed); tested with `engine=derived` on the test page. Columns and beams keep
their stored fractions: core works in metres and rewrites them (as checked). No storage format
was planned for columns; step 6 only proposes one for beams on walls.

**Plan of work (2026-11-19).** In form0-react first, since none of it depends on the engine:
(1) a free wall selected as a whole, its sides tagged "This side" and "Other side"; (2)
snapping for free walls (horizontal and vertical, pulls to corners, ends and lines, the 1 cm
step, kept inside the room's outline while dragging; core's interaction helper and the canvas);
(3) columns, the same. Then the derived engine: (4a) free walls drawn by their centreline and
kept inside their room (rule 1, room edits included); (4b) attached contents follow their wall
(rules 2 and 3). Attachment relies on exact contact, which (2) and (3) give, so they come first.
Added after the unit 2 hand test, for 4a: a free wall's end on a room face, or on another free
wall's side, is cut along it (no triangle at an angle).

### A free wall selected as a whole (hand-tested 2026-11-19, committed)

- Canvas: a selected free wall (not a room's side nor a Split portion of one) has its body
  outlined (1.5 px), its own side (the line it was drawn along, the row's side) as a 4 px line,
  and its name on that side, away from its body. Room walls are selected as before.
- Form: a free wall's side fields are tagged "This side" (the row's) and "Other side" (the copy
  for the side across), in the entry, its Validation tab and the plan's findings. Room walls
  keep "Room side", "Opposite face" and "Exterior". The row is told by its model's free path
  (`editor.resolveRow`); the findings get it from `planSideStates` (`freeWall`). New texts in
  `plan-text.js` (`plan.side.this`, `plan.side.other`).
- A free wall's physical-wall fields (its thickness) read "Shared physical wall", though
  nothing shares it. Agreed 2026-11-19: no tag there (hand-tested 2026-11-19, committed;
  `buildingPlanFieldTag` in `form-renderer.jsx`).
- Tests: `tests/building-plan-selection-name.test.js` (a selected free wall),
  `tests/building-plan-findings.test.js` (`freeWall`). Web 346 of 353 (the six worker tests and
  the numeric setters flake). Checked in headless Chromium, light and dark: a wall drawn in a
  room entry, then its own entry ("Plaster" with "This side" and "Other side").

Hand test (form "Building plan fixture"): in a room entry, draw a free wall and select it (the
whole wall outlined, the drawn side heavier, the name on that side); select a room wall (as
before); open the free wall's entry ("This side", "Other side" on the plaster fields).

### Unit 2: free wall snapping (hand-tested 2026-11-19, committed)

Agreed 2026-11-19: on a locked line the lock wins (a corner off the line doesn't bend the wall);
a whole free wall is pulled by its ends only (not laid flat against a parallel room wall); the
snapping lives in core so every host shares it; no mockups.

- form0-core: `free-wall-targets.js` (what a free wall is pulled to, from the canvas snapshot:
  the room's outline; corners and ends, and lines, in its room: the room's corners and faces,
  other free walls' bodies and ends, columns; corners and ends anywhere on the floor to line up
  with) and `free-wall-snapping.js`:
  - an end (drawing, or dragging one): horizontal or vertical with the other end within reach
    (8 px, held to 13 px, as the other pulls); locked, it slides along the line, stops on a line
    it reaches, else lines up with a corner or end (a guide), else takes the 1 cm step; unlocked,
    a corner or end, else a line, else lining up per axis, else 1 cm; it never leaves the room's
    outline (it stops where it would, on the step along that face when the face is straight);
  - a whole free wall: keeps its direction; an end meets a corner or end, else a line, else its
    ends line up, else its first end takes the 1 cm step; it stops where it would leave the room.
  - Alt, or snapping off: only the 1 cm step and the room.
  - `createBuildingPlanInteraction` gains `snapFreeWallEnd` and `snapFreeWallTranslation`, with
    the same hold and guides as the other pulls.
- form0-react: the canvas draws, drags an end of and moves a free wall through them
  (`snapFreeWallPoint`); the guides show as for rooms. Room walls and Split portions are as
  before.
- Tests: core `tests/building-plan-free-wall-snapping.test.js` (7; in the test script), web
  `tests/building-plan-free-wall-snapping.test.js` (2). Core 620 of 620; web 349 of 355 (the six
  worker tests). Checked in headless Chromium on the derived engine: a wall drawn 6 px off level
  stays level with a guide along it and stops on the room's face (3 m).

Hand test (form "Building plan fixture", a room entry):

1. Draw a free wall nearly level or plumb: it locks, with a guide; pass the room's face: it stops
   on it; stop short of nothing: whole centimetres (its entry).
2. Draw towards another free wall or a column: the end meets its side or corner.
3. Unlocked (diagonal): an end near a corner takes it, near a face lands on it; near a corner of
   another room it lines up (guide).
4. Drag an end, then move the whole wall: the same pulls; it can't leave the room.
5. Alt while drawing or moving: no pulls, still whole centimetres and inside.
6. The free wall entry: "Thickness [mm]" has no tag.

**Columns (raised 2026-11-19, for unit 3).** A column against a wall can sit in several ways:
its centre on the wall's centre line, or one of its sides flush with either face of the wall.
Open: a single-choice system field on the column row for this, and whether the canvas offers a
way to choose it. Decided 2026-11-20: see "Unit 3: columns" below.

**After the unit 2 hand test (2026-11-19).** Works. Raised, none of it for this unit:

- Moving one of the room's walls leaves a free wall where it is. By rule 3, a free wall touching
  the moved wall follows it (its end moves, so the wall gets longer or shorter): that is 4b. One
  that doesn't touch it keeps its place. Moving the whole room moves it (checked on both
  engines).
- A column snaps by its centre: unit 3, with the placement options above.
- A diagonal free wall ending on a face leaves a triangle with no wall: core builds a free wall's
  body with square ends, so at an angle one corner touches the face and the other stops short of
  it (or goes into the room's wall). Snapping makes it visible, since ends now land exactly on
  faces. For 4a, where the body changes anyway: an end on a room face, or on another free wall's
  side, is cut along it. To check then: whether that changes an exported value (the two sides of
  a diagonal wall would have different lengths).
- The wall is drawn along one of its faces, with its body to one side, not centred on the line
  drawn: drawing by the centreline is 4a, as agreed.

### Free walls fading in their own room (hand-tested 2026-11-19, committed)

A free wall's footprint bounds no room (core gives it no `roomIds`), so V1 drew it faded in its
own room's entry and in its own wall entry, with the arrow cursor over it. A footprint now counts
as part of the room when the room has a face on it (`draw/scope-levels.js`). Test: a case in
`tests/building-plan-scope-levels.test.js`; checked in headless Chromium (a wall drawn in a room
entry, then its own entry).

### Remove confirmation shortcuts (hand-tested 2026-11-19, committed)

Alt+Q, Alt+Y and Escape in "Remove this entry?" only worked while focus was inside it. A click on
its backdrop (or anywhere on the page behind) left focus outside, and the shortcuts did nothing;
reproduced from a room entry's Walls list. The dialog now takes its shortcuts at the window level
while it is open, ahead of the form's, and a press on its backdrop keeps focus in it. Test:
`tests/repeatable-remove.test.jsx`.

Hand test: draw a free wall in a room entry (it shows dark, also in its own entry); open "Remove
this entry?" from any list, click its backdrop, then Alt+Q (it closes), again and Alt+Y (the row
goes).

### Unit 3: columns (hand-tested 2026-11-20, committed)

Today (read 2026-11-20):

- A column is a rectangle square to the page. There is no rotation: core's `transactions.js`
  reads `column_rotation_deg`, but no schema declares it.
- "Place Column" places it on a press; Select drags it. Both keep its centre inside the room's
  bounding box, and within reach of a room face put the centre on the face. Room outlines are the
  inner faces and walls go outward, so half the column ends up in the wall, by accident. No
  rounding.
- The drag preview is the canvas's own (`column.preview`), not core's `previewElement`.
- Core checks nothing for columns (`element-operations.js` stores them).
- `column_wall_segment_index` and `column_wall_ratio` are written by the canvas and exported;
  core reads neither. The index points into the points of a wall that isn't recorded, so it is
  0 or −1.
- Wall bodies include their corner pieces (separate footprint polygons).

Decided:

- **Against a wall, three placements:**
  - flush inside: a side on the room face;
  - centred on the wall's midline: only where the column is no wider than the wall across it (a
    30 cm column in a 20 cm wall would stick out of the far face);
  - flush with the far face: the column fills the wall and stands into the room by the rest of
    its depth.
- **Rule 1 for columns:** inside the room plus its own walls' bodies (corner pieces included), so
  a column may sit in its room's walls, up to their far face. Columns already stored with their
  centre on a face stay valid.
- **For now the position says it all (option B):** the placement is chosen by dragging, where the
  pulls catch each one. No new field yet.
- **Follow-up** (step 6 for the data, 4b for the engine):
  - a single-choice system field on the column row for the placement;
  - later, a canvas command to change it;
  - core keeps the placement when the wall's thickness changes and when the column's size
    changes (the flush side, or the centre, stays put).
- **No overlaps:** a column doesn't overlap another column, a door or a window; it may touch them.
  It may be attached to room walls, free walls and beams. Details still to confirm: see "To
  confirm" below.
- **Pulls, in order:**
  1. a corner into a corner: the room's corners, free walls' corners and ends, other columns'
     corners;
  2. otherwise, per axis, a contact: a side flush with a line it is next to (room faces, free
     wall sides, other columns' sides, the far faces of its room's walls, the jambs of doors and
     windows), or its centre on a room wall's midline; on a diagonal face, the nearest corner goes
     onto it;
  3. otherwise, per axis, lining up with a guide: its sides with corners and ends anywhere on the
     floor, its centre with other columns' centres (a structural grid);
  4. otherwise the 1 cm step, on the column's sides (its top-left corner), so distances to faces
     are whole centimetres.

  Positions that don't fit (outside the room and its walls, or overlapping) are skipped; a drag
  stops where the column would leave or overlap. Alt: no pulls, still the 1 cm step, inside and
  clear. Against a diagonal face a column meets it with a corner (no rotation).
- **Core refusals** go into 4a, with free walls: a column leaving its room and walls, or
  overlapping a column or an opening, from any edit (room, wall and opening edits, typed sizes
  included). Unit 3 keeps columns inside and clear on the canvas only, as unit 2 did for free
  walls.
- **Legacy wall fields** keep their meaning: segment 0 and the centre's position along the room
  wall the column touches or sits in, else −1 and 0. They are kept while they carry useful
  information in the export, and reviewed with the other system fields
  (`reform-backend-nestjs/docs/building-plan-v2-system-fields.md`, "Review points").
- **Exported values:** only `column_center_u` and `column_center_v` (and the legacy wall fields)
  of columns placed or moved change, with the same meaning. No new fields. Existing columns are
  untouched until moved.
- **Mockups:** none for this unit (no new control). The canvas command, with the field, will need
  one.

Overlaps in detail (agreed 2026-11-20):

- An opening's box runs across its wall, from face to far face, between its jambs. A column may
  touch a jamb (the jambs pull its sides). A column flush inside that stands across the opening
  counts as an overlap, since it would block it.
- Free walls hold columns like room walls: a column may sit in a free wall and stand out on both
  sides, since both sides are its room.
- Beams: no check (a beam passes over a column; beams wait for step 6).
- The opening side of the rule (an opening dragged onto a column): on the canvas with the
  placing unit, in core with 4a.

Placing (agreed 2026-11-20):

- Today, on web and mobile alike, a tool stays armed. A click or tap creates a column, door or
  window where it went down, with no preview (openings at their default width), and Select
  adjusts it afterwards. Free walls and beams are drawn by press, drag and release.
- Proposed first: the press starts the element, the drag adjusts it, the release creates it.
  Not taken: creating on release feels odd, and an opening released off a wall would be lost.
- Maintainer's proposal: the tool button brings up a faded preview (a ghost) that snaps as
  agreed, and a click places it. For openings, a pointer inside a room, off a wall, shows that it
  can't go there. Open: how mobile keeps the same behaviour, so nothing is learnt twice.
- Proposed next: a ghost on the web, and on touch a ghost moved like any element, then ✓. The
  maintainer found the touch part still odd and proposed selecting first, then adding: see
  "Placing: select, then add" below.

Placing: select, then add (maintainer's proposal, refined and agreed 2026-11-20):

- Set aside: a ghost that follows the pointer. It needs hover, so touch would need a flow of its
  own (place the ghost, then ✓), which still felt odd.
- **The same on web and mobile:** select where the element goes, then add it.
  - Doors and windows: select a wall, and the tool adds the opening there.
  - Columns (beams at step 6): select a room, and the tool adds the element there.
  - Afterwards the new element is selected, and is moved and adjusted as usual, with the pulls.
- **Insertion mark:** the click or tap that selects a wall or a room also leaves a mark where it
  landed: a short tick across the wall (on the 1 cm step along it), or a small cross in the room.
  Clicking another spot moves it. The element is added at the mark, which answers "where on a
  wall that already has two openings".
- **Without a mark** (selected from a list, or the entry's own room): an opening goes in the
  middle of the wall's largest free stretch, a column at the room's centre (a point inside an
  L-shaped room).
- **When it doesn't fit at the mark:** a door or window slides along the wall to the nearest
  stretch that fits (within the room side, clear of openings and columns); a column moves to the
  nearest place inside and clear; if there is none, nothing is added and the status line says why
  ("No room for a door on this wall").
- **A column with a wall selected:** "Add column" works there too and adds it flush inside
  against that wall at the mark (the wall's room is known). Otherwise it needs a room selected.
- **No ghost for now.** A preview at the mark while hovering a tool button (web only) is left to
  look at after the hand test. No prototype: the steps reuse selection, and the mark is checked
  at the 3b hand test.
- **The tools become commands** for doors, windows and columns (beams at step 6): one element
  per press, no armed mode. A tool is enabled only with the selection it needs; its tooltip and
  the status line say what to select. Each keeps an Alt+Shift shortcut, so on the web it is a
  click and a key. Rooms, free walls, Split, Rejoin and Pin stay drawing modes.
- **Core decides, hosts draw:** core works out the element to add from the selection and the
  mark (the free stretch, the clear place, or the refusal), so both canvases add elements the
  same way. On mobile the commands sit with the selection's actions in the bottom sheet (step 5).
- **Trade-off:** two actions per element (select, then add) where the ghost needed one click; a
  row of columns is slower. A Duplicate command could help later.
- **Order:** unit 3 snaps columns (moving them; placing stays as today until 3b); 3b brings
  select-then-add to columns, doors and windows on the web, with the canvas side of the
  opening/column overlap; mobile adopts it with step 5.

**Core's rule for columns, found while building (asked 2026-11-20).** Core already refuses a
column whose centre is outside its room's outline (`model.js`, `invalid_room_element`, shared by
both engines), and the blueprint limits `column_center_u` and `column_center_v` to 0..1 of the
room's box. Flush with the far face, a 30 cm column in a 20 cm wall has its centre in the wall,
so with today's core only flush inside works fully: in a wall, only as far as the centre stays in
the room (the far face for a column deeper than twice the wall; centred never). Decided: keep
core's rule until 4a. Unit 3 stays canvas-only, the snapping carries core's rule as one marked
check (`centreRegion` in `column-targets.js`), and 4a changes core's rule to the room and its
walls, widens the u/v range, and drops that check.

Unit 3 as built (2026-11-20):

- form0-core:
  - `column-targets.js`: what a column is pulled to and kept clear of, from the canvas snapshot:
    the free wall targets in its room (the column itself left out: `freeWallTargets` takes a
    `columnId`), its walls' bodies (far faces, ends, corner pieces) and midlines (`axisPoints`),
    the openings' boxes (`physicalOpenings`, reaching 1 mm past both faces, so a column flush
    inside across an opening overlaps it and one touching a jamb doesn't), other columns'
    rectangles and centres; the region (the outline and its walls' bodies) and core's centre
    rule.
  - `column-fit.js`: whether a column fits (its centre in the room for now; its outline inside
    the region, cut where it meets the polygons' edges; clear of other columns and of openings
    by more than 0.1 mm, above the canvas's rounding); where a drag stops (as far as it goes,
    then sliding along what stopped it); the nearest place that fits for a placement (flush
    against nearby lines, then rings of 5 cm, within 2 m).
  - `column-snapping.js`: the pulls in the agreed order (a corner into a corner; per axis a side
    flush with a line beside it or the centre on a midline, a corner onto a slanted line; per
    axis lining up, sides with corners and ends on the floor, centre with other columns'
    centres; per axis the 1 cm step on its sides). The first offer that fits wins; else the drag
    stops, or the placement goes to the nearest fit; Alt keeps only the step and the fit.
  - `createBuildingPlanInteraction.snapColumn(centre, { roomId, columnId, width, height, from,
    zoom, bypass })`: the same reach and hold as the other pulls (8 px, held to 13), the guides
    shown as for rooms. Null when the column fits nowhere near. About 0.7 ms a call on the
    fixture.
- form0-react:
  - `src/building-plan/column-placement.js`: `snapColumnCentre` (through core; with an older
    core, as before: the room's box and the centre onto a nearby wall line) and
    `columnWallValues` (the legacy wall fields: the room wall the column stands against, within
    1 mm, or in; the segment and where its centre falls along it; else -1 and 0).
  - Legacy canvas: placing ("Place Column", still a click until 3b) and dragging go through
    `snapColumnPoint`. A click that wobbles less than 3 px doesn't move a column (before, any
    move did, and with the step it would now rewrite its position).
- Tests: core `tests/building-plan-column-snapping.test.js` (11, in the test script): targets,
  the step, against a wall, corners, a drag stopping, columns touching, openings, placing,
  lining up, Alt, the hold. Core 631 of 631. Web `tests/building-plan-column-snapping.test.js`
  (3): placing with the legacy fields, dragging (a wobble, past the wall), the fallback. Web 352
  of 358 (the six worker tests).
- Checked in headless Chromium (a room entry of the fixture, derived engine): a column clicked
  near the right face lands flush inside (4.85 m, wall segment 0, ratio 0.33); near the top-left
  corner, into it (0.15, 0.15); dragged past the right wall, it stops with its centre on the face
  (5.0 m); the others on whole centimetres. No page errors. Core accepts all of them.

Found while checking: a column filled with the wall's tone read as a notch in the wall when flush
against it; `interaction.js` in core is 397 lines (371 before).

**After the unit 3 hand test (2026-11-20).** Works. Raised, and what was done:

1. **A column vanished when its width or depth was typed in its entry** (a bug in core, also on
   beams). The row's position fields are geometry, not plain values, so `transactions.js` sent
   the edit without them and the element lost its position (a beam its ends); the canvas skips an
   element without one. Fixed: an edit without the position fields keeps the element where it is.
   A beam's typed width and depth never reached it at all (only its ends were rebuilt); fixed on
   the way. Test: core `tests/building-plan-element-edits.test.js` (2, in the test script).
2. **A column in a room's corner: moving that corner inwards is refused.** Core's rule 1 (the
   column would be left outside: `invalid_room_element`). Moving it outwards is accepted, and
   the column stays where it was, out of the corner. Both are 4b: a column touching both walls
   is attached and follows the corner. The refusal's text is generic ("Keep structural elements
   inside their room…"); naming the element is 4a.
3. **A column couldn't centre on a free wall.** The midlines were only the room's own walls'.
   Now every wall of its room, free walls included (`axisPoints`, the centre of a free wall's
   body). Centred on a free wall, a column stands out on both sides, its centre in the room, so
   core accepts it today. Test: a case in core's column snapping test.
4. **Columns drawn with their diagonals** (agreed): outline and both diagonals in the wall's
   tone (following the scope levels), on the room's surface, the outline in the accent when
   selected (`drawColumnSymbol`). Checked in light and dark.
5. `interaction.js` stays as it is for now (agreed).

Core 634 of 634; web 352 of 358 (the six worker tests). Checked in headless Chromium: a column's
width typed in its entry (0.5) keeps its centre and shows wider.

Hand test (form "Building plan fixture", a room entry):

1. "Place Column" near a face: it lands flush inside. Near a corner: in the corner. In the
   middle: its sides on whole centimetres. Near a door: beside its jamb, never flush across it.
2. Drag a column: it is pulled flush to faces, other columns and jambs, lines up with another
   column (a guide), and stops at walls and other columns; past a wall, its centre stops on the
   face (core's rule until 4a). A 50 cm column (set its width and depth in its entry) can go
   flush with the far face of a 20 cm wall.
3. Alt while dragging: no pulls, still whole centimetres, still inside and clear.
4. A click on a column (without dragging) doesn't move it; double-click opens its entry.
5. Free walls still snap to columns' sides and corners.

**Second check of unit 3 (2026-11-20).** The fixes above work (hand-tested). Raised:

1. **A column's fill: see-through** (done, `e45e9a5`): 55 % opaque, so what lies under it shows
   while it is placed or moved.
2. **A typed width or depth can take a column out of its room** (core accepts it while the centre
   stays in), and the column can't then be dragged back to the same place (the canvas holds the
   whole column inside). Decided: 4a, where core refuses a typed size that takes a column out of
   its room and walls; with 4b keeping the flush side put, a wider column grows away from its
   wall.
3. **A selected free wall highlights one face**, as room walls do (its drawn side, heavier, for
   "This side"); with a column centred on it, that reads oddly. Proposed for 4a, where free walls
   are redrawn by their centreline: a free wall highlighted as a whole on hover and selection, and
   "This side" shown only in its own entry, where its fields carry the tags.

The canvas host is split (move only, `f3da7e0`): `canvas-host.jsx` keeps its state, effects and
layout; `canvas-host-mount.js` creates the controller and the canvas, `use-plan-history.js` holds
Undo / Redo, `use-plan-tools.js` the toolbar and zoom handlers.

### 3b: select, then add (hand-tested 2026-11-20, committed)

Agreed details (2026-11-20): commands waiting for a selection look unavailable but keep their
tooltip, and pressing one says what to select (status line, not red); the mark only in room
entries (the only canvases with these commands); the canvas host split first.

- form0-core:
  - `opening-stretches.js`: the free stretches of a wall face's segment, past the openings in its
    physical wall (from either side) and the columns standing against it (within 1 mm) or in it;
    a face's ratios to metres along its physical wall and back.
  - `element-placement.js`: `placeBuildingPlanOpening` (centred on the mark inside the stretch
    holding it, else the nearest one wide enough; without a mark, the middle of the widest; its
    start on whole centimetres along the physical wall, kept in the stretch; null when none is
    wide enough) and `placeBuildingPlanColumn` (flush inside against the selected wall at the
    mark, on the room's side of a room wall, on the nearer side of a free wall; else at the mark;
    else at the room's centre; then the column pulls and the nearest place that fits).
  - Exported, with `buildingPlanOpeningStretches`, from `index.js` and `browser.js`: plain
    functions of the canvas snapshot (`interaction.js` unchanged).
- form0-react:
  - `insertion-mark.js` and `draw/insertion-mark.js`: in a room entry, a click (no drag) on one
    of the room's walls leaves a short accent tick across it (through its body, a little into the
    room, on the 1 cm step along it); a click on the room's floor, a small accent cross. Cleared
    by a drag, another selection (canvas or list), a tool change, or adding. A click on the room's
    floor in its entry now clears the selected element (before, it kept it, and a door would have
    gone in a wall selected earlier).
  - `add-elements.js`: "Add door", "Add window", "Add column" through core; the new element is
    created and selected. A door or window needs a selected wall; a column with a selected wall
    and no mark (a Walls list row) goes against the middle of that wall. Nowhere to go: a red
    status message ("No room for a door on this wall", "… a window on this wall", "No room for a
    column here").
  - Toolbar: Door, Window and Column are commands now ("Add door", "Add window", "Add column", the
    same Alt+Shift keys), not modes; no tool stays armed. Door and Window without a selected wall:
    `aria-disabled`, dimmed, the tooltip "Select a wall to add a door", and pressing one shows it
    in the status line until the next press (`showHint`). The host follows the canvas's selection
    (`setSelected`) for that.
  - `opening-clear.js`: a dragged or resized door or window stays between the columns against
    its wall (the stretch holding it, columns only; core refuses an opening dropped on another and
    says why), on whole centimetres.
  - New texts in `plan-text.js` (`plan.tool.*`, `plan.add.*`).
- Not changed: the legacy canvas's own modes for placing (its DOM toolbar, unused here), mobile
  (step 5).
- Tests: core `tests/building-plan-element-placement.test.js` (7, in the test script); web
  `tests/building-plan-add-elements.test.js` (6). Core 641 of 641; web 358 of 364 (the six worker
  tests).
- Checked in headless Chromium (Bedroom's room entry): "Add door" with nothing selected is dimmed
  with "Select a wall to add a door", and pressing it says so; a click on the right wall leaves
  the tick and "Add door" adds a door centred on it; a click on the floor, then "Add column", puts
  a column there; a click on the left and right walls, then "Add column", puts columns flush
  against them; "Add window" on the short wall holding a door: "No room for a window on this
  wall"; the new door dragged towards a column stops against it. No page errors.

Hand test (form "Building plan fixture", a room entry):

1. Nothing selected: "Add door" and "Add window" are dimmed, their tooltips say to select a wall,
   pressing one (or Alt+Shift+D, Alt+Shift+I) says it in the status line. "Add column" adds a
   column in the middle of the room.
2. Click a wall: a blue tick where you clicked. "Add door": a door centred there. Click elsewhere
   on the wall: the tick moves. On a wall with openings, near one: the new one goes beside it.
   Where nothing fits: a red message, nothing added.
3. Click the floor: a small blue cross. "Add column": a column there (pulled to what's near).
   Click a wall, then "Add column": flush against it at the tick.
4. A wall selected from the Walls list (no tick): "Add door" goes in the middle of its widest free
   stretch, "Add column" against the middle of the wall.
5. Drag or resize a door along its wall towards a column: it stops against it.
6. Undo removes what was added in one step. The tools no longer stay armed.

**After the 3b hand test (2026-11-20).** Works. Raised: the tick stayed where it was while its
wall (a room wall or a free wall) was dragged, and went only on release. Now a drag or resize
takes it away as soon as it starts (`gestureMoved`, checked on each pointer move). Checked in
headless Chromium: the tick shows after a click on a wall and is gone while the wall moves.

### 4a-1: columns in core (hand-tested 2026-11-20, committed)

4a split (agreed 2026-11-20): 4a-1 columns in core; 4a-2 free walls kept inside their room; 4a-3
free walls by their centreline, ends cut along faces, highlighted as a whole (perhaps in a new
chat).

Decided (2026-11-20): reading a record stays permissive and the rule is checked on edits (records
aren't launched yet, so no care for old ones beyond that); the u/v limits dropped; no handling for
old columns; names in the canvas's style for codes: "C#1" (and "B#1"), not "C1", consistent with
F#1, R#1, W#1.

- form0-core:
  - `room-contents.js`, `columnPlacementIssues`: on every derived edit (in
    `derivedCandidateIssues`), each column of the edited floors must lie inside its room plus the
    room's own walls (corner pieces included) and touch, not overlap, another column or a door or
    window (flush inside across an opening counts, as on the canvas; touching within 0.1 mm). The
    shapes come from core's footprints at one unit a metre, checked with unit 3's
    `columnTargets` and `columnClash` (new in `column-fit.js`: what a column runs into; the
    targets now carry the other columns' and openings' ids). Refusals: `column_outside_room`
    ("Column C#1 would leave its room."), `column_overlap` ("Column C#2 would overlap column C#1.",
    "Column C#1 would overlap Shared door."), the column as subject, `columnIds` or `openingIds`
    for what it runs into; a pair is reported once, from the column the edit changed.
  - `model.js`: the shared check no longer asks a column's centre to be in its room (still a
    finite position and positive sizes), so a record with a column in a wall reads. Today's engine
    has no column rule of its own any more (see "After the 4a-1 hand test", point 2).
  - The canvas's temporary centre check is gone from `column-targets.js`: flush with the far face
    and centred on a midline are offered, a drag past a wall stops at its far face.
  - Blueprint: `column_center_u` and `column_center_v` have no limits (a centre in a wall falls
    outside the room's box). Stored values unchanged; the generated system fields of every plan
    form lose `min: 0, max: 1` there.
  - Default names: new columns "C#1", beams "B#1" (a stored default, as agreed).
- form0-react: a column's fractions are no longer clamped to 0..1 when placed or dragged
  (`columnRatios`); a refusal outlines the column in the way (`columnIds` in `plan-messages.js`).
- Tests: core `tests/building-plan-room-contents.test.js` (6, in the test script): in the wall up
  to the far face, past it, over a column, a door, a wall moved in, a typed width, today's engine;
  column snapping tests on the three placements; default names. Core 647 of 647 (and the whole
  `npm test`); web 358 of 365 (the six worker tests and the numeric setters flake).
- Checked in headless Chromium (Bedroom's entry): a column added against the right wall and dragged
  past it stops flush with the far face, 10 cm in the room; in its entry, a width of 0.8 m shows
  "Column C#1 would leave its room." at the top. In core: such a column is stored with
  `column_center_u` 1.01, reads back, and the form finds nothing to flag.

**After the 4a-1 hand test (2026-11-20).** Works. Raised, and what was done:

1. **A column wider than its wall, centred on it** (agreed): a column centred on one of its room's
   own walls may stand out of it on both sides, into the next room or outside, along the wall's
   length (`straddles` in `column-targets.js`, `straddleStrips` in `column-fit.js`); still clear of
   other columns and openings. Core's check reads the walls' midlines like the canvas
   (`room-contents.js`). Tests: core snapping and room contents.
2. **"Keep structural elements inside their room…" for a column touching a wall's exterior face**
   (in the room entry, then on saving the entries). Cause, traced in the browser: an entry
   previewing its unchanged row sends an empty batch, which `isDataBatch` doesn't take (it needs
   one operation at least), so it goes to today's engine even on the derived one; the old centre
   rule kept there for `engine=current` refused the column standing in the wall. Fixed: today's
   engine has no column rule of its own any more (it retires at the switch; the canvas keeps
   columns in place). Test: an empty batch with a column in a wall. Noted: the test page
   rebuilds only when form0-react's source changes; after a core-only change, restart
   `preview.mjs`.
3. **Columns' and beams' width and depth in mm** (in for imperial), like a wall's thickness:
   `building-plan-measures.js` (`thickness` kind); stored values unchanged; column height and beam
   length stay in m.
4. **A typed value's refusal shows at the top of the entry**, not like the canvas's messages.
   Agreed for step 4 (typed values): the message under the refused field, and in the entry's
   canvas status line (red, the element outlined); the top banner goes.
5. **A wall moved into a column is refused**: in 4b a column touching or standing in the moved wall
   follows it; a free-standing one it would pass still blocks the move (rule 1).

Core 647 of 647 (and the whole `npm test`); web 359 of 365 (the six worker tests). Checked in
headless Chromium: a column added at the right wall, dragged out to its far face, its entry saved
unchanged, the room entry saved: no message.

**Second round (2026-11-20, hand-tested, committed).** Raised and done:

1. **Its centre where wall midlines meet**: the corners, T-junctions, and where a free wall meets
   a wall (`junctions`, in the new `column-wall-targets.js`, with the room's walls' midlines);
   a pull of the same rank as a corner into a corner. A column centred there may stand out past
   the walls (the room walls' midlines are carried on to those points, `straddles`).
2. **A column's face flush with a wall's interior face, from inside the wall**: in the wall, its
   room-side face on the wall's interior face; as deep as the wall it stays inside it, deeper it
   stands out past the exterior face (along the wall's length). `faces` (each room wall's interior
   face and the side its body lies on); the side-to-face pull already offered it, the fit now
   allows it (`allowances` in `column-fit.js`, replacing the strip of the first round).

Core 648 of 648; web 359 of 365 (the six worker tests). Checked in headless Chromium: a column
dragged into the right wall stops with its room-side face on the interior face (x 5.15 m, 10 cm
outside); one dragged onto the corner centres where the two midlines meet (5.1, −0.1), standing out
of both walls; no message.

Hand test (form "Building plan fixture", a room entry):

1. Drag a column into a wall: it catches flush inside, centred (a column no wider than the wall,
   e.g. 20 × 20 cm), and stops flush with the far face; its symbol shows over the wall.
2. In its entry, type a width or depth that takes it past the far face: refused, "Column C#… would
   leave its room."; one that fits: accepted.
3. Move the wall a column stands against inwards past it (the room's corner or face): refused,
   naming the column; a door dragged onto a column stops (3b); a new column is named "C#n".
4. After Submit, no finding on a column standing in a wall.

### 4a-2: free walls kept inside their room (hand-tested 2026-11-20, committed)

Found first (probe on the derived engine, Bedroom): a free wall drawn from (3, 1) to (7, 1) across
the right face, one moved out, and the right face moved in by 50 cm past a wall ending on it were
all accepted, and `validate()` found nothing.

Decided (2026-11-20):

- D1: the line checked is the one the wall is drawn by, today its stored face path (`freePath`),
  the line the canvas keeps inside; 4a-3 switches the check to the centreline in the same commit
  that draws by it. Checking the centreline now would refuse what the canvas draws: a diagonal
  wall snapped onto a face (at 45°, 20 cm thick, its centreline end is 7 cm past it, for half the
  drawing directions) and one drawn flat along a face with its body outwards. The whole body
  inside would refuse every diagonal wall ending on a face until 4a-3 cuts its ends.
- D2: until 4b, a room wall a free wall touches can't be moved inwards (refused, naming it), and
  moved outwards it leaves the free wall short of the face, as with columns.
- D3: `free_wall_outside_room`, "Wall W9 would leave its room." (`wall_label`, else `autoLabel`,
  as the canvas names it); the subject is the wall's row (`room_face`), so the canvas outlines it;
  one issue per row (a wall drawn with turns has a row per run, W9 and W9.1).
- D4: an exact test: each segment of the line, cut where it meets the outline or passes one of
  its corners, lies inside or on it piece by piece (across an L-shaped room's notch is refused
  even with both ends inside); within 0.1 mm of the outline counts as on it (as columns touch).
  The whole line is checked, so Split portions are too.
- Not covered for now: a free wall crossing another free wall, overlapping a column, or ending in
  front of a door.

Built:

- form0-core: `freeWallPlacementIssues(floor)` in `room-contents.js`, called from
  `derivedCandidateIssues` on every derived edit next to the column check. Reading a record,
  today's engine (and so an entry's empty batch) and the findings are unchanged, as in 4a-1.
- form0-react: no change. The canvas already holds free walls inside while drawing and dragging;
  a refused room edit shows in the status line with the wall outlined (`refusalOutlines` reads a
  `room_face` subject).
- Tests: core `tests/building-plan-room-contents.test.js` (4 more): drawn or moved out, refused and
  named; a face moved in past it refused, moved out or the whole room moved accepted (the wall goes
  with the room); an L-shaped room's notch refused, its corner touched accepted, a slanted face
  0.05 mm past accepted and 2 mm not; today's engine and the empty batch without the rule. Core
  652 of 652 (`npm test`); web 358 of 365 (the six worker tests and the numeric setters flake).
- Checked in headless Chromium (Bedroom's entry, derived engine): a free wall drawn to the right
  face, then the face dragged in past it: "Wall W9 would leave its room." in red in the status
  line, the wall outlined, the room unchanged; dragged out, accepted, the wall left short of the
  face. No page errors.

Hand test (form "Building plan fixture", restart `preview.mjs` first: a core-only change):

1. In Bedroom's entry, draw a free wall ending on the right face; drag that face inwards past the
   wall's end: refused, "Wall W… would leave its room.", the wall outlined in red.
2. Drag the same face outwards: accepted, the free wall stays where it was (following is 4b).
3. Drag a corner of the room inwards past the free wall: refused the same way. Move the whole room:
   the free wall goes with it.
4. Draw a free wall well inside, drag it and its ends around: the canvas keeps it inside, no
   refusal. A diagonal one ending on a face: accepted.
5. `engine=current`: none of this is refused (today's engine is unchanged).

**After the 4a-2 hand test (2026-11-20).** Works (core `353f71c`). Raised: with a free wall ending
on Bedroom's right wall (W2) and a room on the other side sharing it, moving the shared wall
towards Bedroom from that room's entry is refused, where it used to go through. Checked on the
fixture with a room at x 5.2 to 8 sharing W2, moving the shared wall 30 cm from the new room:

| | Before 4a-2 | With 4a-2 |
|---|---|---|
| No free wall, towards Bedroom | Accepted, Bedroom 4.7 m wide | The same |
| Free wall (3, 1)–(5, 1) ending on W2, towards Bedroom | Accepted, the free wall left where it was, its last 30 cm in W2's body and past it | Refused, "Wall W11 would leave its room." |
| The same, away from Bedroom | Accepted, Bedroom keeps its size | The same |

So it is D2: the move used to leave the free wall out of its room. 4b fixes it (the wall's end
follows W2, 30 cm shorter, and the move goes through). Order kept: 4a-3, then 4b, which reads the
free wall's final geometry. Noted for step 4's messages: from another room's entry, "its room"
doesn't say which; it could read "Wall W11 would leave Bedroom."

### 4a-3: free walls by their centreline, ends cut, highlighted as a whole (2026-11-20)

Read first (derived engine and canvas):

- A free wall is stored as the line it was drawn along, one of its faces (`freePath`, the row's
  side), its body on one side of it. The physical wall's `wall_geometry` segments already hold
  the centreline (`referenceOffset`, half the thickness). No wall lengths or areas are exported,
  and no builtin reads this geometry.
- On the canvas a free wall was its face line (`points`), with the centreline beside it
  (`axisPoints`): drawing, dragging, handles, snapping and the 4a-2 check used the face. Its body
  is a rectangle around the centreline with square ends (`footprints.js`), hence the triangle at
  a diagonal end.
- A thickness change under the canvas's policy (`thicknessAnchor: room_face`) kept the face and
  grew the body to one side; `midline` already kept the centreline (`shiftPartitions`, J5).
- "Hover": a hovered Walls list row marks the element as selected on the canvas; nothing is
  highlighted under the pointer.
- Splitting a room wall leaves boundary faces (both engines); only free walls and their Split
  portions have free paths.

Decided (2026-11-20):

- D1: storage unchanged: the face stays the stored line, `wall_geometry` the centreline; exported
  values keep their meaning. Free walls drawn or moved from now on land where drawn, their stored
  face half a thickness off; existing walls don't move.
- D2: the canvas snapshot gives a free wall (Split portions included) by its centreline, with its
  row's face as `sidePoints`; core's canvas controller turns a centreline back into the face
  (`create_wall`, `update_wall` unchanged, so `engine=current` works). Taken as the cleanest
  after the audit below; the maintainer wanted to see and test it.
- D3: a free wall keeps its centreline when its thickness changes, whatever the anchor (derived
  engine).
- D4: the 4a-2 check reads the centreline; snapping works on the line the canvas passes.
- D5: an end on the room's outline or on another free wall's side (within 0.1 mm) is cut along it
  (both faces in a corner), in the drawn body only; nothing stored, no exported value changes.
  Not covered: an end against a column, a door at a cut end.
- D6: a selected or list-hovered free wall: body outlined, handles at the centreline ends, name
  beside the body, no heavy side line; in its own entry, the row's side as today's 4 px line with
  a small "This side" label. Room walls get no label (their heavy line is on the room's face, so
  the side is plain; a free wall has its room on both sides).
- No mockups. Units: 4a-3a (D1–D4), hand test; then 4a-3b (D5) and 4a-3c (D6) together.

**Audit for D2 (2026-11-20).** What reads a free wall's line, and what it needs:

- Read the line as given, right with the centreline, unchanged: Split placement (the offset along
  the line is the same), opening placement and free stretches (same ratios; the body band from the
  footprint), the axis alignment of a moved wall (`interaction.js`: both lines on the centreline),
  free wall snapping targets (other free walls' ends become centreline ends, as wanted), the
  corner handle reserve; in form0-react the hit test, drags, handles, the grip, opening geometry
  (already on `axisPoints`), drags and placing, scope levels, issue markers, refusal outlines.
- Changed: the snapshot and the Split marks of free walls (on the centreline); the controller's
  conversion; the 4a-2 check; a column added on a free wall at a mark on its centreline goes to
  the row's side (a tie otherwise); a free wall's Split portion is treated as a free wall when a
  column is added against it (its line is no longer a face); on the canvas, the selected side line
  and the name read the row's face (today's look until 4a-3c); the insertion tick crosses the whole
  body; the legacy column wall fields keep reading a Split portion's face, so they don't change.
- Mobile reads the same snapshot: it gets free walls by their centreline, adjusted in step 5.

### 4a-3a: free walls drawn and edited by their centreline (hand-tested 2026-11-20, committed)

- form0-core:
  - `free-wall-lines.js`: `offsetLine` (a line moved along its normal, joints where the moved
    lines cross), `freeWallSideDistance`, `newFreeWallWidth` (a new wall's thickness, resolved as
    the derived engine does), `newFreeWallFace`, `faceCentreline`, `freeWallCutPoints`,
    `freeWallSideLine` (exported as `buildingPlanFreeWallSide` from `index.js` and `browser.js`).
  - `canvas-controller.js`: free walls by their centreline with `sidePoints`; Split marks on it;
    `createWall` and a free wall's `update_wall` send the face (the side and distance kept).
  - `room-contents.js`: the 4a-2 check on the centreline. `thickness-commands.js`: free walls keep
    their centreline (J5 whatever the anchor). `element-placement.js`: the row's side on a tie.
- form0-react: `free-wall-side.js` (`freeWallSide`, through core); the legacy canvas draws and
  names a selected free wall's side from the row's face; `draw/insertion-mark.js` (the tick across
  the body); `column-placement.js` (the legacy fields read a Split portion's face).
- Tests: core `tests/building-plan-free-wall-lines.test.js` (6, in the test script): drawn by its
  centreline on both engines, the row keeping its face; moved and turned; thicker; a Split mark;
  "Add column" at a mark on it; `offsetLine`. The 4a-2 tests now give walls by their centreline.
  Web `tests/building-plan-free-wall-side.test.js` (2). Core 658 of 658; web 361 of 367 (the six
  worker tests).
- Checked in headless Chromium (Bedroom's entry, derived engine): a wall drawn from (1, 1.5) to
  (4, 1.5) has its body from 1.4 to 1.6, handles on the centreline ends, the heavy line and W9 on
  the row's face (y 1.6); its end dragged past the right face stops on it; moved down, centred on
  2.1; a diagonal wall drawn into the left face is accepted (its square end still leaves the
  triangle, 4a-3b); the tick crosses the body; "Add column" at a click on it goes flush on the
  row's side. No page errors.

Hand test (form "Building plan fixture", Bedroom's entry; restart `preview.mjs`):

1. Draw a free wall: its body is centred on the line you draw; the handles are at the ends of that
   line. Drag an end and move the whole wall: the body follows centred; ends stop on the room's
   faces, on other free walls' sides and corners; nothing leaves the room.
2. Draw it along a face (close to a room wall): at most half its body goes into the room's wall.
   A diagonal wall into a face: accepted (the triangle at its end goes with 4a-3b).
3. Select it: the heavy line on one side ("This side") with the name, as before.
4. In its entry, change "Thickness [mm]": the wall grows on both sides, its centreline stays.
5. Click on it (the tick crosses its whole body), "Add column": flush on its own side; "Add
   door": centred at the tick. Split it: the mark is on its centreline; move a portion; Rejoin.
6. Free walls drawn before: unchanged in the record; they show where they were.
7. `engine=current`: drawing and moving work the same (a thickness change keeps the face there).

**After the 4a-3a hand test (2026-11-20).** Works (core `0657e4d`, web `ec0ffcc`). Raised, with
proposals (to align):

1. **A free wall dragged close to a room wall overlaps it** (half of it at the same thickness):
   the rule keeps only the centreline inside. Proposed: rule 1 for free walls becomes the body,
   its ends cut along what they stop on, inside the outline (touching allowed); a parallel move
   stops flush, an end still runs to the face it meets and is cut along it. With 4a-3b, since it
   needs the cut ends (with square ends a diagonal wall ending on a face always pokes through).
   Until 4b, a free wall flush against a room wall can't be made thicker (it grows both ways);
   4b could keep its flush side, as for columns.
2. **A free wall's split point can't be dragged into diagonals**, as a room wall's can. For a room
   wall the split point is a room corner (the corner move); for a free wall, Split makes portions
   that move square to themselves. Bending one needs a new derived operation (the point moves, the
   two portions become runs at an angle), handles and snapping for the point. Proposed: a unit of
   its own after 4a-3c (4a-4).
3. **The jog forms on one side or the other of the split point** depending on the move. For room
   walls it makes sense (the return's body always lies outside the room). For free walls it
   doesn't (both sides are the room; it follows the stored face). Proposed: a free wall's return
   centred on the split point whichever way the portion moves (`partition-portions.js`: the
   portions' ends at the return shift by half the thickness along the wall, back when it
   closes; Rejoin and moving back to check), with 4a-4.

Agreed (2026-11-20): (1) the body kept inside, with 4a-3b; (2) and (3) as 4a-4, in the same pass
as 4a-3b and 4a-3c, with one hand test.

### 4a-3b, 4a-3c, 4a-4 (hand-tested 2026-11-21, committed)

**4a-3b: ends cut, the body kept inside.**

- form0-core:
  - `free-wall-body.js`: the body, a band around the centreline; an end on the room's outline cut
    along it (both faces in a convex corner; square at a reflex one; a line within 5° of the wall
    doesn't cut), else along another free wall's side; `freeWallFits` (centreline and body inside
    the outline, within 0.1 mm); `freeWallSegmentBodies` for the drawing. The "inside" helpers
    moved here from `room-contents.js`.
  - `free-wall-hold.js`: how far a move or an end may go. A move stops where the body would leave
    the room, then goes back onto the 1 cm step when that still fits (flush, exactly). An end near
    a face goes onto it, where it is cut along it, else stops where it last fitted (the interaction
    remembers it per drag).
  - `footprints.js` draws free walls with their cut ends; `room-contents.js` checks the body too;
    `free-wall-snapping.js` and the interaction pass the half-thickness (the wall's, or a new wall's
    from the room, `freeWallWidth` in the snapshot).
- No exported value changes (nothing stored; the cut is drawn from contact).

**4a-3c: highlighted as a whole.** A selected or list-hovered free wall (its Split portions too):
its body outlined, handles at the centreline ends, its name beside the body; no heavy side line.
In its own entry, the row's side as the 4 px line, with a small "This side" label beyond the face
(`plan.side.this`), and the name across the body. Room walls: no label (agreed).

**4a-4: bending at a split point, the return centred.**

- form0-core:
  - `derive/partition-bend.js`, `move_free_wall_point` (derived engine only): the split point's
    new centreline point; each portion keeps its far centreline end and its face is rebuilt from
    its centreline (a far end joined to another portion meets it where their faces cross); the
    later portion's openings keep their distance from its far end. Refused where a return stands
    ("Move this portion back in line with the wall before bending it here.").
  - The canvas snapshot lists free wall split points with no return as corners (`freeWall`, on the
    derived engine only); the controller's corner drag sends the bend, and the interaction snaps
    it like an end (no lock), holding both runs inside (`free-wall-bend.js`, `holdFreeWallBend`).
  - `partition-portions.js`: a free wall's return stands centred on its split point whichever way
    the portion moves; the portions' ends at it shift half the width along the wall, back when it
    closes or the portion moves the other way. Nothing marks it (see point 1 below).
- form0-react: none for the bend (the canvas's corner drag and preview carry it).
- Rejoin refuses a bent wall, as for any portions out of line ("Align the split portions on the
  same straight line before rejoining.").

**Choices made while building (to review at the hand test):**

1. A marker on centred returns (`editingReturn.centred`) would have been a new key in an exported
   field. Decided (2026-11-20): no marker; every square return of a free wall is taken as centred,
   so a return made before 4a-4 shifts by half the width on its portion's next move (records
   aren't launched).
2. Once a return is centred, its portions' stored faces start half the width along the wall: an
   `update_wall` on such a portion sends its stored face moved (the canvas controller does), not the
   face as split. Documented for future callers (`partition-portions.js`); two parity tests now move
   the stored face and skip the geometry while a return stands.
3. Bend points are corners on the derived engine only; `engine=current` shows none.
4. In its own entry, a free wall's side and "This side" show whether or not it is selected.
5. Files: `interaction.js` 425 lines (397 before, left as agreed), `footprints.js` 370 (366),
   `canvas-controller.js` grew by about 30; the new modules are under 300.

Tests: core `tests/building-plan-free-wall-body.test.js` (4), `tests/building-plan-free-wall-bend.test.js`
(5), the room contents notch case updated (its centreline through the notch's corner now refused, its
body cutting it), two derived partition parity tests updated; web `tests/building-plan-selection-name.test.js`
(the free wall cases restated, 2). Core 667 of 667; web 362 of 368 (the six worker tests).

Checked in headless Chromium (Bedroom's entry, derived engine): a diagonal wall into the right face,
its end cut along it; a wall moved up into the top face stops flush (body 0 to 0.2 m); selected, its
body outlined, no side line, the name below; a straight wall split at 2.5 and bent there (far ends
kept); its right portion moved up, the return centred on 2.5 (body 2.4 to 2.6; the first try showed it
on one side: the squareness check was stricter than a portion move's tolerance, fixed); the portion's
own entry: the side line, "This side" beyond the face, the name across. No page errors.

Hand test (form "Building plan fixture", Bedroom's entry; restart `preview.mjs`):

1. Draw a diagonal free wall into a face, and one into a corner: their ends follow the face(s), no
   triangle, nothing past them. Draw one ending on another free wall's side at an angle: cut along it.
2. Move a free wall towards a room wall: it stops flush. Drag an end towards a face at an angle: it
   lands on the face. Tilt a flush wall's end into the face: it stops. Make a flush wall thicker in
   its entry: refused, naming it (until 4b).
3. Select a free wall, and hover its row in the Walls list: the body outlined, no heavy side line,
   handles at the centreline ends, the name beside it. Open its entry: the heavy line and "This
   side" on the row's side, the name across.
4. Split a free wall: a round handle at the split point. Drag it: the wall bends there, its far ends
   stay; it stops at faces. Undo. Rejoin a bent wall: refused with a message.
5. Split a free wall and move a portion up, then down: the return stays centred on the split point;
   back in line, it goes. With a return, drag the split point's handle: refused with a message.
6. `engine=current`: no bend handles; the rest as before.

**Hand test (2026-11-20).** Points 3 and 4 (the choices above) agreed, no file split needed.
Raised, and what was done:

1. **A free wall attached to a room wall was pulled back when moved along it, and hard to move.**
   Cause: a drag that wobbles towards the face past the line pull's hold (13 px) took the attached
   end past the face; the move's stop scaled the whole move back towards where it started (so the
   wall stayed), and its step back onto the 1 cm grid shifted it sideways, off the face (7 mm on
   the right face). Fixed (`free-wall-hold.js`): after the stop, the rest of the move slides along
   what stopped it (across or down the page, or along the face an end or side met); an end within
   1 mm of a face is then put on it exactly; the step back only goes along what the wall moved, and
   never takes an end off a face.
2. **After that, its free end tilted only a few degrees** ("would leave its room"): its attached end
   sat off the face, so it wasn't cut along it and its square corner poked into the wall (0.3 mm off:
   0.2°; 3 mm: 1.8°). Fixed by point 1, and an end within 1 mm of a face or side now meets it and is
   cut along it (`CUT_REACH` in `free-wall-body.js`; inside or outside is still within 0.1 mm).
3. **The jog formed on either side of the split point**: the hand test ran on a preview built
   before the squareness fix (the test page rebuilds only on form0-react changes, and form0-react
   changed in the middle of the work). After a restart, fixed.
4. **A list-hovered free wall's outline was thinner than a room wall's highlight**: now as heavy (6
   plan units), selected or hovered.

Also: "Save state" only holds a dialog's work once its floor entry is saved (the capture from this
round was empty). Tests: core `tests/building-plan-free-wall-body.test.js` (+1: the slide, an end
0.3 mm off still tilting); core 668 of 668; web 362 of 368 (the six worker tests). Checked in headless
Chromium: a wall drawn into the right face, dragged up 0.6 m with 25 cm towards the face, slides up
with its end on the face; its free end then tilts to (3.2, 0.2).

**Recheck (2026-11-21).** Works. Committed: form0-core `cb398d7` (4a-3b) and `5159e88` (4a-4),
form0-react `5933bf6` (4a-3c).

### 4b: attached contents follow their wall (hand-tested 2026-11-21, committed)

Agreed 2026-11-21 (D1 to D8 as proposed): a point keeps its place along a wall that moved square
to itself, and its fraction along one whose corner moved (D1); a free wall's end on a face
follows it, a free wall lying along a face moves with it, an end on another free wall follows
that wall (D2); its openings keep their place from the end that stayed (D3); a free wall left
under 1 cm, or turned back, is refused, named (D4); a thicker free wall flush with a face keeps
that side (D5); columns follow their wall, at a corner both, keeping to the line they hold to
when the wall's thickness or their own size changes (D6); a shared wall moved from the other
room carries both rooms' contents (D7); what touches nothing keeps its place and still blocks a
move (D8). Beams wait for their own unit.

Built (form0-core, derived engine only):

- `derive/attached-contacts.js`: the contacts, read from the floor before the edit (rule 2,
  nothing stored), within 1 mm (the cut's reach): a free wall's centreline end on a room face or
  on another free wall's side or centreline; a free wall lying along a face or another free
  wall's side; a column flush with a face on the room's side, centred on the wall's midline,
  standing in the wall from its face, flush with its far face, or else in the wall; centred on a
  free wall or flush with one of its sides. Rows of the same wall and returns at its split points
  are not anchors, and an end joined to another row's end has no contacts.
- `derive/follow-attached.js`: after every derived edit (room, face, corner and free wall
  commands, data and thickness changes, a decision's rederive), what touched a moved line moves:
  with a line that moved whole it moves with it; along one that only got longer, shorter or moved
  square to itself it keeps its place; along one that turned, or at a corner move, it keeps its
  fraction. Two lines (a corner): where both meet. A free wall that follows carries what touches
  it. Joints of a wall's rows meet where their faces cross; openings keep their distance from the
  end that stayed. Too short: `free_wall_too_short`, "Wall W9 would be too short."
- `partition-thickness.js` (D5): a free wall with a side on a face of its room keeps that side.
- `derived-edit.js` (`followAndWrite`); `data-commands.js` gives the floor before any of an
  operation's edits (`original`), so a column only resized keeps its contacts.

Choices made while building (to review at the hand test):

1. **Centred before flush**: a column as wide as its wall is flush with both faces and centred;
   it is taken as centred, so a thicker wall keeps it centred.
2. **Room resize** (`resize_room`): an end on a face that only stretched keeps its place (D1),
   though doors on a resized room's walls scale with them (today's rule for openings).
3. **A free wall row of more than one edge** (older records) doesn't follow; drawn walls have a
   row per straight run.
4. **Cost**: a face drag preview with four free walls and three columns takes about 6.2 ms
   instead of 5.1 ms.

Tests: core `tests/building-plan-attached-follow.test.js` (8, in the test script);
`tests/building-plan-room-contents.test.js`: the face moved past a column or a free wall now
uses ones clear of it (attached ones follow), and the column resized uses one clear of the walls.
Core 676 of 676; web 362 of 368 (the six worker tests; the numeric setters flake passed alone).
Checked in headless Chromium: a free wall drawn into the right wall, the wall dragged out: its
end goes with it.

Hand test (restart `preview.mjs`, core changed; Bedroom's entry):

1. Draw a free wall into the right wall. Drag the wall out, then in: the free wall gets longer,
   then shorter. Drag it in past the free wall's other end: "Wall W9 would be too short."
2. A slanted free wall into the right wall: drag the wall out: its end stays at its height. Drag
   the bottom-right corner: its end keeps its place down the face, as a fraction.
3. A free wall flush along the top wall: drag the top wall down: it moves with it. Make it
   thicker in its entry: it grows into the room, its side staying on the face.
4. A free wall ending on another's side: move the other, split and bend it: the first follows.
5. From the room below, drag the shared wall up into the Bedroom, a free wall ending on it:
   accepted, the free wall shorter (the case raised at 4a-2).
6. Columns: flush with the right wall inside the room, drag the wall: it follows. Centred on the
   wall, and flush with its far face: change W2's thickness: they keep to the midline and the far
   face. One in a corner: move the corner. One flush with a face: type a larger width: its side
   stays on the face.
7. A free wall or a column touching nothing: a wall moved into it is still refused.
8. `engine=current`: nothing follows.

**Hand test (2026-11-21).** Works. Committed: form0-core `9e74d2a` (4b-1, free walls) and
`8fc0699` (4b-2, columns). Raised, not about 4b: see "After the 4b hand test" below.

### After the 4b hand test (hand-tested 2026-11-21, committed)

Raised: at an L of two shared walls (Room 2 wrapping Room 1's corner), W1.1's highlight stops a
wall's thickness short of Room 2's corner; detached, an empty square at that corner; W7.1 (and W4)
should reach the corner too; the square under the shared wall's end, beside W8, is grey from Room
2; "Wall W5 would leave its room" while aligning W1.2 with W1. And: walls named W#1 like R#1?

Found (on the captured plans; "Save state" first fixed to keep them):

- **The stretch past the other room's corner is a cap** (rule F4, variant C2): a remainder of a
  room's face whose material lies inside other walls' has no row. So Room 2's face there belongs
  to no wall (the highlight stops), and at an inner corner the two caps have the same band (the
  corner square): each counts as covering the other, so neither supplies it, and once the other
  room no longer fills it the square is empty. The canvas drew a cap only as a corner's incidence,
  never its band.
- **The grey square** is Room 2's corner fill: W4's binding on Room 2's face ends 2.3 µm short of
  that face's end (it is clipped to the segment built from Room 1's slightly shorter face), and
  the canvas wanted 1 µm, so the corner went unfilled and only Room 1's W3 covered it.
- **Tried and dropped: the record-level change** (a cap joins its source's row and body, the
  station at the other room's corner goes, the segment runs over every row): it did what was
  asked, but 13 core tests failed, among them real regressions (rooms overlapping on corner drags,
  a Split point moving, a door shifting, a thickness round trip): that station is what face drags
  and jogs move a shared part of a face by. It would mean reworking the face commands.
- **W#1**: kept W1. Wall labels are stored (`wall_label` is written into the record); "R#1" and
  "C#1" are only shown for a room or column with no name.

Built (records unchanged):

- core `footprints.js`: a cap's band is drawn with its source wall (its edge's `profile`), so an
  inner corner is built (attached or not); a row reaches its edge's end within 0.1 mm (was 1 µm),
  so a room's corner beside a face a few micrometres longer than its wall is filled.
- core `face-extent.js`: a room face's line over the caps next to it (`extentPoints` in the
  canvas snapshot); web `building-plan-canvas.js`: a selected room wall is drawn over it, its end
  marks at its ends (not while previewed; free walls as before).
- web `canvas-host-mount.js` and the test page: "Save state" keeps the plan the last opened canvas
  shows (unsaved entry work included) when the page sets `__FORM0_PLAN_CAPTURE__`; the replay
  tool reads it, with the template forms' meta.

On the captured plans: Room 2's W1.1 is highlighted to x 0.72, W4 up to y 1.249; detached, both
inner corners built (Room 1's: W1.2 to x 3.713, W7.1 down to y 2.001); the square beside W8 is
W4's too. Open: "Wall W5 would leave its room" (its capture came from a tab with the old page: no
plan). The console's `invalid_routing_context` for `room_walls`: the entry dialog sends a list's
change event from its own level (`handleNestedRemove`); the edit applies; to look at.

Tests: core `tests/building-plan-junction-faces.test.js` (3, in the test script; each fails
without the fix); `building-plan-footprints.test.js` rounds both scales (a cap's band is clipped
at each); web `building-plan-selection-name.test.js` (+1). Core 679 of 679; web 363 of 369 (the
six worker tests).

Hand test (restart `preview.mjs`; reload any open tab):

1. Two rooms at an L as before. Select Room 2's wall along the inner corner (W1.1): the highlight
   and its end marks reach the corner; the same for W4. From Room 1, its walls at its own inner
   corner likewise.
2. The square under the shared wall's end, beside W8: dark from Room 2.
3. Detach the rooms: no empty square at either room's inner corner; W7.1 and W1.2 reach it.
4. Align W1.2 with W1 again; if "Wall W5 would leave its room" comes back, "Save state" first
   (the file now holds the plan).

**Hand test (2026-11-21).** Works. Committed: form0-core `a6cebad`; form0-react the capture hook
and the highlight. Still raised: "Column C#1 would leave its room" aligning Room 1's W1 with W1.1
(captured).

**"Column C#1 would leave its room" (hand-tested 2026-11-21, committed).** Reproduced in
headless Chromium on the capture (the test page now opens one: `?state=<file in captured/>`).
The drag snaps W1 exactly onto W1.1's line (0.796455 m; a round 0.797 left a 0.5 mm jog and
went through). In line, the two faces merge and the jog's vertices go, so the follow pass (4b),
which finds a face after the edit by its two vertices, lost the contact: the column stayed where
it was, outside the moved face. Fixed in `follow-attached.js`: a face whose vertices are gone is
the one that keeps one of them and runs the same way. The same cause fits "Wall W5 would leave
its room" (a free wall's end on such a face). The column helpers moved to `follow-columns.js`
(the file was past 300 lines). Test: `building-plan-attached-follow.test.js` (+1: a column and
a free wall on a raised part of a face snapped back into line; fails without the fix). Core 680 of
680. In the browser, on the capture: the snapped drag goes through, the column flush with the
merged face.

Hand test (restart `preview.mjs`): align Room 1's W1 with W1.1 as before (the column goes with
it); a free wall ending on a raised part of a face, that part dragged back into line (it goes
with it; the W5 case).

Hand-tested: both work. Committed: form0-core `7a6abde`.

### Step 3, rest: handles, cursors and lengths (decided 2026-11-21)

Agreed on the mockups page, section "Handles · lengths (3)":

- **3-H1, one handle style.** Every point you drag (room corners, wall ends, a free wall's split
  point, opening ends, beam ends): a 10 px circle in the theme background with an accent ring,
  filled with the accent under the pointer. Hit areas at least 16 px. The wall grip stays.
- **3-H2, grips.** Doors and windows: a capsule along the wall (20 × 8 px) in the middle.
  Columns: a four-way grip (22 px) on the centre while selected. Chosen over arrows inside the
  outline, accepting that the grip covers a column under about 22 px on screen.
- **3-H3, cursors follow the element.** Resize arrows: the nearest of the four to the element's
  direction (a door on a vertical wall gets `ns-resize`). `move`: corners, ends, split points,
  four-way grips. `grab`, then `grabbing`: bodies and opening grips. Unchanged: the arrow over
  faded elements, the crosshair for drawing tools.
- **3-H4.** Column resize on the canvas later (step 4); sizes are typed in the form.
- **3-H5.** Beams: style and cursor only; the rest waits for the beam unit.
- **3-L1, which lengths.** A drag shows the lengths it changes, in the room in scope; a move
  (column, free wall) shows the distance to the nearest wall on each axis. Only in room and
  element entries: a Floor canvas moves whole rooms and doesn't resize them (`canResize` false
  in `controller.js`, confirmed 2026-11-21), so a floor entry has no lengths to show.
- **3-L2, a split side.** Corner to corner of the room's inside; a row's own length comes with
  step 2.
- **3-L3, the look.** Thin line, slash ticks, the value in the mono face on a pill, changing
  values in the accent; the same size on screen at any zoom. One module, `draw/dimensions.js`,
  reused by step 2.
- **3-L4, units.** The plan's unit and the locale's decimal sign, two decimals, no unit on the
  labels; the status line names the unit while dragging.
- **3-L5, when.** Only during the drag; at a refused position they keep the last valid one.
- **3-P, a pinned wall.** A pin badge (16 px, accent) a quarter along the wall, with a tooltip
  (`plan.wall.pinned` in `plan-text.js`), replacing the hard-coded word "Pinned".

Units, each hand-tested before its commit: 3c-1 handles, cursors and the pin badge; 3c-2
`draw/dimensions.js` with doors and windows; 3c-3 walls and corners; 3c-4 free walls and
columns. Then the navigation unit (see "Opening entries by double-click").

### 3c-1: handles, cursors and the pin badge (hand-tested 2026-11-21, committed)

- `draw/handles.js` (new): the drag handle, the opening capsule, round grips with arrows (the
  wall grip moved here, a column's four-way grip), the pin badge and where it sits.
- `canvas-cursors.js` (new): the cursor rules, moved out of the legacy canvas (`updateCursor`,
  `gripCursor`, `getCursorForHandle`). A gesture keeps the cursor it started on, a grab turned
  into grabbing.
- Legacy canvas: hover detection moved into `hoverAt`, in the order a press takes things, and
  corners are hovered now. Handles carry their point (drawn hot) and their element's direction.
  The selected wall's ends, opening ends, beam ends and corners use the one handle.
- `plan-tooltip.jsx`: things the canvas draws get the plan's tooltip through a bubbling
  `plan-tooltip` event (`{ text, box }`). Used by the pin badge.
- Unchanged: hit areas (corners 9 px in core, wall ends 8, opening ends 10, beam ends 12, the
  wall grip 16), records, core. The split nodes the cut tools show stay small dots (they aren't
  dragged).

Hand test (test page, a room entry):

1. Corners and a free wall's split points: round 10 px handles. Under the pointer: filled blue,
   cursor `move`, kept while dragging.
2. Select a room wall: round ends, the grip as before; its cursor follows the wall.
3. Pin tool, click a wall: a pin badge a quarter along it (no more "Pinned"); hover it for the
   tooltip.
4. Add a door on a vertical wall: round ends with `ns-resize`, a capsule in the middle (`grab`,
   then `grabbing`). On a horizontal wall: `ew-resize`.
5. Select a column: a four-way grip on its centre, cursor `move`. On a Floor canvas: no grip.
6. A free wall: round ends and split point, the grip `move`. A beam: round ends, the cursor
   along the beam.
7. Dark colour scheme: the same, readable.

Checked in headless Chrome (room entry, light and dark): the handles, the capsule, the column
grip, the badge and its tooltip, the hot states, and the cursors for steps 1 to 5. Web 366 of 373
(the 6 worker tests and the numeric-setters flake); new `tests/building-plan-handles.test.js`;
the selected-wall test reads the end marks as circles.

Hand-tested: works. Committed: form0-react `e9707ac`. Asked after it (2026-11-21), as 3c-1b: cursors follow what the canvas allows
(a column on a Floor canvas can't be selected today, but may be later), and the handle being
dragged stays filled. Navigation: the proposed table above, to adjust as we go.

### 3c-1b: cursors and handles follow what the canvas allows (hand-tested 2026-11-21, committed)

- A cursor promises only what a press does (`hoverCursor(hover, capabilities)`): on a Floor
  canvas rooms and openings show `grab`, walls, columns and beams the arrow; on the plan page
  everything the arrow; in a room entry a room's floor the arrow (a click marks a place there),
  walls `grab`. Hover now tells walls and rooms apart (`wall`, `room`). View-only canvases keep
  V1's look (the arrow over faded elements, `grab` elsewhere).
- A handle shows only where it can be dragged (`showsHandles`), in the select tool of an
  editable canvas: an opening's ends need resize, its capsule move, a wall's and a beam's ends
  resize and structure. On a Floor canvas an opening shows its capsule only, and the capsule now
  slides it (before, its press needed resize and did nothing); an end that can't resize falls
  through to the body, which moves it.
- The handle being dragged stays filled: hot handles are tracked by a key (`corner:room:vertex`,
  `opening:id:end`, …), and a gesture keeps the one it started on. After the drop, what is under
  the pointer is hovered again (not on touch), so its handle and cursor are right at once.
- Fix on the way: two corners of one room no longer count as the same hover.

Hand test: the plan page (arrow everywhere); a Floor canvas (rooms and doors `grab`, walls
arrow; select a door: capsule only, drag it); a room entry (drag a corner, a door's end, the
capsule, a column: each stays filled while dragged; after the drop the cursor is right without
moving).

### 3c-2: lengths for doors, windows and a room being drawn (hand-tested 2026-11-21, committed)

- `draw/dimensions.js` (new): one length (thin line, slash ticks, extension lines, the value on
  a pill in the mono face, upright and reading bottom to top on vertical sides; changing values
  in the accent) and `formatLength` (the plan's unit, the presentation locale's decimal sign,
  two decimals, no unit). It returns the pill's box, for step 4.
- `drag-lengths.js` (new): which lengths a gesture shows. A dragged door or window: the chain
  along the room's inside face, corner to opening, width, opening to corner, the side found from
  either face of a shared wall and run corner to corner across vertices in line (3-L2); dragging
  an end changes the width and that side, sliding changes both sides. A room being drawn: its
  width along the top and its depth along the left.
- Legacy canvas: `drawDragLengths` over the plan, from what it draws (the drag's preview, the
  draft); the dragged opening's name is hidden meanwhile (the chain takes its place). Measured
  in the room in scope; on a Floor canvas, which slides openings too, in the opening's own room.
- Status line while lengths show: "Lengths in metres · the highlighted ones are changing" (or
  feet). The mockup's "{what} · blue lengths are changing · in {unit}" became two fixed texts:
  the status line takes a key without parameters, the element's name is already beside it, and
  the accent follows the form theme, so it isn't always blue.

Seen while checking (not changed): on the derived engine a room drawn on a Floor canvas isn't
snapped (`snapSize` returns the raw size when the controller has an interaction), and core
attaches it to a room within 25 cm (`create_room`, `attachmentTolerance`), so the room created
can differ a little from the lengths shown while drawing.

For later (maintainer, 2026-11-21): the lengths of a room being drawn are to be looked at again
when lengths stay visible (step 2) and when they can be typed on the canvas (step 4). Then the
drag shows its lengths in place of the ones that stay, and a pill becomes the field you type in.

Hand test (test page):

1. A room entry: add a door, slide it by its capsule: three lengths along the inside face, the
   two outer ones highlighted, its name hidden; drag an end: the width and that side
   highlighted. Status line: "Lengths in metres …"; back to its hint after the drop.
2. A door on a shared wall, and on a side with a vertex where another room's wall meets it: the
   chain runs corner to corner of this room.
3. A Floor canvas: draw a room: its width and depth while drawing.
4. Not on the test page (it has no locale or unit switch): a comma decimal and feet, covered
   by `formatLength`'s tests.

Checked in headless Chrome: steps 1 and 3 (and the 3c-1b cursors and handles on the plan page,
a Floor canvas and a room entry). Web 375 of 381 (the 6 worker tests); new
`tests/building-plan-drag-lengths.test.js`.

Hand-tested: works. Committed: form0-react `21f4ba8` (3c-1b), `2d18dd2` (3c-2). Decided after it
(2026-11-21):

- A room being drawn snaps as corner drags do, Alt for free; core keeps attaching it to a room
  within 25 cm (wanted, to attach it when needed). The status line's wording stays.
- Several openings on one side: the full chain, every opening breaking it (corner, opening,
  gap, opening, corner), the lengths the drag changes highlighted. The same chain is the one to
  make editable in step 4. Both as 3c-2b.
- Columns show their clearances while moving (3-L1, in 3c-4); beams wait for the beam unit.
- Seen at the hand test: Cancel on a Rooms entry refused with "A later independent edit depends
  on this editor" (core `cancelScope`, `dependent_edit`), and Save stuck too. Not reproduced
  (four paths tried). Found meanwhile: every open plan dialog listens for the undo, redo and rail
  shortcuts on `window`, so the Floor dialog under a Rooms dialog reacts too. Fix first: plan
  shortcuts in the top dialog only, and core's refusal naming the later edit, for next time.

### Plan shortcuts in the top dialog only; a refused cancel explained (hand-tested 2026-11-21, committed)

- `plan-keyboard.js` (new): plan hosts claim the keyboard as they mount (`usePlanKeyboard`), and
  `ownsPlanKeyboard(element)` tells a canvas, a rail or the undo hook whether its plan is the top
  one (the last mounted and still open: an entry opens over what it came from). Undo and redo
  (`use-plan-history.js`), the rail's shortcuts and the canvas's Esc now act only there. A
  canvas outside a host (tests) still acts.
- Confirmed on the last commit before the fix: Alt+Shift+Z in a Rooms entry undid the Floor
  entry's door slide underneath, and Cancel then asked to discard changes the room never made.
  With the fix the Floor entry keeps it. Not shown to be the refused cancel's cause, but a path
  to it (an edit in another editor while the Rooms entry is open).
- Core (`session.js`): a refused cancel (`dependent_edit`) now says what is in the way, on the
  issue: the edit that can't be undone (`operation`), the path of its first change whose value
  moved (`path`), and the edits made since in other editors (`laterEdits`, empty when the value
  changed outside the history). Message unchanged.
- form0-react logs the whole issue when a BuildingPlan cancel or save is refused
  (`[form0-react] BuildingPlan cancel refused.`), so the console has the details next time.
- `NO_STATUS` moved to `plan-status.jsx` (keeps `canvas-host.jsx` under 300 lines).
- Seen: in a Rooms entry with nothing of its own to undo, Alt+Shift+Z says "Undo and Redo
  belong to the editor that owns the operation." (as before; the undo button could be disabled
  there instead).

Hand test: a Floor entry, slide a door, open its room, press Alt+Shift+Z, close the room: the
door stays slid (no discard question). Rail shortcuts (Alt+Shift+S, R) in a Rooms entry change
only its tools. If the refused cancel comes back, the console now names the edit in the way.
Tests: core 681 of 681 (`building-plan-cancel-dependent.test.js`), web
`tests/building-plan-keyboard.test.jsx`.

### 3c-2b: a room being drawn snaps; the full chain (hand-tested 2026-11-21, committed)

- A room being drawn (`snapDraftCorner`): each corner pulled into line with other rooms'
  corners, as a corner drag is (Alt: no pull), else on whole centimetres, so the room created is
  the one its lengths showed; core still attaches it within 25 cm. On the press, while drawing
  and on the drop.
- Several openings on one side: the chain breaks at each (corner, opening, gap, opening,
  corner); the lengths on the moving side(s) of the dragged one are highlighted, other openings'
  widths plain. Openings on other sides and the dragged one's twin face are left out.
- Seen: a length shorter than its pill (a window 1 cm from the corner shows "0.01") draws its
  pill over the corner. For later, with step 2: a pill that doesn't fit goes outside its
  segment.

Hand test: a room entry, a door and a window on one wall, slide the door: corner, door, gap,
window, corner; the gap and the far side highlighted. A Floor entry, draw a room next to a
room: its edges pull into line (guide), the lengths are whole centimetres, Alt draws freely.
Web 380 of 386 (the 6 worker tests).

Hand-tested: both work. Committed: form0-react `da3cb32` (shortcuts), `b512976` (3c-2b);
form0-core `41244e3` (refusal details). Agreed: Undo and Redo off where the entry has nothing of
its own to undo (now); a pill that doesn't fit goes outside its segment (with step 2).

Seen at the hand test (2026-11-21, captured `state-2026-11-21T18-48-49-321Z.json`): R#1's W2
pushed right into the next room draws a solid piece of wall above W2, in the faded neighbour;
moving W2 back left, the neighbour keeps the indent the push made, though nothing was saved.

**Found (2026-11-21), reproduced with two rooms attached (drawn within 25 cm, so W2 is shared):**

- *The kept indent is decided behaviour* (`reform-backend-nestjs/docs/building-plan-derive-step-3-item-3.md`):
  F5 makes `widen` the default; towards the neighbour the whole shared wall moves, so a taller
  neighbour gets a notch; away from it the neighbour keeps its face, the wall widens up to the
  limit, holds, then the room detaches (W2 became "W10.1"), and point 9 says a seated jog stays
  when the face is dragged back. F7 counts "before the edit" from the drag's start. Options:
  (1) keep it, Undo is the way back; (2) a drag away first returns the neighbour's face to where
  it was when the entry opened, then widens (revisits F7: entry start instead of drag start; a
  core change); (3) `move_wall` as the default (revisits F5: shrinking a room then pulls its
  neighbour along).
- *The solid piece is a stray footprint polygon.* The neighbour was 16 cm taller than Room 1's
  outer face, so after the push it keeps a 16 cm strip above Room 1's top wall, which becomes
  shared. That shared wall's footprint has a 20 × 4 cm polygon at the strip's end (y 6.86 to
  6.90, over W2) inside the neighbour's top wall band, and it is drawn at the room in scope's
  level, so it shows dark in the faded wall. Likely a junction cap mostly hidden under the strip.
  Fix in core's footprints (the polygon shouldn't be there), not in the drawing.

### Undo and Redo off with nothing of the entry's own (hand-tested 2026-11-21, committed)

Core's state names the editor that owns the next undo and redo (`undoScopeId`, `redoScopeId`);
`ownsHistory` turns an entry's Undo and Redo off, and its shortcuts quiet, when the next step
belongs to the entry under it (no more "Undo and Redo belong to the editor…"). Hand test: slide a
door on a Floor canvas, open its room: the room's Undo is off; drag a corner: on (the Floor's
off). Core 682 of 682.

### 3c-3: lengths for room walls and corners (hand-tested 2026-11-21, committed)

- `changedSides` (`drag-lengths.js`): the room in scope's sides corner to corner (vertices in
  line merged, 3-L2), compared with the room when the drag started (`gestureRooms`); those whose
  length changed, or that the drag made (a jog), drawn inside the room, all highlighted. A side is
  matched to the one before it running the same way, on the same line if there is one, else the
  nearest, so a wall moved straight shows the two sides next to it and not itself.
- The canvas: a room wall's move (its room and kind recorded at the drag's start, since a preview
  can replace the row's id) and a room corner's drag. Core keeps the last valid preview when it
  refuses, so the lengths keep the last valid position (3-L5). Free walls and their split points
  are 3c-4.

Hand test: a room entry, drag the top wall's grip: the left and right sides' lengths; drag a
corner: the two sides meeting there; split a side and move the wall at its end: the side
corner to corner; push a wall into a shared neighbour: only this room's lengths. Web 385 of
391 (the 6 worker tests).

Hand-tested: both work. Committed: form0-core `f83c85c` (undo owner), form0-react `154c79c`
(Undo off), `0fd00e3` (3c-3). Decided: the kept notch, option 2 (a drag away first returns the
neighbour's face to where it was when the entry opened, then widens), to try and revert if it
doesn't feel right; the stray footprint polygon fixed in core before 3c-4.

### A new entry's Undo removed its own row (hand-tested 2026-11-21, committed)

Seen: in a new floor's entry Undo was on (the floor's creation is the entry's first edit), and
clicking it removed the floor; the open entry's row no longer existed and the form broke ("The
BuildingPlan editor row no longer exists", `RepeatableEntryModal`). Core: the edit that creates
the row an editor opened on (`openRow` → `apply(…, { opening: true })`) is the scope's opening
edit: Cancel reverses it, Undo leaves it (`unchanged`), `canUndo` and `undoScopeId` say there
is nothing to undo; once the entry is saved it becomes the parent's ordinary edit (the parent's
Undo removes the row). Same for a room, wall, door, column or beam added from a list.
Hand test: Add Floor: Undo off, Alt+Shift+Z does nothing; Cancel removes the new floor; Save,
then the plan page's Undo (if any) or the parent's removes it. Core 683 of 683
(`building-plan-editor-open-row.test.js`). Restart the test page (core change).

Hand-tested: works. Committed: form0-core `97a127b`.

### The stray cap piece; a floor's number in its title (hand-tested 2026-11-21, committed)

- *Stray piece (core `footprints.js`).* A cap (an edge with no row, F4) was banded both ways
  from its edge, the room's clear space taking the inner half away. Where that space is
  shallower than the wall (the neighbour's 16 cm strip above the pushed wall), 4 cm stood past
  it in the next wall's band, at the other room's level. The band now stands on the face's outer
  side only (`-side`, the room's orientation). Test `building-plan-cap-band.test.js` (fails
  without the fix).
- *Floor number.* A floor named "Upper floor" or "Basement floor" shows its number as entered:
  "Upper floor 2", "Basement floor -1" (`buildingPlanFloorTitle`, core `row-title.js`), in the
  list rows, the entry's header (form0-react: a plan entry's header reads like its list row)
  and the canvas's floor tabs; shared-value questions name it so too. A record's stored title
  (`title_field`) is unchanged: exported values stay as they were.

Hand test: the pushed shared wall (two rooms drawn within 25 cm, the right one taller): no dark
piece over W2. A floor: Name "Upper floor", number 2: the header, the tab and the Floors list say
"Upper floor 2"; "Basement floor" with -1 says "Basement floor -1". Core 685 of 685, web 385 of
391. Restart the test page (core change).

Hand-tested: both work. Committed: form0-core `f008b24` (cap band), `c1788dd` (floor title);
form0-react `ab7c255` (entry header).

**Floor order (raised 2026-11-21, to decide).** Floors are listed, in the Floors list and the
canvas's floor tabs, in the order they were added. Proposed: show them by level, from the story
elevation they already require (ground 0, above positive, below negative), ties by name (land
survey, basement, ground, mezzanine, upper, roof, other) and number; display only, so the stored
row order and exported records stay as they are. A mezzanine then falls where its elevation puts
it. Dragging rows to reorder a RepeatableSection is a separate, general feature (it changes the
stored order, needs touch and keyboard ways too), not needed for floors.

**Floor order (hand-tested 2026-11-21, committed: core `5081770`, web `7194255`).** Decided: by story elevation, display only;
dragging rows to reorder left for later, if needed. Core `floor-order.js`
(`buildingPlanFloorsByLevel`): elevation low to high (none: last; an empty value is none, not
0), ties by name (land survey, basement, ground floor, mezzanine, upper floor, roof, other) and
number, then as added. The canvas snapshot's floors carry their `order`, and the floor tabs sort
by it; the React controller adds `floorsByLevel` for the Floors list (unnamed floors keep their
stored number in "Floors n"). Stored rows and exported records keep their order. Hand test: add a
floor "Basement floor", -1, elevation -3: the Floors list and the tabs show it before the Ground
floor; its tab still switches to it; change an elevation and the order follows. Core 687 of 687,
web 384 of 391 (the worker tests and the numeric-setters flake).

Seen meanwhile (not changed): a new floor's entry shows the first floor's plan (tabs "Ground
floor", "F#2", the first active), not its own.

### The kept notch, option 2 (2026-11-22, committed)

Agreed (2026-11-22): N1, outside any editor no return (today's behaviour); N2, the neighbour's
face at the editor's start found by geometry, not by row id; N3, the mirror case (a wall widened
in an entry, then dragged towards the neighbour, moves whole at its widened width) left out, a
follow-up if the hand test asks for it, since narrowing back drops the explicit thickness widen
stores.

- *Core (`derive/entry-return.js`, new).* A drag of a shared wall away from its one neighbour,
  under `widen`, in an editor: how far the neighbour's face now stands past where the editor
  first saw it. That much of the drag moves the whole wall back (`move_wall`), exactly, however
  the drag snaps; the rest widens as before (limit, hold and detach measured after the return).
  `resizeFace` runs the two passes. Where the editor first saw the face: the earliest of the
  plans the editor went through in which the neighbour had a line facing the same way as its face
  now, overlapping the shared stretch, on the dragged room's side, with a line of the dragged room
  facing it across a wall (no wider than the widen limit). Revised after the first hand test, see
  below.
- *Core (`session.js`).* Each editor scope keeps the plans it went through (the plan it opened
  on, then the plan after each commit, synchronize, undo, redo or child cancel; a private map,
  not in `getState()`); `preview` hands them to the derived command (`entryStates`, each plan's
  copy of the floor as `entryFloors`).
- *Core (`canvas-controller.js`).* Found by the headless check: the web canvas previews in a
  session of its own (the editor commits), with no scope, so the drop returned the wall while the
  drag showed it widening. A managed controller now opens a scope of its own in its session when
  it creates it (the plan the canvas opened on: the entry's start) and previews in it
  (`previewScopeId`).

Hand test (restart the test page, core change): `?form=plan`, View, double-click the Bedroom
(its entry opens over the floor's), select W3 (left of its door), push it 0.5 m down into the
next room (the notch), release, then drag it back: the next room's face comes back with it
while dragging, and at 0.5 m the plan is the one the entry opened on; drag further: the wall
widens as before (up to 0.7 m), the next room stays. Save, reopen the Bedroom, drag back: the
saved push stays (the entry opened on it). Core 693 of 693
(`building-plan-derived-entry-return.test.js`), web 384 of 391 (the worker tests and the
numeric-setters flake).

First hand test (2026-11-22, capture `state-2026-11-22T10-53-48-254Z.json`): the first wall
returned; a second didn't. The sequence, read from the capture: Room 1 beside the taller Room 2;
W2 pushed into Room 2 (the notch), W1 and W3 pushed into the notch's top and bottom sides, then
dragged back: the sides stayed. Cause: the return looked for the neighbour's face only in the
plan the entry opened on, and the notch's sides didn't exist then (W2's push in the same entry
made them). A second fault turned up reproducing it: the lookup could take another face of the
neighbour within reach for the pushed one (the core example: A's side pushed 0.3 into B's notch
side, dragged back 0.6, B's side ended 0.3 past where it was; B's far side matched), with only a
depth check against it. Agreed fix (2026-11-22): the session keeps every plan the entry went
through, and the return reads the earliest that has the face, which must face the dragged room
across a wall (replaces the depth check). Three tests added (the report's sequence in a session
and through a managed canvas, the far face within reach); they fail with the start plan only, the
far-face one also without the across-a-wall check. Core 696 of 696, web 385 of 391 (the worker
tests). Headless on the real canvas: W3 pushed 0.498, A's side pushed 0.299 into the notch's side
(5.2 to 5.499), dragged back 0.498: the side returns to 5.2 and A's side widens to 4.801, during
the drag and after the drop.

Hand test, round 2 (restart the test page, core change): as above, then in the same entry push
the Bedroom's right side, where it now meets the next room's notch, further into it, and drag it
back: the notch's side comes back with it, then the wall widens. On your plan: W2 into Room 2,
then W1 or W3 into the notch's sides and back.

Hand-tested 2026-11-22 (round 2: works). Committed: core `bcd0861`.

### 3c-4: lengths for free walls and columns (2026-11-22, hand-tested, committed)

Agreed (2026-11-22): a free wall's end shows its run's length along the centreline, a split point
both runs; a free wall moved, its clearances along its own axes (across from its faces, along
from its ends); a column, across x and y; one per axis, the nearer side, 0 not drawn; a new
module, since `drag-lengths.js` is at 237 lines.

- `content-lengths.js` (new): `runLength` (beside the wall, clear of its face: above it, or left
  of it when it runs up and down), `splitPointLengths` (each run on the outside of the bend),
  `clearances` (a ray from each side of the element along the axis to the room's inside face,
  the nearer kept; under 5 mm, a side on a wall, not drawn), `columnClearances` (from the middle
  of each side), `freeWallClearances`, `freeWallHalfWidth` (from the centreline and the row's
  face). Clearances are drawn along the gap itself (no offset).
- Legacy canvas: `contentDragLengths`, from what the canvas draws (the wall's rendered points, the
  column as drawn), dispatched before the room lengths; a dimension may carry its own offset.
- Targets are the room's inside face only ("face to inside face"); other free walls and columns
  are not measured to.

Hand test (reload the test page; web only): `?form=plan`, View, double-click the Bedroom. Wall
tool, draw a free wall across it; Select, click it, drag an end: its length above it; drag its
grip: the clearance across (from the nearer face) and along (from the nearer end), none for a side
on a wall. Split it, drag the split point: both runs' lengths, outside the bend. Add column (it
lands at the room's centre), drag it near a corner: its clearance across x and y; against a wall:
only the other axis. Tests: `building-plan-content-lengths.test.js` (10); web 395 of 401 (the
worker tests). Headless on the real canvas: all four gestures as described. Seen there: a column's
clearance upwards runs over its label (C#1), and a free wall's clearance across can touch its
label; hiding the dragged element's own label while it moves would clear both (to decide).

Hand-tested 2026-11-22: works. Committed: form0-react `b092562`. Hiding the dragged element's
label: on hold. Found at the hand test, in core, not 3c-4 (agreed 2026-11-22, each its own unit
before the step 3 docs wrap-up):

- *A split point doesn't hold its wall's line.* Dragged, it snaps as a free end does (corners,
  faces, lining up, else 1 cm steps); nothing pulls it onto its own wall's line, so it is hard to
  slide along a straight wall. Fix: the runs' lines as the drag found them pull it (8 px, 13
  held), with a guide; corners and ends first, Alt none.
- *A return can't be moved* ("Move an adjacent partition portion to adjust this return.",
  capture `state-2026-11-22T11-47-02-185Z.json`: W9.2, the return made when W9.1 moved). Today's
  rule. Change: a return moves parallel to itself, its ends sliding along the neighbouring
  portions' lines (they lengthen or shorten, keeping their direction), as a room wall's jog does;
  refused when a portion would vanish or the return runs nearly along one.

### A split point's pull and moving a return (2026-11-22, hand-tested, committed)

Two core units from the 3c-4 hand test, each committed on its own after the hand test.

- *The split point holds its wall's line* (`free-wall-bend.js`, `interaction.js`). The runs' lines
  as the drag found them (each far end through the split point, across the room) are line targets
  of the split point's pull, after corners and ends (8 px, 13 held; Alt none). On one, the point
  goes on the 1 cm step from that run's far end (the run a whole centimetre long), with a guide
  from that end. On a straight wall both lines are the wall's line: the point slides along it.
  Tests (2, in `building-plan-free-wall-bend.test.js`) fail with the old pull.
- *A return moves* (`derive/partition-portions.js`, `moveReturn`). Parallel to itself, by the part
  of the move across it; its ends slide along the portions it joins (they lengthen or shorten,
  keeping their direction). Refused when a portion would shrink to nothing
  (`partition_return_collapse`) or runs nearly along the return (`partition_return_parallel`).
  The stored paths are faces on one side, all at the same distance from the centrelines, so the
  centrelines follow. Bends aren't offered once a return exists (as before). Tests: new
  `building-plan-partition-return-move.test.js` (3), failing without the change. On the capture,
  W9.2 moves 0.3 either way; 0.84 right or 0.9 left are refused.

Core 701 of 701, web 395 of 401 (the worker tests). Headless on the canvas: a split point dragged
3 cm off its wall stays on it (lengths whole centimetres, a guide along the wall); a return made by
moving a portion down moves 0.3 m sideways, the portions next to it following.

Hand test (restart the test page, core change): a room entry, draw a free wall, split it, drag
the split point along the wall a little off it: it stays on the line, then leaves it when you pull
away; bend it, drag again: each run's line holds. Then split a straight wall, move one portion
sideways (a return appears), select the return and drag it: it moves, the portions next to it
lengthen and shorten; too far, the refusal.

Hand-tested 2026-11-22: both work. Committed: form0-core `68747f3` (split point), `d95d345`
(return).

### Step 3: wrap-up (2026-11-22)

Step 3 (handles and live lengths, web) is done, each unit hand-tested before its commit:

| Unit | What | Commits |
|---|---|---|
| First part | Hit areas in screen pixels, openings grabbed anywhere, the wall grip; Pin in the rail, hints in the status line, fit on open | form0-react `b5dc3d9` and earlier |
| 3c-1, 3c-1b | One handle style (3-H1), grips (3-H2), cursors that follow the element and what the canvas allows (3-H3), the pin badge (3-P) | form0-react `e9707ac`, `21f4ba8` |
| 3c-2, 3c-2b | `draw/dimensions.js` (3-L3, 3-L4); lengths for doors and windows (the full chain along a side) and a room being drawn, which snaps | form0-react `2d18dd2`, `b512976` |
| 3c-3 | Lengths for room walls and corners, corner to corner (3-L2) | form0-react `0fd00e3` |
| 3c-4 | Lengths for free walls (a run, both runs at a split point) and clearances for a moved free wall or column | form0-react `b092562` |

Along the way, in core (each its own unit): the undo owner (`f83c85c`), a new entry's Undo
(`97a127b`), the cap band (`f008b24`), the kept notch option 2 (`bcd0861`), a split point holding
its wall's line (`68747f3`), moving a return (`d95d345`).

Left out of step 3, by decision: column resize on the canvas (3-H4, step 4; sizes are typed);
beams beyond style and cursor (3-H5, the beam unit); hiding a dragged element's own label (on hold
2026-11-22); a length shorter than its pill drawn outside its segment (with step 2). Clicking a
length to type it is step 4.

### F1: an entry shows its own floor (2026-11-22, hand-tested, committed)

Seen (reproduced headless): Add Floor opened the new floor's entry on the Ground floor, its tab
active and its room selected; a room drawn there went to the Ground floor. Cause: the entry passes
its floor as `scope.floorId` (`form-renderer.jsx`, from the editor's row), but nothing used it to
choose the floor shown; the core canvas controller always started on floor index 0. So any floor
or room entry on another floor showed the first floor, not only a new one.

- *Core (`canvas-controller.js`).* The controller keeps the floor shown by id (`shownFloorId`): a
  `floorId` option (an entry's own floor), `showFloor(floorId)`, and a tab chosen
  (`setActiveFloor`); `refresh` picks it whenever the plan changes, so it stays shown when floors
  are added or reordered. None given: the first, as before.
- *Web (`canvas-host-mount.js`).* The managed controller gets `floorId` from the entry's scope;
  a scope change shows its floor.

Tests: `building-plan-canvas-shown-floor.test.js` (3: shown from the start with its tab active,
drawing goes to it, it stays as the plan changes and follows `showFloor` and the tabs), failing
without the change. Core 704 of 704, web 395 of 401 (the worker tests). Headless: Add Floor shows
F#2, empty; a room drawn there stays on F#2; its room entry shows F#2.

Hand test (restart the test page, core change): `?form=plan`, View, Add Floor: the new floor's
tab is active and the canvas empty; draw a room: it stays there; double-click it: its entry
shows the same floor. On a plan with two saved floors, open the upper one's entry, and a room's
on it: each shows its floor.

Hand-tested 2026-11-22: works. Committed: form0-core `f685d76`, form0-react `418114c`. Decided
for F2 (2026-11-22): U1 kept (a floor with no elevation shows nothing under it, a new floor
included until its elevation is typed); the chip is muted text in the floor tab row, after the
tabs; in a floor or room entry only the entry's own floor tab shows (all tabs on the plan page).

### F2: the floor below, drawn and named (2026-11-22, hand-tested, committed)

As decided (U1 to U4; the chip in the tab row; an entry shows only its floor's tab):

- *Core (`floor-below.js`, new; `canvas-controller.js`).* The canvas snapshot's `floorBelow`: the
  nearest floor before the one shown in level order with a lower story elevation (none for a
  floor with no elevation, the lowest, or one only at the same level), with its label (its tab's)
  and outlines in canvas units: its wall bands (`buildingPlanFootprints`, free walls included) and
  its columns (position and size). Display only. Worked out on each refresh; a preview reuses it
  (an edit of this floor can't change it).
- *Web.* `draw/floor-below.js` (new): hairline outlines (one screen pixel, both faces, no fills),
  in a new plan token `below` (the muted text mixed 70% into the background); the legacy canvas
  draws it after the room surfaces, before this floor's walls. The tab row names it after the
  tabs ("Ground floor below", `plan.floor.below`, quiet text). An entry's tab row shows only its
  own floor's tab (`entryFloorTabs` in `canvas-adapters.js`, all of them if none matches); the
  plan page shows all. The canvas reports tabs with their floor id and the floor below's label;
  the host keeps both in one state.

Tests: core `building-plan-floor-below.test.js` (3: the bands and columns, named; none for the
lowest, no elevation, the same level; a preview keeps it); web `building-plan-floor-below.test.js`
(3: the entry's tab, the fallback, the outlines drawn). Core 707 of 707, web 398 of 404 (the worker
tests). Headless: Add Floor, elevation 3: only F#2's tab, "Ground floor below", the Ground floor's
bands as hairlines; a room drawn over them shows them on its surface, its walls cover them.

Seen there, not changed: an empty new floor doesn't fit its view to the floor below (the fit on
open has nothing to fit, and the floor below only appears once the elevation is typed).

Hand test (restart the test page, core change): `?form=plan`, View, Add Floor, type a story
elevation (3): the tab row shows only the new floor's tab and "Ground floor below", the canvas the
Ground floor's walls as thin grey outlines; draw a room over them: the outlines show inside it,
not over its walls. Clear the elevation: they go. The Ground floor's own entry: no floor below,
only its tab. The plan page: all tabs.

Hand-tested 2026-11-22: works. Committed: form0-core `930c69b`, form0-react `e675129`. Found at
the hand test, both from 2026-11-08 (v2 editing), not from F2:

- *A cleared elevation keeps the floor below.* An entry's values reach the plan through core's
  `editor.completeRow`, which writes a row only when its changed fields are valid; a required
  field cleared isn't, so the plan keeps the last valid value (3) and the canvas, which reads the
  plan, keeps the floor below. Every plan field behaves so (a floor's wall thickness cleared keeps
  the walls' last thickness). Kept (2026-11-22): the canvas shows the last valid plan; Cancel
  reverts. Letting the plan take an empty required value would change every plan field.
- *Save with a cleared required field shows no validation.* The entry's Save asks the editor to
  complete the row first and stops unless it is applied or unchanged; a field typed or saved,
  then cleared, makes it invalid, so Save stopped before counting the submit, which turns on the
  Validation panel and the red fields. To fix (web).

Decided (2026-11-22): an empty floor fits its view to the floor below when it appears; F3 next.

### Save shows why; an empty floor fits to the floor below; F3 (2026-11-22, hand-tested, committed)

Three units, each committed on its own after the hand test.

- *Save with a cleared required field (web, `form-renderer.jsx`).* When the plan editor can't
  complete the row (`invalid`: a required field cleared, a value it can't take), the entry's Save
  now counts the attempt before stopping, so the Validation panel and the red fields show; the
  form's own validation says why. Both paths seen at the hand test: a field typed then cleared,
  and a saved floor reopened with its elevation cleared. Test in `building-plan-editor.test.jsx`,
  failing without the fix.
- *An empty floor fits to the floor below (web, legacy canvas `fitToContent`).* With no rooms, the
  fit uses the floor below's outlines. The fit on open stays pending on an empty floor, so it
  runs when the floor below appears (its elevation typed); the first room drawn then no longer
  moves the view.
- *F3: pulls to the floor below (core `interaction.js`; web ring).* Its wall bands' corners (both
  faces) join the pulls of drawing a room (`snapPoint`), a room corner (`snapCorner`), a room wall
  and moving a room (`snapTranslation`: an edge into line with a corner below). Today's reach and
  hold, Alt none. Nearest wins, a tie goes to this floor (U8; `choose` breaks equal errors in this
  floor's favour). A face of this floor in contact still ranks first, as today. Guides from a
  corner below carry `below`; the canvas rings that corner (5 px, the guide's colour). Free walls
  and columns later (U6). Tests: `building-plan-floor-below-pull.test.js` (3), failing without it.

Core 710 of 710, web 398 of 405 (the worker tests and the numeric-setters flake). Headless: the new
floor, elevation 3, fits to the Ground floor's outline; a room drawn near it snaps its edge onto
the inside face below, a ring on the corner; elevation cleared, Save: Validation 5, the fields red.

Hand test (restart the test page, core change): Add Floor, type elevation 3: the view fits to the
Ground floor; draw a room near its walls: corners and sides pull onto the floor below's corners
(a ring marks the corner), Alt draws freely; drag a corner, a wall, the whole room: same. Clear the
elevation and Save: the Validation panel and the red field. A saved floor reopened, elevation
cleared, Save: the same.

Hand-tested 2026-11-22: all work. Committed: form0-react `1c2a3c9` (Save), `a800458` (fit),
`fdd24ca` (ring); form0-core `5666d82` (F3 pulls). Asked at the hand test: the room tool's first
corner snapping before the press (below).

### The room tool shows where a room would start (2026-11-22, hand-tested, committed)

Asked at the F3 hand test: on an empty floor, the cursor should snap to the floor below's
corners before drawing starts, as the corner being dragged does. The press already pulled the
first corner (`snapDraftCorner`), but nothing showed it until the drag. Now, with the room tool
and no room being drawn, a pointer move works out that corner the way the press will (into line
with rooms and the floor below, Alt none) and the canvas draws the handle there, with the pull's
guides and the ring on a corner below. The press starts the room there; leaving the canvas or
changing tools clears it (and its guides). Legacy canvas only (`draftStart`). Test in
`building-plan-drawing.test.js`, failing without the change. Web 400 of 406 (the worker tests).
Headless: the room tool a few pixels off a corner below: the handle on the corner,
its guide.

Hand test (reload the test page; web only): a new floor with an elevation, the room tool: move
the pointer near the floor below's corners: a handle jumps onto them (a ring when it's a corner
below); press there and draw: the room starts on that corner. Alt: the handle follows the pointer.

Hand-tested 2026-11-22: works. Committed: form0-react `40f827d`.

### Opening entries by double-click: N1 to N3 (2026-11-22, hand-tested, committed)

The decided navigation (see "Opening entries by double-click" below), in three units, each to
commit on its own after the hand test. Web only; no core change, no record change.

- *N1: a Floor canvas and the plan page open rooms only.* `entry-chain.js` (new):
  `doubleClickTarget` cuts the element's index path to its room on a floor-level canvas (`parent`
  or `floor-modal`); the managed controller's `focusRow` goes through it (`canvas-host-mount.js`).
  Legacy canvas, the press only: it records what a double-click opens before its capability
  checks (room and wall handles, columns, beams, doors and windows), since a Floor canvas can't
  drag columns, beams or handles and the plan page can't move anything. Found headless: the plan
  page's canvas isn't read-only (its controller is), so a door press there returned at `canMove`
  before recording anything. Also fixed: the locked press (view-only entries, read-only records)
  read `opening.opening.id`, undefined (`findOpeningNearPoint` gives `openingId`), so no door or
  window opened from a locked canvas.
- *N2: every level a real dialog.* The entry's `focusRow` opens the next row only
  (`nextEntryStep`), passing the rest of the path as `buildingPlanFocusPath`; the dialog opened
  carries on from its mount effect (`chained`), which shows the list towards the next row (as the
  navigation's list entry does), that row marked and selected on its canvas (a new `select` prop;
  the scope effect moved, unchanged, from `canvas-host.jsx` into `use-plan-scope.js` with it). The
  effect moved below the dialog's list reset on open. The dialog double-clicked in stays as it
  was. `markPlanRow` ignores the entry's own element: a view-only entry (a wall) selects it again
  on every update, which dropped the row marked on the way. The issues list's items carry their
  `fieldName`, so its double-click focuses the field, as the root Validation tab's does.
  `invalid_routing_context` goes: no path skips a level.
- *N3: the path in the header of nested RepeatableSection dialogs.* Each dialog reports its row
  title as it is now to the stack (`modalRecordTitles` in the form); its header shows
  `dialogPathParts` (`dialog-path-parts.js`) through `DialogPath` (`dialog-path.jsx`, styles in
  `dialog-path.css.js`) in place of the list's label. A first-level dialog on its page reads as
  before. When the path doesn't fit, by the parts' natural widths, it collapses to "Floors › … ›
  Bedroom › Walls", then to "… › Walls"; the parts before the title shrink first.

Tests (each failing without its change): `building-plan-entry-chain.test.js` (rooms only, the
next step, presses on a Floor canvas or the plan page and on a locked canvas),
`building-plan-editor.test.jsx` (a wall issue opens Floor › Room › Wall, the floor and the room
on their lists with the row marked, the wall's header path), `dialog-path.test.jsx` (the parts,
the collapse, a nested ordinary RepeatableSection), `building-plan-findings.test.js` (an item's
field). Web 407 of 413 (the worker tests).

Headless on the fixture: plan page, a room, a wall or the door: Floor › Bedroom, the Floor on its
Rooms list with Bedroom marked. Floor canvas, a wall or the door: the Bedroom only, the Floor on its
page. Room canvas, the door: W3 on its Doors list ("Shared door" marked) › the Door; the door's
label edited and saved: the list marks "Edited door"; the Wall saved: the Room as it was. A
view-only W3 opened by hand, its door: the Door, W3 as it was. The issues list in the Floor
dialog, a wall finding: Room on its Walls list (W1 marked) › W1, focus in its field. Header: wide
and medium show the whole path, phone "… › Walls". No console errors or warnings.

Hand test (reload the test page; web only):
- N1: on the plan page and on a Floor canvas, double-click a room, a wall, the door and a column:
  each opens its room only (the plan page: the Floor, then the Room).
- N2: in a Room, double-click the door: the Wall opens on its Doors list with the door marked,
  then the Door; Cancel steps back through each. From a Floor's "n issues" (`form=plan-issues`,
  after Submit), double-click a wall finding: Room › Wall, the field focused. Edit and Save in a
  Door opened so: no `invalid_routing_context` in the console.
- N3: the header of each nested dialog names the path ("Floors › Ground floor › Rooms"), the row
  in the bar; a Floor reads "Floors"; Building Condition Survey, Rooms surveyed › Observations, the
  same; Width "Phone": the path collapses, the title stays whole.

Hand-tested 2026-11-22: works. Committed: form0-react `665230e` (N1), `9c056f5` (N2), `84b53aa`
(N3).

Found at the hand test, and decided (2026-11-22):

- *A false "unsaved changes" on Cancel.* Opening a wall from a Room and coming back, the Room's
  Cancel asked with nothing changed; a Floor asked even when opened and cancelled at once.
  Read headless from the comparison Cancel makes (`hasEntryChanges`): after a child dialog
  closes, the Room's draft rows carry the editor's evaluation (`visible`, `required`, `errors`,
  `read_only`, merged by core's `evaluate` into the record `getRecord()` returns), which its
  opening snapshot doesn't; and a floor row saved by core has `null` for an unanswered choice
  where the dialog holds `{ choice: [], other: [] }`. Not from N1 to N3 (opening a wall by hand
  from the list does the same). Weighed: fixing it in core (evaluation beside the record; rows
  written with canonical choice values) was set aside, since it changes exported records
  (Reform reads them). Decided: the form compares data only (display state ignored, empty
  values alike), for every entry.
- *Clickable breadcrumbs.* Decided: a part of the path works as the Cancel and Back presses from
  the top down to its level, each asking as it does today; keeping the changes stops there. A
  list part lands on that list, a row part on its page, the first part closes every dialog; the
  "…" stays inert.
- *A Floor canvas edits rooms only.* A door double-clicked on a Floor canvas showed the door and
  its wall selected (a click selected them, since doors slid there), and the room opened.
  Decided (revising 3c-1b, where the capsule was made to slide an opening on a Floor canvas): a
  Floor canvas draws, moves and attaches rooms only; doors and windows don't slide there (walls,
  columns and beams already didn't, and corners don't reshape there). A click on anything inside
  a room selects the room, on a Floor canvas and on the plan page, so the canvas, the Rooms list
  and the double-click agree.

### Cancel, a Floor canvas for rooms, clickable breadcrumbs (2026-11-22, hand-tested, committed)

The three decisions of the N1 to N3 hand test (see there), each a unit to commit on its own;
they share one hand test. Web only, no record change.

- *A: Cancel asks about data only* (`utils/entry-data.js`, `sameEntryData`). An existing row's
  Cancel compares its data with the snapshot it opened with, leaving out a row's display state
  (`visible`, `required`, `errors`, `read_only`) and treating empty values alike (`null`, `''`,
  `[]`, an empty choice). A new row compares as before, so an untouched new row still asks:
  found by `runtime-retention.test.jsx`, which expects that prompt; making it data-only too
  would change every RepeatableSection's Add then Cancel (to decide if wanted).
- *B: a Floor canvas edits rooms only* (`controller.js`: `canMove` off on a Floor canvas; doors
  and windows no longer slide there, their cursor is the arrow). On a Floor canvas and on the
  plan page, a press on a wall, door, window, column, beam or room handle selects its room
  (`selectRoomOf`, legacy canvas, in the branches that refuse the drag), and on the plan page a
  press on a room selects it. A canvas scoped to a room is unchanged.
- *C: clickable breadcrumbs.* The parts before the title are buttons (`DialogPath`,
  `dialogPathParts` now giving each part its target: the dialog to land on and the list it then
  shows). The form keeps the request (`dialogStepUp`); each dialog above the target, on top in
  turn, closes as Back then Cancel would (`use-dialog-step-up.js`), asking when it has changes;
  keeping them stops there. The target then shows its list, or its page. The first part closes
  every dialog. `cancelEntry` now tells whether the dialog closed; the list-entering code is
  shared (`showNestedList`, the chain uses it too).

Tests (each failing without its change): `entry-data.test.js`, `building-plan-editor.test.jsx`
(a floor opened and cancelled, a room after one of its walls: no prompt; a room holding a saved
wall edit: the prompt), `building-plan-floor-selection.test.js`, `building-plan-handles.test.js`
(a Floor canvas's cursors), `dialog-path.test.jsx` (each part's target; a row's part, a change on
the way kept and then discarded, the first part). Web 415 of 421 (the worker tests).

Headless on the fixture: a Floor opened and cancelled, and a Room after a wall and Cancel, ask
nothing; on a Floor canvas a drag on the door changes nothing (the Floor's Cancel then asks
nothing); from a Door opened through the Room canvas, "Rooms" lands on the Floor's Rooms list,
then "Floors" closes every dialog. No console errors.

Hand test (reload the test page; web only):
- A: open a Floor and Cancel: no prompt. Open a Room, open a wall, Cancel, Back, Cancel the Room:
  no prompt. Edit a wall field, Save, Cancel the Room: the prompt. Add a floor and Cancel: the
  prompt, as before.
- B: on a Floor canvas, click a door, a wall, a column: the room is selected (not the door or
  wall); a door doesn't slide; double-click: the room opens. On the plan page, click a room or a
  door: the room is selected.
- C: from a Door opened through a Room canvas, press "Bedroom": the Room on its page; press
  "Rooms": the Floor on its Rooms list; "Floors": every dialog closed. Edit a field in the Door
  first: pressing a part asks; Cancel keeps you there, "Yes, discard" goes on up. Building
  Condition Survey, Rooms surveyed › Observations: the same.

Hand-tested 2026-11-22: works. Committed: form0-react `99f5674` (A), `52c9165` (B), `aee3e91` (C).

### Step 2: decisions (2026-11-22)

Settled with a mockup (https://claude.ai/artifact/UeBG8QwWJG7zgLqzAtizfG; a drawing of a sample
floor, not the real canvas). Read from the code while aligning (not yet checked headless): every
wall in the canvas snapshot carries its record `path`, so `controller.fieldState(wall.path,
'wall_plaster')` and `'wall_plaster_thickness'` give the resolved values, floor defaults included;
boundary walls and free walls have the `_outside` copies; the floor tab row already has an end
cluster (View only, issues, Undo and Redo); room areas aren't drawn anywhere (left out of step 2).

- **S1, the Show menu.** A "Show" button in the floor tab row's end cluster, before Undo and
  Redo, on every plan canvas (the plan page, floor, room and element entries, view-only ones
  included); a dot on it while a layer is off.
- **S2, what it holds.** Three switches, all on by default: Lengths, Plaster, Floor below (listed
  only when the floor has one). No "All rooms" (two lengths on every shared wall).
- **S3, how long a choice lasts.** One setting for every plan canvas of a form, in memory for the
  form's life: a provider in its own module, mounted once by `form-renderer.jsx` (wiring only).
  No localStorage; two forms on one page don't share it.
- **S4, the floor below.** Its switch (U3) goes in the menu, on by default. Off hides its outlines
  and the "… below" name in the tab row and stops its pulls (Alt still frees one gesture). The
  pulls are worked out in core (the snap functions read the controller's own snapshot), so core
  gets a controller setting that every pull path follows, U6's included (name to settle in 2a);
  interaction only, no record change.
- **S5, which faces.** Every face whose resolved plaster is "Plastered": room sides from their
  own row (a shared wall, each side from its room's row), outside faces of boundary walls, both
  sides of free walls. Broken at doors and windows, faded with the scope (V1); columns have none.
  To check in 2b: the outside band wraps outside corners and needs the wall bands' outline; if
  this floor's isn't reachable from the web, a display-only addition to the snapshot (like U4)
  is to agree first.
- **S6, the band.** The plaster's real thickness, to scale like the walls (they have no minimum),
  drawn on the face into the room: the space it takes from the room. At least 2 px on screen
  (on a typical screen 10 to 20 mm is about 1 px at the fitted zoom); exact from about 140%
  (20 mm) to 290% (10 mm). The value goes with the selected wall's name ("W#1 · plaster 15 mm",
  "not plastered"). Rejected: a band by thickness, not to scale (1 px per 5 mm).
- **S7, what lengths measure.** The bare wall face, as the drag lengths and the record do; the
  band sits inside them.
- **S8, which room.** An entry: its own room; a wall, door or window entry: its room, with that
  element's chain. The plan page and a Floor entry: the room you click (none selected, none).
- **S9, which lengths.** Each side corner to corner (3-L2, as in 3c-3), inside the room. The
  selected wall's side adds its chain (split points and openings) at the usual offset, the whole
  side moving further in. The selected wall's name moves in past its lengths; the status line
  names the unit.
- **S10, while dragging.** The drag's lengths replace the room's; a room being drawn keeps its
  width and depth.
- **S11, a pill that doesn't fit.** Past the end of its segment, on its line extended (a spot
  inside the room first, then the chain's outer side); stepped out with a short leader when both
  spots are taken. In `draw/dimensions.js`, so the lengths while dragging get it too.
- **S12, zoomed out.** A room's lengths hide when the room is too small on screen to hold them;
  a drag's lengths always show.
- **U6** (the floor below, next after step 2): free walls and columns pull to the floor below
  (its wall corners and faces, as rooms do); a column's centre onto the centre of the column
  below, centre to centre whatever their sizes; the ring and the pull rule as F3.

Units, each hand-tested before its commit (2a and 2b can share one hand test): **2a** the Show
menu and its setting, with the floor below's switch and the core pull setting; **2b** the
plaster band; **2c** the room's lengths, with S11.

*Beams and exported records* (asked 2026-11-22). Wall beams would add a collection on each wall
(stored on the physical wall, a copy per room side, as doors and windows are) with new fields
(offset, length, position, height); room beams keep their shape and gain a height; the leftover
`beam_wall_segment_index` and ratios could go. Nothing existing changes shape. Reform
(`reform-backend-nestjs` checked): no beam- or plan-specific record code (the record sync walks
Section, BuildingPlanSection and RepeatableSection generically; validation; the billing
entitlement), and building plans aren't live, so there are no stored plan records to migrate;
only `docs/building-plan-v2-system-fields.md` to update. The earlier concern was a changed export
of an existing field type (choices); this is additive. Not checked: whether core writes an empty
collection as an empty list or leaves it out. Agreed: 3a first (today's room beams: snapping,
rule 1, following their walls; no data change, and still needed for beams across a room), then
wall beams as a core design round straight after (open question 1, a beam whose wall splits),
not waiting for step 6.

### 2a: the Show menu and the floor below's switch (2026-11-23, hand-tested, committed)

- *Core (`canvas-controller.js`).* `setFloorBelowPulls(on)`, on by default: off, the scene the
  interaction's pulls read has no floor below, so every pull path stops (drawing a room and its
  start preview, a corner, a wall, moving a room; U6's later). The snapshot keeps `floorBelow`.
  Interaction only, no record change. Test in `building-plan-floor-below-pull.test.js`, failing
  without the change.
- *Web.* `plan-layers.jsx` (new): `PlanLayersProvider`, mounted once in `FormRenderer` around
  the form (wiring only), so the plan page and every entry dialog share one setting for the form's
  life (S3); `usePlanLayers` hands it to the canvas (`setLayers`) and the core controller
  (`setFloorBelowPulls`), also at mount (`canvas-host-mount.js`); a canvas outside a provider keeps
  its own. `plan-show-menu.jsx` (new): "Show" in the floor row's end, before Undo and Redo, a
  dot while a layer is off; switches in a menu that a click elsewhere or Esc closes. While open
  it carries the open-dropdown marker (`data-form0-dropdown-open`), since a dialog's key handler
  otherwise stops Esc before it (found headless). `FloorTabs` lists the layers the floor has:
  in 2a only "Floor below" ("{floor}, and the pulls to it"), so the button shows only on a floor
  with a floor below; Plaster comes with 2b, Lengths with 2c. Off, the "… below" name goes and
  the legacy canvas neither draws nor fits to the floor below (`shownFloorBelow`). Texts in
  `plan-text.js` (`plan.show.*`).

Tests: `building-plan-show-menu.test.jsx` (2: the switch on the plan page hides the name and
stops the pulls, the upper floor's entry follows the same setting, switched back on there; Esc
closes the menu and not the dialog; the canvas's `shownFloorBelow`), failing without the change
(the Esc check fails without the marker). Core 711 of 711, web 417 of 423 (the worker tests).
Headless on the test page: the plan page's Ground floor has no Show; Add Floor, elevation 3: "Ground
floor below" and Show; the room tool 3 px off a corner below starts on it (ring, guide); Floor below
off: outlines and name gone, "some hidden" on the button, Esc closes the menu and keeps the
dialog, the room tool's start stays at the pointer; on again: back. No console errors.

Seen, not changed: "n issues" (`plan-issue-list.jsx`) has the same Esc gap inside a dialog (the
list stays open); the same marker would fix it, a unit of its own if wanted.

Hand test (restart the test page, core change): `?form=plan`, View: on the Ground floor no Show.
Add Floor, type a story elevation (3): "Ground floor below" and Show beside Undo; open Show:
"Floor below" checked. Uncheck it: the grey outlines and the name go, a dot on Show; Esc closes
the menu, the dialog stays. Draw room near where the floor below's corners were: no pull, no ring.
Check it again: outlines back, the pull back (Alt still draws freely). With it off, close the
entry and open a saved upper floor (or the plan page on an upper floor's tab): it stays off there
too. Reload the page: back on.

Hand-tested 2026-11-23: works. Committed: form0-core `37ba511`, form0-react `c67c641`. Asked at
the hand test, a small unit of its own with 2b's hand test: Show stays in the row, disabled, when
there is nothing to switch (from 2b Plaster is always listed, so the same idea goes to the menu:
"Floor below" listed on every floor, disabled where there is none); the dot on Show larger.

### 2a-2 and 2b: Show's notes, the plaster band (2026-11-23, hand-tested, committed)

Two units, one hand test, a commit each.

- *2a-2, Show's notes (web).* "Floor below" is listed on every floor, disabled with "No floor
  below this one" where there is none; Show is disabled only when no switch applies (from 2b
  Plaster always does, so it stays enabled); the dot counts only switches that apply; the dot
  is 12 px (was 9).
- *2b, the plaster band (web; no core change).* `plaster-values.js` (new): the wall rows' plaster
  fields found through `meta.fieldBindings` (their data names carry a schema hash), each face read
  with the controller's `fieldState` (resolved values, floor defaults included; thicknesses in
  metres): the row's own face, and the face across (an exterior wall's outside face, a free
  wall's "Other side"; not applicable on a shared wall). Read on accepted snapshots only and kept
  while a preview lasts, found by wall id, row id, or room and physical wall. `draw/plaster-bands.js`
  (new): a band on each plastered room side into the room, the real thickness to scale and at
  least 2 px, cut where a door or window's axis lies within the wall; a free wall's two faces;
  outside faces from the outer edges of the walls' footprints (open space beyond), each piece given
  to the exterior face a wall's thickness behind it (or the nearest within 60 cm: the corner
  pieces), running on round an outside corner. Drawn after the room surfaces and the floor below,
  before the walls, faded with the wall's scope level (plan tokens `plaster`, `plasterFaint`). The
  selected wall's name adds its plaster ("W1 · plaster 15 mm · outside 20 mm", a free wall's
  "other side", "not plastered"), in mm or in by the plan's unit. The Show menu's "Plaster" switch
  (on by default) hides both.

Chosen while checking (to confirm at the hand test): plaster is drawn over the selected room's
outline. A room in its own entry counts as selected, and its 3-unit outline drawn on top covered
a 15 mm band completely (tried, reverted); now the band shows, and the selection shows through the
room's tint and on faces without plaster. Alternative: trace the selected outline at the plaster's
inner edge.

Tests: `building-plan-plaster.test.js` (6: names and values on a core plan with floor defaults, a
preview's face finding its values, mm, comma and inches, the name's text; bands into the room at
2 px zoomed out and to scale zoomed in, on both sides of a shared wall and not on it, outside
faces wrapping a corner and running on past a shared wall's end, cut at an opening, a free wall's
two faces); `building-plan-show-menu.test.jsx` updated (Plaster switches and puts the dot on Show;
Floor below disabled on the ground floor), failing against 2a. Web 423 of 429 (the worker tests).
Headless on the test page: the Ground floor's defaults set to plastered 15 mm inside and 20 mm
outside: sand bands in both rooms and along the outside faces, wrapping the outside corner,
stopping at the door; Plaster off: gone; the Bedroom's entry: its bands full, the other room's
faded; W1 selected: "W1 · plaster 15 mm · outside 20 mm". No console errors.

Hand test (reload the test page; web only): `?form=plan`, View, open the Ground floor, set
"Select a default status for interior wall plaster" to plastered, 15 mm, and the exterior one to
plastered, 20 mm: thin sand bands on every room side and outside face; zoom in (about 300%): the
bands grow with the zoom, the outside one wraps the corners, both stop at doors and windows. Show:
"Plaster" and "Floor below" (disabled, "No floor below this one"); uncheck Plaster: the bands go and
the dot (larger) shows. Double-click the Bedroom: its bands full, the other room's faded; select a
wall: its name with the plaster ("· outside" on an exterior wall, none on the shared one). Change a
wall's own plaster (its entry, 25 mm, or not plastered): its band follows. Draw a free wall,
set its two sides' plaster: a band on each side. Drag a wall: the bands follow.

First hand test (2026-11-23, capture `state-2026-11-23T09-20-15-314Z.json`): works; three notes.
Reproduced headless and in core:

1. *A selected wall hid its plaster:* its stroke, 6 units centred on the face, covered 3 cm into
   the room. Decided, option A: selection strokes keep to the wall's side of the face (clipped
   outside the room, drawn twice as wide), the selected wall's and the selected room's outline;
   the room's outline is now drawn after the walls (`drawSelectedOutline`). This also replaces
   "plaster over the selected room's outline" above.
2. *A jog's leftover (W3.3) and a small blue segment.* W3.2 (x 0 to 3 at y 3, 35 mm) dragged
   0.752 down: the drag can't take its last 0.2 m (over Room 2's wall corner), which stayed as
   W3.3, a wall of its own with W3.2's copied plaster (`dividedFromWallId` W3.2). By F4 it is a
   cap (its material lies inside the walls round it), kept a wall only because its answers
   differ from W3's; F4′ (2026-11-13) left out thickness and height answers only. The blue
   segment: the cap from (2.8, 3) to (2.8, 3.2) had no plaster band (caps have no row), so the
   selected room's outline showed through. Decided: (b) in core, and plaster over caps (web).
3. *The label:* "plaster: 35 mm (int.) · 20 mm (ext.)" (agreed wording).

Fix round (to hand test):

- *Core, a drag's leftover is a cap (`derive/caps.js`).* A cap candidate whose subject goes on as
  another wall piece of the same result loses nothing as a cap (its answers and records stay with
  that piece), so its answers no longer keep it a wall. In a settled plan each piece has its own
  subject: this applies to the edit that leaves the stretch behind. Test in
  `building-plan-derived-cap-answers.test.js` (the capture's drag on the core example: W3.2 keeps
  its 35 mm, no other Bedroom row carries it, six rows), failing without the change. Core 712 of
  712. A capture saved before this keeps its W3.3 (by then a subject of its own): the drag has to
  be made again.
- *Web, plaster over caps (`draw/plaster-bands.js`).* A room side's band runs over its row's
  extent (core's `extentPoints`: the face up to the room's corner, over the caps next to it), so
  a cap shows its neighbour's plaster.
- *Web, selection strokes on the wall side* (`clipOutside`; the selected wall's stroke, the
  selected room's outline).
- *Web, the label* (`plasterLabel`): "plaster: 35 mm (int.) · 20 mm (ext.)", a free wall's "(this
  side)" and "(other side)", one face untagged ("plaster: 15 mm"), "none" for a face without it,
  "plaster: none" with none at all.

Tests: `building-plan-plaster.test.js` 7 (the wording; bands over a row's extent, failing without
it). Web 424 of 430 (the worker tests). Headless on the test page: floor defaults 15 and 20 mm,
W3.2 set to 35 mm in its entry, dragged 0.75 m down: the Bedroom's rows W1, W2, W3, W3.2, W4,
W8.1 (no W3.3), W3.2 keeps 35 mm; the jog's corner banded all round, caps included; W8.1 selected:
its stroke on the wall band, its 15 mm showing, "W8.1 · plaster: 15 mm"; W3.2 selected: "W3.2 ·
plaster: 35 mm (int.) · 20 mm (ext.)". No console errors.

Hand test, round 2 (restart the test page, core change; your capture keeps W3.3, so make the drag
again): set the Ground floor's plaster defaults; in the Bedroom's entry give W3.2 35 mm (its
entry), then drag it down about 0.75 m: no W3.3; the band runs round the jog, over the short
stretches by the corner (W3's 15 mm on the one at y 3). Select any wall: the blue lies on the wall
band, the plaster in the room stays visible; the room's outline too. The names read as agreed.

Second hand test (2026-11-23, capture `state-2026-11-23T09-57-13-507Z.json`): better; three
notes, traced headless and in core before any change:

1. *The room's outline beside a selected wall in a room entry:* not new. The canvas auto-selects
   a room when none is, so the entry's room is selected; before 2b its outline showed as a thin
   inner line (checked on a HEAD build), round 1's plaster hid it, option A made it 3 units on the
   wall side.
2. *Exterior plaster missing south of W3.3:* the return's band ends at y 3.2 over open ground; that
   end belongs to no side, and the web's rebuild gave outside plaster only to edges in line with
   an exterior face.
3. *W3.3 shifting right when W3 is dragged up:* caused by rule (b). With it the leftover is a cap,
   and caps don't follow their source's drag: core slid the return to x 3 (the room lost a 0.2 m
   strip). Without it the leftover row moves with W3 and the return stays. Plaster wrong while
   dragging: the web read values from the saved record only and matched them to the preview's
   walls by id.

Common cause: the web rebuilt which surface belongs to which side from rows, extents and
footprints; core already knows the sides with their resolved plaster (`side.properties`), the
caps and the footprints, for previews too. Decided (D1 to D5, 2026-11-23): D1, plaster surfaces
worked out in core (display only); D2, one rule for a stretch with no side of its own (in line
first, then the same wall, then any neighbour); D3, rule (b) reverted, leftovers a later core unit
(caps following their source's drag, then (b) again); D4, the selected room's outline only on the
plan page and a Floor canvas; D5, 2a-2 committed on its own (`1d6920b`). Asked meanwhile: whether
there is a cleaner approach; answer: make "surface" a core concept checked by invariants (each room
outline covered once, every surface owned) over every plan core has, later the F4 corpus.

Round 3 (to hand test):

- *Core (`plaster-surfaces.js`, new; `canvas-controller.js`).* `plasterSurfaces` in the canvas
  snapshot, previews included: the stretches of the walls' footprint edges with no wall material
  and no opening beyond (room sides, outside faces, free walls, caps, exposed ends), overlaps on one
  line kept once, each owned by the side whose face lies on it (the centreline, half the
  thickness over on the side's sign) or, by D2, by the stretch it continues; with the owner side's
  plaster (`buildingPlanSidePlaster`). Each wall row also carries `plaster` (its side's, and the
  face across where that is the row's: an outside face, a free wall's other side). Rule (b)
  reverted. Tests `building-plan-plaster-surfaces.test.js` (5: the example's invariants; after the
  down drag a cap continues the return in line and the leftover row keeps its own 35 mm; after
  down and up the return's exposed end takes an outside face; a free wall's two faces and ends; a
  preview's surfaces, covered as the plan). Core 716 of 716.
- *Web.* `draw/plaster-bands.js` draws core's surfaces (at least 2 px, to scale, an outside
  corner's square filled, faded by the owner wall's footprint level); `plaster-values.js` keeps the
  text (`formatThickness`, `plasterLabel` from the row's `plaster`); the fieldState reading and
  the web geometry are gone. D4: no selected room outline in a room's or an element's entry.
  Tests: `building-plan-plaster.test.js` (6, on core's surfaces). Web 422 of 429 (the worker tests
  and the numeric-setters flake).

Headless on the test page: floor defaults, W3.2 35 mm, dragged 0.75 down (W3.3 stays a row, W8.1
the return), back up to 2.05 (the return at 2.8), then W3 0.2 up: the leftover moves with W3, the
return stays at 2.8; every surface owned; the return's exposed end banded round its corner; no room
outline in the entry; W3 selected: "W3 · plaster: 15 mm". No console errors.

Hand test, round 3 (restart the test page, core change): as round 2, then drag W3.2 back up past
its old line and drag W3 up: the return doesn't move; the outside plaster runs round the return's
end. While dragging, the bands follow. In a room entry no blue room outline; on a Floor canvas a
selected room's outline on the wall side. A leftover row (W3.3 after the down drag) still shows its
own copied plaster: the later core unit.

Hand-tested 2026-11-23 (round 3): works. Committed: form0-react `1d6920b` (2a-2), `e431aef` (2b);
form0-core `a2f53e4` (plaster surfaces). Noted for later, not now (2026-11-23): run the surfaces'
invariants (every surface owned, each room outline covered once) over core's corpus of floors
from the F4 work; make surfaces part of the derive output once something besides the canvas
needs them (lengths to the finished face, a wall front view, quantities for Reform). The D2 rule
is display only, so the Reform derive docs (which list rules that shape the record) don't need
it. Asked at the hand test: a selected free wall's outline covers both faces' plaster. Decided
(2026-11-23): keep the whole body outlined (the row holds both sides, 4a-3c), drawn inside the
body like room walls' selection; in its own entry "This side" inside too. Built after the
commits, to hand test.

*A selected free wall inside its body (2026-11-23, hand-tested, committed).* `clipInside`
(`draw/plaster-bands.js`): the selected free wall's outline (`drawFreeWallOutline`, 8, so 4 shows)
and, in its own entry, its "This side" line (`px(8)`) are clipped to the wall's body, so the
plaster on both faces shows. `building-plan-selection-name.test.js` updated (the two widths).
Headless on the test page: a free wall across the Bedroom, selected: blue inside the body on both
faces, the sand outside; "W9 · plaster: 15 mm (this side) · 15 mm (other side)"; its entry the same
with "This side" under its face. Hand test (reload; web only): select a free wall, then open its
entry: the blue stays inside the body, both faces' plaster visible.

Hand-tested 2026-11-23: works. Committed: form0-react `8f50901`. Asked at the same test: a free
wall's free end showed "Other side" plaster (D2 continued its neighbouring face). Decided: no
plaster there for now; a free wall's free end stays without an owner (core `plaster-surfaces.js`;
the invariant excepts it). Committed: form0-core `1712721` (test in
`building-plan-plaster-surfaces.test.js`, failing without it; core 716 of 716).

### 2c: the room's lengths, S11 (2026-11-23, hand-tested, committed)

Aligned (2026-11-23), all as recommended. Checked headless first: the plan page and a Floor
canvas always have a selected room (the first at open; a click on empty ground clears it and the
canvas selects the first again), so "none selected, none" (S8) doesn't happen.

- **A**: which row covers which stretch of a side comes from core (rule: core owns the model
  facts the canvas needs), not rebuilt in the web.
- **B**: lengths follow the selected room as the canvas has it (they show at open on the plan
  page and a Floor canvas, with the tinted room).
- **C**: the status line names the unit after its hint ("· lengths in metres"), or "· zoom in to
  see the lengths" while S12 hides them; the Show hint says "to the bare wall face".
- **D**: the Lengths switch hides the room's lengths only; a drag's still show.
- **E**: a selected free wall or column adds nothing (their lengths show while dragging, 3c-4).

Three units, one hand test, a commit each:

- *Core, room sides (`room-sides.js`, `canvas-controller.js`).* Each room in the canvas snapshot
  has `sides`, previews included: corner to corner along its inside face (edges in line are one
  side, 3-L2), with `normal` into the room, `pieces` (each row's stretch by face id; a cap goes to
  the row it continues in line, of its own wall first; a side of caps alone to a row of the cap's
  wall) and `openings` (doors and windows standing in the side's rows, by their ends along it).
  Display only. Test `building-plan-room-sides.test.js` (6) as invariants (the sides cover the
  outline once and turn at each; each side's pieces cover it end to end once, each a row of the
  room; every row and every door or window on a side, each opening inside one piece) on the
  example, W3.2's drag down (W3's cap folded in: one 2.2 m piece), the 2b hand test's leftover row
  (a piece of its own) and down then up, a split side with two windows, a preview, a free wall, a
  room wrapping the other's corner and an L with a free step. Core 722 of 722.
- *Web, S11 (`draw/dimension-layout.js`, new; `draw/dimensions.js`).* `drawDimensions` draws a
  set of lengths: lines first, pills on top. A pill fits on its line's middle with its width and
  8 px to spare; otherwise it goes past an end on the line extended, 6 px clear (a spot inside the
  room first, then past the chain's outer end, an end no other length in line touches), skipping
  a spot another pill takes; else it steps 22 px further in with a leader. Pills avoid pills
  only. Drag lengths use it too (inside: the room in scope, else any room). Test
  `building-plan-dimension-layout.test.js` (7).
- *Web, the room's lengths (`room-lengths.js`, new; the canvas; the Show menu; the status line).*
  `roomLengths` from core's `sides`: each side 26 px into the room (as a drag's lengths, so they
  stay in place when a drag replaces them, S10); the selected wall row's side, or the selected door
  or window's (or an entry's own element), adds its chain (rows' stretches, openings, the gaps) at
  26 px and the whole side at 56 px. `roomTooSmall`: hidden under 100 px either way on screen
  (S12). The canvas: `planLengths` before the walls (a gesture's lengths, else the room's),
  `lengthsTarget` (the entry's room, else the selected room; the selected element, else the
  entry's focus), `drawLengths` at the end; the selected element's name stands past the lengths on
  its side (`nameReach`), a drag's too (seen headless: W3.2's name lay on a drag's 2.80 pill, as on
  HEAD). Status: `PlanStatus` takes a `noteKey` after the hint. Show: "Lengths" first, on by
  default ("Of the selected room, to the bare wall face"; in an entry "Of this room, …"). Texts in
  `plan-text.js`. Tests: `building-plan-room-lengths.test.js` (5, on a core plan),
  `building-plan-show-menu.test.jsx` (Lengths first, the note, off with the dot).

Web 436 of 442 (the worker tests). Headless on the test page (no console errors): the plan page
and a Floor canvas, the first room's four sides, "Double-click an element to open it · Shift-drag
pans · lengths in metres"; a Floor canvas selects rooms only, so sides only there. The Bedroom's
entry: four sides; W3.2 selected: the bottom side 0.50, 0.90, 0.60 (W3 and its door) and 3.00
(W3.2), 5.00 further in, the name past them; its wall entry the same. W3.2 dragged down: the
drag's lengths (3.82, 2.80, 0.82, 2.20) in place of the room's, the name past them; Esc: back.
Zoomed out to 25%: none, "· zoom in to see the lengths". Lengths off: none, no note, "some hidden"
on Show, Esc closes the menu only. The door selected: the same chain, "D#1" past it; slid to 3 cm
from the corner: "0.03" past the corner while dragging and at rest (no free spot inside the room,
so past the outer end, over the wall: as the mockup). Plaster 15 mm at 249%: the band at the face,
the lengths inside it.

Hand test (restart the test page, core change): `?form=plan`, View: the Bedroom's four lengths
on the plan page, the status line ends "· lengths in metres"; click the other room: its lengths.
Open the Ground floor: the same on its canvas. Double-click the Bedroom: its four sides; select
W3.2: its side's chain (0.50, 0.90, 0.60, 3.00) and 5.00 further in, the name past them; select
the door: the same chain, "D#1" past it; select W1: one length, the name past it. Drag W3.2 down:
the drag's lengths replace the room's, back after the drop. Slide the door close to the corner (a
few cm): the short length goes past the corner, at rest too. Zoom out until the room is small:
the lengths go, "zoom in to see the lengths". Show: "Lengths" first; off: gone (a drag's lengths
still show), the dot; on again. Double-click W3.2 (its entry): the chain. With plaster set,
zoom in: the lengths measure the bare face, the band inside them.

Hand-tested 2026-11-23: works. Committed form0-core `d26df06` (room sides), form0-react `28356e2`
(S11) and `39cec5c` (the room's lengths, Lengths in Show).

### A shared wall's own height (asked during the 2c hand test, 2026-11-23)

Reported: a height typed on a shared wall (W8.1 typed 5 m from the second Bedroom, the first one
at 3 m) applies at once, while a room's height that disagrees with the other room's asks which one
applies. Not a regression: core's rule since the shared model (`e5bf369`, 2026-11-03).
`resolveInheritedProperty` (`inheritance.js`) asks only while a wall inherits and its rooms'
values differ; a value typed on the wall is the wall's own and beats every default, as on a wall
one room has. Pinned by "conflicting room defaults require one shared wall resolution" (model
test); the question itself ends "you can still change it on the wall later". Replayed on the
user's capture through core with the wall entry's `set_property`: applied, no question; a room set
to 4 m while W8.1 inherits asks (about W3 first); W8.1 typed, then the room: W3 only, W8.1 keeps
its 5 m.

The gap: nothing tells that the wall is shared, so from one room's entry the edit's reach on the
other room's side is invisible. Decided (option 1): keep the rule and show that the wall is
shared. No issue for a wall taller than its room's height: that height is a default and can be
overridden. How to show it is to settle with a quick mockup (queued). Candidates: a line under the
wall entry's title naming the other room; a note on the fields both rooms share (height,
thickness, material) and not on a side's own (plaster, finish); the other room outlined on the
canvas while the wall is selected.

### U6: free walls and columns pulled to the floor below (2026-11-23, hand-tested, committed)

Aligned (2026-11-23), all as recommended: (1) a free wall's end goes onto a corner or a face
below; a moved free wall's side goes flush with a face below running with it (stacked on the wall
below); its ends line up with corners below. (2) A column: corners below rank with corners, faces
below as contacts, its centre over a column below's centre with the corners (its centre only,
whatever their sizes). (3) A ring on what a pull took below. (4) Placing at the room's centre
("select, then add") unchanged. (5) Core, one hand test.

Found headless and decided (option 1): the column's ring sat at its centre, under its 11 px grip
(never seen); the stacked wall's under its 14 px grip below about 160%. A pull that places the
whole element (a column over a column below, a wall stacked on a wall below) rings its grip, 4 px
outside it; the others keep the 5 px ring on the point they took.

- *Core (`floor-below-pulls.js`, new; `free-wall-snapping.js`, `column-snapping.js`,
  `interaction.js`).* `withFloorBelow` adds to the drag paths' targets the bands' corners (where
  the element may stand: inside the room, for a column its region), their edges and, to line up
  with, every corner below; for a column, the centres of the columns below. Each is marked
  `below` and comes after this floor's, so a tie goes to this floor. A face below running with a
  moved free wall's run takes its side, not its centreline's end (else a wall over a wall below
  lands half off it): `flushWithFacesBelow`. An end held inside the room drops a ring it took
  outside. Rings: `belowRing(point, grip)`, the grip named for a whole-element pull; `getGuides`
  passes `grip` on. Also from this: a column placed with the column tool (at the pointer, through
  the drag's pulls) and a free wall's split point (pulled as an end) pull to the floor below;
  columns line up with corners below too (as rooms, F3). `free-wall-snapping.js` past 300 lines:
  its outline helpers moved unchanged to `free-wall-outline.js`. Test
  `building-plan-floor-below-contents.test.js` (4: an end onto a corner, a face, lined up, Alt and
  the switch off; a wall stacked, not its centreline on a face; a column over the column below; a
  column's side flush, a corner into a corner), each failing on HEAD's snapping; the stacked test
  fails without the run rule. Core 726 of 726.
- *Web (`draw/guides.js`, new; the canvas).* The guides' drawing moved out of the legacy canvas
  (`drawGuides`); `ringRadius`: the named grip's radius and 4 px, else 5 px. `WALL_GRIP_RADIUS`
  moved to `draw/handles.js`. Test `building-plan-guides.test.js` (2). Web 438 of 444 (the
  worker tests).

Headless on the test page (`?state=state-u6-check.json`: the example's ground floor with a 0.4 m
column in the Bedroom, an upper floor at 3 m with one room over all of it, free wall W5 and column
C#1 in it; no console errors): W5 dragged up onto the shared wall below stacks on it (its
centreline on the band's middle, both sides flush), a ring around its grip; dropped there. C#1
dragged near the column below lands centre on centre, a ring around its grip.

Asked at the hand test (capture `state-2026-11-23T17-05-35-472Z.json`): W5 stacks on the wall
below except near the W3.2 / W8 junction, where it went above or below. Replayed in core on the
capture: zoomed out (60%), a corner of the band took the wall's centreline end (corners ranked
first), so the wall lay on the band's face, half off it; the door's jamb the same; zoomed in
(150%), the junction's face crossing the wall took its end alone (one pull at a time), losing the
stack. Fixed in core: a moved free wall takes the floor below as one move (`belowMove`): across
onto the wall below (stacked, or a side flush), then along to a face crossing an end (within that
face), together; corners below no longer take a moved wall (where a running face meets a crossing
one is a corner); nearest wins against this floor's pulls by how far each moves the wall, a tie to
this floor. On the capture, both zooms: stacked at 3.10, its end on the junction's face (3.00) or
the jamb (3.60). Test: "a wall stacked near a junction below …" (zoom 3 and 7.5, the grip ring at
its new middle, a small ring where its end meets the face). Core 727 of 727. Headless on the
capture: W5 dragged near the junction stacks with its end on the junction's face, dropped there.
The small ring at its end lies under the end's handle (as a room corner's on a corner below, F3).
Drawing an end is unchanged: its centreline goes onto a corner or face below.

Hand test (restart the test page, core change): `?form=plan&state=state-u6-check.json` (in the
harness's `captured`), View, the upper floor, double-click its room. Drag W5 onto the shared wall
below: it stacks, a ring around its grip; nearer a face only: its side flush. Drag an end of W5
near a corner below and along a face below: a small ring there. Drag W5 along the wall below to the junction and to the door's jamb: it keeps the stack, its end
on the face there. Drag C#1 over the column below:
centre on centre, a ring around its grip; a side near a wall band below: flush, a small ring.
Alt: no pull. Show, Floor below off: no pull to it.

Hand-tested 2026-11-23 after the junction fix: works. Committed form0-core `08b7240` (the pulls,
the one move, `free-wall-outline.js`), form0-react `21d2a4a` (rings around the grip,
`draw/guides.js`). Queued from it: a drawn free wall stacking on the wall below (its ends pulled
to the walls below's midlines).

### A shared wall shown as shared (2026-11-23, hand-tested, committed)

Decided with a mockup (https://claude.ai/artifact/4ymJbXaosL8ZRSGf2tp17N): A, a neutral icon in
the tag (the split square), and C, the tag's words. B (amber when the wall's own value differs from
what the other room gives) left out: a room's height is a default a wall may override. Found while
checking today's UI: W1, which only the Bedroom has, said "Shared physical wall" too.

- *Core (`shared-value-question.js`, `transactions.js`).* A whole-wall field's state names the
  other rooms the wall stands between (`sharedWith: [{ roomId, name }]`), named as the shared-value
  question names them (a room's position added when two of the wall's rooms share a name:
  "Bedroom (room 2)"); none for a side's field, a free wall or a wall one room has; a physical
  wall's own row (no room of its own) lists every room when there are two or more. Test
  `building-plan-shared-wall-fields.test.js` (2). Core 729 of 729.
- *Web (`field-tag.js`, new, the tag moved out of `form-renderer.jsx`; `plan-field-tag.jsx`,
  new; `field-renderer.jsx`, `form-renderer.jsx` wiring).* A whole-wall field says "Whole wall",
  or "Shared wall" on a wall other rooms share; then its tag is a button (the icon, tinted) that
  opens a note: "Shared with Bedroom (room 2)" and "This wall stands between both rooms, so a value
  set here applies to Bedroom (room 2) too." (several rooms: "these rooms", listed). The note
  doesn't name the field (it opens beside it; no label to lower-case for another language). A
  click, a tap, Enter or Space opens it; a click elsewhere or Esc closes it, Esc going no further
  (the dialog stays open, as Show's menu). Texts in `plan-text.js`. Test
  `building-plan-field-tag.test.jsx` (4). Web 442 of 448 (the worker tests).
- *Mobile (`form0-react-native`, `form-renderer.jsx`).* The same words ("Whole wall", "Shared
  wall"); the note comes with step 5. Its jsdom fixtures: 62 of 63; "Native titles a room screen
  with its position on the floor" fails ("Rooms 2" not found), on HEAD's renderer too (not traced).

Headless on the test page (no console errors): W3's entry from the Bedroom: Height, Thickness and
Construction material "Shared wall" buttons, Plaster, Finish and Observed thickness "Room side"; a
click: the note naming Bedroom (room 2); Esc: the note closes, the entry stays. W1's entry: "Whole
wall", plain.

Hand-tested 2026-11-23: works. Committed form0-core `2c6b3c8`, form0-react `b005511`,
form0-react-native `6166420`.

Hand test (restart the test page, core change): `?form=plan`, View, Ground floor, double-click the
Bedroom, double-click W3 (not on its door): Height, Thickness and Construction material say
"Shared wall" with the icon; click one: the note names Bedroom (room 2); click elsewhere or Esc:
it closes, the entry stays; Tab to it, Enter: it opens. Plaster says "Room side". Cancel, open
W1: "Whole wall", no icon. From the other Bedroom, W3 names Bedroom (room 1).

### A drawn free wall stacking on the wall below (2026-11-23, hand-tested, committed)

Aligned 1 to 5 as recommended: (1) core gives the floor below's walls' midlines and where they
meet, checked by invariants; (2) a drawn end: midlines below join the lines, their meeting points
the corners, the nearest winning within each, a tie to this floor, a small ring; (3) the second end
keeps to a straight midline by today's lock, a slanted one pulls it as any line; (4) a moved free
wall may go centred on a midline running with it as well as flush with a face; (5) columns
unchanged.

Core only (`floor-below.js`, `column-wall-targets.js`, `floor-below-pulls.js`, `interaction.js`):
the snapshot's `floorBelow` gains `midlines` (its walls' axes, from their segments) and
`junctions` (`midlineJunctions`, the finder this floor's column targets used, now shared: crossings
within 0.5 m past either end). `withFloorBelow(…, { midlines: true })` for a free wall's pulls
(drawn, dragged, bent): midlines marked `mid`, junctions inside the room. `belowMove` across: a
side flush with a face, or the centreline on a midline (`acrossOntoWallsBelow`), the nearer; a
moved wall's end meets faces only. Tests: `building-plan-floor-below.test.js` (midlines halfway
between their band's faces wherever they cross it, each junction on two midlines; again with W3
thickened to 0.3 m, its midline at 3.15), `building-plan-floor-below-contents.test.js` (+2: a drawn
end onto the W3.2 / W8 junction and onto the shared wall's midline, the next end kept on it; a 0.1 m
wall moved centred at 0.3 off, flush at 0.2 off its face), each failing on HEAD. Core 732 of 732,
web 442 of 448 (the worker tests; no web change). Headless on the test page
(`state-u6-check.json`, the upper floor's room, Wall): pressed 3 cm off where the shared wall's
midline meets Room 2's wall's and drawn along it: the wall from (2.90, 3.10) to (1.49, 3.10), on
the wall below's middle.

Hand-tested 2026-11-23: works. Committed form0-core `f872899`.

Hand test (restart the test page, core change): `?form=plan&state=state-u6-check.json`, View, the
upper floor, double-click its room, Wall: start near where the shared wall below meets Room 2's
wall (a ring there), draw along the shared wall: it stays on its middle. Start near the middle of
a wall below, away from corners: it starts on the middle. Set W5's thickness to 0.1 m, move it onto
the shared wall below: centred near the middle, flush near a face.

### 3a: room beams (2026-11-23)

**Today (checked headless on the test page, derived engine, the Bedroom's entry).** Drawing
(Beam: press, drag, release) held each end in the room's bounding box, then put it on a room
face only within about 6 px (the code named 14 px; the wall finder stops at 6): no level or plumb
lock, no 1 cm step, no pulls to corners, columns, free walls or beams, no guides, no lengths. A
beam drawn or moved past a wall stopped with its centreline on the face, half its width over the
wall; moved, each end was held in the box on its own. A wall moved out left a beam's end behind
(no following); moved back past it, the drag stopped there with core's generic "Keep structural
elements inside their room with positive, finite dimensions." (`invalid_room_element`, the
shared model check, end points only) and the drop was refused. `beam_wall_segment_index` was -1
even face to face.

**Decided (2026-11-23), as recommended; B9 set aside.**

- *B1, rule 1*: a beam's centreline and body stay inside its room's outline, touching allowed,
  its ends cut along the face they stop on (the free wall rule, `freeWallFits`); beams over a wall
  are the wall beams round.
- *B2, snapping*: the free wall pulls as they are (the level and plumb lock, corners and ends,
  lines, lining up, the 1 cm step; a whole beam keeps its direction, pulled by its ends; never out
  of the room; Alt: the step and the room). Targets: the room's corners and faces, free walls'
  corners, ends, sides and centrelines, columns' corners, sides and centres, other beams' corners,
  ends, sides and centrelines; lining up with corners and ends anywhere on the floor. Pushed
  against a parallel face, a beam stops flush. Free walls and columns don't snap to beams (revised
  at the hand test, below); nothing of the floor below.
- *B3, following (option b)*: a beam's end on a room face, a free wall (side or centreline) or
  another beam (side or centreline) follows it, as 4b's D1 to D4 (transitively, as free walls); a
  beam lying flush along a face moves with it, and keeps that side when its width is typed larger;
  too short or turned back, refused ("Beam B#1 would be too short."). A beam resting on a column
  snaps to it but doesn't follow it (a point anchor; free walls don't follow columns either).
- *B4, the refusal named*: as columns at 4a-1, beams leave the shared model check and the
  derived engine checks them (`beam_outside_room`, "Beam B#1 would leave its room."); today's
  engine then has no beam rule (it retires at 4f-2).
- *B5, placing*: press, drag, release, as today; a drawing starts in a room; its first end is
  pulled too; at least 5 cm.
- *B6, drawing*: core gives each beam's outline (ends cut) in the snapshot, display only, checked
  by invariants; the web draws it dashed.
- *B7, lengths while dragging*: a beam's length beside it while drawn or an end dragged; its
  clearances while moved (3c-4's helpers).
- *B8, stored values*: only the start and end u/v, `beam_length` and the legacy wall fields of
  beams drawn, moved or followed change, with their meaning: both ends on one segment of a room
  wall's face give it and their ratios, else -1, 0, 1 (the web computes them, as
  `columnWallValues`; core doesn't rewrite them when a beam follows). No new fields.
- *B9 (set aside)*: moving the content snapping wrappers out of core's `interaction.js` (503
  lines).

Units: hand test A, 3a-1 (snapping) and 3a-2 (lengths); hand test B, 3a-3 (rule 1 named, the
outline in the snapshot) and 3a-4 (following).

**3a-1: snapping (hand-tested 2026-11-23, committed).**

- *Core (`beam-targets.js`, new; `interaction.js`, `free-wall-hold.js`,
  `free-wall-snapping.js`).* `beamTargets`: the free wall targets plus free walls' centrelines,
  columns' centres and the other beams in the room (corners, ends, sides, centrelines), other
  beams' ends to line up with; the beam itself left out. `snapBeamEnd` and `snapBeamTranslation`
  share the free wall path (`pull`). Found while testing: a 25 cm beam pushed against a parallel
  face stopped 5 mm off it, since the hold puts the centreline back on the 1 cm step and 12.5 cm
  isn't on it; that gap would also break "lying along a face" for B3. `holdFreeWallMove` takes
  `flush` (beams only): no step back across what stopped it, the side settled exactly on the face
  (`sideOntoFace`). Free walls are unchanged; they have the same gap when their half thickness is
  off the step (a 15 cm wall) or a face is off the centimetre grid. Test
  `building-plan-beam-snapping.test.js` (5: targets; drawing, past the room, whole centimetres;
  onto a column's centre, a beam's side and centreline, a free wall's centreline; a whole beam
  onto a face, flush when pushed into one, not laid flat when only near; Alt), failing with HEAD's
  `interaction.js`, and its flush case with HEAD's hold. Core 737 of 737.
- *Web (`beam-placement.js`, new; the legacy canvas).* Drawing, end drags and moves go through
  core (with an older core, as before); `beamPreview` (the ends as fractions of the room's box),
  `beamWallValues` (the legacy fields). `computeBeamPreview` moved out of the canvas. A click that
  wobbles under 3 px doesn't move a beam. The beam being drawn shows its outline at its width (it
  was a line as wide as its 40 cm depth). Test `building-plan-beam-placement.test.js` (4), failing
  with HEAD's canvas.

**3a-2: lengths while drawing and dragging (hand-tested 2026-11-23, committed).**
`beamDragLengths` (in `beam-placement.js`, from the canvas's `contentDragLengths`): drawn, or an
end dragged, its length beside it, half its width and 12 px clear; moved whole, its clearances
along its own axes to the room's inside face, none for a side on a wall. Test
`building-plan-beam-lengths.test.js` (2). Web 448 of 454 (the worker tests).

Headless on the test page (no console errors): drawn from 5 cm off one face to 6 cm off the other,
6 cm off level: locked level, 0 to 5.00, a guide along it, 5.00 while drawing; near nothing:
whole centimetres (1.50 to 3.31); past the wall: stopped on the face; pushed into the top face:
flush (centreline 0.125), its clearance along (1.53); an end dragged near a column: onto its
centre (4.00, 2.00).

Hand test: in the Bedroom's entry, draw with Beam near both faces slightly off level (locked, on
the faces, its length, a 25 cm outline); in the middle (whole centimetres); past the wall (stops
on the face); onto a column's centre, a beam's side or middle, a free wall's side or middle.
Select: drag an end (the same pulls, its length); the whole beam (an end onto a face or corner,
lining up; pushed into a parallel wall, flush; its clearances). Alt: no pulls, whole centimetres,
inside. A click doesn't move a beam.

Hand-tested 2026-11-23: works. Committed form0-core `fd51278`, form0-react `90cb160` (3a-1) and
`d5b8c8b` (3a-2). Raised at the hand test:

1. A column moved doesn't snap to a beam's ends or its centreline (B2 had columns not snapping
   to beams; revised).
2. A beam is drawn under columns (beams are drawn first, so a column's fill hides the beam's
   dashed outline). Not decided before.
3. A new beam's size: 15 cm instead of 25 cm.
4. A beam's name stands far from it, most of all on a level beam: it sits its depth (40 cm) and
   6 px above its centre, whatever its direction.

**After the 3a-1 hand test (2026-11-23, hand-tested, committed).** Decided: 1 and 2 as
recommended, 3 width 15 cm and depth 30 cm, 4 option (a).

- *Columns snap under beams (core, `column-targets.js`, `column-snapping.js`).* A column's
  centre goes under a beam's end in its room (ranked with corners, as where wall midlines meet)
  and onto a level or plumb beam's centreline (with the wall midlines); a slanted beam pulls with
  its ends only. "Add column" takes the same targets, so a column added near a beam lands under
  it. A column doesn't follow a beam (as a beam doesn't follow a column, B3). Test: a case in
  `building-plan-column-snapping.test.js`, failing on HEAD. Core 738 of 738.
- *Beams over columns (web).* Beams are drawn after columns (a beam is overhead; a column's fill
  hid its outline). The selected beam's end handles take a press and the hover before a column, so
  an end resting on a column's centre can be dragged off it (on HEAD the column took it; an
  unselected beam's end still leaves the column to grab). Test
  `building-plan-beam-columns.test.js`, failing on HEAD.
- *A new beam is 15 cm wide and 30 cm deep (web)*, in the canvas and the legacy controller's
  fallback path (25 by 40 cm before). Core's schema has no default. Test
  `building-plan-beam-defaults.test.js`.
- *A beam's name beside it (web, `nameAboveLine` in `draw/selection-name.js`).* As a selected
  wall's name: half its width and 6 px off its side, above a level beam or left of a plumb one
  (where its length shows while drawn), the other side when that is outside its room; selected,
  past a gesture's lengths. Tests: two cases in `building-plan-selection-name.test.js`. Web 452 of
  458 (the worker tests).

Headless (no console errors): a new beam 0.15 m wide, its name 6 px above its side; a column
dragged near the beam's end under it (3.00, 1.50), near its middle onto its centreline (1.50,
1.50); the beam selected, its end over the column dragged to 3.52, the column staying.

Hand-tested 2026-11-23: works. Committed form0-core `2e34e49`, form0-react `2adb54e` (beams over
columns), `f2cba7e` (15 by 30 cm), `5991306` (the name). For 3a-3, asked at this hand test: a
refused beam's outline mark as wide as the beam (`refusal-marks.js` uses its depth); and a room
wall dragged in past a beam's end is refused with core's generic "Keep structural elements inside
their room…" (as checked before 3a): 3a-3 names the beam, 3a-4 lets a beam touching the wall
follow it.

**3a-3 and 3a-4: a beam stays in its room, and follows what it touches (2026-11-23,
hand-tested, committed).** One hand test, as planned (3a-3 alone would only have named the
refusal raised at the 3a-1 hand test; 3a-4 lets a beam touching the dragged wall follow it).

- *3a-3, core (`beam-body.js`, `beam-contents.js`, new; `model.js`, `derived-edit.js`,
  `canvas-controller.js`, the exports).* `beamOutline` (a band of the beam's width, its ends cut
  along the faces they stop on, `cutBand` and `outlineCuts`) and `beamFits` (the free wall rule).
  `beamPlacementIssues`: an edit taking a beam out of its room is refused, named ("Beam B#1 would
  leave its room.", `beam_outside_room`, subject `beams`). Chosen while building: a beam already
  out before the edit doesn't refuse it, since records drawn before 3a may have half a beam over a
  wall and would refuse every edit on the floor (columns don't have this exception). Beams leave
  the shared model check, as columns at 4a-1: such a record still reads; today's engine has no beam
  rule. The snapshot's beams carry `outline`; `buildingPlanBeamOutline` is exported for outlines
  while a beam moves. Test `building-plan-beam-contents.test.js` (4: outlines as invariants on
  accepted plans, face to face, slanted onto two faces, flush along a face, in a corner, and after
  a wall moved; drawn out or half over a wall; a wall moved in past a beam clear of it, a width
  typed out; an old record out of its room reads and refuses no unrelated edit), failing with
  HEAD's files except the last (a guard).
- *3a-3, web (`beam-placement.js`, `draw/symbols.js`, `draw/refusal-marks.js`, the canvas).*
  `beamOutlineAt`: the snapshot's outline at rest, core's function while a beam is drawn or
  dragged, a plain band while its room moves or with an older core; `drawBeamSymbol` takes it. A
  refused beam's mark is as wide as the beam, 4 px clear (it used its depth). Test
  `building-plan-beam-outline.test.js` (2), the mark failing with HEAD's `refusal-marks.js`.
- *3a-4, core (`derive/beam-contacts.js`, `derive/follow-beams.js`, new; `follow-attached.js`,
  `attached-contacts.js` exports, `derived-edit.js`, `beam-contents.js`).* A beam's contacts, read
  before the edit: an end on a room face, a free wall's side or centreline, another beam's side or
  centreline; lying along a face, a free wall's side or another beam's side. `followAttached` runs
  beam followers with the others (4b's `place`; another beam's lines as an anchor), so a beam on a
  beam that follows follows too; a beam lying along a face keeps that side at its width now.
  `beam_too_short` ("Beam B#1 would be too short."). A beam resting on a column doesn't follow it.
  Test `building-plan-beam-follow.test.js` (6), failing with HEAD's `follow-attached.js` and
  `derived-edit.js` except the last (what doesn't follow, a guard). One 3a-3 case changed with it:
  a beam widened to 20 cm 10 cm off a face lies flush and then keeps that side, so the refused
  width is now tried from 18 cm. Core 748 of 748, web 454 of 460 (the worker tests).

Headless on the test page (no console errors): a slanted beam onto two faces, its outline cut
along both; W2 dragged out 50 cm, the beam ending on it followed to 5.50, one touching nothing
stayed; dragged in past that one: stopped at 4.50, "Beam B#3 would leave its room.", the mark at
the beam's width, the drop refused; in to 4.70: applied, the first beam followed.

Hand test: face to face, W2 out and in (follows; past its other end, too short); a beam touching
nothing, W2 in past it (refused, named, the mark at its width); slanted onto two faces (cut ends;
W2 out keeps its height; the corner keeps its fraction); flush along the top wall (moves with it;
300 mm wide grows into the room); a beam on that beam's side (follows); on a free wall (follows
it); on a column flush with W2 (the column follows, the beam doesn't); `engine=current`: nothing
follows.

Hand-tested 2026-11-23: works. Committed form0-core `13dd96d` (3a-3), `8c1e312` (3a-4),
form0-react `d9d51af` (3a-3). 3a done; next, wall beams (open question 1, a core design round).

### Wall beams (2026-11-24)

**Today (checked in node on the derived engine, and headless on the test page).**

- Exported records write an empty collection as `[]`, not left out: every physical wall carries
  `doors: []` and `windows: []`, every room `beams: []`. A room's copies of its doors and windows
  (`face_doors`, `face_windows`) are left out of stored records by design
  (`getBuildingPlanProjectionNames`): an opening is stored once, under its physical wall. So
  `wall_beams` will show as `[]` on every physical wall (additive).
- `door_offset` counts along the wall from its start, the left end seen from the reference room.
  On the test page the shared door's entry showed "Distance from wall start" 0.5 from both rooms,
  while Room 2's own lengths along W3 read 0.60 | 0.90 | 0.50 from its left end.
- Openings through edits: a moved wall keeps them in place; Split across one: refused
  (`opening_crosses_cut`); a room moved so the shared stretch cuts one: asks, confirmed removes
  it; Room 2 moved away or removed: the door stays on the Bedroom's wall; Room 1 removed: it
  stays, its offset rewritten for the turned wall.
- Bug: a Split before an opening then Rejoin moved it by the cut's distance (the shared door
  30 cm; a window 2 m along W1 to 1 m); today's engine kept it. Fixed by unit 0 below.
- The legacy room beam fields: a beam dragged flush along W1 (centreline 7.5 cm off the face) was
  stored with `beam_wall_segment_index` -1, ratios 0 and 1; since 3a no beam's centreline comes
  within the 1 mm reach of a face, and the index never named a wall. Nothing reads them (core,
  web, Reform repos).
- Data names are unique across a form (only generated copies repeat): wall beam fields need their
  own names. "Elevation" already means story elevation (`room_elevation`).
- A room beam added from the Beams list gets 25 × 40 cm from core (`editor.js`), the canvas 15 ×
  30 since 3a (read from code; to confirm with unit 1's test).

**Decided (2026-11-24).** Mockup for WB10: https://claude.ai/artifact/VTrTopfPtKR3GivVhnWq4S

- *WB1, home*: children of the physical wall, like doors and windows (`wall_beams`), stored once,
  a copy in each room's wall entry (the twin row on a shared wall comes with it).
- *WB2, how core carries them*: in `subject.openings` (about 18 derive files carry it), so every
  edit carries them as doors; places where an opening is a hole (wall material, caps, plaster,
  column clearance, opening snapping) skip them; an invariant test (every beam survives every
  accepted edit, in place). No rename. Derived engine only; `engine=current` needn't work (the
  switch is soon).
- *WB3, which end*: each room's copy counts from that room's own left end, for doors, windows and
  wall beams; stored values and exported records don't change. Unit 3 below (openings).
- *WB4 and WB5, P2*: the height is the truth: one stored field, the underside from the floor
  (`wall_beam_distance_from_floor`, "Underside from floor (m)"; room beams get
  `beam_distance_from_floor`, required, filled by core at creation); no position field, no opening
  reference, only the wall reference. Core fills the height once when a beam is added (from a
  wall's list: the top of the wall, wall height − depth) and keeps a beam touching what it rests
  on or under in step (top flush with the wall's top follows the wall's height; underside on an
  opening's head follows that head); an edit that would make an opening run into a beam, or a
  beam stand above its wall, is refused, named. Other fields: identifier (B#n, one numbering per
  floor with room beams), offset (≥ 0, default 0), length (editable, offset + length ≤ the wall,
  default the rest of the wall), width (default the wall's thickness, centred on its axis), depth
  (default 30 cm), a hidden wall reference.
- *WB6*: a beam doesn't follow an opening along the wall; the person adjusts it (an opening moved
  under a beam lower than its head is refused, named). Heights still follow by contact (P2),
  confirmed.
- *WB7*: when the opening a beam rests on goes, the beam stays where it is.
- *WB8, its wall changes*: moved: keeps its offset; shorter or longer: an end at the wall's end
  follows it, a beam that no longer fits is refused, named; removed with its room: goes with the
  wall; a room moved away: stays on the wall that stays; Rejoin: moves to the surviving wall;
  Split across a beam: refused, named, as doors (dividing it later if the hand test finds it in
  the way). Revised 2026-11-24 (2c): a Split that crosses no door or window divides the wall and
  every beam across it. Revised 2026-12-16 (G36, core `cd659ff`): a beam over the whole wall (the
  floor's bands too) stays over the whole wall however short it gets, never refused (it was held
  at its middle, and shortening past that refused "Lintel band would be too short."); a beam
  touching one end keeps the refusal. Its row gone: the wall leaving the plan, its bands go with
  it, a band row's own values listed in the wall's question as its own answers; a beam added by
  hand there is asked about as a door ("Beam B#1 no longer in the plan"); a room leaving a shared
  wall, the beam stays where it was on the wall that stays (and moves with it into the wall it
  rejoins).
- *WB9*: the legacy room beam fields move to the plan system fields review (queue 5), with the
  new wall beam fields and Reform's doc's different names (`beam_cross_section_width_m` …).
- *WB10, the canvas*: no drawing tool or drag in the plan; beams are added and edited in the wall's
  entry (Walls › W1 › Beams). Read-only in the plan, how they show to choose from the mockup (D1
  over the wall, D2 lanes inside the face, D3 only on focus; names at rest; a Beams switch in
  Show).
- *Role*: wall beams only, a custom field left to authors and included in the starter
  (form0-cli's templates, the web and mobile templates' `building-condition-survey`, Reform's
  doc): a SingleChoiceField "Role" (Ring beam, Lintel beam, Sill beam; Other allowed), the beam's
  own answer, stored once and the same from both rooms, as a door's fields. Its own unit after
  unit 1.
- *Defaults*: core's list-added room beam becomes 15 × 30 cm, as the canvas (unit 1).
- Open: the front view of a wall, how it would be reached (A a Plan | Front switch in entries
  about a wall, B both at once, C a shortcut from any plan canvas) added to the mockup.

Units (one hand test each; core first): **0** openings keep their place across Split and Rejoin;
**1** the `wall_beams` collection and its copies, the fields, the room beam's height field,
defaults when added from a list; **2** carried by every edit, the fit rule and refusals, contact
following for heights, the snapshot for drawing, the invariant test; **3** per-room offsets (WB3);
**4** web, after the mockup: drawn read-only, highlighted with its lengths when its entry is open;
then the role starter field. 0 and 3 share one hand test (both about today's openings).

**Unit 0: openings keep their place across Split and Rejoin (core, hand-tested, committed).**
`joinEdges` (`derive/cut-edges.js`) moves the second edge's rows onto the first, their stations
shifted by its length; the openings anchored to those rows count from their row's edge start and
weren't shifted. They are now. Test: a case in `building-plan-derived-cut-commands.test.js` (the
shared door split 0.3 m before it, a window split 1 m before it; each in place after Split and
after Rejoin), failing on HEAD (the door at 3.9..4.8). Headless on the test page: W3 split at x =
4.78, the door 3.6..4.5 after the Split and after the Rejoin.

**Unit 3: each room's copy counts from its own left end (WB3; core, hand-tested, committed).**
`opening-sides.js` (new): a room on its segment's side -1 sees the segment run right to left, so
its copy shows `length - offset - width`; `storedOpeningEdit` converts a typed distance back (a
width typed alone keeps that room's distance: the opening grows to its right as that room sees
it). Wiring: `records.js` (`refreshBuildingPlanProjections` writes the copy's value; a reversed
copy's offset leaves the links to the stored row, so the record evaluator's mirror refresh
doesn't overwrite it), `transactions.js` (an edit from a room's copy). Test
`building-plan-opening-sides.test.js` (4: the copies 0.5 and 0.6 with the stored row unchanged; a
distance typed in Room 2 and in the Bedroom; a width typed in each; the links and a full
evaluation keeping 0.6), failing with HEAD's `records.js` and `transactions.js`. Core 753 of 753.
Headless on the test page: the Bedroom's door entry 0.5, Room 2's 0.6; 1 typed in Room 2's and
saved: stored 0.1, Room 2's lengths 1.00 | 0.90 | 0.10, its entry reopened 1.

Hand test (units 0 and 3; restart the test page for the core changes): in Room 2's entry,
double-click the shared door: Distance from wall start 0.6 (the Bedroom's: 0.5); type 1, Save: the
door moves to 1.00 from Room 2's left end, the Bedroom's entry shows 0.1; type a width in Room 2's
entry: the door grows to the right as Room 2 sees it. In the Bedroom's entry, Split W3 between the
right corner and the door, then Rejoin there: the door stays. A window on W1: Split before it,
Rejoin: it stays.

Hand-tested 2026-11-24: works. Committed form0-core `6621a77` (unit 0), `8a790c1` (unit 3).
Raised: the Split tool's distance box acts on the wall under the pointer and each hover rewrites
it, so a distance can't really be typed, though the status line offers it ("…or type a distance
from its 0 end"); to rework with lengths editable from the canvas (step 4, queue 4).

**After the units 0 and 3 hand test (2026-11-24).** Mockup picks: D1 (beams drawn over their
wall's band, the one whose entry is open on top in the accent colour); the front view built,
read-only first, reached by A (a Plan | Front switch in entries about a wall), after unit 2.
Still to choose: beam names at rest, a Beams switch in Show. Unit 1 also takes "carried by every
edit" (from unit 2): stored beams that an edit didn't carry would be lost.

**Unit 1: wall beams stored, added from a wall's list, carried by every edit (core,
hand-tested, committed).**

- *Schema.* `building-plan-wall-beams.js` (new): the `wall_beams` node (a child of Wall, "Beams",
  in the blueprint so authors can add fields to it) with `wall_beam_identifier`, `_offset`,
  `_length`, `_distance_from_floor` ("Underside from floor"), `_width`, `_depth` (mm on screen),
  `_wall_reference` (hidden); room beams gain `beam_distance_from_floor`. The contract puts
  `wall_beams` under the physical wall and a `face_beams` copy in each room's wall row; the
  measures and the fr/it/es texts.
- *Model and record.* Walls hold `beams`; `wall_beam_outside_wall` when one doesn't fit its wall
  (beams may lie over openings and each other). `wall-beam-records.js` (new) reads and writes a
  beam row; `wall-children.js` (new) is the one table of what a wall carries (doors, windows,
  beams: collection, copy, list, offset and span fields), used by `records.js` (copies with each
  room's own left end, WB3; links), `transactions.js` (an edit in a beam's row), `editor.js` and
  the opening operations.
- *Operations.* `create_opening` with `kind: 'beam'`, `update_opening`, `remove_opening`; the
  confirm-removal flow and partial cuts know beams ("This edit cuts through B#1"). Added from a
  wall's list (`beam-defaults.js`, new): the stretch of the wall that room faces, as wide as the
  wall, 30 cm deep, its top at the wall's top. A room beam added from its list: 15 by 30 cm; any
  new room beam's underside at the room's clear height minus its depth. Room and wall beams share
  B#n per floor.
- *Derived engine.* `derive/along-wall.js` (new): beams ride `subject.openings` with their length
  as their span (WB2); `extract-subjects.js` and `stored-walls.js` convert; material and caps
  read the stored doors and windows, so beams aren't holes.
- Not yet (unit 2): Split across a beam is refused with the doors' wording; a wall shortened under
  a beam is refused as "does not fit" unnamed; ends at a wall's end don't follow it; heights don't
  follow by contact; nothing drawn.
- Found: a derived write-back stores an opening's offset with float noise (a typed 0.3 stored as
  0.2999999999999998; the form shows 0.3, core's presentation rounds to 14 digits); exported
  records carry it. Pre-existing for doors and windows; noted, not changed.

Test `building-plan-wall-beams.test.js` (7: the schema and a custom field on wall beams; `[]` on
every physical wall in the exported record; added from Room 2's W3 entry with its defaults; a
room beam's underside and 15 by 30 cm from its list, numbering shared; carried in place through a
wall moved, Split and Rejoin, Room 2 removed, Split across refused; each room's copy, a distance
and a length typed in Room 2's; a beam that doesn't fit, refused), all failing with HEAD's
files. Core 760 of 760 and the plain test scripts; web 454 of 460 (the worker tests).

Headless on the test page: the Bedroom's W3 entry has Beams; Add: B#1, distance 0, length 2,
underside 2.7, width 200 mm, depth 300 mm; 0.2 and 1.5 typed and saved: stored 0.2 and 1.5, Room
2's copy 0.3 in the live record (not reopened from Room 2's entry: the driver reloads the page
between rooms).

Hand test (unit 1; restart the test page): in the Bedroom's entry, double-click W3 between the
right corner and the door, Beams, Add: the defaults above; type 0.2 and 1.5, Save up to the
floor; Room 2's W3 entry, Beams: B#1 at 0.3; type 0.5 there and Save: the Bedroom's copy shows 0.
Then on the canvas: drag W3, Split W3 between the beam's end and the corner of the W3 stretch
and Rejoin, remove Room 2: the beam stays, its distances unchanged. A length longer than the
wall: refused. A room beam drawn with the Beam tool: Underside from floor 2.7; one added from the
room's Beams list: 150 by 300 mm, the next B#.

Hand-tested 2026-11-24: works. Committed form0-core `4fbfd03`. Raised: a distance typed while the
beam still spans the whole wall showed "The beam does not fit on its wall…" above the form, not
on the canvas as other refusals; a Split between the door's left edge and W3's end said "This cut
crosses a door or window" (replayed on the capture: it crossed the beam, which isn't drawn yet).
Decided: round the float noise though it changes stored door values (plans aren't published);
wall beams' names at rest as columns' and room beams' (a badge at rest, accent when selected;
walls, doors and windows name only the selected one); a Beams switch in Show (web unit).

**Unit 2a: refusals name what's in the way; offsets stored as typed (core); typed refusals on the
canvas (web) (hand-tested, committed).**

- *Named refusals (core).* `nameOf` (`wall-children.js`): "Beam B#1", or a door's or window's
  label. Split across one: "This cut crosses Beam B#1. Choose a position outside it, or shorten
  the beam first." (a door: "This cut crosses Shared door. Choose an opening edge or another
  position."); the other edits that an opening or beam is in the way of name it too (corner and
  stretch edits, room resizes, partition returns, an adjacency boundary, a removed portion, a
  typed size that doesn't fit, the model's fit checks: "Beam B#1 does not fit on its wall.
  Shorten or move it.").
- *Offsets stored as typed (core).* `cleanLength` (`geometry.js`, as `cleanPoint`): the derived
  write-back rounds an opening's or beam's recomputed offset to 1e-9 m (a typed 0.3 was stored
  as 0.2999999999999998); `opening-sides.js` and `beam-defaults.js` use it.
- *Typed refusals on the canvas (web).* `use-entry-issues.js` (new): an entry's refusals for
  typed values go to its canvas's status line (`BuildingPlanCanvasHost`'s `issues`); the banner
  above the form stays only for an entry without a canvas (`form-renderer.jsx`, wiring).
- The wall beams test's room-copy case moved to `building-plan-wall-beam-copies.test.js` (it was
  310 lines).

Tests: `building-plan-named-refusals.test.js` (2: a Split across a beam and across a door; a
beam typed past its wall), `building-plan-opening-offsets.test.js` (1: 0.3, 0.2, 0.7 stored as
typed for a door and a beam, through a wall move), all failing with HEAD's files;
`building-plan-entry-issues.test.jsx` (web, 2). Core 763 of 763 and the plain test scripts; web
456 of 462 (the worker tests).

Headless on the test page (no console errors): a new beam's distance typed 0.2: "Beam B#1 does
not fit on its wall. Shorten or move it." in the canvas status line, no banner; 1.5 typed: gone;
saved up to the Bedroom, Split at x = 3.4 (on the beam, clear of the door): "This cut crosses
Beam B#1. Choose a position outside it, or shorten the beam first."

Hand test (unit 2a; restart the test page): in a new beam's entry type 0.2 first: the refusal
names B#1 in the canvas status line, not above the form; then 1.5: gone. Split W3 on the beam: the
message names it; on the door: names the door. Type 0.3 as a door's distance, Save, export or
Save state: stored 0.3.

Hand-tested 2026-11-24: works. Committed form0-core `581e4ad` (offsets), `e460399` (named
refusals), `6518675` (the test moved), form0-react `8dcc854` (typed refusals on the canvas).
Asked: a wall beam can't be split (WB8 (a), refused as doors); dividing it at a cut put back as
a choice.

**Unit 2b: ends follow their wall, heights follow what they touch, clashes refused (core,
hand-tested, committed).** The outline for drawing moves to the drawing unit (core and web, one hand test).

- *Ends (WB8), `derive/wall-beam-ends.js` (new).* Before a geometry command, a wall beam touching
  an end of its wall's stretch (its row) is replaced by a point at its free end
  (`holdWallBeamEnds`), carried as a door's edge is, so no edit boundary cuts it; after it, the
  beam is rebuilt to the stretch's new end(s) (`releaseWallBeamEnds`). Found while building: a
  wall end moved past the free end made the command refuse the point as "This edit cuts through
  B#1… remove" (the doors' question); it reads "Beam B#1 would be too short." now
  (`heldBeamRefusal`, as room beams, 3a-4; under 1 cm too). Split and Rejoin don't hold: a cut
  across a beam is still refused. Thickness changes hold as well.
- *Heights (P2), `derive/follow-beam-heights.js` (new), after the write-back against the floor
  before the edit.* A beam resting on an opening's head (their stretches overlapping) follows the
  head (several: the highest); else one flush with its wall's top stays flush (deeper, it grows
  down); a room beam whose top was at the clear height stays there. An underside typed in the
  edit is kept.
- *Clashes, `wall-beam-placement.js` (new), in `derivedCandidateIssues`.* A beam above its wall:
  "Beam B#1 would stand above its wall."; an opening and a beam overlapping along the wall and in
  height: "Window 1 would run into Beam B#1." (or "Beam B#1 would run into Window 1." when the
  beam moved); resting on a head or under a sill is allowed; a clash already there refuses no
  unrelated edit.

Test `building-plan-wall-beam-follow.test.js` (5: ends out and in, the free end in place; one
end, too short; heights by a door, the wall's top and depth, a typed one kept, a room beam by the
floor's height; the clashes, named; an old clash (a guard)), the first four failing with HEAD's
`derived-edit.js`. Core 768 of 768 and the plain test scripts; web 456 of 462 (the worker tests).

Headless on the test page (no console errors): a beam added on W1 (0, 5); W2 dragged out to
5.714 m: the beam 5.71405 long; its underside typed 2.9: "Beam B#1 would stand above its wall."
in the canvas status line.

Hand test (unit 2b; restart the test page): in W1's entry add a beam (the whole wall); drag W2
out and W4 in: reopen it, its length follows; a beam 0 to 1 m on W1: drag W4 in past 1 m: "Beam
B#2 would be too short."; on W3 a lintel over the door (distance 0.35, length 1.2, underside 2,
depth 250 mm), then the door's height typed 2.1: the lintel's underside 2.1; W1's height typed
3.2: the whole-wall beam's underside 2.9; a window on W1 and a beam over it at 2.4: the window's
height raised past it: "Window 1 would run into Beam B#n."; a beam's underside typed into the
window or above the wall: refused, named; a room beam, then the floor's height changed: its
underside follows.

Hand-tested 2026-11-24: works. Committed form0-core `3af639f`. Raised: step 5's window wasn't
refused (the capture: its head 2.3, the beam 30 cm above at 2.4; replayed, a head past 2.4 is
refused, touching 2.4 is allowed); asked why a door raising its lintel isn't refused: the lintel
rested on the door's head (touching), so it follows; a beam with a gap stays and the opening may
not run into it (WB6). A consequence: raised to touch it first, the window then carries the beam.
Decided: a Split that crosses no door or window divides the wall and every beam across it, as
the wall divides (option b, all beams across the cut); lengths shown rounded to 2 decimals.

**Unit 2c: a Split divides the beams across it; lengths shown to the centimetre (core,
hand-tested 2026-11-24, committed).**

- *Dividing (`derive/beam-divisions.js`, new).* A cut is refused only by a door or window
  (`cut-commands.js`); a wall dividing (a Split, or a room's adjacency dividing it) divides each
  beam across its pieces (`divideBeamsOnPieces` in `divideSubjects`): the part on the piece that
  keeps the wall keeps the beam's identity (else the first along the wall); the others are new
  beams with the same size, height, answers and custom rows (new row IDs), unnamed, so they get
  the next B#. A free wall's cut divides them too (`divideBeamsAtCut`). Rejoin
  (`mergeMeetingBeams`, `cut-rejoin.js`, both paths): beams meeting end to end on the floor (their
  rows may be in different rooms) become one when size, height and answers match, the one of the
  wall the Split divided surviving; otherwise they stay two.
- *Lengths shown (`presentation.js`).* `toDisplay` rounds as the canvas shows lengths: metres to
  the centimetre, millimetres whole, feet to the hundredth, inches to the tenth. Stored values
  keep their precision (a beam following a wall keeps touching its end); a field only writes what
  is typed. Applies to every plan length (a door's distance read 1.19014 in the capture too).

Tests `building-plan-wall-beam-split.test.js` (4: two beams across a cut divided, named B#3 and
B#4 with their answers, one again after Rejoin; parts that no longer match stay two; a free wall;
a door still refusing (a guard)), a case in `building-plan-measures.test.js`, the first three and
the rounding failing with HEAD's files; `building-plan-named-refusals.test.js` and
`building-plan-wall-beams.test.js` updated (a Split across a beam no longer refused). Core 773 of
773 and the plain test scripts; web 456 of 462 (the worker tests; "keeps numeric setters
numeric" failed once under the full run's load, passing twice alone).

Hand test (unit 2c; restart the test page): a beam over the whole of W1 and a shorter one; Split
W1 through both: four beams, the new parts B#3 and B#4 with the same heights; Rejoin: two again.
Change one part's underside, then Rejoin: they stay two. Split W3 through the door: refused,
naming the door. A beam's length after a wall drag shows to the centimetre (5.71).

Hand-tested 2026-11-24: works. Committed form0-core `25bfdfc` (lengths shown), `6e8068e`
(dividing). Asked: step 3 left three beams on W1. Expected: the capture's whole-wall parts matched
and became B#1 again; the shorter beam's parts (B#2 at 1.5, B#4 changed to 0.9) stay two. Seen in
the capture: a divided part's stored length carries float noise (0.9862663009999999); the offset
goes through `cleanLength`, the length doesn't yet (next unit).

Decided after it (step 5's path): one edit raising a window past a beam was refused, two (touching
first, then past) carried the beam, and once touching it stayed stuck to the window. **(a)**: an
opening rising into a beam above it pushes the beam up, as far as the wall's top (beyond, refused,
named); one edit or two give the same result; a beam lowered into an opening is still refused.
Replayed on the example before the change: 1.55 in one edit refused; 1.5 then 1.55 applied, the
beam at 2.45; lowered to 1.2, the beam came down to 2.1.

**Unit 2d: openings push beams up; lengths stored without float noise (core, hand-tested
2026-11-24, committed).**

- *(a), `derive/follow-beam-heights.js`.* The openings under a beam before the edit and still
  under it along the wall: when one it rested on moves, or one rises past its underside, the beam
  comes to rest on the highest head among them. So a window raised into a beam pushes it (one
  edit or two alike); lowered again, the beam comes down with it, stopping on another opening's
  head under it if higher. Past the wall's top: "Beam B#1 would stand above its wall." (the
  existing message). An opening moved along the wall into a beam is still refused, as is a beam
  typed into an opening.
- *Lengths, `derive/stored-walls.js`.* The write-back cleans a wall child's reach as it does its
  offset (`cleanLength`), and keeps its span field in step.

Tests `building-plan-wall-beam-push.test.js` (new, 3: one edit as two; past the top refused,
lowered onto the highest head; moved along into it refused, a guard), a case in
`building-plan-wall-beam-split.test.js` (divided parts' lengths clean), the first two and the
lengths failing with HEAD's files; `building-plan-wall-beam-follow.test.js`'s raise-refused
assertion moved to the push file. Core 777 of 777 and the plain test scripts; web 456 of 462 (the
worker tests). Not checked on the test page.

Hand test (unit 2d; restart the test page): a window on W1 (sill 0.9, height 1.4) and a beam
over it at 2.4 (depth 200 mm): type the window's height 1.55 at once: the beam's underside reads
2.45; raise it to 2.0: "Beam B#1 would stand above its wall."; lower it to 1.2: the beam comes
down to 2.1. Split a wall through a beam at an odd distance: the parts' lengths in the record have
no long decimals (Save state).

Hand-tested 2026-11-24: works. Committed form0-core `1651924`. Raised: pushing up is right, but
pulling down isn't: a beam resting on a window comes down when the window is lowered, so there's
no way to detach it except retyping its underside. Proposed "push, never pull" (aligning, see
"Floor defaults for bands").

### Floor defaults for bands (asked 2026-11-24, aligning)

Asked: two floor questions setting defaults (beams on top of all walls; lintel and sill bands on
all walls, with their default heights), overridable per wall as plaster is, so a surveyor doesn't
add each ring, lintel or sill band to every wall of every room.

Decided so far:

- **F1: bands are wall answers (A), not rows in each wall's Beams list (B).** Each physical wall
  has Ring beam, Lintel band and Sill band answers, inherited from the floor through
  `FLOOR_SYSTEM_ROUTES` (scope `physical_wall`, copied on a split), set on a wall to override,
  with "Reset to inheritance". No beam rows are created; a wall's row stores the answers it ends
  up with, marked from the floor or set here (as wall height and plaster). The Beams list keeps
  local beams only (a lintel over one window, a beam over part of a wall). A band spans its
  whole wall (decided: it doesn't stop at openings; a broken band is made per wall, with local
  beams). B's cost: rows the engine keeps in sync, tombstones for deleted ones, a sill band in
  pieces between doors re-created as doors move.
- **F2: three single choices** like plaster ("Every wall has a lintel band" / "No wall has a
  lintel band"), one floor answer to one wall answer, a band overridden alone.
- **F3: heights are undersides** (lintel and sill); the ring beam's top is its wall's top. The
  sill band's measuring point may change later if it reads wrong.
- **F4: a depth per band** (three more floor questions), grouped in an inline Section inside the
  floor's System fields inline section.
- **F5: one answer for every wall**, free walls included, overridden per wall.

**F1 revised 2026-11-24: B, band rows.** A band seen on the canvas but missing from the Beams
list reads wrong; everything drawn is a row. Each physical wall keeps three answers (Ring beam,
Lintel band, Sill band), inherited from the floor and visible in its "Ring beam and bands"
section; the engine keeps one band row per yes in the wall's Beams list (as a room's outline
keeps its wall rows). A band row:

- has a band-kind system field (ring, lintel, sill; empty on a local beam), is titled by its kind
  (no B#), spans its whole wall (distance and length locked, its ends following the wall, 2b);
- inherits its underside and depth from the floor, overridable on the row with Reset; the ring
  beam's top is its wall's top;
- divides on a Split and joins on a Rejoin (2c); parts whose values differ ask which applies (the
  joining walls' question), since a wall has one band of each kind;
- removed from the list, sets the wall's answer to No ("set here"); Reset brings it back;
- the sill band: one row over the whole wall; doors pass through it, never a clash.

Clashes (asked 2026-11-24, V and Q together): an edit of a band (a floor answer, a band row's
underside or depth, a height moving the ring beam) that runs it into openings asks first: adjust
the openings (sills up to the sill band's top, heads down to a lintel band's or ring beam's
underside), fix them myself (applied; each clash an error on the opening and the band, blocking
Save), or Cancel. An opening edit running into a band applies and shows the error.

Decided too: the role starter field is dropped (the band kind covers it); new openings take their
heights from the bands when there are any (a door's height and a window's head at the lintel
band's underside, a window's sill at the sill band's top), else today's defaults (door 2 m;
window sill 0.9 m, height 1.2 m).

Decided 2026-11-24: "push, never pull" (raised at the 2d hand test): a beam moves only when
something runs into it (a head rising pushes a beam above up, a sill dropping pushes a beam below
down; lowering a head or raising a sill leaves it), for local beams and band rows, the wall's top
and a room's clear height too; the ring beam stays at its wall's top. Built as 2e.

**Unit 2e: push, never pull (core, hand-tested 2026-11-24, committed).**

- *`derive/follow-beam-heights.js`, rewritten.* For a wall beam whose underside the edit didn't
  type, the openings under or above it before the edit and still overlapping it along the wall:
  a head rising past its underside pushes it up (the highest); a sill dropping past its top pushes
  it down (the lowest); else the wall's top come down past it (the wall lowered, or the beam made
  deeper) pushes it down, when it stood within the wall before. A room beam: the same with the
  room's structural clear height. Lowered heads, raised sills, raised walls and ceilings leave
  beams where they are (2b made lintels and top beams follow both ways).
- *`wall-beam-placement.js`.* Pushed below the floor: "Beam B#1 would go below the floor."
  (`beam_below_floor`); past the wall's top, the existing refusal.

Tests: `building-plan-wall-beam-push.test.js` (4: one edit as two; past the top refused, lowered
the beam stays; a sill dropping pushes it down, raised it stays, below the floor refused; moved
along refused), `building-plan-wall-beam-follow.test.js`'s heights case rewritten (a lintel pushed
by its door; a top beam deeper grows down, the wall raised leaves it, lowered pushes it; a room
beam by the ceiling, the same), the three failing with HEAD's files. Core 778 of 778 and the plain
test scripts; web 456 of 462 (the worker tests). Not checked on the test page.

Hand test (unit 2e; restart the test page): a window on W1 (sill 0.9, height 1.4) and a beam over
it at 2.4 (depth 200 mm): raise the window to 1.6: the beam 2.5; lower it to 1.2: the beam stays
2.5. A beam under the window with its top at the sill (underside 0.7, depth 200 mm): type the
sill 0.8: the beam 0.6; type 1.0: it stays 0.6; type 0.1: "Beam B#n would go below the floor.". A
beam flush with W1's top (underside 2.7, depth 300 mm): W1's height 3.2: it stays 2.7; 2.9: it
reads 2.6. A room beam at the ceiling: the floor's clear height raised, it stays; lowered, it's
pushed down.

Hand-tested 2026-11-24: works. Committed form0-core `beb7c67`. Asked: step 4's B#3 stayed at 2.7 with
the floor's height at 2.5: B#3 is a wall beam on W1, whose height is set on the wall (3 m), so the
floor's height doesn't reach it; the capture had no room beam. The floor field sends
`set_provider`, the operation the core test covers.

**Bands unit 1: the floor's and the wall's answers, the band kind (core, hand-tested
2026-11-24, committed).**

- *Floor (`building-plan-floors.js`).* Eight system fields after plaster: Ring beam, its depth;
  Lintel band, its underside and depth; Sill band, its underside and depth. Each band is a single
  choice ("Every wall has a lintel band" / "No wall has a lintel band", values `yes` / `no`, not
  required); its underside (m) and depth (mm) show, and are required, only on `yes`, as plaster's
  thickness. Long data names: `floor_ring_beam_depth`, `floor_lintel_band_distance_from_floor`,
  `floor_lintel_band_depth`, `floor_sill_band_*` (cut short when scoped, as plaster's already
  are). `BAND_KINDS` lists the three (kind, title, floor and wall names).
- *Routes.* Each band answer routes to a physical wall property (`wall_ring_beam`,
  `wall_lintel_band`, `wall_sill_band`; every wall, free walls too; a split's pieces copy it).
  The undersides and depths route nowhere yet (unit 3, into the band rows). The contract labels
  the wall's answers by the band, choices Yes / No, not required.
- *Grouping (`building-plan-expander.js`).* A node's `system_groups` gather some system fields in
  an inline Section of their own inside System fields, where the first of them stood: the floor's
  eight, and the wall's three (physical wall and a room's wall row), "Ring beam and bands". The
  blueprint keeps the fields flat, so every lookup by name still works.
- *Inherited choices in the receiving words (`inheritance.js`).* A wall inheriting the floor's
  "Every wall has a lintel band" reads "Yes" (values unchanged); plaster too ("All the interior
  walls are plastered" reads "Plastered" on a wall side). Changes stored labels of inherited
  plaster (not published).
- *Band kind (`building-plan-wall-beams.js`).* `wall_beam_band` (ring / lintel / sill), internal
  (hidden, read-only; system fields of child nodes are normalised to required and visible unless
  internal); the engine fills it on band rows in unit 2, whose title shows the kind.
- *Words.* fr / it / es in `presentation-band-texts.js` (new; `presentation.js` is past 300
  lines), merged into the lookup. Measures: undersides `length`, depths `thickness`.

Tests `building-plan-band-answers.test.js` (new, 5: the floor's section and its conditions, the
walls' and room walls' answers, the band kind; every wall inheriting in its own words, a wall
overriding and resetting; a split's pieces keeping it; plaster inherited in the wall's words; the
words translated with their measure), all failing with HEAD's files; `building-plan-v2.test.js`'s
catalog check exempts the band answers (optional, as plaster). Core 783 of 783 and the plain test
scripts; web 456 of 462 (the worker tests).

Headless on the test page (no console errors): the floor entry's navigation shows System fields >
Ring beam and bands; "Every wall has a lintel band" shows its underside and depth, required;
W1's entry (from the Bedroom) shows the section with Lintel band "Yes · Floor default", the others
"Form default". Seen: a nested section highlighted from the navigation gets a border with no
inner padding, so its labels touch it (an existing style of nested sections, not changed here).

Hand test (bands unit 1; restart the test page): open the floor; in System fields, Ring beam and
bands: choose "Every wall has a lintel band": its underside and depth appear, required; open a
room's wall: Lintel band reads Yes (Floor default); set it to No: a Reset button in its place;
Reset: Yes again;
the floor's answer back to "No wall has a lintel band": the walls follow; in French, Italian or
Spanish the words are translated.

Hand-tested 2026-11-24: works. Committed form0-core `72ad993`. Asked: the hand test said a wall set
to No reads "This wall"; an overridden value that can return to the floor's shows Reset instead
(`field-renderer.jsx`), so Reset and Whole wall is right. Asked too: what a wall's No does to its
band row once unit 2 keeps them. Decided (A): the answers stay visible and the rows follow them
both ways: No removes the row, Yes or Reset brings a fresh one, removing the row answers No; No
asks first only when the row has something of its own (unit 4, with the clash question). The
band kind (`wall_beam_band`) tells band rows from beams added by hand.

**Bands unit 2: band rows kept in step (core, hand-tested 2026-11-24, committed).**

- *`band-rows.js` (new), `keepBandRows` after every derived write (`derived-edit.js`: commands,
  data operations, a re-derived floor).* Per wall segment and band answered Yes: one row of that
  band (found by its kind and segment, else created), over the whole segment (offset 0, its
  length), as wide as the wall, at the floor's underside and depth, live (unit 3 lets a row set
  its own); while the floor's are blank, 2.1 m (a new window's head) and 0.3 m, the sill band's
  top at 0.9 m; the ring beam's top at its wall's top. Rows of a band answered No go; a second row
  of one band on a segment (a Rejoin of differing parts) goes too.
- *Removing a band row (`opening-operations.js`)* sets the wall's answer to No (an override), so
  the engine doesn't bring it back; a typed place, size or height on it is refused: "The lintel
  band spans its whole wall at the floor's height." The form shows those fields read-only on a
  band row (`read_only_conditions` on the band kind).
- *Names.* A band row is named by its band in the editor's language ("Lintel band", "Fascia
  architravi"; `default-names.js`), refusals too (`nameOf`); beams added by hand keep B#n.
- *Record.* The band kind is internal, so not among a row's plain answers: read and written
  explicitly (`wall-beam-records.js`); room copies carry it.
- *Left for later.* Band rows aren't pushed by openings (unit 3) or checked against them (unit 4).

Tests `building-plan-band-rows.test.js` (new, 5: every wall, free walls too, one row at the
floor's values, following them, the ring beam at the top; No, Reset, removing the row; typed
place refused, a beam by hand beside it; Split and Rejoin; names in Italian, the record and room
copies), all failing with HEAD's files. Core 788 of 788 and the plain test scripts; web 456 of
462 (the worker tests; "keeps numeric setters numeric" failed once more under the full run,
passing alone).

Headless on the test page (no console errors): "Every wall has a lintel band" gave each of the
nine walls a "Lintel band" row over its length at 2.1 m (the floor's underside blank); W1's Beams
list shows it; its entry is titled "Lintel band", its distance and length read-only.

Hand test (bands unit 2; restart the test page): on the floor, "Every wall has a lintel band",
its underside 2.2 and depth 250 mm; open a room's wall: its Beams list has "Lintel band", over the
whole wall at 2.2, its place and size read-only; change the floor's underside: the rows follow;
the wall's Lintel band set to No: the row goes; Reset: it's back; remove the row from the list:
the wall's answer reads No (with Reset); "Every wall has a ring beam": a "Ring beam" row at the
top of each wall; change a wall's height: it stays at the top; Split a wall: each piece has its
rows; Rejoin: one again.

Hand-tested 2026-11-24: works. Committed form0-core `c723306`. Asked: a band row shows every value
read-only (Beam ID aside); how to change them? Wanted as plaster: where the value comes from,
override, Reset (unit 3, aligning). Decided: a band row's underside and depth from the floor, its width from its
wall's thickness, each overridable with Reset; the ring beam's underside stays its wall's top less
its depth; distance and length stay the whole wall (a partial band: the wall's band No, beams
added by hand); openings push lintel and sill band rows as the row's own height.

**Bands unit 3: a band row's own values (core and web, hand-tested 2026-11-24, committed).**

- *Own values (`band-rows.js`).* A band row lists the values it sets itself (`ownValues`, in its
  row's model): underside, depth, width; `keepBandRows` keeps those and fills the rest (the
  floor's underside and depth, the wall's thickness). A typed underside, depth or width becomes
  the row's own; `update_opening`'s `reset: [...]` gives it back (`opening-operations.js`). The
  ring beam's underside typed is refused: "The ring beam's top is its wall's top: change its depth
  instead."; a typed distance or length: "The lintel band spans its whole wall."
- *Pushed (`follow-beam-heights.js`).* Lintel and sill band rows are pushed as other beams (2e),
  the pushed underside becoming the row's own; the ring beam isn't.
- *The form (`band-field-state.js`, new; wired in `transactions.js`).* A band row's underside and
  depth show "Floor default", its width "This wall", Reset once set on the row (the ring beam's
  underside, read-only, shows none); a Reset on a wall child's value is sent as `reset`
  (`transactions.js`). No position tag (`untagged`; web `field-tag.js`): a beam's fields had none.
  The form's read-only rules: distance and length on a band row, the underside on the ring beam.

Tests `building-plan-band-values.test.js` (new, 4: own values kept when the floor's change, Reset,
the record; the ring beam's depth and its refused underside; a window pushing a lintel band; the
form's sources and Reset through the editor), all failing with HEAD's files;
`building-plan-band-rows.test.js`'s refusal wording; web `building-plan-field-tag.test.jsx` (an
untagged state), failing with HEAD's `field-tag.js`. Core 792 of 792 and the plain test scripts;
web 456 of 462 (the worker tests).

Headless on the test page (no console errors): W1's Lintel band entry shows "Floor default" on
its underside and depth, "This wall" on its width, no tags; its underside typed 2.35: Reset in
its place. Seen in a replay: a lintel band pushed up can come to overlap the ring beam (bands
aren't checked against each other; unit 4).

Hand test (bands unit 3; restart the test page): on the floor, lintel band and ring beam on every
wall (lintel underside 2.2, depth 250 mm); open a wall's Lintel band: underside and depth "Floor
default", width "This wall"; type its underside 2.4: Reset shows; change the floor's lintel
underside to 2.3: this row stays 2.4, the other walls' read 2.3; Reset: 2.3; type its width 150
mm: kept when the wall's thickness changes; open the Ring beam: its underside read-only; its
depth 400 mm: its underside drops so its top stays at the wall's top; a window under the lintel
band raised into it: the band goes up on that wall only, with Reset.

Hand-tested 2026-11-24: works. Committed form0-core `ae65a18`, form0-react `371496d`. Asked (aligning):
why width shows "This wall" and distance and length nothing; why "This wall" looks like an
inherited value; how to record a ring beam over part of a wall. Decided: badges as they are (no new
variants); a short note on band rows says why their place is read-only and what to do for part of
a wall; no type field for beams added by hand (informative only).

**Bands unit 3b: a band row's read-only values say why (core and web, committed 2026-11-25).**

First built as two note fields (LabelField) under Beam ID; asked before the hand test: use the
fields' own description, as other notes, and on every value that can't be edited, even repeated.
Reworked so: a field's description is the same on every row, and distance and length are
editable on a beam added by hand, so the band row's description comes per row from core.

- *Core (`band-field-state.js`).* For a band row, distance and length report no source and the
  description "Spans the whole wall. For part of it, set it to No on the wall and add the beam
  yourself."; the ring beam's underside "The ring beam's top is the wall's top: change its depth
  instead." In the editor's language (`getBuildingPlanFieldState` takes the record session's
  locale; fr / it / es in `presentation-band-texts.js`). The row writer (`transactions.js`) skips
  display-only fields (an author's note would have refused the row: "the target must be an input
  field"; found with the first version).
- *Web (`form-renderer.jsx`, wiring).* A field whose state carries a description shows it as its
  subtext in place of the field's own.

Tests: a case in `building-plan-band-values.test.js` (distance, length and the ring beam's
underside described on band rows, in Italian too; a beam by hand not), failing with HEAD's files;
web `building-plan-band-description.test.jsx` (new: a band row opened from the room's wall, the
description twice, the field's own gone), failing with HEAD's `form-renderer.jsx`. Core 793 of
793 and the plain test scripts; web 457 of 463 (the worker tests).

Headless on the test page (no console errors): W1's Lintel band entry shows the description under
Distance and under Length, the field's own gone.

Hand test (unit 3b, with unit 4): open a wall's Lintel band: Distance and Length say why; the Ring
beam: its underside says why too; a beam added by hand: the usual descriptions.

Committed form0-core `e39cf31`, form0-react `f8a87fd` (asked to commit before the hand test, which moves
to the next chat with 4a). Asked: does this change how core handles field descriptions? No: the
description comes from the building plan's field state (`getBuildingPlanFieldState`), which only
plan entries ask; schemas, the engine and other forms are unchanged.

Unit 4 decided (2026-11-25): problems to fix (a band and an opening reaching into each other,
bands overlapping) never refuse an edit; they're marked on the canvas, listed in the Validation
panel first, each with a "Plan" tag (the "Exterior" tag's style) naming both elements, a click
selecting it on the canvas; they block the floor entry's Save only (inside the plan). Order: 4a
the problems and the blocked Save; 4b the question on a band edit that would cause problems
(lower the openings, fix them myself, Cancel); 4c a No removing a band row with values of its own
asks first, a Rejoin of parts that differ asks which value.

Hand-tested 2026-11-25 (unit 3b): works (a Lintel band's Distance and Length, the Ring beam's
underside, a beam added by hand with the usual descriptions).

**4a details (aligned 2026-11-25).**

- *When.* Canvas markers and the "n issues" list follow core's snapshot live; the Validation panel
  lists the problems after a Save attempt, as other errors.
- *Where.* The floor entry: markers, the list, the panel (problems first), Save blocked. Room and
  wall entries: markers and the list in their scope, Save not blocked, so a problem can be fixed
  across entries (the band row in one, the opening in another) before the floor is saved. The
  plan page: markers; the form's Submit not blocked. Web only (mobile with step 5).
- *Pairs.* Any two bands on one wall overlapping in height (so a sill band into the ring beam on a
  wall without a lintel band too).
- *Openings.* A problem only when an opening and a band overlap in height, as local beams'
  clashes (`wall-beam-placement.js`): touching is allowed, unknown heights aren't judged, doors
  pass through sill bands. A window wholly above the lintel band or a vent wholly below the sill
  band isn't flagged.
- *Words.* Core writes the message in the editor's language, as refusals ("Window 1's head (2.30
  m) is above the lintel band's underside (2.10 m)."), lengths rounded as the canvas shows them;
  the panel's item reads "Window 1 and Lintel band · Plan", the wall in its path. Only new web
  words ("Plan") go in `plan-text.js`.
- *Invariants* over the example plans with bands on: every problem names elements on its wall; no
  bands, no problems; a wall moved, Split and Rejoin keep the same problems when no height moves.
- *Confirmed 2026-11-25.* Marking: an opening's problem marks and selects the opening, a band
  against a band the wall; D1 moves both to the band once bands are drawn. A band beyond its
  wall (checked in node: a band row's underside typed 3.5 or -1 on a 3 m wall, the floor's lintel
  underside 3.4, the floor's sill underside 3.2 all applied silently; a wall lowered pushes its
  bands down, 2e): typed on the band row itself, refused as local beams ("Lintel band would stand
  above its wall."); from the floor's values or an opening pushing it, a problem. To revisit if it
  feels too invasive after some use.

**Bands unit 4a: problems to fix before saving (core and web, hand-tested 2026-11-25, committed).**

- *Core, `plan-problems.js` (new).* `buildingPlanProblems(floor)` lists per wall
  `opening_into_band`, `bands_overlap`, `band_above_wall`, `band_below_floor`, each with its
  elements (type, id, name), wall and segment, the wall's name and a message; `problemRowPaths`
  gives the rows that show each (an opening's copy in each room's wall row, else the wall rows
  facing the band's segment), from the record as canvas entries carry them. The canvas snapshot
  has `problems` (active floor); `getBuildingPlanProblems(plan, floorId, { meta, record })` is
  exported for an editor's plan. Wiring only in `canvas-controller.js`.
- *Core, refused on the row (`opening-operations.js`).* A band row's underside or depth typed
  beyond its wall: "Lintel band would stand above its wall." / "… would go below the floor." (the
  ring beam by its depth).
- *Words, a correction to "4a details".* Core's refusals are English sentences today (only names
  are in the editor's language), and the snapshot doesn't know the measurement system, so the
  messages read as the refusals, without lengths: "Shared door runs into Lintel band.", "Lintel
  band runs into Ring beam.", "Lintel band stands above its wall.". Both go with the localization
  task; lengths can come back then.
- *Web.* `plan-problems.js` (new): the panel items ("Shared door and Lintel band · Plan", the
  wall's name in its path, the message), the canvas list items and markers in scope, the floor
  entry's problems read from its editor. `use-plan-issues.js` takes the canvas's problems
  (`canvas-host-mount.js` subscribes to the controller) and lists them first, live, with markers;
  it now also works out the scope (moved from `canvas-host.jsx`). `form-renderer.jsx` (wiring):
  the floor entry's panel lists them first once Save was tried, a click selects the element
  (`planChainSelect`), Save reads them after the entry's values are applied and stops. Room and
  wall entries mark and list them, and save. "Plan" and "{first} and {second}" in `plan-text.js`.

Tests: core `building-plan-plan-problems.test.js` (4: openings and bands, touching and clear
cases; bands overlapping, a sill band into the ring beam; beyond the wall, refused on the row, a
problem from the floor's values and from a push; the canvas rows, the editor route giving the
same), `building-plan-plan-problem-invariants.test.js` (5 plans through a wall moved, Split and
Rejoin), with `tests/helpers/building-plan-bands.js`; failing with HEAD's files (the refusal case
with HEAD's `opening-operations.js` alone). Web `building-plan-plan-problems.test.jsx` (2: a floor
value typed and saved at once is blocked, listed first with its tag, the canvas list; fixed, Save
closes; a room entry lists it and saves), failing with HEAD's four wired files. Core 802 of 802
and the plain test scripts; web 458 of 465 (the worker tests and the numeric-setters flake,
passing alone).

Headless on the test page (no console errors): the floor entry, "Every wall has a lintel band",
underside 1.9: "1 issue" at once, the "!" on the Shared door; Save: the entry stays, Validation 2
(the problem first, "Shared door and Lintel band · Plan", W3, "Shared door runs into Lintel
band."; then the floor's lintel depth, required and blank); a click on the problem selects D#1;
underside 2 and depth 250: the chip goes, Save closes the entry.

Hand test (unit 4a; restart the test page): open the floor, "Every wall has
a lintel band", depth 250 mm, underside 1.9: "1 issue" and a "!" on the Shared door at once; Save:
the entry stays; Validation lists "Shared door and Lintel band · Plan" first; click it: the door
is selected. Open the Bedroom from the floor: its canvas lists the problem too; Save the room: it
saves. Underside 2: the problem goes, Save closes the floor. Then: lintel underside 2.6 with "Every
wall has a ring beam": "Lintel band runs into Ring beam." on every wall, marked on the walls; the
floor's sill band at 3.2: "Sill band stands above its wall."; a wall's Lintel band row, underside
typed 3.5: refused ("Lintel band would stand above its wall."); the Ring beam's depth 3500 mm:
refused ("… would go below the floor."); a window raised into the lintel band with no ring beam,
until the band is pushed past the top: applied, listed as a problem.

Hand-tested 2026-11-25: works. The messages' translation and lengths are noted in
`localization.md` (agreed: with the localization task). Asked: a failed Save or Submit is hard to
notice (only the Validation badge's number changes); a highlighted nested section draws a border
over its header and against the inputs; a refused typed value (a band's underside 3.5) isn't
marked on its field nor listed in Validation (aligning).

**After the 4a hand test (decided 2026-11-25).** Order: (2) and (1) as one unit, then (3), then
4b.

1. *A stopped Save or Submit* (root form and every entry; web only, mobile with step 5): the
   Validation tab opens with its first finding focused, screen readers hear "Not saved: n issues
   to fix.", the Validation badge turns red while findings are left after an attempt, and the
   button gets a red ring with an alert icon in place of its own (no layout shift: a button
   without an icon gets the ring only) until the findings are fixed. No toast (hosts like Reform
   show their own), no shake.
2. *A highlighted nested section*: no ring of its own; its header band carries the accent bar,
   as an open drill-down section's.
3. *A refused typed value* (checked headless: a band row's underside typed 3.5 stays in the field
   while the plan keeps 2.2, no red border, the message only in the canvas status line, and Save
   does nothing visible: the entry stays, Validation 0): a field error like the engine's (red
   border, the message under it at once), listed in Validation (a click focuses the field), Save
   stopped as in (1), the status line too; a valid value or Reset clears it. Step 4's first part.

**Stopped Save feedback and the nested section's highlight (web, hand-tested 2026-11-25,
committed).**

- *`navigation-tree.jsx`*: `failedAttempt` (a count of stopped attempts) opens the Validation
  tab once per attempt when its findings are there, asks the list to focus its first finding,
  and sets a visually hidden status line ("Not saved: 2 issues to fix."); the badge has
  `data-tone="error"` while findings are shown. The list, its pager and a finding moved to
  `validation-panel.jsx` (new; the tree was 327 lines, now 254); the pager's page now starts again
  on the first when the tab is reopened.
- *`form-renderer.jsx`* (wiring): counts the attempts validation stopped (root: the plain path's
  findings, the managed path's preparation not eligible with validation errors; an entry: the
  plan row it can't take, the floor's problems, the managed and plain paths' errors); Submit and
  Save carry `failed` while findings are left after one, their icon `CircleAlert` in place of
  `SendHorizontal` or `Save`; both header renderers write `data-failed`.
- *Styles*: `data-failed` on a header button: the error border and `control.errorRing`; a
  highlighted nested section: no box shadow, the accent bar in its header band.
- *Found on the way*: the Validation list's items had no text colour (a button's is the
  browser's black), unreadable in dark mode; they take the foreground colour now.

Tests: `failed-save-feedback.test.jsx` (new, 3: a Submit stopped, lifecycle on and off; an
entry's Save stopped; each: the tab opens, the badge's tone, the first finding focused, the
status line, the button marked, then fixed: unmarked), failing with HEAD's four files;
`submission-reporting.test.jsx` (the required message now shows twice: under the field and in the
opened tab) and `validation-pagination.test.jsx` (its style mock lists `visuallyHidden`)
updated. Web 461 of 468 (the worker tests and the numeric-setters flake, passing alone).

Headless on the test page, light and dark (no console errors): the floor entry, a field of "Ring
beam and bands" focused: the header band's accent bar, no rectangle; Save with the lintel band's
underside and depth blank: the Validation tab open, its first finding focused, "Not saved: 2
issues to fix.", the badge red, Save with a red ring and an alert icon.

Hand test (restart the test page; light and dark): on the floor, focus a field in "Ring beam and
bands": the band's accent bar, no blue rectangle; choose "Every wall has a lintel band" and Save
with its values blank: the Validation tab opens on its first finding, the badge is red, Save has
a red ring and an alert icon, its width unchanged; fill both: the ring goes. The plan page's
Submit with a required field empty: the same. An entry with nothing wrong: Save as before.

Hand-tested 2026-11-25: works. Committed form0-react `d2e2f5b`; 4a's were form0-core `c86fc2c`,
form0-react `bfdd66c`.

**Refused typed values as field errors (core and web, hand-tested 2026-11-25, committed).**

- *Found while building.* Core's `completeRow` sends every field changed since the row opened, so
  a refused value is sent again with each later edit of the entry (and blocks it), and a refusal
  can't be tied to the field blurred. The web can't tell which field core refused.
- *Core, `refused-fields.js` (new; wiring in `editor.js`).* On a refusal, `completeRow` returns
  `refusedFields`: each changed field tried alone (a preview, nothing applies), those refused
  alone with their own issues; refused only together, every changed field with the refusal. One
  changed field: that field.
- *Web, `plan-refusals.js` (new; wiring in `form-renderer.jsx`).* The entry keeps the refusals by
  field from each completion (cleared once the row applies, is back to its values, or the plan
  publishes, its values replacing the form's); they go in front of the field's own error (red
  border, the message under it, at once); once Save was tried, Validation lists them after the
  plan's problems (the field's label as the plan presents it, a click focuses it); Save stops on
  a refusal as on an invalid value (the feedback of `d2e2f5b`). A refusal core ties to no field
  is listed under "Plan". The canvas status line keeps the message.
- *Seen, not changed.* While a refused value shows, its source tag still reads "Floor default":
  the plan keeps the inherited value until the refusal is fixed.

Tests: core `building-plan-refused-fields.test.js` (4: one field; a refused field beside a fine
one; refused only together; applied, none), three failing with HEAD's `editor.js`; web
`building-plan-plan-refusals.test.jsx` (a band row's underside 3.5: the field's error at once;
Save stops, the Validation tab on it, focused; 2.4: cleared, Save closes the entry), failing with
HEAD's `form-renderer.jsx`. Core 806 of 806 and the plain test scripts; web 463 of 469 (the
worker tests).

Headless on the test page (no console errors): the Bedroom's W1 Lintel band, underside 3.5: red,
"Lintel band would stand above its wall." under it and in the status line; Save: the entry stays,
Validation 1 on "Underside from floor [m]", focused, Save marked; 2.4: cleared, Save closes it.

Hand test (restart the test page): open a wall's Lintel band (with "Every wall has a lintel
band"); type its underside 3.5 and leave the field: red, the refusal under it; type the width 150
and leave it: the underside stays the one marked; Save: Validation opens on the underside, a
click on it focuses the field; type 2.4: the mark goes, Save works. The Ring beam's depth 3500 mm:
the same on its depth.

Hand-tested 2026-11-25: works. Committed form0-core `9e629fb`, form0-react `d510a5d`. Asked
(aligning): a typed value normally shows Reset in place of its source tag; why "Floor default"
here? (The same tag: Reset shows once the plan holds a value of the row's own; a refused value
never reached the plan, which still inherits.) And whether `completeRow` sending every changed
field is a core defect to fix (not changed: `refusedFields` only names the fields; the row
still applies whole, so a valid edit made beside a refused one waits until the refusal is fixed).
`completeRow` is also used by form0-react-native and form0-cli's preview server; the new
property only appears on refusals, so they're unaffected.

Decided 2026-11-25: (B) a refused value's field shows no source tag (no "Floor default", no
Reset): Reset only ever returns an inherited value, so it isn't used to drop a refused one. And
rows stay whole: kept as is.

*Note for later, rows applied whole.* Today a row's completion applies every field changed since
its last applied state, or none: while a refused value stays in the form, a valid edit beside it
waits (nothing is lost; both apply once the refusal is fixed). If it gets in the way: on a
refusal, apply the fields core accepts alone (`refusedFields` already tells them apart) and keep
only the refused ones pending. Costs: a row's edit is no longer all or nothing (two values meant
together could land apart), each partial apply is an undo step of its own, and it changes every
plan entry on web, mobile and form0-cli's preview server, which all call `completeRow`.

**No source tag on a refused value (web, hand-tested 2026-11-25, committed).**
`buildingPlanFieldPresentation` (`form-renderer.jsx`) takes `refused` and leaves the source and
Reset out (the position tag and its note stay); the entry passes its refusals in the form's
state (`refused`, beside the errors). Test: `building-plan-plan-refusals.test.jsx` (the
underside's tag: inherited, none while refused, Reset once 2.4 is applied), failing with HEAD's
`form-renderer.jsx`. Web 463 of 469 (the worker tests). Hand test: a Lintel band's underside
3.5: red, no "Floor default"; 2.4: Reset in its place. Hand-tested: works. Committed `7efad5d`.

**4b decided (2026-11-25).** A band edit that makes new clashes between openings and bands asks
first (the floor's band answers and values, a wall's band answer or its Reset, a band row's
underside or depth, a wall's height or the ring beam's depth bringing the ring beam down); clashes
already there don't ask; opening edits never ask (they push lintel and sill bands; into the ring
beam, applied and listed). Other new problems (bands overlapping, a band beyond its wall) don't
ask. The question (core, as the shared-value one): "This edit runs the Lintel band into 3
openings: Window 1 (W1), …", "Fit the openings" / "Keep them, I'll fix them" / "Cancel". Fit:
openings shrink, their other edge staying: a head down to the underside of the lowest band
above it, a window's sill up to the sill band's top (doors pass sill bands); one that would keep
no height isn't touched, stays a problem, and the question says so. Keep: applied, listed (4a).
Cancel puts the field back to the plan's value, for this question and the shared-value one (a
cancelled plan question left the typed value in the field, unapplied, and Save asked again). The
edit and the fitted openings are one Undo. English for now, as the other core questions.

**Bands unit 4b: a band edit running bands into openings asks (core and web, hand-tested
2026-11-25, committed).**

- *Core, `band-clash-question.js` (new; wiring in `session.js`'s commit, after the other
  questions).* `newBandClashes(before, after)`: the opening-band problems (4a) the edit made,
  compared by opening and band kind (a Split's new band rows aren't new clashes), leaving out
  openings the edit placed or moved. `bandClashQuestion`: "Openings in the way", the message, the
  three buttons, the openings that would keep no height named. `fitOpenings`: a head down to the
  lowest band above it, a window's sill up to the sill band's top, lengths cleaned; changed in
  the candidate, so the edit and the fit are one Undo. Keep: applied as it is; Cancel: unchanged
  (the session's existing cancel).
- *Web, `form-renderer.jsx` (wiring).* The code putting the plan's row into the form moved to
  `adoptPlanRow` (used on each plan change, as before); a completion whose question was cancelled
  (asked, then unchanged) calls it, so the typed value goes back. Applies to the shared-value
  question too.
- *Tests changed by the question.* 4a's tests make clashes with floor values: they answer Keep
  now (`keep` in `tests/helpers/building-plan-bands.js`; the web fixture, moved to
  `tests/fixtures/plan-window-band.jsx`, does the same; 4a's web test answers Keep in the dialog).
- *Seen, not changed (from before).* A plan change puts the plan's row into the form: a value
  typed in another field while the previous field's completion is still running is overwritten
  (seen only with the driver typing two fields with no pause; a completion takes milliseconds).
  Deferred (2026-11-25): not on the queue for now.

Tests: core `building-plan-band-clash-question.test.js` (6: the floor's lintel band lowered into
the Shared door, Fit and one Undo; Keep, a deeper band and a Split not asking again, Cancel; opening
edits not asking; a sill band raised into a window; a wall lowered bringing the ring beam down; an
opening keeping no height, named and left), five failing with HEAD's `session.js` (the opening
edits one passes either way); web `building-plan-band-clash.test.jsx` (2: Cancel puts 2.4 back,
Fit then Save closes; Keep leaves "1 issue"), the Cancel one failing with HEAD's
`form-renderer.jsx`. Core 812 of 812 and the plain test scripts; web 464 of 471 (the worker tests
and the numeric-setters flake, passing alone).

Headless on the test page (no console errors): the floor's lintel band at 2.1 (250 mm), then 1.9:
"Openings in the way", "This edit runs Lintel band into 1 opening: Shared door (W3)."; Cancel:
2.1 back; again, Fit: the door 1.9, no issues; Save closes the floor.

Hand test (restart the test page): on the floor, "Every wall has a lintel band", underside 2.1,
depth 250 mm; type 1.9: the question names the Shared door; Cancel: 2.1 is back. Type 1.9, Fit:
the door's height reads 1.9 (its entry), no issues; Undo once: the band and the door both back.
Type 1.9 again, Keep: "1 issue". A window on W1 (sill 0.9, height 1.2) and "Every wall has a
sill band" at 0.8: the question; Fit: its sill 1.0, its head where it was. A window raised into
the lintel band: no question (the band is pushed).

Hand-tested 2026-11-25: works. Steps 5 and 6 checked on the capture
(`captured/state-2026-11-25T12-41-06-391Z.json`): the sill band's depth left blank takes 30 cm, so
its top is 1.1 and Window 1's sill went to 1.1 (the hand test's 1.0 assumed 20 cm), its head
staying at 2.1; then raised to a head of 2.6, W1's lintel band followed to 2.6 (its own), the
other walls' at 2.1; no problems. Committed form0-core `c8d9805`, form0-react `ccb6abb`.

**4c decided (2026-11-25).** A No that removes band rows with values of their own (typed, or
pushed: what shows Reset) asks: a wall's No or its Reset to the floor's No, and the floor's No;
removing a row from the Beams list keeps its usual confirmation. "W1's Lintel band has values of
its own (underside 2.6 m). Remove it?": Remove / Cancel, and on the floor's No "Keep those walls'
bands" (those walls get their own Yes). A Rejoin, or a join, whose walls' band rows give a value
differently, one of them its own, adds it to the joining walls' question (one choice per value).

**Bands unit 4c: band rows' own values not lost unasked (core, 2026-11-25, hand-tested,
committed).**

- *A No (`band-removal-question.js`, new).* `removedOwnBands(before, after, operation)`: rows
  with own values the edit removed from a wall still there whose answer isn't Yes (not when the
  edit is `remove_opening`); the question lists them with their own values; "Keep those walls'
  bands", offered when every such wall follows the floor, gives each its own Yes and puts its
  row back as it was.
- *Both band questions (`band-questions.js`, new; `session.js` calls it, replacing 4b's
  wiring).* The removal question first, then 4b's; answers recorded on the prepared edit and
  applied to its candidate (one Undo).
- *Joins (`derive/band-join-values.js`, new; wired in `value-choices.js`,
  `shared-value-choices.js`, `shared-value-question.js`).* `bandDifferences`: band rows of a kind
  giving a value differently, one of them its own, become `{ kind: 'band', band, key }` entries;
  an option's mark says whether that wall's row set it itself; the answer writes the chosen value
  to the surviving wall's rows, own or inherited as chosen. Words: "Lintel band underside", with
  units. Before, the second row of a band was dropped, its values lost.
- *Web.* Nothing new: the questions show in the managed dialog, and Cancel puts a typed value
  back (4b).

Tests: core `building-plan-band-own-values.test.js` (3: a wall's No, Remove and Cancel, a No
without own values and a removal from the list not asking; the floor's No listing two walls, keep
them (their own Yes, one Undo) and Remove; a Rejoin choosing either part, matching parts not
asking), all failing with HEAD's files. Core 815 of 815 and the plain test scripts; web 464 of 471
(the worker tests and the numeric-setters flake).

Headless on the test page (no console errors): the floor's lintel band on every wall; the
Bedroom's W1 Lintel band underside 2.6, saved up to the floor; "No wall has a lintel band":
"W1's Lintel band has values of its own (underside 2.6 m). Remove it?" with "Keep this wall's
band"; kept: W1's band alone, at 2.6.

Hand test (restart the test page): every wall's lintel band; on W1's Lintel band type the
underside 2.6, Save up to the floor; on W1's entry set Lintel band to No: the question (Remove it /
Cancel); Cancel: W1's answer back to Yes, its band at 2.6; on the floor, "No wall has a lintel
band": the question with "Keep this wall's band"; keep: W1 keeps its band (its answer Yes on the
wall), the others have none; Undo: all back. Split W1, type 2.6 on W1.1's band only, Rejoin: the
question offers "W1: 2.1 m" and "W1.1: 2.6 m".

Hand-tested 2026-11-25: works. The band values stay in ordinary joins' question too (a room moved
against another), not only Rejoin's. Committed form0-core `3337647`.

*Noted for later (2026-11-25), after the planned items, mobile included.* A question that names
plan elements ("W1: 2.1 m" or "W1.1: 2.6 m", the openings in the way) could highlight them on the
canvas behind it, in a colour of their own, so the choice reads against the drawing. They may be
out of view at the current zoom; what to do then (fit them into view, a marker at the canvas
edge, or nothing) is to decide when we take it up.

**Unit 5 aligned (2026-11-25).** New openings take their heights from the bands (decided
2026-11-24); points agreed:

1. *Which band.* The band row on the segment the opening is placed on, as it stands there: the
   wall's own value (W1's own 2.6, a pushed one) or the floor's (2.1 while the floor's underside is
   blank). A wall answered No has no row: today's defaults.
2. *One band only.* Each edge on its own: the head at the lintel band's underside, else 2.1 (a
   door's 2 m); a window's sill at the sill band's top, else 0.9. A lintel band at 2.6 alone: a
   window 0.9 to 2.6; a sill band's top at 1.1 alone: 1.1 to 2.1. Bands that leave no height (head
   at or under the sill): today's defaults, listed as a problem (4a).
3. *The ring beam* sets no height, but 4b's Fit applies (a head down to the lowest band above it),
   so a new opening never starts inside the ring beam on a low wall. Asked: one rule with 4b, no
   new exceptions.
4. *Plain values*, no source tag: a band moved later doesn't carry them (4b asks), no new badge.
5. *Core helper* called by the editor (Add in a Doors or Windows list) and the canvas controller;
   `create_opening` keeps a missing height meaning unknown.
6. *Found while aligning, fixed here.* The canvas controller filled today's defaults on every
   edit too, so a window with blank heights dragged along its wall came back 1.2 / 0.9 (checked in
   node through the controller). Heights are only filled when an opening is created.

Found too: the web canvas sent its own constants (2, 1.2, 0.9) with every new door or window, so
core's defaults were never reached from the web; it now sends where and how wide only. Mobile
already did. The v1 controller (`legacy/building-plan-controller.js`, plans with version 1 metadata,
not the engine switch) keeps its own defaults, the same values.

**Bands unit 5: new openings take their heights from the bands (core and web, 2026-11-25,
hand-tested, committed).**

- *Core, `opening-heights.js` (new).* `newOpeningHeights(floor, { wallId, segmentId, kind })`:
  the bands on the segment (doors leave the sill band out), the edges as above, then 4b's
  `fitToBands` (exported from `band-clash-question.js`, was `fitted`) for the bands the opening
  would run into. Wiring: `editor.js` (a new row in a wall's Doors or Windows list),
  `canvas-controller.js` (a new door or window; a typed height or sill still wins; an edit sends the
  opening's own heights, blank ones included).
- *Web, `legacy/building-plan-canvas.js` and `add-elements.js`.* "Add door" and "Add window" (and
  the legacy placing mode, unused here) send the width and place only; the height constants are
  gone.
- *Mobile.* Nothing: the touch controller sends the width only, so core's heights apply.

Tests: core `building-plan-new-opening-heights.test.js` (6: today's heights without bands, the
floor's lintel and sill bands, a door through the sill band; the wall's own band row and a wall
answered No; a sill band alone, the ring beam capping a head on a 2.2 m wall; bands leaving no
height, listed as a problem; a typed height winning and a moved opening keeping blank heights; the
editor's Add in the Windows and Doors lists), five failing with HEAD's `editor.js` and
`canvas-controller.js` (the no-height case gives today's either way); web
`building-plan-add-elements.test.js` (no height sent), failing with HEAD's two files. Core 821 of
821 and the plain test scripts; web 464 of 471 (the worker tests and the numeric-setters flake).

Headless on the test page (no console errors), from a plan built in node
(`captured/state-unit5-bands.json`: lintel band 2.3 / 250 mm on every wall, W1's own 2.6, sill band
0.8 / 200 mm): in the Bedroom's entry, W1 selected and "Add window": sill 1.0, height 1.6 (head
2.6); W4 and "Add door": 2.3; W2 and "Add window": sill 1.0, height 1.3.

Hand test (restart the test page): on the floor, "Every wall has a lintel band" (underside 2.3,
depth 250 mm) and "Every wall has a sill band" (underside 0.8, depth 200 mm); on W1's Lintel band
type the underside 2.6; Save up to the floor. In the Bedroom, select W1, "Add window": its entry
reads sill 1.0, height 1.6; select W4, "Add door": height 2.3; from W2's entry (Walls › W2),
Windows, Add: sill 1.0, height 1.3. Set W3.2's Lintel band to No and add a window there: sill 1.0
(the sill band), height 1.1 (the head at 2.1). Without any band (a fresh page): door 2, window 0.9
/ 1.2 as before. The same plan can be opened
with `?state=state-unit5-bands.json&form=plan&show=page&width=wide`.

Hand-tested 2026-11-25: works. Committed form0-core `2f592bc`, form0-react `aad7606`.

**Asked 2026-11-25, for D1 and A.** D1 to D3 are drawing only (WB10: wall beams aren't picked or
dragged in the plan); lengths typed on the canvas are step 4 (queue 4), for openings, columns,
room beams and wall lengths, its first part (refused values as field errors) done; the front
view's typed lengths would join it. The main mockups page's "Handles · lengths (3)" is step 4's
starting point. The front view from a room's entry too, a wall at a time with left and right
arrows to the next wall (user's idea): to sketch in the WB10 mockup with the band scenes (bands
on every wall, a wall's own band, a local beam, a problem on a band).

**D1 decided (2026-11-25, mockup round 2: https://claude.ai/artifact/VTrTopfPtKR3GivVhnWq4S).**

1. *Bands at rest: R2.* Beams added by hand are drawn at rest (D1: over their wall, dashed, at
   their width); bands only with focus: their wall selected, their entry open, a problem, or
   Show › Bands.
2. *Names at rest:* beams added by hand named at rest (as room beams); bands never at rest. A
   selected wall lists its bands and beams inside the room, top to bottom by height.
3. *Show:* "Beams" (on; room beams and beams added to walls) and "Bands" (off).
4. *Problems on bands:* the band drawn in the error colour, the marker at the clash; selecting
   the problem selects the band (replaces 4a's marker on the opening).
5. *Front view (A):* the Plan | Front switch in a room's entry, a wall at a time with arrows in
   the Walls list's order (starting on the selected wall, wrapping; a split side drawn whole, the
   other wall faded; free walls later). In a wall's entry: that wall only, no arrows. Asked too
   (to settle with A): a door's, window's or beam's entry showing the front view with that element
   highlighted (round 1 proposed it); heights as a vertical chain of partial lengths beside the
   levels (W1: 0.80, 0.20, 1.45, 0.25, 0.30), as lengths along the bottom are.

Units: **D1a** (core) wall beams and bands in the canvas snapshot, per room face as doors and
windows; **D1b** (web) drawn as decided (1 to 3), the Show switches, names, the selected wall's
list; **D1c** (core and web) an open beam or band entry on top in the accent colour with its
length and height, problems marked on and selecting the band. D1a and D1b share a hand test. Web
only; mobile with step 5.

*Correction (found while building D1b, checked headless).* Room beams are not named at rest today:
the plan canvases name rooms only (`canvas-host-mount.js`, `LABEL_SETTINGS`; walls, openings,
columns and beams are named when selected). Point 2's "as room beams" was wrong; the mockup drew
B#1 named at rest. Built as the canvas names room beams (by the same setting), so no beam is
named at rest on the plan. Decided 2026-11-25: no beam names at rest (as every element but
rooms); the selected wall's list tells its beams apart.

**D1a: wall beams and bands in the canvas snapshot (core, 2026-11-25, hand-tested, committed).**

- *`canvas-wall-beams.js` (new; wired in `canvas-controller.js`).* Per room face, each beam of its
  physical wall over the stretch of its segment the face covers: `wallBeams` entries (id
  `face:beam`, `subjectId`, `wallId`, `physicalWallId`, `roomId`, the `face_beams` copy's `path`,
  `segmentIndex`, `startRatio` and `endRatio` along the face's binding, `length`, `width`,
  `depth`, `underside`, `band` (ring, lintel, sill or null), `points` (its outline at its width,
  centred on the wall's axis), `axisPoints`, `label`, `displayLabel` (its identifier: "Lintel
  band" in the editor's language, B#n)); each wall lists its own (`wall.wallBeams`). Both faces of
  a wall give the same outline. Display only.

Tests: `building-plan-canvas-wall-beams.test.js` (3: W1's ring beam and lintel band along it, as
wide as the wall on its axis, the path to the face's copy; a beam on the shared W3 from both rooms,
counted from each room's end, the same outline; every beam on each face of its wall through a
Split, none for a wall answered No), all failing with HEAD's `canvas-controller.js`. Core 824 of
824 and the plain test scripts.

**D1b: wall beams and bands drawn, the Show switches (web, 2026-11-25, hand-tested,
committed).**

- *`draw/wall-beams.js` (new).* `shownWallBeams`: beams added by hand while Show › Beams is on,
  bands while Show › Bands is on, the selected wall's own always; one per beam and stretch (both
  faces give it), at the strongest scope level of its faces. `drawWallBeams`: the outline 2.5 px
  inside the beam's own, dashed 5/3, in the room colour, then in the symbol colour inside the
  wall's openings' gaps (as the mockup). `wallBeamLines`: a selected wall's bands and beams, top
  to bottom by height ("Ring beam 2.70"), in the plan's lengths. `wallBeamNameAt`: a beam's name
  outside the room it is drawn for (used only where beam names show at rest; see the correction).
- *Legacy canvas (wiring).* The snapshot's `wallBeams` and `physicalOpenings`; drawn over the
  openings; room beams drawn and hit only while Beams is on (the selected one always); the
  selected wall's name placed with its list as one block (`drawSelectedName` takes `lines`).
- *Show menu.* "Beams" (on, "Room beams and beams added to walls") and "Bands" (off, "Every wall's
  ring beam, lintel and sill bands"), after Floor below (`plan-layers.jsx`, `floor-tabs.jsx`,
  `plan-text.js`). The dot on Show means a switch that is on by default is off
  (`plan-show-menu.jsx`), so Bands off by default doesn't show it.

Tests: web `building-plan-wall-beams-draw.test.js` (6: which show, at rest, with Bands, with
Beams off, the selected wall's; the list's order; the two colours and the clip; a name outside
the room; the canvas drawing them and hiding room beams; the selected wall's block), the canvas
ones failing with HEAD's canvas; `building-plan-show-menu.test.jsx` (the two switches, the dot),
failing with HEAD's four files. Web 472 of 478 (the worker tests).

Headless on the test page (no console errors), from `captured/state-d1-bands.json` (ring beam,
lintel band 2.30, sill band 0.80 on every wall; W1's lintel 2.45; W4 no lintel band; B#1 over the
Shared door on W3; a room beam across the Bedroom): the plan page and the Bedroom draw B#1 once,
dashed, dark over the door's gap, no bands; W1 selected: its bands drawn, "Ring beam 2.70 /
Lintel band 2.45 / Sill band 0.80" under its name; W3: "… B#1 2.00 …"; Bands on and Beams off:
every wall's bands, B#1 and the room beam gone, the dot on Show.

Hand test (D1a and D1b; restart the test page; light and dark): open
`?state=state-d1-bands.json&form=plan&show=page&width=wide` (or set the floor's three bands, W1's
lintel band 2.45, W4's lintel band No, and add a beam from W3's Beams list); View: B#1 over the
Shared door, no bands; open the Bedroom; select W1: its bands drawn and listed under its name, top
to bottom; W3: B#1 among them; W4: no lintel band. Show: Beams on, Bands off, no dot; Bands on:
every wall's bands; Beams off: B#1 and the room beam gone (the room beam can't be clicked), the dot.

Hand-tested 2026-11-25: works. Committed form0-core `69ab451`, form0-react `458824b`.

**D1c decided (2026-11-25).** An open beam or band entry (or a hovered Beams list row): on top in
the accent colour whatever the switches, other drawn beams faded; its room side's chain through
the side's ends, where rows meet and the beam's own ends (not the openings'), so its distance and
length read as its fields (a band: its wall's length); beside it, "Lintel band · 2.45 m from
floor". Problems: an opening into a band marked at the opening, other band problems at the band's
middle; the band in the error colour whatever the switches; selecting the problem selects the
band (the lower of two overlapping, named first).

**D1c: an open beam or band entry, problems on bands (core and web, 2026-11-25, hand-tested,
committed).**

- *Core, `room-sides.js`.* Each side lists its rows' wall beams and bands (`beams`: subject id,
  ends along the side of the stretch the rows cover; one stretch for a beam over two rows).
- *Core, `plan-problems.js`.* `problemRowPaths`: `paths` (to select) are the band's copies in the
  wall rows facing it (`face_beams`; the lower band of two, named first); `markPaths` (where the
  marker stands) the opening's copies when one runs into the band, else the same rows. Without a
  `face_beams` node, the wall rows as before.
- *Web, `draw/wall-beams.js`.* `shownWallBeams` gives each a tone: `accent` (selected, or the
  entry's own), `error` (a band with a problem), `faint` (the others while one is selected),
  `plain`; the accent and error ones whatever the switches, the accent one last and drawn for its
  own face. `drawWallBeams`: accent and error on a halo of the room colour, 2 px; faint at 35%.
- *Web, `room-lengths.js`.* `beamId`: the beam's side chained through its rows and its own ends.
- *Web, `draw/issue-markers.js`, `plan-problems.js`.* Wall beams found by path (a marker at their
  stretch's middle); a canvas's markers stand on `markPaths`, its items select `paths[0]`.
- *Web, legacy canvas (wiring).* `selectedWallBeamId` (selected from a problem or a list row,
  never by a press; cleared by the next press on an editable canvas), reported as `wallBeams`;
  the entry's own from the canvas's focus; the snapshot's `problems` for the error tone; the
  selected one's name and height (`plan.beam.height`) beside it in its room; its lengths.
- *Web, `form-renderer.jsx`.* A wall beam's entry (`face_beams`, `wall_beams`) marks
  `{ collection: 'wallBeams', id: face:beam }`, as doors and windows.

Tests: core `building-plan-room-sides.test.js` (a side's beams from both rooms), and
`building-plan-plan-problems.test.js` (the band selected, the door marked; a band of its own; two
bands overlapping, the lower selected), failing with HEAD's two files; web
`building-plan-wall-beams-draw.test.js` (tones; selected from a problem: reported, named with its
height, its lengths, the entry's own the same; a marker on a band; a problem's item and markers)
and `building-plan-room-lengths.test.js` (a beam's chain without the door's ends), failing with
HEAD's five files. The entry mapping in `form-renderer.jsx` was checked on the test page. Core 826
of 826 and the plain test scripts; web 476 of 482 (the worker tests).

Headless on the test page (no console errors): W3's entry, Beams, B#1: B#1 in accent, "B#1 · 2.00
m from floor", the bottom side 3.00 | 0.45 | 1.20 | 0.35 (its distance from W3's start as the
Bedroom counts it, 0.35), the room at half strength; W1's Lintel band: along W1 in accent, "Lintel
band · 2.45 m from floor", 5.00, B#1 faint. From `captured/state-d1c-problem.json` (the floor's
lintel band at 1.9, kept): W3's band red with the marker at the Shared door, Bands off; "1 issue",
its item: the band in accent, "Lintel band · 1.90 m from floor", 3.00 | 2.00, the marker kept.

Hand test (restart the test page; light and dark): open
`?state=state-d1-bands.json&form=plan&show=page&width=wide`, the Bedroom; double-click W3 (away
from the door), Beams, B#1: B#1 in the accent colour with "B#1 · 2.00 m from floor" and its
lengths; back, W1's Lintel band: the band along W1 with its height, B#1 faded; hover the rows of a
Beams list: each highlighted. Then `?state=state-d1c-problem.json&…`: the Bedroom shows W3's band
red with the marker at the door (Bands off); "1 issue", its item: the band selected with its
lengths and height; a press elsewhere clears it; the floor entry's Save: Validation lists it, a
click selects the band.

Hand-tested 2026-11-25: works. Committed form0-core `0c79f86`, form0-react `cc8dcf9`.

### A: the read-only front view (aligning 2026-11-25)

Mockup round 3: https://claude.ai/artifact/VTrTopfPtKR3GivVhnWq4S (W1's entry, the Bedroom's
entry with arrows, W#1's entry, W4 of unknown height; H1 and H2).

Agreed (2026-11-25):

1. *Heights: H1.* Levels from the floor on the left; on the right a chain of partial lengths
   through every level of the shown wall (its top, each band's and beam's underside and top, each
   opening's sill and head; W1: 0.80 / 0.20 / 1.45 / 0.25 / 0.30), the whole height outside it.
2. *Short partials* (a pill longer than its stretch) step aside, alternating, with a leader.
3. *Along the bottom:* the shown wall's rows and openings, from the wall's own left end (WB3),
   the whole side under them (as the plan's selected wall).
4. *Element entries* (door, window, wall beam or band) get Front too, the element in the accent
   colour, the rest at half strength, its own lengths only (its ends; its sill, head and the top).
   In A, as its last unit.
5. *Show is hidden in Front*: bands, beams and lengths always show there.
6. *A wall of unknown height:* drawn with a dashed top and "Height unknown", no top level in the
   chain, no ring beam (its top is the wall's). It happens: the floor's height is required only on
   enclosed levels (an open level's parapets), and on a floor not filled in yet.
7. *Free walls are in* (asked by the user; proposed below): a free wall's entry shows it from its
   row's side ("This side"), its own length (no corners to run to); the room's arrows step
   through the Walls list's rows, free walls included.

Proposed after the user's comments (2026-11-25), to confirm at the start of A:

- *The Plan | Front switch is always in view*, disabled where there is no wall to show (the plan
  page and floor entries), its tooltip saying where it works; nothing appears or disappears.
- *The wall line is always there in Front*: "W1 · 1 of 1" with the arrows disabled in a wall's or
  an element's entry; drawn inside the view (an overlay at its top, as the zoom controls are at
  its bottom), so switching Plan and Front doesn't change the panel's size.
- *Which view an entry opens on*: a wall beam's or band's entry opens on Front (in plan it is
  only a dashed outline; its heights are its fields); every other entry on Plan (doors and
  windows read best in plan; Front is a click away). Per dialog, not remembered.
- *One scale per room*: fitted so the room's longest wall side and tallest wall fit the panel,
  kept while stepping through its walls and the same in that room's wall and element entries;
  text at a fixed screen size; refitted only when the panel changes size. Plan and Front keep
  their own zoom.
- *Unknown height's drawing*: to the floor's height when it has one; else to the highest level on
  the wall plus 0.5 m (at least 1 m).

How (proposed): core gives the facts (a new module: the front view of one room face, in metres
from the room's own left end: the side's walls with their heights, openings, wall beams and
bands, problem overlaps, the levels; the canvas controller exposes it for the wall shown,
computed on demand); the web draws it with a new SVG component (read-only, sharp text at fixed
screen sizes, the theme's tokens, testable in jsdom), not in the legacy canvas. Units: **A1**
core (free walls included); **A2** web: the view and the switch in wall entries (disabled
elsewhere), the wall line "1 of 1"; **A3** the room entry's arrows (Alt+Shift+← / →, free in the
plan's shortcuts); **A4** element entries, beams and bands opening on Front. Web only; mobile with
step 5.

Confirmed at the start of A (2026-11-25):

- The switch always in view and disabled where unused; "W1 · 1 of 1" as an overlay (the fit
  leaves room at the top so it never covers the top level); wall beams and bands open on Front,
  every other entry on Plan.
- *One scale per room*, fitted to the room's longest row (a side, or a free wall: a diagonal one
  can be longer than any side) and its tallest wall as drawn; core gives the fit with every view.
- *Unknown height*: neither "the floor's height" nor "the room's" can apply: a wall's height is
  inherited (floor, room clear height, wall), so it is unknown only when all three are (checked in
  node: W4's height cleared with the floor at 3 m comes back 3; a shared wall between rooms of
  different heights asks which applies). Every wall of unknown height in a room is drawn to the
  room's highest level (its walls' known tops, openings' heads, beams' tops) plus 0.5 m, at least
  1 m: one height per room, so a side of two such rows has no stepped top and stepping through
  the walls doesn't move it.
- A door, window, beam or band of unknown height isn't drawn in Front (it shows on the plan and
  in its entry).
- *A row on several sides* (a jog): unfolded, its sides one after another with a fold at each
  corner. Not seen in practice: the example, the contact-jog test's wrapped plan and every row of
  each room dragged ±0.4 m all keep each row on one side (a step is a row of its own).

### A1: the front view of a wall row (core, 2026-11-25, hand-tested with A2, committed)

`front-view.js` (new): `buildingPlanFrontView(floor, faceId)`, display only, in metres from the
left end of the row's side as seen from inside its room (WB3: a row on its segment's side +1 sees
the segment's start on its left). It gives `pieces` (the side's rows corner to corner, the shown
one marked, each with `height`, null when unknown, and `drawnHeight`), `folds`, `openings` and
`beams` of every row on the side (`from`, `to`, `bottom`, `top`, the row's `faceId`, a door's or
window's `kind`, a band's `band`, `name`), `problems` (the clash areas, ids as the floor's
problems), the shown row's `levels` and the room's `fit` (`length`, `height`). A free wall is seen
from its row's side, its own length. `front-view-strip.js` (new): the parts a view is laid along
(a room row's sides, a free wall's stretches), left to right. `front-view-problems.js` (new): the
clash areas (an opening and a band, two bands: their overlap; a band above its wall: from the
wall's top; below the floor: to the floor). Wiring: `room-sides.js` gives each side its `edgeIds`
(a row's bindings name theirs); `canvas-controller.js` `frontView(faceId)` for the floor shown,
computed when asked. Tests `building-plan-front-view.test.js` (7: W1 with its bands and a window,
levels 0 / 0.6 / 0.9 / 2.1 / 2.4 / 2.7 / 3; the W3 / W3.2 side from either row, the Shared door
0.5 m in from the Bedroom and 0.6 m from Room 2, as their entries say; a free wall; unknown
heights, 2.90 then 3.25 for every wall of the Bedroom, 1 m for an empty room, no ring beam; the
overlap of a window and the lintel band, a band above its wall and the fit over it; a row on two
sides unfolded, read the same from an outline wound either way; the controller) and
`building-plan-front-view-invariants.test.js` (11 plans: one fit per room, the pieces end to end
and the row shown whole, what the canvas puts on each row in its view inside the row and the fit,
levels rising from the floor, one drawn height per room above every level). Failing with HEAD's
`room-sides.js` (5 of 7) and `canvas-controller.js` (the controller test); the unfold case fails
without the reversal for an outline wound the other way. Core 834 of 834. Nothing to see on the
test page until A2.

### A2: the front view in a wall's entry (web, 2026-11-26, hand-tested, committed)

Decided at its start (2026-11-26): zoom and pan in Front now, not later (Front opens at the room's
fit, 100%; wheel, the zoom pill and Shift-drag or the middle button act on Front only; each view
keeps its zoom while the dialog is open; "Fit view" returns to the fit); Show disabled in Front,
its tooltip "Front always shows bands, beams and lengths" (disable rather than hide, replacing
round 3's "hidden"); the status line keeps the plan's hint, so a double-click opens a part's entry
in Front as on the plan (the user's point: in a view-only entry a click selects nothing, a
double-click opens the door, window, wall beam or band; another room's or the entry's own wall
opens nothing, as on the plan), its note "lengths in metres" (feet) as Front always shows them; an
issue picked in the "n issues" list is selected in both views: Front marks it in the accent colour
when it shows its element, else Front switches to Plan, where the issue is selected (the user
asked for both views; one Front can't show has nowhere to be marked there).

Core: `front-view-refs.js` (new): `canvasController.frontView` gives each piece, opening and beam
its canvas element, `ref: { collection, id, path }` (found in the snapshot by subject and row, so
the web doesn't rebuild ids), for a double-click (`controller.focus`), the plan's selection and
the issues' markers. Test: the controller case of `building-plan-front-view.test.js` checks every
part's ref against the snapshot (failing without the refs).

Web, `src/building-plan/front/` (new): `front-camera.js` (one scale per room, fitted in the panel
less 64 / 200 / 48 / 100 px for the levels, the chains, the wall line and the bottom lengths; zoom
0.5 to 8 times the fit about a point; the room's fitted height centred, so every wall of a room
stands on one floor line), `front-shapes.js` (walls, the side's other rows at 0.32, elements with
names inside when they fit, a band's at its right end, clash areas, folds, the selected element,
a "!" on each element with an issue at its top right), `front-chains.js` (H1: levels on the left,
kept 12 px apart; the partial lengths on the right, a pill longer than its stretch stepped aside in
two columns with a leader; the whole height outside when known; along the bottom the row's ends
and its openings', a short pill stepped up then down; the whole side under them when there is
more than one stretch), `front-svg.jsx`, `front-view.jsx` (measured box, wheel, pan,
double-click, the wall line "‹ W1 · 1 of 1 ›" with its arrows disabled), `view-switch.jsx` (Plan |
Front, disabled with "Front: open a wall's entry" where unused), `use-front-view.js` (per dialog,
on Plan at first; while on, follows every canvas update), `front-view.css.js` (plan tokens; the
wall's face and a beam mixed from them). `plan-stage.jsx` (new): the canvas panel with Front over
it (the canvas kept, hidden, so nothing moves: measured on the page, the frame matches the canvas
to the pixel, switching changes no height), the status line and the zoom pill (Front's limits and
"Fit view" in Front). Wiring: `canvas-host.jsx` (291 lines: the history props moved into
`use-plan-history.js`, the panel into `plan-stage.jsx`), the selected element kept whole
(`canvas-host-mount.js`), `floor-tabs.jsx` (the switch first at the end; Show's hint),
`plan-show-menu.jsx` (`disabledHint`), `zoom-controls.jsx` (`limits`, `fitLabel`), texts in
`plan-text.js`.

Tests: `building-plan-front-layout.test.js` (17: the fit, a shorter wall on the same floor line,
zoom about a point and its limits; W1's shapes to scale, names inside, a thin band unnamed, a hand
beam named in its middle, faded rows, the selection and markers, unknown height, folds and clash
areas; levels, the partial chain, stepped pills, no whole height when unknown, the bottom chain,
the side under it or not, a side of two rows, short bottom pills stepped) and
`building-plan-front-view.test.jsx` (the switch disabled in the floor's and room's entries, Front
in W1's entry: its bands, window and lengths, the wall line, Show disabled, the status note, its
own zoom kept across switches, the issue selected in Front, a double-click opening the band's
entry). Failing with HEAD's `canvas-host.jsx` (no switch) and with core's `frontView` without
refs (the issue not selected in Front). Web 494 of 500 (the 6 known worker failures), core 834 of
834. Checked headless on the test page (`state-d1c-problem.json`, light and dark): the switch
disabled on the floors page and in the Bedroom's entry, W2 and W3 in Front (W3: the Shared door,
B#1 over it, the clash with the lintel band, W3.2 faded, stepped pills 0.10 / 0.15 / 0.10), the
issue selected in Front, zoom 125% then 228% with the plan kept at 106%, a double-click on the
lintel band opening its entry; no page errors.

Hand test, first round (2026-11-26): every entry's canvas started short and grew for seconds
(Plan and Front; not the plan page), and the form felt slower. Cause: in a three-column entry
`plan-entry-layout.css.js` stretches `.building-plan-canvas-panel` to its card; A2 put it inside a
stage that didn't stretch, so the panel took its content's height and the canvas, sized to its
container, added the container's border at each resize (393 to 551 px in 4 s, measured headless;
749 px at once with HEAD's host). Fix: the stage is `.building-plan-canvas-stage` (in
`canvas-host.css.js`, sized as the panel was) and the entry layout stretches it as it does the
panel; measured again: 749 px from the first frame in the room's and W3's entries, Plan and Front,
the plan page unchanged. Raised in the same hand test, to decide: a click selecting in a wall's
entry (view-only canvases take no press but the double-click's, since 1d; the room's entry edits,
so a click selects there), an entry opened by double-click opening on the view it came from (with
A3 and A4), and a mini-map in Front (mockup round 4:
https://claude.ai/artifact/Dbk7tXCWjNRQWDGmuh4peb).

Hand test, second round (2026-11-26): the canvas no longer grows and the form isn't slow. Committed:
core `55a9075` (A1 and the parts' canvas elements), web `95b0363`.

Decided after it (2026-11-26):

- *A click selects in view-only entries* (a wall's, a door's…), in Plan and Front as in the room's
  entry: the element selected and its row marked in the entry's list, a click on nothing back to
  the entry's own element, nothing dragged. Its own unit, next.
- *A double-click opens on the view it came from*: an entry opened by double-click, and every
  dialog opened on the way to it, opens on the view double-clicked in; one opened from a list
  keeps its default (wall beams and bands on Front, the rest on Plan). With A3 and A4.
- *A mini-map in Front*, as recommended in round 4: P2 (bottom left; the fit reserves a wider left
  margin), V1 (a cone to the shown wall's ends), O1 (drawn as the plan), a ring at the wall's 0
  end, the room only, display only in a wall's entry (a click shows a wall in a room's, A3); core
  gives its facts. Its own unit after the click selection. The user asked where the cone starts in
  a very irregular room: proposed, to confirm at the start of that unit (shown on an L-shaped room
  in the mockup), in front of the shown wall's middle along its inward normal, half the wall's
  length away (a cone of about 90°) but no further than 80% of the free distance to the first wall
  that normal meets, the cone clipped to the room's floor; a row on several sides from its longest
  part, a free wall from its row's side.
- Order: the click selection, the mini-map, A3, A4.

### A click selects on locked canvases (2026-11-26, to hand-test)

Decided (2026-11-26): every locked plan canvas (view-only entries: a wall's, a door's, a window's,
a column's, a beam's; a read-only record's floor and room entries) selects what a click hits, as
a room's entry does, nothing moving: on a canvas scoped to a room a door, window, column, room
beam or wall (nothing in a faded room; wall beams and bands not by a plan press, WB10), on a
floor's canvas the room of what the click hits (as an editable Floor canvas does). A click on
nothing goes back to the entry's own element (a read-only floor or room entry: nothing); a drag
picks nothing; data refreshes keep the pick; a hovered list row replaces it, as in a room's entry.
In Front a click picks a door, window, band, beam or the side's other wall (outlined then), in
both views; on nothing, the entry's own wall.

Web: `canvas-selection.js` (new): the selection fields (moved out of the legacy canvas), what a
locked press hits and what a double-click opens (`lockedPress`, the old locked press's order), a
click's release (moved under 4 px at screen scale), the pick kept ahead of the highlight
(`applyMarks`), a new highlight dropping it (`setMarks`). The legacy canvas wires them: the
locked press, the locked release, `setHighlight`/`applyHighlight`, `selectElement` on a locked
canvas a pick (an issue, a dialog opened on the way now stay selected through updates), and
`pickElement` for Front (`plan-stage.jsx` `onPick`; `front-view.jsx` `onClick`; `front-shapes.js`
the side's other wall `selected`). `form-renderer.jsx` (one line): the entry's own element now
clears its list's marked row (it kept it: a view-only entry reselected its element on every
update, which dropped the row marked on the way; picks keep their selection, so nothing does).

Tests: `building-plan-locked-pick.test.js` (8, stubbed canvases: a click picks a door, a column,
a wall; kept through refreshes; nothing or a faded room back to the own element; a drag picks
nothing; a hovered row replaces it; an issue's band kept, none or one not shown the own element; a
read-only floor picks rooms; the double-click still opens); `building-plan-front-view.test.jsx`
(a click on the window selects it in Front, on nothing the own wall). Failing with HEAD's legacy
canvas (4 of 8 and the Front test; the other 4 hold there too, nothing being picked). Web 502 of
508 (the 6 known worker failures). Headless on the test page: W3's entry with its Doors list, a
click on the Shared door selects it and marks its row, on the floor clears both, a drag from the
door picks nothing; in Front the door and the lintel band, the band then selected on the plan with
its height line; a read-only record's Bedroom entry with its Walls list, a click on W1 marks it, on
the floor clears it; no page errors.

Click selection hand-tested and committed: web `616231c` (2026-11-26).

### Lintel and sill bands 150 mm deep by default (core, 2026-11-26, hand-tested, committed)

Asked by the user (2026-11-26): until the floor's depth is typed (it is required once a band is
Yes), a lintel or sill band is 150 mm deep, not 300; the ring beam stays 300 mm, as a beam added by
hand (`NEW_BEAM_DEPTH`). The sill band keeps its top at a new window's sill (0.9 m), so its
default underside is 0.75 m (was 0.60); the lintel band's stays 2.10 m (a new window's head). A
floor with typed depths is unchanged; one left empty (a draft) shows the new depth at its next
update. Core `band-rows.js` (`BAND_DEPTH`). Tests: `building-plan-band-rows.test.js` (new: without
the floor's depths, lintel and sill 150 mm at 2.10 and 0.75, the ring beam 300 mm at 2.70; failing
before), and the expectations that read the old default (`building-plan-front-view.test.js`:
W1's levels now 0 / 0.75 / 0.9 / 2.1 / 2.25 / 2.7 / 3, unknown heights drawn to 2.75 then 3.10,
the window's clash 1.90 to 2.05, the band above W2 to 3.55; the split's rows and a face's band in
`building-plan-band-rows` and `building-plan-canvas-wall-beams`). Core 835 of 835; web 502 of 508
(the 6 known worker failures; none read the default).

### Columns and room beams in Front (2026-11-26, hand-tested, committed)

Decided (2026-11-26): Front draws the room's columns and room beams whose footprint or body
touches the shown side's face (within 1 mm, standing against it or set into it); no free-standing
ones. A column from the floor to its height (unknown: its wall's drawn height, the top dashed),
over the bands, outlined (1.5 px) in a tone of its own (the hand test dropped the plan's diagonal
cross: in an elevation a cross reads as an opening or void and hatching as cut material, while
elevations draw what stands in front of a wall by its outline); a room beam at its underside and
depth (unknown: not drawn), with a section cross when it meets the wall across (seen end on), plain
when it lies along it; those of the side's other row faded. Columns add their edges to the bottom
chain; no heights in the chains (beam undersides left out, the user: too much). Clicks as for every
part (a click selects; a double-click opens a room row where the entry allows it: from a room's
entry, not a wall's). Done before the mini-map, which waits for the cone's start to be confirmed
(mockup round 4 updated with an L-shaped room).

Core: `front-view-structure.js` (new): the columns and room beams against a strip (a column's box
turned by its rotation, a beam's body from `beamOutline`, cut along the faces it stops on; touching
a part's face from the room's side; their stretch along the strip and the row they stand
against), and the room's columns' and beams' tops, which now count toward its highest level (the
fit, a wall of unknown height). `front-view.js` gives `columns` and `roomBeams`;
`front-view-refs.js` their canvas elements (`columns`, `beams`). Tests: `building-plan-front-view.
test.js` (new: C#1 against W1 and C#2 set into it, a free-standing column left out; B#1 across from
W1 to W3.2 end on, on both sides; B#2 along W4 side on; their refs through the controller) and
the invariants (a plan with columns and beams: inside their rows, from the floor, within the fit).
Failing with HEAD's `front-view.js`. Core 836 of 836.

Web: `front-shapes.js` (columns named at the top when they fit; room beams named inside, or above
when they don't, as one seen end on), `front-chains.js` (the shown row's columns' edges along the
bottom), `front-svg.jsx` (`Element` with a diagonal cross and a dashed unknown top), the chains'
drawing moved to `front-chains-svg.jsx` (new), `front-view.css.js` (a column's fill), the parts
open and pick (`front-view.jsx`), an issue on one stays in Front (`use-front-view.js`). Tests:
`building-plan-front-layout.test.js` (3 new: columns to scale, faded, selected, unknown; room
beams end on and along with their names and a marker; the columns' edges in the bottom chain, no
levels; failing before). Web 504 of 511 (the 6 known worker failures and the known flaky "keeps
numeric setters numeric"; a run before had the reset test flake instead, passing alone). Headless on
the test page (`state-a2-structure.json`, built in node: the bands, W#1, two columns against W1,
one free-standing, a beam across and one along W4): W1 shows C#1, C#2 and B#1 end on, the bottom
chain 0.85 / 0.30 / 0.75 / 1.00 / 0.90 / 0.40 / 0.80, the bands at 150 mm; W3 the beam's other
end; W4 the beam along it; the free-standing column nowhere; a click selects C#1, a double-click
opens nothing from a wall's entry; no page errors.

Hand-tested (2026-11-26), the columns' cross dropped as above, and committed: core `0ddd98b`
(the band default), core `3e36596` and web `fa34673` (columns and room beams). The mini-map's
cone confirmed as proposed (in front of the shown wall's middle, half its length in, at most 80% of
the way to the first wall ahead, clipped to the floor). Raised in the same hand test, to decide: a
switch in code for the click selection on locked canvases (new or old behaviour), and double-click
on columns and room beams from a wall's entry (they open only from their room's entry, as every
entry opens only its own rows, 2026-11-22).

### The click selection's switch and "open it from" (2026-11-26, hand-tested, committed)

Decided (2026-11-26): the click selection on locked canvases becomes an option in code only,
**off by default** (flipped after the hand test, so a selectable element doesn't suggest it opens):
`FormRenderer`'s `buildingPlanLockedSelection` (true turns it on; off gives the old behaviour
exactly: a click selects nothing, an issue's selection isn't kept through updates, a click in Front
does nothing, the list's marked row stays when the entry's own element comes back; the
double-click as before). The confusion the user met: a selectable element looked openable, but an
entry opens only its own rows (2026-11-22), so a column or room beam doesn't open from a wall's
entry. Kept as it is (not opened on top of W1's entry, whose dialogs underneath wouldn't be its
parents; not by leaving W1's entry), and said: a double-click on a row outside the entry's reach
(neither the entry, a parent of it, nor below it) shows "C#1 belongs to Bedroom: open it from
Bedroom's entry" in the status line (its row's parent), until the next press; in Plan and Front.

Web: `FormRenderer` prop through the dialogs (beside `buildingPlanDerivedCommands`) and the plan
page (`section-view.jsx`) to `BuildingPlanCanvasHost` `lockedSelection`, set on the canvas at
mount; `canvas-selection.js` `picksOn` (locked and not switched off) gates a click's release,
`selectElement`'s pick and `pickElement`; `form-renderer.jsx` `markPlanRow` keeps its early return
when off; `entry-chain.js` `isElsewhere`; the entry's `focusRow` returns `{ elsewhere: { name,
owner } }` (row titles) when it opens nothing for such a row, `canvas-host-mount.js` shows it as
the hint `plan.status.openElsewhere`; hints carry parameters (`showHint(key, params)`, the status
`hintParams`, `plan-status.jsx` filling a placeholder the hint names, the others key caps); Front
drops its lengths note under such a hint, as the canvas does. The test page: `&lockedSelection=on`
(harness `preview.mjs`, README). Comments marking the option: the prop in `form-renderer.jsx`,
`canvas-selection.js`.

Tests: `building-plan-entry-chain.test.js` (`isElsewhere`: the entry, its room, its door, a
column, another wall's door, another room), `building-plan-locked-pick.test.js` (switched off: a
click selects nothing, the double-click opens, an issue's band not kept through a refresh),
`building-plan-front-view.test.jsx` (a column against W1 in its fixture; a double-click on it in
Front says where it opens, no dialog; by default, a click in Front selects nothing and a
double-click opens; the Front test turns the option on for its clicks). Failing with HEAD's `form-renderer.jsx` (the two form cases) and legacy
canvas (the switched-off case). Web 509 of 515 (the 6 known worker failures). Headless on the test
page (`state-a2-structure.json`): W1's entry, a double-click on C#1 on the plan and in Front shows
the hint, the next press the usual one; by default a click on W#1 on the plan and in Front selects
and marks nothing, its double-click opens it; with `&lockedSelection=on` the click selects it and
marks its row; no page errors. Committed: web `971f709`.

### The mini-map in Front (2026-11-26, hand-tested, committed)

Decided with mockup round 4 (https://claude.ai/artifact/Dbk7tXCWjNRQWDGmuh4peb) and built as
decided: P2 (bottom left), V1 (a cone to the shown row's ends from in front of its middle, along its
inward normal, half its length in, at most 80% of the way to the first wall ahead, clipped to the
floor; a row on several sides from its longest part, a free wall from its row's side), O1 (as the
plan, not turned), a ring at the row's 0 end (its left end seen from inside, WB3), the room only,
display only. Details taken as defaults at the unit's start (the user: proceed unless questions):

- *Walls*: the plan's wall material (the canvas's footprints, openings cut) kept to the room: its
  floor and, outside each edge, a band as deep as the wall bound to it (a cap's: its source wall),
  mitred at outer corners. Neighbours' walls are left out, a corner they share is drawn; walls of
  unknown thickness are the plan's lines.
- *The first wall ahead*: the room's outline and its free walls (not the one shown).
- *The card*: 136 × 84 px; columns and room beams not drawn (not in the decided contents).

Found on the page: the status line sits in the panel's bottom-left corner (28 px tall, 8 px up;
the mockup had it below the panel) and covered the card. The card now sits above it (46 px up)
and the fit's bottom margin grows from 100 to 136 px, so the card stays under the floor line. No cost
for a wall that fits across, the usual case in an entry's tall panel; in a view fitted up it also
keeps the side's length pill off the status line. The left margin grows from 64 to 160 px (the card
plus 14 px): W1 at 94 px/m in a wall entry's 826 × 747 panel, was 112 (16% smaller, as the mockup
showed for P2).

Core: `front-view-map.js` (new): the front view's `map`, plan metres: `outline`, `walls`, `lines`,
`shown`, `others`, `zero`, `eye`, `cone`, `bounds`. `front-view-map-walls.js` (new): the room's
walls, `buildingPlanFootprints` clipped to the room's region (`clipToConvex`). Wiring:
`footprints.js` exports `halfPlane`; `front-view.js` gives `map`. Tests:
`building-plan-front-view-map.test.js` (new, 4: W1 seen from 2.4 m in, 80% of the 3 m to W3, the
room's walls and corners, the window and the Shared door as gaps, Room 2's walls left out; W3 with
W3.2 as the side's other row, 1 m in, half its length, and from Room 2 its own map; a free wall
seen from its row's side, and as the first wall ahead of W1, 1.12 m in; a bump in a room's outline
that clips the cone; walls of unknown thickness as lines) and the invariants (11 plans: the eye
and the cone on the floor, the row shown whole from its 0 end, the walls within the room's bounds
plus the thickest wall). Failing with HEAD's `front-view.js` (no map). Core 840 of 840.

Web: `front-map.js` (new: `FRONT_MAP`, the card's size and place; `frontMapLayout`, the map fitted
in the card, px), `front-map-svg.jsx` (new: the card: floor, cone, walls, lines, the side's other
rows, the shown row, the eye, the ring; `data-map` on each), `front-view.jsx` (the card after the
wall line), `front-camera.js` (margins left 160, bottom 136), `front-view.css.js` (the card on the
plan tokens: walls in `wallFaint` as in the mockup, the shown row, eye and cone in the accent),
`plan-text.js` (`plan.front.map`, "Where {wall} is seen from"). Tests:
`building-plan-front-map.test.js` (new, 3: W1's map in its card at 20 px/m; the side's other row,
lines, no cone; the card clear of the wall, the floor line and the status line),
`building-plan-front-layout.test.js` (its panel widened and heightened by the margins' growth, so
the drawing area and every y stay; every x +96), `building-plan-front-view.test.jsx` (W1's entry in
Front shows the map: W1 from its 0 end, the ring there, the cone and the walls). Failing with HEAD's
`front-camera.js` (15 layout tests) and with core's `front-view.js` without the map (the form
test). Web 512 of 518 (the 6 known worker failures).

Headless on the test page (`state-a2-structure.json`, light and dark): W1's and W3's entries in
Front; the card bottom left, 10 px above the status line, under the floor line, the wall right of
it. W1's map: its window a gap, the cone to its ends from 2.4 m in. W3's map: W3 in the accent from
its ring at x 5, W3.2 grey, the Shared door a gap, the cone from 1 m in. No page errors.

Noticed, from the columns unit (not changed here): in W3's Front, B#1 seen end on covers the
middle of the ring beam's name ("Ri⊠eam").

Hand-tested (2026-11-26, "everything works very well") and committed: core `bf86050`, web
`3b90ba0`. Raised in the hand test, to decide: a lighter cone also to the side's other rows that
Front shows (W3's map points at W3 only, W3.2 is in view too); the "View only" badge beside Show
feels out of place: say the canvas is view only on the canvas itself (an overlay or else).

### The side cone, "View only" in the status line, cursors C1 (2026-11-26, hand-tested, committed)

Raised in the mini-map's hand test and decided (2026-11-26): a lighter cone for what Front shows
beside the row; "View only" said on the canvas, not as a badge beside Show (V1: first in the status
line, an icon rather than an emoji, visible enough not to be lost; for read-only records too);
the plan page showed the arrow over rooms although a double-click opens them (asked if intended:
it followed 3c-1b's "a cursor promises only what a press does", grab meaning drag, which said
nothing about opening; the user chose C1). Three units, one hand test, separate commits.

*The side cone.* Core `front-view-map.js`: `sideCone`, from the same eye to the ends of what
Front shows (the side's, unfolded), when the side has other rows; empty for a row that is its whole
side and for a free wall. Web: `front-map.js` (`sideCone` path), `front-map-svg.jsx` (under the
row's cone), `front-view.css.js` (`mapSideCone`: the accent at 7%, no outline). Tests:
`building-plan-front-view-map.test.js` (W3's side cone to x 5 and 0, 2.5 m², none for W1 or a
free wall), the invariants (on the floor; present exactly when the side has other rows),
`building-plan-front-map.test.js` (its path). Failing with HEAD's `front-view-map.js` and
`front-map.js`.

*View only in the status line.* `plan-status.jsx` (`access`: 'view' | 'read'): a chip first in
the line, lucide's Lock (as the form's read-only fields) and "View only" or "Read only" in the text
colour on a light fill (`plan-status.css.js` `access`); the line shows with it even without a
hint. `plan-stage.jsx` passes it, `canvas-host.jsx` sets it (read-only record: "Read only", which
wins over an element's entry; an element's entry: "View only"). The badge beside Show is gone
(`floor-tabs.jsx`, `floor-tabs.css.js`); `plan.readOnly` in `plan-text.js`. Tests:
`building-plan-plan-status.test.jsx` (new, 3: the chip and its icon before the hint, "Read only"
alone, nothing on a canvas that edits; failing with HEAD's `plan-status.jsx`),
`building-plan-front-view.test.jsx` (W1's status line starts with "View only", no badge in the
floor row; the "open it from" line after the chip).

*Cursors C1, one meaning each.* `canvas-cursors.js` `hoverCursor(hover, can, { opens })`: grab,
move or a resize arrow where a press drags; the pointing hand where a press only selects and a
double-click opens (a Floor canvas and the plan page, which open the room of anything inside it);
the arrow where a press does nothing (the ground, faded elements, a room's floor in its own
entry). On a locked canvas the canvas found no elements on hover (only faded or not), so
`canvas-selection.js` `lockedCursor` asks what a double-click there does (`hitAt`, as a press):
the pointing hand over what opens or says where it opens, the arrow over the ground, faded
elements, the entry's own element and, scoped to a room, the room's floor (V1's grab before).
Wiring in the legacy canvas (`updateCursor`, the locked hover). Tests:
`building-plan-handles.test.js` (a Floor canvas and the plan page), `building-plan-locked-pick.
test.js` (new: a door, a column, another wall, its own wall, its room's floor, a faded wall, the
ground; a read-only floor's room), `building-plan-scope-levels.test.js` (the room's floor now the
arrow). Failing with HEAD's `canvas-cursors.js` and legacy canvas.

Core 840 of 840; web 515 of 522 (the 6 known worker failures and the known flaky "keeps numeric
setters numeric", passing alone). Headless on the test page (`state-a2-structure.json`, light and
dark, edit and `mode=readonly`): the plan page the pointing hand over the Bedroom and its walls,
the arrow on the ground; the Floor entry grab over the Bedroom, the pointing hand over a wall;
W1's entry the pointing hand over W#1, C#1, C#2, the free-standing column and W4, the arrow over W1,
the Bedroom's floor, faded Room 2 and the ground; "View only" (edit) and "Read only" (read-only
record, the plan page and its entries) first in the status line, no badge in the floor row; W3's
map with its side cone to W3.2's far end, none on W1's. In dark the side cone is faint. No page
errors.

Hand-tested and committed (2026-11-26): core `f3db85a` and web `2ac3680` (the side cone), web
`413c562` (View only), web `6dcbb7d` (cursors). Asked in the hand test: why the pointing hand looks
more refined than the grab hand, and whether the grab can be improved (to decide).

### A3: Front in a room's entry (2026-11-26, hand-tested, committed)

Decided (2026-11-26, the proposal accepted as it stood):

1. Front opens on the wall selected on the plan if it is the room's, else the Walls list's first
   row.
2. The wall line's arrows and Alt+Shift+←/→ step through the list's rows, free walls included,
   "W2 · 2 of 5", round from the last to the first; the keys only in the top dialog; in wall and
   element entries "1 of 1", the arrows disabled.
3. Showing a wall selects it on the plan (its Walls row marked), as a click there does; a click in
   Front selects as on the plan, a double-click opens.
4. The zoom kept while stepping, the view re-centred.
5. The mini-map in a room's entry: a click on a wall's face shows it, a hovered one lit, the
   pointing hand; display only elsewhere.
6. Front brings back the Select tool; the rail stays, disabled, its tooltip "Switch to Plan to
   edit" (so Split's bar goes); Undo and Redo stay.
7. The switch's tooltip where Front isn't there: "Front: open a room's or a wall's entry".

Found on the page and added: Front's status line kept the Select tool's hint ("Drag a corner to
reshape…") in a room's entry. It now has its own: "Double-click an element to open it · Alt Shift
←/→ next wall" (wall entries keep "Double-click an element to open it · Shift-drag pans"). A first
version with "· Shift-drag pans" wrapped to two lines in the entry's panel and reached the mini-map;
the zoom pill's tooltip says how to pan.

*A3a, core.* `front-view-refs.js`: `rows`, the room's wall rows in its Walls list's order (the
snapshot's walls by `index`, free walls included), each `{ faceId, label, ref }`.
`front-view.js`: every row's strip once (for the fit and the map); `front-view-map.js`:
`map.rows`, each row's face as its own view's `shown`. Tests: `building-plan-front-view-rows.
test.js` (new, 2: every row's face on the map as its own view shows it, W2 from its top end; the
controller's rows in list order with a free wall, their refs and paths, the same from any row,
Room 2's its own; failing before), the invariants (every row on the map, the shown one equal to
`shown`), the controller test (`rows` dropped with the refs). Core 842 of 842.

*A3b, web.* `use-front-view.js`: a room's entry (no `focus`, or the room in a read-only record;
its room from the canvas's `scope`) steps: the start, `step`, `show` (re-centred, zoom kept, the
wall selected through `selectElement`), `position`, Alt+Shift+←/→ (`ownsPlanKeyboard`), a row
gone back to the first. `front-view.jsx` (the wall line's arrows), `front-map.js` (`rows` in
px), `front-map-svg.jsx` (a wide target per row in a room's entry, `data-label`),
`front-view.css.js` (`mapRow`: the accent at 30% when hovered), `plan-stage.jsx` (`position`,
`step`, `show`; Front's hint), `canvas-host.jsx` (the hook's options, the rail disabled in Front
with its hint, `onEnter` back to Select), `toolbar/building-plan-toolbar.jsx` (`disabledHint` on
the rail, its disabled buttons letting the pointer through, `toolbar.css.js`), `plan-text.js`
(`plan.view.frontUnavailable`, `plan.view.toolsInFront`, `plan.status.frontSteps`). The A2 form
fixture moved to `tests/building-plan-front-fixture.js`. Tests: `building-plan-front-room.test.jsx`
(new: Front in the Bedroom's entry "W1 · 1 of 4", the rail disabled with its tooltip, Front's hint;
the arrows round, each wall's Walls row marked; Alt+Shift+←/→; a click on W4 on the map; back on
Plan the tools, Front again on W4; failing with HEAD's `use-front-view.js`),
`building-plan-front-view.test.jsx` (the switch on in a room's entry, its new tooltip),
`building-plan-front-map.test.js` (the rows in px). Web 516 of 523 (the 6 known worker failures,
the known flaky "keeps numeric setters numeric", passing alone).

Headless on the test page (`state-a2-structure.json`, light and dark): the Bedroom's entry with
Split on, Front: Select back, the rail disabled with its tooltip, "W1 · 1 of 5", Front's hint on
one line; Next "W2 · 2 of 5", Alt+Shift+→ W3, three ← round to "W4 · 5 of 5"; W3.2 on the map lit
when hovered, the pointing hand, a click "W3.2 · 4 of 5"; Plan: the tools back, W3.2 selected. No
page errors.

Pending from before: the grab cursor (G1 own SVG cursors, G2 `move`, G3 as it is), to decide.

Hand-tested and committed (2026-11-26): core `7bf48db` (A3a), web `65c0e9b` (A3b). The grab
cursor: G1 chosen. Raised in the hand test:

- A double-click on a wall in a room's Front opens its entry on Plan; decided before (with A3 and
  A4): an entry opened by double-click, and every dialog on the way, opens on the view
  double-clicked in.
- Stepping follows the Walls list's order, which is the order rows were made in: a new free wall
  or a jog's new rows go at the end, so the clockwise order of the example is lost. Asked: step in
  a geometric order.
- Hovering a row of the Walls list (in a room's entry) could light that wall on the mini-map.

### After A3: stepping order, a double-click opening on Front, the Walls hover, G1 (2026-11-26, hand-tested)

Decided after A3's hand test (2026-11-26):

- *Stepping order*: around the room, clockwise on the plan, from the Walls list's first wall, each
  outline row where it starts (a row on several sides at its first part); free walls after, in
  the list's order (asked: the list's order is the order rows were made in, so a jog's new rows
  and new free walls came last). Only Front's stepping: the Walls list and the record keep their
  order (Reform reads it).
- *A double-click opens on the view it came from* (decided with A3 and A4, done now): an entry
  opened by a double-click in Front, and every dialog opened on the way, opens on Front where it
  has it (wall entries now; doors, windows, beams and bands with A4). One opened from a list keeps
  its default.
- *The Walls list's hover on the mini-map*: a hovered Walls row lights its wall on the map, as a
  hovered target.
- *G1, our own grab hands*: lucide's `hand` and `hand-grab`, white with a dark outline and a white
  halo, 24 px at 1× and 2× (`image-set`), the browser's own as the fallback.

*Stepping order, core.* `front-view.js`: `around`, the outline rows clockwise on the plan
(reversed when the outline's area is negative), each once. `front-view-refs.js`: `rows` from the
list's first outline row around, then the free walls. Tests: `building-plan-front-view-rows.
test.js` (W3.2 dragged down: W8.1 stepped after W3, list indices 0 1 2 5 3 4; a room drawn
counter-clockwise steps left, top, right, bottom; failing before), the invariants (`around` holds
every outline row once). Core 844 of 844. The web steps through `view.rows` unchanged.

*Opening on Front.* `plan-stage.jsx` (`openFromFront`: the canvas marks `openingFrom` while
Front's double-click runs), `canvas-host-mount.js` (`focusRow` passes `{ view }`),
`form-renderer.jsx` (wiring: the entry's `focusRow` takes `view` and gives the dialog
`buildingPlanView`; the chained call passes it on; the host's `initialView`), `canvas-host.jsx`
(`initialView`), `use-front-view.js` (on Front at once where available). Test:
`building-plan-front-room.test.jsx` (a double-click on W4 in the room's Front opens W4's entry on
Front, "1 of 1"; failing with HEAD's `plan-stage.jsx`).

*Walls hover on the map.* `use-front-view.js` (`lit`, from the host's `highlight`, a hovered list
row's), `plan-stage.jsx`, `front-view.jsx`, `front-map-svg.jsx` (the lit row drawn as a hovered
target), `front-view.css.js` (`mapLit`). Test: the room test (W3's row hovered lights the map,
left it doesn't; failing with HEAD's `front-map-svg.jsx`).

*G1.* `cursor-images.js` (new: `cursorSvg`, `customCursor`, `cursorStyle`; the names
`hoverCursor` and `dragCursor` give are kept), the legacy canvas sets `cursorStyle(…)` (hover,
drag, pan), Front's pan too (`front-view.jsx`). Test: `building-plan-cursor-images.test.js` (new:
`image-set` at 1× and 2× with its hotspot and the browser's hand after it; the fallbacks; the
SVG; other cursors unchanged).

Web 520 of 526 (the 6 known worker failures). Headless on the test page
(`state-a2-structure.json`): the Floor entry's canvas over the Bedroom has our `image-set` cursor
(computed as set), its images loading at 24 and 48 px; Front's Shift-drag pan ours too; in the
Bedroom's entry with its Walls list and Front, W3's row hovered lights W3 on the map, off when
left; a double-click on W1's face in Front opens W1's entry on Front; one on its window opens W1's
entry (on the way) on Front and the window's on Plan (no Front for windows until A4). No page
errors.

Hand-tested (2026-11-26, "everything works"): committed core `a46f961` (stepping order), web
`5a51299` (opening on Front and the Walls hover). G1 "way better" but its outline too heavy
beside the arrow and the pointing hand: thinned, below, not committed yet. Raised: a free wall
meeting a room wall isn't in that wall's Front.

### G1 thinner; free walls in Front (2026-11-26, hand-tested, committed)

*G1 thinner.* `cursor-images.js`: no white halo; the palm and fingers filled white from inside
(the palm's shape and a 4-wide line down each finger), the outline 1.1 of the icon's 26 units
(about 1 px at 24 px), as the system's arrow and pointing hand. Checked rendered beside a
system-style arrow on white, a wall's grey and the dark ground. Test:
`building-plan-cursor-images.test.js` (the fill, the 1.1 outline, no halo).

*Free walls in Front*, as columns (taken as the default, to confirm in the hand test): a free wall
of the room whose body touches the shown side's face (meeting it, set into it) is drawn floor to
its height (unknown: its wall's drawn height, the top dashed), in the walls' own tone, named at its
top when it fits, its edges in the bottom chain, no heights added; faded against the side's other
row; a click selects it, a double-click opens its entry (on Front, from a room's Front) or says
where it opens (from a wall's entry: "W9 belongs to Bedroom: open it from Bedroom's entry").

Core: `front-view-structure.js` `frontViewFreeWalls` (the room's free walls' bodies,
`freeWallSegmentBodies`, against the strip; `rowId` the free wall's row, `faceId` the row it
stands against, `endOn`), `front-view.js` (`freeWalls`), `front-view-refs.js` (their canvas
elements, `walls`). Tests: `building-plan-front-view-free-walls.test.js` (new, 2: W9 meeting W1,
0.9..1.1 end on, in W1's Front, not W3's, a free wall standing free in none; unknown height to the
drawn height, its ref through the controller; failing before), the invariants (a new plan, "a free
wall meeting W1"; free walls inside their row, within the fit, from the floor), the controller test
(refs dropped). Core 846 of 846. The invariants file is at 300 lines.

Web: `front-shapes.js` (columns' and free walls' boxes from one `upright` maker), `front-svg.jsx`
(`freeWall`), `front-chains.js` (their edges in the bottom chain), `front-view.jsx` (openable),
`use-front-view.js` (an issue on one stays in Front), `front-view.css.js` (`freeWall`: the walls'
face colour). Test: `building-plan-front-free-walls.test.js` (new, 2: to scale, selected, named
when it fits; faded against the other row, its edges in the bottom chain; failing with HEAD's
`front-shapes.js` and `front-chains.js`). Web 522 of 528 (the 6 known worker failures).

Headless on the test page (`state-a3-free-wall.json`, new: the bands, W#1 on W1, W9 meeting W1 at
x 3.5): the Bedroom's Front on W1 shows W9, the bottom chain 1.90 / 1.00 / 0.50 / 0.20 / 1.40; a
double-click on it opens W9's entry on Front; W1's entry shows it, a double-click says where it
opens. No page errors.

Hand-tested and committed (2026-11-26): core `68e4aad` and web `e9cab2b` (free walls), web
`d142a67` (G1). Raised in the hand test, to align on: "+ Add" in a plan list opens the new row's
entry, while the toolbar's add (a column, a wall) leaves it on the canvas, selected, to move and
open later. Asked: the same in a room's entry (whose canvas moves elements), Front switching to
Plan; entering directly where the canvas can't move the element (a wall's entry: its openings,
beams and bands). Found: the two take different paths ("+ Add": core's `editor.createOperation`,
then the RepeatableSection's Add opening the row; the toolbar: the canvas controller's element
create, its values worked out there), so one path would give the same element either way. It
changes how Add behaves for these lists (decided 2026-11-22: plan RepeatableSections behave as any
other unless agreed), so it is the user's call; proposed in the chat, before A4.

### "+ Add" parked (2026-11-26)

Discussed before A4 (2026-11-26): "+ Add" like the toolbar (adding on the canvas where the entry's
canvas places and moves the kind) is parked; "+ Add" keeps opening the new row's entry, as every
RepeatableSection's Add (decided 2026-11-22). Disabling "+ Add" in plan lists, the alternative
asked about, was set aside: wall beams have no tool (WB10; the toolbar creates none), nor do
floors and objects; a wall's entry is view-only, so its doors and windows are added from its
lists; it could only go in some lists (a room's columns, beams and free walls), a third behaviour;
and lists are the path for mobile and the keyboard. The friction stays real (a column made with
"+ Add" opens an entry whose canvas can't move it): an open question for step 5, which has to
decide how adding works on mobile without a toolbar. See "Open questions".

### A4: Front in element entries (2026-11-26, hand-tested, committed)

Decided (2026-11-26, the proposal as it stood):

1. Door, window, wall beam and band entries get Front; column and room beam entries keep the
   switch disabled (a free-standing one has no wall to show).
2. The element in the accent colour (the selection's style, its name in the accent); the shown
   row's other elements (openings, beams, bands, columns, room beams, free walls) at half
   strength, the wall itself in full (as round 3's W#1), the side's other row at its 0.32; a clash
   area the element is in at full strength, the others at half; the "!" markers unchanged.
3. Its own lengths: up the side the floor, its bottom and top and the wall's top (a window 0.90 /
   2.10 / 3.00, a door its head and the top, a beam or band its underside, its top and the
   wall's top), the whole height outside as before; along the bottom the row's ends and its own
   (W#1: 1.90 / 1.20 / 1.90), the side under them by the usual rule (a band along the whole row:
   the row's length only).
4. Wall beams and bands open on Front, doors and windows on Plan, one opened by a double-click
   in Front on Front (wired since the A3 follow-up); per dialog.
5. An element Front can't draw (a wall beam added on a wall of unknown height has no underside):
   Front stays, the rest at half strength, the wall's own lengths, and a note: "B#9 isn't drawn
   until its height is known". Clearing a door's or window's height in its entry doesn't do it:
   the field shows empty but the plan keeps its last height (checked on the page).
6. The switch's tooltip where Front isn't there: "Front: open a room's or a wall's entry, or one
   of its doors, windows or beams".
7. Clicks as on the plan: the element is the entry's own (no pointing hand); a double-click on
   another says where it opens; with the click option on, a pick is outlined, the element keeps
   its accent. The mini-map as in a wall's entry.

Found on the page and changed: in W3's band entry B#1 (a room beam, drawn after bands) covered
the band in the accent; the element is now drawn last, under the clash areas only. The note, first
inside the wall's top corner, sat on the ring beam: now just above the wall.

Web only (core unchanged): `use-front-view.js` (element entries: the row from the canvas
snapshot's entry, `wallId`, and its name, `displayLabel`, read in the controller's subscription;
`subject`; wall beams and bands open on Front), `front-shapes.js` (`subjectPart`; each part's
`subject` and `dimmed`, the problems' `dimmed`, `missing`), `front-chains.js` (the element's
levels and bottom stops), `front-svg.jsx` (the parts in one draw order, the element last;
`data-subject`; half strength; the note), `front-view.css.js` (`dimmed` 0.5, `subjectName`),
`front-view.jsx` and `plan-stage.jsx` (`subject` passed on), `plan-text.js`
(`plan.front.notDrawn`, the tooltip). `canvas-host.jsx` (299) and `form-renderer.jsx` untouched.

Tests: `building-plan-front-element.test.js` (new, 5: the window in the accent, the rest at half
strength, the other row faded, clash strengths; nothing dimmed outside an element entry; the
window's lengths; a band's and a door's; the note above the wall, also on a wall of unknown
height; failing with HEAD's `front-shapes.js` and `front-chains.js`),
`building-plan-front-element.test.jsx` (new, 3: Window A's entry on Plan, its Front with the
window in the accent and its own lengths, not the band's 1.90; the lintel band's entry on Front,
drawn last; a double-click on the window in W1's Front opening its entry on Front; failing with
HEAD's `use-front-view.js`), `building-plan-front-view.test.jsx` (the tooltip). Web 530 of 536
(the 6 known worker failures; "keeps numeric setters numeric" flaked in an earlier run, passing
alone).

Headless on the test page (no page errors): `state-a2-structure.json`, W1's W#1 entry opens on
Plan, Front enabled; Front: W#1 in the accent (light and dark), the bands, C#1, C#2 and B#1 at 0.5,
the chains 0.90 / 2.10 / 3.00 and 1.90 / 1.00 / 2.10 (W#1 at 1.90, 1.00 wide in that capture), the
side 5.00; the lintel band's entry opens on Front, 2.10 / 2.25 / 3.00, the row's 5.00.
`state-d1c-problem.json`: W3's lintel band entry, the band over B#1, the clash with the Shared door
in full, W3.2's bands at 0.32, W3's others and the door at 0.5. `state-a4-no-height.json` (new,
built in node: the example's bands and B#9 on W1 with no underside): B#9's entry opens on Front
with the note above the wall, the chains 3.00 and 5.00.

Hand-tested (2026-11-26, "everything works very well") and committed: web `dbf2cdd`. A closes
with it (A1 to A4), and with A the wall beams and bands round.

### The header path ends where the dialog is (2026-11-26, hand-tested, committed)

Raised by the user after A4 (2026-11-26): the header path felt lost. Checked on the page: a row's
page and its parent's list of the same kind read the same ("Floors › Ground floor › Rooms ›
Bedroom › Walls" on the Bedroom's Walls list and on W1's page; "… › W1 › Windows" on W1's Windows
list and on W#1's page), told apart only by the buttons (Back and Add or Cancel and Save) and the
row's title under the header; the EDITING badge followed the list.

Decided (2026-11-26), for every RepeatableSection dialog (the user's call: general behaviour):

1. The path ends where the dialog is: on a row's page its list then "this entry" ("… › Walls ›
   this entry"; the user chose "this entry" over the row's name, which the title under the header
   already shows, and asked for it set apart: italic); on one of its lists, its row and that list
   as before. The list's part steps up as the other parts do (to the list, as Cancel would).
2. First-level dialogs too: "Floors › this entry" (was "Floors").
3. Narrow: the middle collapses as before ("Floors › … › Windows › this entry"), then to the last
   two ("… › Windows › this entry"; was the last only).
4. The title under the header stays.
5. Rows in the title's colour, lists muted, so the path reads as list and row pairs.
6. The "…" opens a menu of the parts it hides (asked by the user; it was inert text): in order,
   lists and rows as in the path; picking one steps up to it as pressing that part does; the first
   item focused, arrows, Home and End round; Esc closes it and goes no further (the dialog stays
   open), as a press elsewhere, Tab or a resize does; marked as an open dropdown while open.

Found on the page and fixed: a window narrowed while the whole path fitted didn't collapse it (the
resize set the level to 0, which it already was, so React skipped the render and nothing measured
until something else drew the dialog); the resize now measures again.

Web (general form, not plan code): `dialog-path-parts.js` (`THIS_ENTRY`, each part's `kind`, the
entry's `name`, `pathTitle`, the second collapse), `dialog-path.jsx` (kinds, "this entry" styled,
the tooltip from `pathTitle` with the row's name, the "…" menu, the re-measure), `dialog-path-
menu.jsx` (new), `dialog-path.css.js` (`root`, `row`, `entry`, `more`, `menu`, `menuItem`).
`form-renderer.jsx` untouched. Mobile has its own headers: with step 5.

Tests: `dialog-path.test.jsx` (the parts with "this entry" and kinds, the tooltip with the row's
name, the collapses; a first-level dialog "rows › this entry", a nested one "rows › rows 1 ›
children › this entry"; failing with HEAD's `dialog-path-parts.js`), `dialog-path-menu.test.jsx`
(new, 4, widths stubbed: the "…" menu's items, kinds, focus and keys, a pick stepping up; Esc going
no further, a press elsewhere; inert without steps up; a fitted path collapsing when its box
narrows; failing with HEAD's `dialog-path.jsx`, the last one also before the re-measure),
`building-plan-editor.test.jsx` (the wall's path). Web 534 of 540 (the 6 known worker failures).

Headless on the test page (`state-a2-structure.json`, no page errors): the Floor "Floors › this
entry"; the Bedroom "Floors › Ground floor › Rooms › this entry", its Walls list "… › Bedroom ›
Walls"; W1 "… › Walls › this entry", its Windows list "… › W1 › Windows"; W#1 "… › W1 › Windows ›
this entry" (italic 600), lists muted, rows dark, the tooltip ending "W#1"; narrowed to 760 px:
"Floors › … › Windows › this entry", the "…" menu Ground floor, Rooms, Bedroom, Walls, W1 over the
canvas; Esc closes it (4 dialogs stay); Bedroom lands on the Bedroom's page.

Hand-tested (2026-11-26, "it works well") and committed: web `512db4d`.

### Step 4: decisions (2026-11-30)

Decided with a second mockups page, made after steps 2 and 3
(https://claude.ai/artifact/X9A87vQC1bHMq9Pnw5u79U, "Typed Lengths": the Bedroom's lengths typed
live, what each length does, contents, Split, units, phones). Round 1's page is superseded for
step 4. All the page's recommendations were taken:

| # | Decision |
|---|---|
| T1 | A length is typed **in its pill**: the pill becomes the field; which end stays is marked on the plan (the kept end a dot, a square when it can't move; the moving end a ring with an arrow, clicked to keep it instead); messages in the status line. Web and phone alike (on a phone a bar over the keyboard holds Keep, the preview line and Done). Settles D9. |
| T2 | Typeable: every length of the room in scope and of the selected element, in room and element entries. Not on the plan page or a Floor canvas, not on view-only canvases, not a wall beam's or band's lengths (their fields, WB10), not in Front. A hover ring marks the ones you can type. |
| T3 | One end stays, the other moves what is there: a corner slides its other wall parallel; an opening's edge slides the opening; a width's edge grows it. The start (the "0" end) stays unless the far end can't move (a pinned wall can't). Settles D10. |
| T4 | A row's own stretch (from a split point) is **read-only** in step 4. Sliding split points is a core design round after step 4 (it would also let a split be corrected after it is made). |
| T5 | A side whose moving wall is split into rows moves **whole, every row in line**, one undo step. Checked 2026-11-30: `resize_face` moves one row's edge, so a jog; the whole side needs a new core operation (4b). |
| T6 | A selected column, free wall or room beam shows at rest the lengths its drag shows (a column its size too), so they can be typed. Changes 2c's "a selected free wall or column adds nothing" for the selected element only. |
| T7 | Column size: typed on its size lengths (the side towards the shown clearance stays); corner handles to resize (3-H4, the opposite corner kept, whole centimetres, shown from 40 px on screen) as their own unit. |
| T8 | Split at a distance: **place, then type** (a click places the mark with the distance from the 0 end ready to type; Tab measures from the other end; Enter splits); a double-click splits at once. The top-left "Split distance" box goes. |
| T9 | Every keystroke previews through core, as a drag. A refused value: the field red, core's message in the status line, what is in the way outlined; Enter does nothing. Not a length: the field red with an example. No hints of our own ("at most …"). |
| T10 | Typed values round to the centimetre (metres) or the ⅛ inch (imperial). A typed edge within half a millimetre of what it meets lands on it ("Typed values and rounding"). |
| T11 | Feet and inches on the canvas: pills show 12' 6½" to the ⅛ inch; a field takes 12' 6", 12'-6", 12 6, 12' 6 1/2", 150", 12.5 (feet) and metres with "m". The form's length fields keep decimal feet (a separate question). |
| T12 | Enter applies, Esc cancels, Tab applies and moves to the next length in the chain (Shift+Tab back); each applied value is one undo step; a click elsewhere on the canvas cancels. Changed after the 4a hand test: a press elsewhere applies (a refused value is dropped), Esc is the only cancel. |
| T13 | Mobile: the same rule and control (the field opens at the length, the plan scrolls it above the keyboard; touch areas 44 pt, the nearer pill wins), built with step 5. |
| T14 | Drawing by typing (a room's width, then depth; a free wall's or beam's length after its first end): a unit after the typed edits. |

Not in step 4: run and rise on a diagonal (step 6, D11), locks on typed lengths (D12, later),
typing in Front, a wall beam's or band's lengths on the plan, angles, moving split points (T4).

**How it is built** (agreed 2026-11-30):

- **Core owns what a typed length does.** A typed length is a named command, `set_length`, by ids:
  the room, its two ends (a corner, an opening's edge, a split point) and which end stays, the
  value in metres. Core finds the side both ends lie on, works out what moves and translates the
  command to its existing operations (an opening's `update_opening` in 4a); the session previews
  and applies it as any other operation, so it is one undo step and refusals are core's. Hosts
  read each side's stations (where the chain breaks, with what is there and whether it can move)
  from the canvas snapshot and build the command; they compute no geometry. Mobile then gets the
  same rules in step 5.
- **Commands an AI can run.** Each kind of geometry edit should be a specific command an AI can
  run on the plan without a canvas (raised 2026-11-30, a reminder for the coming units).
- **A laser meter later.** Bluetooth laser meters may feed lengths later. In keyboard mode a meter
  types into the open pill (Enter or Tab ends it), so the field's parser accepts what a meter
  types; through a meter's own protocol the app gets a number, so the field only calls an edit
  API that a meter can call too; on a phone the field must be able to open without the keyboard.
  A meter measures to the millimetre while typed values round to the centimetre: to revisit then.
- **Typed text** is parsed in core (beside the presentation's units), shared with mobile.

**Units** (each aligned, one commit each; several may be hand-tested together):

1. **4a, the pill field, openings first** (core and web): stations on each side; `set_length` for
   an opening's edges (its width, the gaps on either side); the typed text parsed in core
   (metres, and feet and inches); the half-millimetre landing (T10); the field over the pill, the
   end marks, keys, a preview per keystroke, refusals, undo. A split point's stretch read-only
   (T4); a corner can't move yet, so a gap whose far end is a corner keeps the corner and moves
   the opening (4b makes corners move).
2. **4b, side lengths** (core and web): a whole side moved in line (T5), a corner's other wall
   sliding; pinned walls keep their end.
3. **4c, feet and inches** (T11): pills in feet and inches to the ⅛ inch; imperial grid, snap and
   nudge steps (1 ft or 1 in by zoom, nudges 1 in), so drags and typed values agree.
4. **4d, contents** (T6, T7 typed): a selected column's, free wall's and room beam's lengths at
   rest, typed (clearances, a column's size).
5. **4e, Split, place then type** (T8).
6. **4f, column corner handles** (T7).
7. **4g, drawing by typing** (T14).

### 4a: the pill field, openings first (2026-11-30, hand-tested, committed)

A length one of whose ends can move is typed in its pill: in 4a an opening's width and the gaps
beside it, on the chain the selected wall row, door or window shows. Built as decided in "Step 4:
decisions".

**Core** (form0-core):

- `length-text.js`: `parseBuildingPlanLength(text, { measurementSystem, locale })` and
  `roundBuildingPlanLength` (T10, T11). Metres with a point or a comma, m, cm or mm; feet and
  inches as `12' 6"`, `12'-6"`, `12' 6`, `12 6`, `12' 6 1/2"`, `150"`, `6 1/2"`, `1/2"`, `12.5`
  (feet), typographic quotes, metres with a unit. Rounded to the centimetre or the eighth of an
  inch; otherwise `{ error: 'not_a_length', example }` (4.20, 4,20 or 12' 6"). The presentation
  has `parseLength(text)` in the form's units and locale.
- `side-stations.js`: each room side in the canvas snapshot lists its `stations`, in order: its
  corners (`{ kind: 'corner', vertexId }`), its rows' split points (`{ kind: 'split', vertexId }`)
  and its openings' edges (`{ kind: 'opening', openingId, edge: 'start' | 'end' }`, the start
  nearer the side's start). Things at one point share a station.
- `length-commands.js`: `buildingPlanLengthEnds(a, b)` gives a length's ends between two
  stations and the one that stays (the start, unless the far end can't move; an opening's two
  edges are its width; a gap's end at a split point is the split point's, the opening there
  being another row's), or null when neither moves. The `set_length` command
  (`{ type: 'set_length', floorId, roomId, from, to, keep, length }`) is translated by the
  session (one line in `session.js`) into `update_opening`: the opening slides, or its width
  changes. An opening named without its edge means the edge nearer the other end, for commands
  written by hand or by an AI. A moved edge within half a millimetre of the segment's ends, a
  row's ends or another opening's edges lands on it (T10); values are kept to the micron (an
  eighth of an inch is 3.175 mm). Refusals: `invalid_length`, `length_ends_apart`,
  `length_end_fixed` (a split point, T4; a corner until 4b); everything else is core's own
  (a door past its row: "… does not fit").
- The canvas controller has `previewLength(command)` and `applyLength(command)` (wiring); the
  browser entry exports the helpers for mobile.

**Web** (form0-react):

- `room-lengths.js` reads the chain from core's stations; each length carries its `ends` and a
  `key` from them, when one of its ends can move. A wall beam's chain stays read-only (WB10).
- `length-pills.js` (which canvases take typing, T2: an entry's canvas that edits, the Select tool;
  the typeable pill under the pointer; the next one for Tab), `length-edit.js` (one edit: what is
  typed, which end stays, each keystroke previewed through `previewLength`, applied as one undo
  step; nothing of the DOM, so a laser meter could call it), `length-typing.js` (the canvas side:
  hover, press, Tab, the status hint, the end marks), `length-field.jsx` and its `.css.js` (the
  input over the pill, in `plan-stage.jsx`), `draw/length-ends.js` (the kept end a dot, or a
  square when it can't move; the moving end a ring with an arrow).
- The legacy canvas gets wiring only: a press on a pill, its hover (a ring, the text cursor), the
  pills it drew, its Esc left to the field, an edit ended on a tool change or when the canvas
  goes.
- The field takes Enter, Esc and Tab on `window`'s capture phase, before the dialog's own Esc
  (a document listener) and its focus trap. It takes the focus back after the canvas press that
  opened it (a canvas can't hold focus). A press outside the plan cancels.
- New texts in `plan-text.js`: the typing hints (with and without the ring) and "Not a length:
  type it like {example}".

Tests: core 868 of 868 (22 new: `building-plan-length-text`, `-side-stations`, `-set-length`;
the set_length ones failing on HEAD with "Unsupported building-plan operation: set_length").
Web 552 of 558 (the 6 known worker failures; 18 new: room lengths' ends, failing with HEAD's
`room-lengths.js`; `building-plan-length-pills`, `-length-typing` (the real controller),
`-length-field`).

Headless on the test page (the Bedroom's entry, D#1 selected; no page errors): the text cursor
on 0.50; the field opens focused with "0.50" selected; 0.8 previews (the gap to the split point
reads 0.30) and Enter applies; 1.5 is refused ("Shared door does not fit. Move it or reduce its
width.", the field red, Enter keeps it open), Esc closes it and not the dialog; "abc": "Not a
length: type it like 4.20"; the width (either end can move) shows the ring hint, 1 then Tab
opens the next length (0.20); a click elsewhere cancels; Alt+Shift+Z undoes one value at a time;
the dark theme reads.

Found: element entries' canvases (a wall row's, a door's) are view-only (decided with A), so
their lengths can't be typed; T2 said "in room and element entries". Settled 2026-11-30: they stay
view-only; lengths are typed on the room entry's canvas (a door's entry has its width and
distance fields). Not done in 4a: a refused typed value shows no red ghost (a drag's comes from
its gesture; core refuses before there is a geometry); the lengths a typed value changes aren't
highlighted yet.

Hand test (2026-11-30, "works well"), changed after it:

- The ends stand out and no longer look like the plan's white handles: the kept end a 10 px
  filled square (whether or not it could move), the moving end a solid arrowhead pointing away
  from it, both outlined in the room's colour; the typed length's line 2 px. The arrow gets a
  pointer cursor and a halo when it can be clicked (the kept end could move); a press on the
  square changes nothing (it ended the edit before).
- The status line shows the keys as key caps, as its other hints do: "Enter applies · Tab next
  length · Esc cancels", with "· click the arrow to keep that end" when it can be clicked.
- Asked: does a door's width typed in its own entry keep its left edge? Yes: its distance is from
  the wall's start as that room sees it (its left end from inside, WB3), and the width grows from
  there, as on the canvas (the start stays, T3); from the other room of a shared wall it grows
  the other way, as that room's entry shows it.
- Only a length whose kept end could move has a clickable arrow (its hint says so): in 4a an
  opening's width; a gap at a corner from 4b; never one at a split point (T4).
- Decided and done: typing previews when it pauses (250 ms), so "0.85" typed at speed doesn't
  move the door to 0 and 0.8 on the way; Enter, Tab and a click don't wait; a trailing point or
  comma is the number before it ("0." is 0, in core's parser). A press elsewhere, on the canvas
  or outside the plan, applies what was typed, as the form's fields keep a value when left (T12
  changed); a value that is refused or isn't a length is dropped; a press on another length's
  pill applies, then opens that one. Esc is the only cancel.

Tests after the changes: core 868 of 868; web 553 of 561 (the 6 known worker failures, and the
two known flakes, "keeps numeric setters numeric" and the reset test, both passing alone); 21
new web tests. Headless again: the arrow's pointer cursor and swap, a press on the square keeping
the edit, a click elsewhere applying (0.40), a click on the width's pill applying 0.50 and opening
the width, "0" not previewed at 100 ms and previewed after the pause, "0." not red, Undo one value
at a time; no page errors.

Committed: core `d2417a1`, web `3225ab4`.

### 4b: side lengths, a corner moving its wall (2026-11-30, hand-tested, committed)

A length one of whose ends is a corner can now be typed with the corner moving: every side's
length (corner to corner, nothing selected too), the whole side under a chain, and the gaps
between a corner and an opening. The corner moves the side beyond it, parallel, the whole side
with every row in line (T5), as one undo step; the start stays by default (T3), so a side's
length moves the side at its end. A gap from a corner keeps the corner by default; its arrow
keeps the opening instead and moves the wall.

**Core** (form0-core):

- `resize_face` takes `wholeLine: true` on the derived engine: the dragged stretch is the whole
  room line, every row in line with the row named (`derive/face-plans.js`, `locateFace`; the
  line's edges keep their ids, `face-commands.js`). Rooms sharing any part of it follow as in a
  drag (a shared wall moved towards its neighbour moves it; away from it, the drag's
  `sharedWallDrag` policy); its ends slide at the corners. An AI can run it directly. Today's
  engine ignores it (a jog), as it isn't the engine that stays.
- `set_length` with a corner as the moving end becomes that `resize_face` of the side beyond the
  corner (the previous side at a side's start, the next at its end), by the distance that brings
  the corner to the typed length: the length's change times the cosine between the side and the
  outward normal of the side beyond, so a corner that isn't square works too (refused below about
  3°). Refusals: a split point never moves; a row's own length (split point to corner) can't be
  typed (T4); a corner whose side beyond has no row; a pinned wall is core's own
  ("This edit would move a pinned wall…").
- A corner's station lists `moves`: the rows of the side beyond it. `buildingPlanLengthEnds(a, b,
  { pinnedFaceIds })`: a corner can move when the side beyond has rows, none pinned, and the
  length's other end isn't a split point.

**Web** (form0-react): `room-lengths.js` keeps a corner's `moves` through merged
stations and passes the pinned rows; the legacy canvas gives it the pinned walls (wiring). Every
side's pill is now typeable; a row's own stretch stays read-only.

Example: the Bedroom's right side typed 3.5 m moves its whole bottom side down 0.5 m, W3 and
W3.2 in line (a drag of W3.2 alone leaves W3 behind, a jog). Room 2 shares W3: its top follows
for x 3..5 (a notch), and the right wall grows past Room 2's wall with a new row there (W2.1,
beside the notch), as a drag of W3 does today.

Tests: core 874 of 874 (6 new: `building-plan-set-length-sides`; the stations test and two 4a
cases changed for movable corners; all failing on HEAD's code). Web 557 of 563 (the 6 known
worker failures); the room lengths' cases failing with HEAD's `room-lengths.js`; 2 new typing
cases (a whole side, a corner gap with the door kept).

Headless on the test page (the Bedroom's entry, D#1 selected; no page errors): the bottom side's
5.00 typed 5.5 moves the left wall out (top and bottom 5.50, W3.2's stretch 3.50); the left
side's 3.00 typed 3.5 moves the top up (both sides 3.50); the gap 0.50 from the right corner,
its arrow clicked (a pointer), 0.8 moves the right wall out 0.3 m (5.80); three undos bring the
plan back.

Hand-tested 2026-11-30 ("everything passes"). Asked: is Room 2's notch right? Kept: it is what a
drag of W3 does (a typed length is a precise drag); rooms can't overlap, so the Bedroom's gain is
the strip of Room 2 behind the stretch they share, the least change; moving Room 2's whole top
instead would move W3.1, an exterior wall unrelated to the Bedroom; W2.1 faces the outside and
the notch, so its answers differ from W2's. Weak point, queued: in a room's entry, another room a
typed value changes is easy to miss (faded, off to the side); the status line could name it.

Committed: core `9aeb0b3`, web `51e2a33`.

### 4c: feet and inches (2026-11-30, hand-tested, committed)

Aligned 2026-11-30. Found while aligning: the queue's "imperial grid, snap and nudge steps (1 ft or
1 in by zoom, nudges 1 in)" came from the 1e plan and described today's engine
(`getEffectiveSnapSize`: 5 m, 1 m or 10 cm by zoom; 10 cm nudges). The derived engine has no zoom
step and no nudges (no arrow keys move geometry anywhere): what nothing pulls lands on a 1 cm step
at every zoom (free walls, bends, beams, columns, placement in core; openings, Split's mark and a
drawn room's corners in web), and a room's wall drag, corner drag and room move take no step at
all (pulls only, kept to 0.01 mm: a dragged side can be 3.4683 m, shown 3.47).

| # | Decision |
|---|---|
| C1 | Pills in imperial: `12' 6½"` to the ⅛ inch, the fraction as one glyph (⅛ ¼ ⅜ ½ ⅝ ¾ ⅞); whole feet `12' 0"`; with feet the inches always written (`12' 0½"`); under a foot `6½"`; `0"`; carried (11 15/16" is `1' 0"`). |
| C2 | Formatting in core (`formatBuildingPlanLength`, metric too, as before); the presentation's `formatLength`; web's `formatLength` calls it. The parser takes the glyphs, so a pill opens in its field and parses as it reads. |
| C3 | "lengths in feet and inches" in the status line; a beam's height without "ft" in imperial (the marks carry the unit), "2.70 m" kept. |
| C4 | One step per system from core: 1 cm, or **1 inch**, at every zoom, wherever the 1 cm step was. The controller takes `measurementSystem` (`setMeasurementSystem`), the snapshot carries `lengthStep`. |
| C5 | Room walls, corners and room moves on the step (the distance moved, when nothing pulls; Alt keeps the step): a separate unit **4c-2** (core). Agreed after the hand test, with a question: typed values to the millimetre (see the hand test below). |
| C6 | Imperial grid: crosses every foot, dots every 6" or 1" when far enough apart. Added while building: crosses every 5 ft when a foot is under 18 px (below 60%; without it the crosses faded out at 25%, where metric's are full), and dots on the feet between them. |
| C7 | No nudges in 4c (none exist; arrow-key nudges would be a new feature, core commands like the other edits). After the hand test: a nice-to-have, queued. |

**Core** (form0-core):

- `length-text.js`: `formatBuildingPlanLength(metres, { measurementSystem, locale, unit })`
  (metric rounded as a typed value is first, so 1.855 shows 1.86 both ways),
  `buildingPlanLengthStep(measurementSystem)` (0.01 or 0.0254 m), the parser taking the fraction
  glyphs and the fraction slash. Exported from the index and the browser entry.
- The presentation has `formatLength(metres, options)` and `lengthStep`.
- The canvas controller takes `measurementSystem` (constructor, `setMeasurementSystem`); its
  snapshot carries `lengthStep` (wiring). The interaction passes it to the free wall, beam and
  column snapping (`stepM`, default the 1 cm); `placeBuildingPlanOpening` and
  `placeBuildingPlanColumn` read the snapshot's.

**Web** (form0-react):

- `draw/dimensions.js`: `formatLength(metres, presentation, { unit })` calls core's.
- `draw/grid.js`: `gridLevels(pxPerMetre, measurementSystem)` gives the cross step too; positions
  by index, so they don't drift.
- The step from the snapshot (`lengthStep`, kept by the legacy canvas): a moved, resized or placed
  opening (`opening-snap.js`), the clear-space step back (`opening-clear.js`), the insertion mark,
  a drawn room's corners.
- Found headless and fixed: a moved opening's width was rounded to the step, so in imperial a 0.9 m
  door (35⅜") became 35" just by moving it, and a typed 2' 11⅜" would too. A move now keeps the
  width as it is (to the micron); only the start goes on the step. Metric unchanged for whole
  centimetres (a width typed as 0.905 m in the form is no longer changed by a move).
- Legacy canvas wiring: the controller told the units (constructor, `setPresentation`), the
  snapshot's step kept, the grid's system, the beam height's unit.
- `plan-text.js`: "lengths in feet and inches" (both status texts).
- The test page has a "Units" switch (`&units=imperial`, a copy of the form's schema).

Not changed: the form's length fields keep decimal feet (T11); the "Split distance" box keeps
decimal feet until 4e replaces it; the controller still keeps a dragged opening's stored values to
the millimetre (an inch step stored within 0.5 mm, less than a sixteenth: the pills are right);
mobile catches up in step 5.

Tests: core 886 of 886 (12 new: `building-plan-length-format`, `-length-step`; all failing with
HEAD's code). Web 563 of 569 (the 6 known worker failures); 6 new, and the opening snap's and
grid's cases changed, all failing with HEAD's code.

Headless (test page, `?form=plan&units=imperial`, the Bedroom's entry; no page errors): pills
`16' 4⅞"` and `9' 10⅛"`; the status line "lengths in feet and inches"; the width's field opens
with `16' 4⅞"`, `16' 6"` and Enter applies it; at 97% a cross every foot and 6" dots, the ⅛ glyph
legible in the pill; D#1 dragged: its gap from the corner `2' 11"` (whole inches), its width
`2' 11⅜"` kept; Front shows `9' 10⅛"` and `16' 4⅞"`. Metric (`?form=plan`): `5.00`, the field
`5.00`, 5.5 applied; D#1 dragged: 0.88, width 0.90.

Hand-tested 2026-11-30 ("everything else works very well"). Raised, to align: ⅛ and ⅞ are hard
to tell apart in the pills (the glyph's digits are tiny in the 11 px semi-bold face); and whether
typed values should go to the millimetre, with the same accuracy in inches, since today the canvas
can't give a millimetre (typed values round to the centimetre, drags land on it).

Committed: core `2cae8d3`, web `5b8a084`.

### 4c-2: room walls, corners and room moves on the step (2026-11-30, hand-tested, committed)

Agreed after 4c's hand test (C5). A room's wall drag, a corner drag and a room move put the
distance moved on the step when nothing pulls them (the centimetre, or the inch in imperial), so a
side that was a whole number stays one; a wall or corner already off the step keeps its offset.
Pulls win; Alt drops the pulls and keeps the step, as for free walls.

**Core** (form0-core): `drag-step.js` (`dragStep(view)` from the scene's `lengthStep` and
`gridSize`; `stepTranslation`: per axis, only the axes nothing pulled, or for a slanted wall moved
along its normal that distance along it; `stepCorner`). The interaction calls it where
`snapTranslation` ends without a pull (Alt and snapping off included) and where a corner's axis
caught nothing. Unchanged without the drag's start (the distance moved is unknown). No web change.

Tests: core 891 of 891 (5 new: `building-plan-drag-step`; 4 failing on HEAD's code, the fifth
checks a pull still wins). The existing interaction tests pass unchanged.

Headless (the Bedroom's entry): imperial, the top wall dragged up about 0.38 m moves 15" (both
sides `11' 1 1/8"`), the bottom-left corner dragged left about 0.24 m moves 9" (`17' 1 7/8"`);
with Alt the same; metric 3.38 and 5.24. Found on the way: the test page rebuilds only when
form0-react's source changes, so after a core-only change it must be restarted.

Hand-tested 2026-11-30 with 4c-3 ("everything works very well"). Committed: core `35ffc98`.

### 4c-3: plain fractions; typed values to the millimetre (2026-11-30, hand-tested, committed)

Aligned after 4c's hand test, with a comparison page on the test page (`/pills`, A to E for the
fractions, M1 and M2 for the millimetre):

- **Fractions in plain text** (D): `12' 6 7/8"`, full-size digits, exactly what is typed and what
  the field opens with. The glyphs (⅛, ⅞) were hard to tell apart: their digits are 4 to 5 px in
  the 11 px face. Sixteenths have no glyph anyway.
- **Typed values to the millimetre**, and to the sixteenth of an inch in imperial (the finest mark
  on a tape; 1/32" finer than people use). Drags stay on 1 cm or 1 inch (4c-2): a millimetre can't
  be aimed with a pointer (0.1 px at 100%, 2 px at 2000%). Settles 4a's laser meter note (a meter
  measures to the millimetre).
- **The extra digit only when there is one** (M1): `4.20`, `4.205`; `12' 6"`, `12' 6 5/16"`. The
  form's metric length fields show it too (they showed a typed 0.905 as 0.91). Not a per-form
  setting. The raised millimetre (`4.20⁵`, M2) not taken.

**Core** (form0-core): `length-text.js` rounds to the millimetre or the sixteenth
(`roundBuildingPlanLength`, the parser), writes metres with two decimals or three
(`maximumFractionDigits: 3`) and feet and inches with a plain, reduced fraction; the glyphs still
parse (typed or pasted). The presentation's metric length fields show three decimals at most
(`DECIMALS.m`); decimal feet unchanged (T11's separate question).

**Web** (form0-react): no code change; the pill and field tests follow core's text.

Visible on existing plans: a length that isn't whole centimetres now shows its millimetre (a beam
following a wall, an older free drag, a value typed in a field), where it was rounded.

Tests: core 891 of 891 (the length text, format and measures cases changed to the millimetre and
the sixteenth, 8 failing on HEAD's code). Web 563 of 570 (the 6 known worker failures and the
known flake "keeps numeric setters numeric", passing alone); 1 new.

Headless (no page errors): imperial pills `16' 4 7/8"`, `9' 10 1/8"`; the field opens with
`16' 4 7/8"`, `16' 6 5/16"` applied; D#1's chain `1' 7 11/16"`, `2' 11 7/16"`, `1' 11 5/8"`, its
width kept through a drag. Metric: 5.505 typed shows `5.505`, the others `3.00`; D#1's drag 0.88,
width 0.90.

Hand-tested 2026-11-30 ("everything works very well"); the `/pills` page stays on the test page.
Committed: core `aba7e4c`, web (tests) `171d233`.

### 4d: contents' lengths, decisions (2026-11-30)

Aligned 2026-11-30, all as recommended. Found while aligning: a content's lengths showed only
while it was dragged, from web's own geometry (`content-lengths.js`); at rest a selected column,
free wall or beam added nothing (2c). Core already had the edits (`update_element`, the record
working out a column's or beam's fractions of the room's box; `update_wall` for a free wall).

| # | Decision |
|---|---|
| E1 | At rest, the selected element's lengths are added to the room's sides (as a selected door adds its chain); the entry's own element shows them too. Typeable only where T2 allows (the room entry, Select, an editing canvas). |
| E2 | A column: its clearances, one per axis, the nearer side (as its drag), and its size: the width along the side away from the up-and-down clearance, the depth along the side away from the left-and-right one. |
| E3 | Typing a column's clearance moves the column on that axis (the face stays, no swap). Its size keeps the side towards the shown clearance (T7), or the side standing on a face; the arrow swaps when both sides could move. |
| E4 | A straight free wall: its length (an end on the outline or another free wall stays; both free, the start, the arrow swaps; both attached, read-only); across, the whole wall moves, attached ends sliding along their faces; along, the wall moves along, or its free end moves when one end is attached. A bent free wall's runs read-only (typing them moves bends: later). |
| E5 | A room beam as a free wall; an end on a face counts as attached (a beam from wall to wall: its length read-only, its clearance across moves it). |
| E6 | Core owns it: `set_length` takes content ends by id (`column`, `free_wall`, `beam`, `face`) and becomes `update_element` or `update_wall`; core gives each element's lengths with their ends (the face a clearance reaches, by id); the canvas draws them and builds the command. Web's drag clearances use the same core function. New core files (`length-commands.js` was at 243 lines). |
| E7 | The record's "wall it stands against" fields (`column_wall_segment_index`, `_ratio`, a beam's end ratios), written by the canvas, not read by core: a typed move leaves them, as core's attached-follow does today. Queued for the step 6 review of the plan's system fields; to be removed there (`building-plan-system-fields.md`, unit 3). |
| E8 | 4d-1 columns, then 4d-2 free walls and room beams; corner handles stay 4f. |

### 4d-1: a column's lengths, typed (2026-11-30, hand-tested, committed)

**Core** (form0-core):

- `column-lengths.js`: `buildingPlanColumnLengths(sides, { id, rect }, { minLength })`, pure, in
  the sides' units: the clearances (x, then y; a ray from the middle of each side to the room's
  sides' rows, the nearer kept, none when that side stands on a face, under `minLength`; the row
  reached by id) and the sizes (from the left or top side to the other, along the side away from
  the other axis' clearance), each with its ends (`{ kind: 'column', columnId, side }`,
  `{ kind: 'face', faceId }`), the one kept by default and which can move. Sides are named as
  drawn: left, right, top, bottom. `resolveColumnLength`: the `set_length` with a column's ends,
  matched against those lengths either way round, becomes an `update_element` (a clearance moves
  the column by the difference; a size puts the moving side at the length from the kept one).
  Refusals: `length_ends_apart` (no such length: another face, sides of two axes),
  `length_end_fixed` (the face kept the other way; a side on a face), `invalid_length` (no width),
  and core's own for where the column lands. A turned column has none.
- `length-commands.js` hands a column's ends to it (one line); the canvas snapshot carries each
  column's `lengths` in canvas units (wiring, the room's sides computed once); exported from the
  index and the browser entry.

**Web** (form0-react):

- `element-lengths.js` (new): `columnRestLengths` (core's lengths as dimensions: clearances along
  the gap, sizes 12 px off the side, `ends` and `key`) and `columnDragClearances` (a dragged
  column's clearances from core, from the room's sides). `room-lengths.js` exports `lengthKey`
  (refs keyed by column and side, and face, too).
- Legacy canvas wiring: `lengthsTarget` takes the selected column, else the entry's own; its
  lengths follow the room's; a column's drag uses core's clearances. Web's `columnClearances` and
  its three tests went; the cases moved to core.

Tests: core 898 of 898 (7 new: `building-plan-column-lengths`, failing on HEAD's code, which has
no column lengths). Web 566 of 572 (the 6 known worker failures); 5 new
(`building-plan-element-lengths`, `-column-typing`, failing without `element-lengths.js`); 3 moved
to core.

Headless (the Bedroom's entry, Add column at its centre, selected; no page errors): pills 2.35
(to the left wall), 1.35 (up), 0.30 and 0.30 (beside its bottom and right sides); the clearance's
field opens with 2.35, the square on the wall, the arrow on the column's side; 1 applied (1.00);
the depth's field opens with 0.30, its top kept (square), "click the arrow to keep that end";
0.5 applied, the shown clearance then the bottom's (1.15, now the nearer). Imperial: `11 13/16"`
opens, `1' 8"` applied.

Hand-tested 2026-11-30 ("everything works very well"). Raised, to discuss (not blocking): a column
against a wall is cluttered: the room's side length runs through it (both at the side's middle),
the clearance up runs beside that line, and its depth stands off the side on the wall, over the
wall. Committed: core `7341ef5`, web `c1dc1dc`.

### 4d-1b: a column against a wall, decluttered (2026-11-30, hand-tested, committed)

Agreed after the 4d-1 hand test (A and B of the options; C, a pill layout avoiding other pills
and the selected element, queued if clutter shows elsewhere):

- **A** (core, `column-lengths.js`): a size never stands off a side on a face when the other side
  is free: against the left wall, the depth stands off its right side.
- **B** (web, legacy canvas `planLengths`, wiring): **E1 changed**: a selected column (and in 4d-2
  a free wall or a room beam) shows only its own lengths; the room's come back when it isn't
  selected. A door's or window's chain still shows beside the room's sides (along a side, it
  doesn't collide).

Tests: core 898 of 898 (the against-a-wall case extended: its depth on the free side, a column on
the top wall its width below; failing on HEAD's code). Web 565 of 572 (the 6 known worker
failures, the known flake passing alone); the canvas case changed to "only its own", failing on
HEAD's code. Headless (imperial, the left wall selected, Add column flush against it): only the
column's lengths: `3' 3 5/16"` down to the bottom wall, its width above it, its depth beside its
right side. Hand-tested 2026-11-30 with 4d-2. Committed: core `bae5a09`, web `7ce1681`.

### 4d-2: a free wall's and a room beam's lengths, typed (2026-11-30, hand-tested, committed)

Built as decided (E4, E5, E6), with 4d-1b's rule (a selected one shows only its own lengths).

**Core** (form0-core):

- `linear-lengths.js`: `buildingPlanLinearLengths(sides, { kind, id, start, end, half },
  { minLength, lines, fixed })`, pure: a straight element with a width, by its centreline: its
  length (an end within `minLength` of a room's side or of `lines`, the other free walls' and
  beams' sides, stays; both: read-only; neither: the start by default, either can move) and its
  clearances across (from the middle of each side) and along (from each end), the nearer of
  each, none when it is on a face. Ends: `{ kind: 'free_wall', faceId, end | side }`,
  `{ kind: 'beam', beamId, end | side }`, the room's `{ kind: 'face', faceId }`; sides named as
  seen walking from the start. `buildingPlanRoomLinearLengths`: each free wall row's and beam's,
  for the snapshot; a free wall that bends, is split or is a return: its length only, read-only.
- `linear-length-commands.js`: `set_length` with their ends: a length from the kept end; a
  clearance moves it (across, an end resting on a line slides along that line; along with the
  other end resting on one, only the free end moves); a free wall becomes `update_wall` (its face
  from the new centreline, at its side distance), a beam `update_element` (its ends).
  Refusals as a column's, and a bent or split free wall's (`length_end_fixed`).
- `length-commands.js` hands their ends over (one line); the snapshot's free wall rows and beams
  carry `lengths` (wiring).

**Web** (form0-react):

- `element-lengths.js`: `linearRestLengths` (the length beside it, half its width and 12 px clear
  of its side, as its drag; clearances along the gap) and `linearDragClearances` (a moved free
  wall's or beam's clearances, from core). `room-lengths.js`'s keys take a beam's id and an end.
- Web's own clearance geometry (`clearances`, `freeWallClearances` in `content-lengths.js`) went,
  with its three tests (moved to core); the beam drag uses core's (`beam-placement.js`).
- Legacy canvas wiring: `lengthsTarget` takes a selected (or the entry's own) free wall and room
  beam; a free wall shows all its runs' lengths (it is selected whole, by its physical wall).

Tests: core 905 of 905 (7 new: `building-plan-linear-lengths`, failing on HEAD's code, which has
none). Web 566 of 573 (the 6 known worker failures, the known flake); 4 new
(`building-plan-element-lengths`, `-content-typing`, renamed from `-column-typing` with a beam
case), 3 moved to core; the beam drag test's room got its sides.

Headless (the Bedroom's entry, metric; no page errors): a free wall drawn at y 1.2 from x 1 to 3,
selected: only its lengths, 2.00 above it, 1.09 up to the top wall, 1.00 along to the left wall;
2.5 typed for its length (its end at x 1 kept), 0.8 for the clearance (it moves up). A room beam
drawn at y 2.2, selected: 2.98, 0.735 down, 1.00 along; 0.5 typed moves it down.

Hand-tested 2026-11-30 ("everything else works as intended"). Committed: core `b93580c`, web
`55ef80a`. Asked at the hand test: are a free wall's lengths broken at an opening on it? No.
Checked in node: a door can stand on a free wall (core applies `create_opening` there, the
snapshot carries it), but a room's sides skip free walls, so a selected door on a free wall shows
no chain, and a selected free wall's length doesn't break at its openings: neither can be typed.
Interior doors usually stand in partitions, so a unit is proposed, 4d-3 (to align at the start of
the next chat):

- F1: a straight free wall's chain along its centreline: its ends and its openings' edges, the
  gaps and widths, its whole length outermost (as a room side's); shown when the free wall is
  selected (with its clearances) and when an opening on it is (the chain).
- F2: typed as on a room side: an opening's gap or width slides it or changes its width (4a); a
  gap from the free wall's end keeps that end, its arrow moving the end instead when it can move
  (as 4b's corner gap); the whole length as 4d-2 (openings keep their place from the end that
  stays).
- F3: core gives a free wall's stations (its ends, its openings' edges) and turns `set_length`
  with `{ kind: 'opening', openingId, edge }` and `{ kind: 'free_wall', faceId, end }` on that
  chain into `update_opening` or 4d-2's edit; a bent or split free wall's chain read-only.
- To check then: what a door dragged along a free wall shows (the drag's chain is per room side).

### 4d-3: openings on free walls (2026-11-30, hand-tested, committed)

Aligned 2026-11-30, all as recommended (F1 to F7). Checked first, in node on the example: a door
on a free wall is stored by offset and width on the free wall's one segment, which starts where
its centreline starts (the chain's 0 end, as 4d-2's "start" and the door's distance field); 4d-2's
length typed from one end keeps the door where it is on the plan (its offset grows as the start
moves out), the whole wall moved along carries it; shortened past it, core asks
(`opening_cut_requires_confirmation`), which the field took for a refusal (F6, 4d-3b).

| # | Decision |
|---|---|
| F1 | A straight free wall's chain along its centreline: its ends and its openings' edges, the gaps and widths, its whole length outermost (as a room side's). Shown when the free wall is selected (with its clearances) and when a door or window on it is (beside the room's sides, as a side's chain). |
| F2 | Typed as on a room side, one rule (T3): the start stays unless the far end can't move. An opening's edge slides it, or changes its width when both ends are its own (`update_opening`); a free end moves along the wall (its openings keep their place); an end on a face or another free wall never moves. Corrected while building: the gap at the far end moves the free end by default (as a room side's last gap moves the corner), not "a gap keeps the wall's end". |
| F3 | Core gives the chain as ready lengths with their ends and a tier (`free-wall-chain.js`, as 4d-2's lengths), not stations; `set_length` with an opening on a free wall goes to it (one line in `length-commands.js`). 4a's opening edit moved to its own file (move only) for both chains. |
| F4 | A free wall's and a room beam's lengths stand on the side away from the nearer face across, so the clearance shown there runs alone (4d-2 had the length above, the clearance line through its pill). Added while building: the selected one's name stands past its lengths on that side (it collided with the chain); an end's drag keeps the side its length stood at rest. |
| F5 | A bent or split free wall's chain: each run's, read-only. |
| F6 | A typed value core would ask about (it cuts through an opening) isn't a refusal: the field isn't red, core's question is in the status line, Enter asks as after a drag. Its own unit, 4d-3b (every typed length). |
| F7 | A door or window dragged along a free wall shows the free wall's chain (from core, with the dragged one where it is drawn), the lengths it changes marked as on a side. Found reading the code: the drag's chain looked for a room side within 1 m of the door, so a door on a free wall showed nothing, or the chain of a room side close by. |

**Core** (form0-core):

- `free-wall-chain.js` (new): `buildingPlanFreeWallChain(element, { attached, fixed, normal,
  half })`, pure: the stations (the free wall's ends, its openings' edges projected on the
  centreline, the start edge nearer the free wall's start; things at one point share a station)
  and the lengths between them (tier 0), each with its ends (`{ kind: 'free_wall', faceId, end }`,
  `{ kind: 'opening', openingId, edge }`), the one kept by default and which can move; all
  read-only when `fixed`. `freeWallOpenings(floor, face)`: the doors and windows on a free wall's
  row (as the snapshot finds them, by its bindings). `onFreeWall(floor, room, ref)`.
- `linear-lengths.js`: an element may carry `openings`; a free wall with openings gives its chain,
  then its length (tier 1), then its clearances. F4: the lengths' normal points away from the
  nearer face across (with none, above or left as before). `roomLinearElements` gives a free
  wall's openings; the snapshot's lengths carry them in canvas units.
- `linear-length-commands.js`: ends matched either way round once (an opening named without its
  edge matches either: the chain gives the one nearer the other end); a chain's length: an
  opening's edge becomes `openingEdgeEdit` along the free wall, a free end the wall's new
  centreline (`update_wall`). Refusals as 4d-2's (an end on a face: `length_end_fixed`), and
  "An opening needs a width".
- `opening-edge-edit.js` (new, moved from `length-commands.js`, move only): `openingEdgeEdit`, the
  half-millimetre landing. `length-commands.js` 253 → 200 lines.

**Web** (form0-react):

- `element-lengths.js`: a free wall's whole length a step (30 px, `WHOLE_STEP`, now exported by
  `room-lengths.js`) further out than its chain; `freeWallChainLengths` (a door's free wall: the
  chain and the whole length, no clearances); `freeWallOpeningDragChain` (F7).
- `draw/selection-name.js`: `nameToward` (a name on a given side, the other when that one is
  outside the room).
- Legacy canvas wiring: `lengthsTarget` gives the selected opening's free wall; `planLengths`
  adds its chain to the room's sides, and gives a selected free wall's or beam's own lengths'
  reach and side for its name; the opening drag uses `freeWallOpeningDragChain` on a free wall;
  an end's drag keeps the rest side.

Tests: core 911 of 911 (6 new: `building-plan-free-wall-chain`, all failing on HEAD's code, which
has no chain). Web 576 of 582 (the 6 known worker failures); 6 new (`building-plan-free-wall-chain`,
5, failing without the new `element-lengths.js` functions; `building-plan-selection-name`, 1).

Headless (the Bedroom's entry, a free wall drawn at y 1.2 from x 1 to 3, a door added on it at x 2;
no page errors): the door selected: the room's 5.00 and 3.00, and the free wall's chain 0.54,
0.90, 0.56, the whole 2.00 below it; the 0.54 typed 0.3 slides the door (0.30, 0.90, 0.80); the
door dragged 0.3 m along: the chain follows (0.34 … 0.60); the free wall selected: its chain below
it, the 1.09 clearance up alone, 1.00 along, "W9 · plaster: none" past the chain. A beam at y 2.2:
its 2.98 above (nearer the bottom face), "B#1" past it. Imperial: `1' 9"` typed `1' 6"` applies;
the drag lands on whole inches.

To look at in the hand test: the room's name stays at the room's middle, so a free wall near it
runs its pills over the name (it did with the free wall's name in 4d-2); 4d-1b's option C (a pill
layout avoiding other labels) would cover it.

Hand-tested 2026-11-30 with 4d-3b ("Everything works very well"). Raised: a length that can't be
typed looks like one that can (only the hover tells); a small icon, or a disabled look, so it
doesn't invite a click. Proposed with the `/pills` page's "Read-only lengths" (R1 to R4), to
align. Committed: core `d5ec222`, web `cc67491`.

### 4d-3b: a typed value core would ask about (2026-11-30, hand-tested, committed)

F6. `length-edit.js`: a preview whose only issue is `opening_cut_requires_confirmation` makes the
edit `asks`, not `refused`; Enter or Tab applies through the controller, which asks as after a
drag (the web's `confirm`, "Keep this position and remove the opening(s)?"); declined, the field
stays open with the value. A press elsewhere drops it, as a refused one (a question popping up
from a click elsewhere would surprise). `length-field.jsx`: not red while it asks.

Tests: web 3 new (`building-plan-length-asks`, 2 failing on HEAD's code; the third, any other
conflict still refused, passes on both) and a case in `building-plan-length-field` (failing on
HEAD's code). Headless (the free wall above, its door at 0.54): its 2.00 typed 0.5: the field not
red, core's question in the status line; Enter asks; declined, the field keeps 0.5; Enter again,
accepted: the door goes, the free wall is 0.50.

Hand-tested 2026-11-30 with 4d-3. Committed: web `ebc7d76`.

### 4d-4, 4e-0 and 4e: read-only lengths, what a typed value changes, Split (2026-11-30, committed 2026-12-01)

Aligned 2026-11-30 after the 4d-3 hand test: the read-only look R4 (from the `/pills` page's
"Read-only lengths", R1 to R4), then 4e-0, then 4e as proposed (SP1 to SP7); of 4a's two leftovers
a refused value's red ghost is dropped (core refuses before any geometry exists; the red field,
core's message and the outline of what is in the way say it) and the lengths a typed value changes
are marked (4e-0).

**4d-4, read-only lengths without a pill (R4)** (web): on a canvas where lengths can be typed (an
entry's canvas that edits, whatever the tool, so the look doesn't change with the tool), a length
that can't be typed is drawn without its pill: its value in the muted colour, in a gap of its line
(`draw/dimensions.js`, `readOnly`). Elsewhere (the plan page, a Floor canvas, view-only canvases)
and for a gesture's lengths nothing changes. `length-pills.js`: `editsLengths` (T2's canvas, any
tool), `canTypeLengths` (that and Select), `shownReadOnly`. Which lengths: a row's own stretch (T4),
a wall beam's or band's chain (WB10), a bent or split free wall's (F5), a free wall or beam resting
at both ends, a side whose corners are both pinned. Headless: W3.2 selected, its own 3.00 muted in
a gap of the chain's line, the others in their pills.

**4e-0, what a typed value changes** (web): every length has an `id` (a side's from what is at its
stations, read-only ones too; a content's from its ends); when a field opens, the values shown are
kept by id (`lengthBaseline`), and while a value is typed a length that differs is drawn as
changing, in the accent, as a drag's (`changedSince`). Headless: W3.2 selected, its side's 5.00
typed 5.5: the top's 5.50 and W3.2's own 3.50 in the accent, the rest as they were.

**4e, Split, place then type** (T8; core and web):

- Core: the canvas controller's `previewSplit(id, { offset })`, beside `previewLength` (wiring):
  core's verdict on a split before Enter ("This cut crosses Shared door. Choose an opening edge or
  another position.", "Choose an interior position on this wall portion.").
- Web: `split-edit.js` (`SplitEdit`, nothing of the DOM: the distance from the row's 0 end or,
  after Tab, from the other end; each value previewed through core; `splitWall` on Enter);
  `split-typing.js` (the canvas side: the mark on the step when nothing pulls it, its two
  distances as a gesture's lengths into the room, a click placing it and opening the field there,
  typing after the 250 ms pause, Tab, Enter, Esc back to pointing, a double-click splitting at
  once); `field-typing.js` (the field's keys to a typed length's edit or Split's: Tab measures from
  the other end, a press outside drops it). `length-edit.js` shares its parser
  (`parseTypedLength`). The top-left "Split distance" box and its styles went; the legacy canvas
  has wiring only (a placed mark stays when the pointer moves or leaves; a press moves it; Esc with
  nothing placed leaves the tool, as before). Texts in `plan-text.js`. Mobile keeps its own split
  distance (step 5).

Tests: core 912 of 912 (1 new: `building-plan-split-preview`, failing on HEAD's code without
`previewSplit`). Web 589 of 595 (the 6 known worker failures); 13 new: `building-plan-read-only-
lengths` (2), `-room-lengths` and `-length-pills` (1 each, 4e-0), `-split-edit` (4),
`-split-typing` (5, the real controller), all failing on HEAD's code.

Headless (the Bedroom's entry; no page errors): the box gone; Split's status "Click a wall to
place a split · double-click splits at once"; pointing at W1 about 2.53 m in: "0" at its start,
2.53 and 2.47; a click opens the field on 2.53 ("Enter splits · Tab measures from the other end ·
Esc cancels"); 2 moves the mark (3.00 in the accent), Tab opens 3.00, 1 then Enter splits W1 at
4 m; W3 placed 0.22 from its 0 end, 0.8 typed: red, "This cut crosses Shared door…", Enter keeps
it, Esc back to pointing; a double-click on W4 splits it there.

**After the hand test (2026-12-01).** Everything else worked; three things asked, aligned and done
before the commits:

- *A tooltip on a read-only length* (4d-4, web): with the Select tool, the pointer on a read-only
  value brings up the plan's tooltip, as a pinned wall's badge does (`length-tip.js`,
  `readOnlyPillAt`): "Can't be typed: this length follows from the rest of the plan". One text for
  every reason (a split point, pinned corners, a wall resting at both ends, a bent or split free
  wall, a wall beam's chain), as asked; a text per reason ("Ends at a split point…") would be
  nicer but needs core to say why each length is fixed: queued.
- *Split with a wall selected* (4e, web): choosing Split, Rejoin or Pin (the tools that act on a
  clicked wall) takes the selected element and the insertion mark away; the room stays, the
  entry's (clearing it would drop the room's tint, a jump). Kept for later: Split starting on the
  selected wall, the field open at its middle (select, Split, type, Enter).
- *The insertion mark left behind* (a 3b bug, its own fix): the mark was kept as a point; a drag
  took it away, a typed length (or undo, or the form) left it floating where the wall had been
  until the next click. `currentMark` now gives it only while it lies on its wall (within half a
  millimetre of the wall as drawn, a preview too) or inside its room; a mark near the end that
  stays is kept. Not chosen: the mark following the wall (it would slide to a place never picked
  when the moving end is its own).

Tests: web 596 of 602 (the 6 known worker failures); 7 new, all failing on HEAD's code:
`building-plan-length-tip` (3), `-split-selection` (1), `-insertion-mark` (3). Each commit checked
on its own in a worktree (the building-plan tests: 297, 299 and 309 passing; one run of
`-reset`'s cancel test timed out under load and passed on four reruns). Headless: the tooltip's
text on W3.2's 3.00, none on 0.60, none after leaving the canvas; Split chosen with W3.2 selected:
the wall no longer selected, the room's tint kept; the left wall marked near its top, typed 2.4:
the mark gone in the preview and after Enter; marked near its bottom, typed 2: kept.

Commits: web `2ae2993` (4d-4), `320af5b` (4e-0), `6613fbf` (4e), `8914199` (the mark's fix);
core `fc81c65` (4e).

### 4f and 4f-2: a column's corner handles, one direction with Shift (2026-12-01, committed)

Aligned 2026-12-01 (T7; C1 to C6 as recommended):

| # | Decision |
|---|---|
| C1 | A named command by ids: `resize_column { floorId, roomId, columnId, keep: { x: 'left' \| 'right', y: 'top' \| 'bottom' }, width, height }`, the corner `keep` names staying; core runs it as an `update_element`: one undo step, an AI can run it. |
| C2 | The dragged corner snaps to whole centimetres of size (whole inches in imperial), and flush onto a line within reach (the room's faces, its walls' far faces, other columns' sides, the jambs); Alt skips the pulls. Core places it, as corners and split marks. |
| C3 | It stops where a moving column stops (core's fit check: its room and its walls, other columns, openings); one step at least, never turning over. |
| C4 | On the selected column only, the plan's round handles, from 40 px on screen both ways; not on a turned column nor on view-only canvases; the diagonal resize cursor; the centre grip still moves it. |
| C5 | During the drag: the width and depth and the clearances, the sizes and a clearance from a moving side in the accent. |
| C6 | Mobile with step 5. |

**Core.** `column-resize.js`: `resolveBuildingPlanColumnResize` (the command into the
`update_element`; refusals `invalid_length`, `column_not_found`, `column_turned`; leaving the room
is `room-contents.js`'s `column_outside_room`) and `buildingPlanColumnCornerPlacement` (the
snapshot's column, its kept corner, the targets). `column-corner-snapping.js`: `snapColumnCorner`
(per axis a line within 8 px, else the step of size; the first that fits; else sliding on from
where it last fitted, `slideColumn`). Wiring: the session resolves `resize_column` as it does
`set_length`; the canvas controller's `getColumnCornerPlacement`, `previewColumnResize`,
`resizeColumn`.

**Web.** `column-corners.js`: the handles (`columnCornerHandles`, `columnCornerAt`), the drag
(`startColumnCorner` keeping the press's offset from the corner, `dragColumnCorner` previewing the
column through `column.preview`, `endColumnCorner` applying `resize_column`, `cancelColumnCorner`
on Esc, a lost pointer or a tool change) and its lengths (`columnCornerLengths`, from
`element-lengths.js`'s `columnResizeLengths`). `canvas-cursors.js`: `column-corner`, the diagonal.
The legacy canvas has the wiring (hover before the room's corners, press, move, release, the
handles drawn after the grip, the drag's lengths).

Tests: core 915 of 915 (3 new: `building-plan-column-resize`, failing on HEAD's code: the command
unknown, no placement). Web 601 of 607 (the 6 known worker failures; one more worker test failed
once under load and passed alone); 5 new: `building-plan-column-corners`, failing on HEAD's code
(no module; HEAD's cursors give the arrow).

Headless (the Bedroom's entry; no page errors): a column added at (1.5, 1.0) and typed 0.6 × 0.6
(at the page's zoom a 30 cm column is 29 px on screen, under the 40 px of T7: no handles); its four
handles; cursors `nwse-resize` on its bottom-right, `nesw-resize` on its top-right; the
bottom-right dragged out: 1.19 × 1.04 in the accent while dragging, applied on release; the
top-left dragged to the left face: flush (2.53 wide, its left clearance gone, depth and top
clearance kept); Esc during a drag: unchanged; Undo: back to 1.19 × 1.04 in one step. A first run
showed the corner jumping to the pointer on the first move (a press a few pixels off the corner
changed the depth by 1 cm): the drag now keeps the press's offset, as a column's move does.

**4f-2, one direction with Shift** (asked at the 4f hand test, aligned 2026-12-01, L1 to L6): Shift
held during a corner drag keeps it to one direction, the one the pointer has moved more since the
press, re-decided as it moves; the other side goes back to its size at the press, exactly (not put
on the step again); releasing Shift lets it follow again, and pressing or releasing Shift (or Alt)
redoes the drag at once, without the pointer moving. Shift before the press still pans: press the
corner first. While a corner is dragged the status line reads "Lengths in metres · ⇧ one direction
· ⌥ no snapping". Corner drags only; the same Shift for moves (columns, free walls, beams) is
queued. Core: the corner placement's `only: 'x' | 'y'` (`column-resize.js`), the snapping's `held`
coordinate (`column-corner-snapping.js`); `resize_column` unchanged. Web: `dragColumnCorner`'s
`oneWay`, `columnCornerKeys` (the drag redone on Shift or Alt), the legacy canvas's
`columnCornerKey` on keydown and keyup, `plan.status.columnCorner.m` / `.ft`.

Tests after 4f-2: core 916 of 916 (1 more in `building-plan-column-resize`: one way, a 0.405 depth
kept off the step); web 603 of 609 (the 6 known worker failures; 2 more in
`building-plan-column-corners`: Shift's direction and release, the status line), all failing on
HEAD's code. Headless: the column 0.6 × 0.6, its bottom-right dragged mostly sideways with Shift:
1.11 × 0.60; Shift released, the pointer still: 1.11 × 0.79; Shift again, mostly down: 0.60 ×
1.44, applied on release; the status line as above.

Hand-tested 2026-12-01: works. Commits: core `8907281`, web `0f256b6` (4f and 4f-2 together, as
asked).

### 4g: drawing by typing, decisions (2026-12-01)

Aligned 2026-12-01 (T14). TD1 to TD9 as recommended, and the four open choices as recommended:
Enter draws what is shown; core gives a verdict only; rooms keep `create_room`; two units.

| # | Decision |
|---|---|
| TD1 | Tools: Room (Floor canvas), Wall (free wall, room entry), Beam (room beam, room entry). Not columns or openings (placed by a click, then typed: 4d-1, 4a), not wall beams or bands (their fields, WB10). The room is an exception to T2's "nothing typed on a Floor canvas": rooms are drawn only there. |
| TD2 | A drag draws as before (free, no field). A click (released within 3 px of the press) places the first corner or end, snapped as today; the draft follows the pointer and the field opens at once on the first length, filled with the pointer's value and selected, following the pointer until typed. A second click finishes as shown (click-click drawing, also without typing). |
| TD3 | A room: its width (the top pill), Tab its depth (the left pill), Shift+Tab back. A free wall or beam: its length along the centreline from the first end (4d-2's length); Tab does nothing there. A typed length is held; one not typed follows the pointer. |
| TD4 | The direction always comes from the pointer: a room grows towards the pointer's side of its corner on each axis; a wall or beam points at the pointer after core's end snapping (level or plumb when near; Alt frees it). Typed values are exact (T10), not put on the step; a negative value is not a length. |
| TD5 | Enter draws what is shown, one undo step; refused, nothing. Esc goes back to pointing, nothing drawn; a second Esc leaves the tool. A press outside the plan drops it. |
| TD6 | Each typed value (after the 250 ms pause), and each pointer move while a value is held, asks core's verdict on the create command; the draft keeps its look (today's drag draft and lengths). Refused: the field red, core's message, what is in the way outlined; Enter does nothing. |
| TD7 | Core commands: `create_free_wall { floorId, roomId, start, end, length? }` and `create_beam { floorId, roomId, start, end, length?, width?, depth? }`, centrelines in metres; `length` puts the end that far from `start` towards `end`. The session resolves them into `create_wall` and `create_element` (as `set_length`); the canvas controller's `createWall` and `createBeam` send them too; previews return the verdict and the end core works out. Rooms keep `create_room`; the host builds the rectangle from the corner, the typed width and depth and the pointer's side. |
| TD8 | Imperial: nothing new (the same parser, ⅛ inch, pills in feet and inches). |
| TD9 | The new element is selected as today, so its lengths can be typed right after (4d). Mobile with step 5 (T13). |

Asked at the alignment: does 4g help an AI draw? Creating was already a core operation in metres:
`create_room` takes a rectangle, so an AI makes an exact room in one call. But `create_wall` takes
the face path (the centreline shifted by half the thickness, done in the canvas controller), and
a beam is `create_element` with its ends as fractions of the room's box and legacy wall fields the
web works out (`beamPreview`, `beamWallValues`): an AI would have to redo that geometry. 4g-2's
`create_free_wall` and `create_beam` close that gap, as `set_length` did for edits. Placing
relative to other elements ("east of Room 1") stays out: an AI reads coordinates from the snapshot.

Units: **4g-1**, a room (web, and core's verdict call); **4g-2**, free walls and room beams (the
two core commands, web).

### 4g-1: a room drawn by typing (2026-12-01, hand-tested, committed)

**Core.** The canvas controller's `checkCreateRoom(rect)` (wiring): core's verdict on the
`create_room` that `createRoom(rect)` sends (both build it in `roomCreation`), through
`checkOperation`: the session's preview, a refusal reported, the plan not previewed and nothing
written.

**Web.**

- `room-draw-edit.js` (`RoomDrawEdit`, nothing of the DOM): the corner, the lengths typed (held),
  the pointer; `far` (each typed length from the corner, the pointer's way), `rect`, `missing` (a
  length the pointer gives that has nothing to draw yet, under 5 cm, the drag's minimum), `point`,
  `edit` (typing started: the length stops following the pointer), `type` (held, core asked),
  `swap`, `apply` (`createRoom`). Core is asked only once a length is held and none is missing.
- `draw-typing.js` (the canvas side, as `split-typing.js`): `startRoomDraw` on a click,
  `pointRoomDraw` on a move, `finishRoomDraw` on a second click, `typeDraw` (read when typing
  pauses), `swapDraw`, `applyDraw`, `cancelDraw`, `afterDrawDrawn` (the field over the length's
  pill, or at the corner while that length is nothing). The created room is selected.
- `field-typing.js` routes the field to it; `length-field.jsx` keeps a length that follows the
  pointer selected (`live`), so the first key replaces it; `drag-lengths.js` keys the draft's
  width and depth (the pill under the field isn't drawn). Texts: `plan.status.room` (the room tool
  had no hint), `plan.status.roomTypingWidth`, `plan.status.roomTypingDepth`.
- Legacy canvas (wiring): a click starts it, a move follows, a second press draws, a release after
  it does nothing more; the draft stays when the pointer leaves (onto the field too); Esc with no
  drag running leaves the room tool (TD5; Esc during a drag still only cancels the drag);
  another tool drops it.

Two details decided while building:

- Enter on a length while the other has nothing to draw yet (the pointer still on the corner's
  line) moves the field to that length instead of doing nothing. Click, 4, Enter, 3, Enter thus
  draws a 4 × 3 room from the keyboard alone, to the right and down. With the pointer moved, Enter
  draws at once with the pointer's depth (TD5).
- Tab on what isn't a length keeps the field there (Split swaps and keeps the text).

Tests: core 919 of 919 (3 new: `building-plan-room-check`, failing on HEAD's code, which has no
`checkCreateRoom`). Web 615 of 621 (the 6 known worker failures); 12 new, all failing on HEAD's
code: `building-plan-room-draw-edit` (5), `-draw-typing` (5, through core's canvas controller),
`-room-tool` (2: the hint, the draft's keys).

Headless (`?form=plan`, the Floor entry; no page errors):

- **Room tool:** "Drag to draw a room · or click its first corner, then type its width".
- **First click:** the field opens focused and selected on 0.00; moving the pointer it reads 2.00,
  still selected.
- **Typing:** 1.8 typed and held while the pointer moves on.
- **Tab:** the depth (1.81 from the pointer), "Enter draws · Tab the width · Esc cancels"; 1.2,
  then Enter draws a 1.80 × 1.20 room, which ends selected.
- **Keyboard only:** "1, Enter" moves the field to the depth; "0.9, Enter" draws 1.00 × 0.90.
- **Over the Bedroom:** red field, "The proposed rooms overlap.", the Bedroom outlined; Enter
  draws nothing; Esc goes back to pointing; a second Esc leaves the tool.
- **Drag:** still draws a room, no field.
- **Second click:** draws with the typed 0.80 held and the depth from the click.
- **Undo:** the room goes in one step.
- **Imperial:** 1.8 (feet) gives 0.549 m, the field shows 6' 7" while following.

**After the hand test (2026-12-01).** Everything else worked. Found: a second click over a room
is refused, as it should be, but a click after it on free floor drew nothing and the field stayed
red. The refused status outlived the room it was about: with nothing typed the pointer asked core
nothing (TD6), and `apply` doesn't try while refused. Fixed in `RoomDrawEdit.point`: after a
refusal, a change to the room asks core again, so the red and core's message stay while the draft
still overlaps and go as soon as it fits; once ready, the pointer alone asks nothing again. Not
chosen: dropping the refusal on the first move (the message would go at the slightest jitter).
Typing after a refused click already worked: a typed length asks core, but the room runs towards
the pointer, so a width typed with the pointer still over the room stays red until it moves away.
3 more tests, failing without the fix for the click (`-room-draw-edit` 1, `-draw-typing` 2; the
typing one passed already). The building-plan web tests 334 of 334. Headless: refused over the
Bedroom, moved clear, the field no longer red, the next click draws; 1.5 typed with the pointer
still over the Bedroom red, moved below the corner ready, Enter draws.

Hand-tested 2026-12-01 after the fix: works. Commits: core `b339fa8`, web `207d7e5`.

### 4g-2: free walls and room beams drawn by typing (2026-12-01, hand-tested, committed)

Built as decided (TD1 to TD9), in a room entry with the Wall and Beam tools.

**Core.**

- `draw-commands.js`, commands by ids an AI can run without a canvas, centrelines in metres:
  `create_free_wall { floorId, roomId, start, end, length? }` and
  `create_beam { floorId, roomId, start, end, length?, width?, depth?, values? }`.
  `buildingPlanDrawnEnd` puts the end `length` from `start` towards `end`, or at `end`.
  - A free wall becomes `create_wall`: its face half the width its room's defaults give
    (`newFreeWallWidth`) beside the centreline, as the canvas controller did.
  - A beam becomes `create_element`: 15 × 30 cm unless given; `values` the record values a host
    keeps; its length from its ends.
  - Refusals: `invalid_length` (a length of zero or less, two ends at one point), `room_not_found`;
    leaving the room stays the placement rules' (`free_wall_outside_room`, `beam_outside_room`).
- The session resolves both, as `set_length` (wiring).
- The canvas controller (wiring):
  - `createWall` with two ends sends `create_free_wall`; `createBeam` sends `create_beam`
    (`element` split into `elementOperation`), still with the canvas's legacy wall fields
    (`beam_wall_segment_index`, the ratios) in `values`, so the exported records don't change.
  - `checkFreeWall` and `checkBeam` give core's verdict with the end it works out (`checkLine`;
    canvas units), nothing previewed.

**Web.**

- `line-draw-edit.js` (`LineDrawEdit`, nothing of the DOM): the first end, the pointer, the length
  typed (held), core's end; `toward` (the pointer, or one metre to the right while the pointer
  stays on the first end), `end`, `length`, `missing`, `point`, `edit`, `type`, `check`,
  `apply`; Tab does nothing. Core is asked while a length is held and after a refusal (4g-1's fix).
- `draw-targets.js`:
  - `drawPointer`: the pointer snapped as each drag snaps it (a room's corner, a free wall's end,
    a beam's end).
  - `lineTarget`: core's calls for a free wall or beam (the beam's values from `beamPreview`, as
    its drag).
  - `wallDraftLengths`: a free wall being drawn shows its length, which it didn't before (a beam
    did), dragged too.
- `draw-typing.js` for rooms, free walls and beams: `startLineDraw`; `pointDraw` and `finishDraw`
  (were `pointRoomDraw` and `finishRoomDraw`); `releasedAsClick` (a release within 3 px of its
  press). The new element is selected, as after its drag.
- `beam-placement.js` keys a drawn beam's length.
- Texts: `plan.status.wall` and `plan.status.beam` (the tools had no hint), `plan.status.lineTyping`.
- Legacy canvas (wiring):
  - One check per gesture for the three tools: a second press draws; a move follows; a release
    after it does nothing more.
  - A click with the Wall or Beam tool starts it.
  - The drafts stay when the pointer leaves.
  - Esc leaves the Wall and Beam tools too when no drag runs.
  - The free wall draft's length shows.

Details decided while building:

- With the pointer left on the first end, a typed length goes to the right, as a room typed from
  the keyboard grows right and down: click, 2, Enter draws a 2 m wall to the right.
- While a typed length goes past the room, the draft is drawn to core's end, past the face, with
  the field red and core's message ("Wall W10 would leave its room.").

Tests: core 924 of 924 (5 new: `building-plan-draw-commands`, failing on HEAD's code: the commands
unknown, no `checkFreeWall` or `checkBeam`, the canvas sending `create_wall` and `create_element`).

Web 631 of 638:

- The 6 known worker failures, plus `event-reporting`'s "keeps numeric setters numeric" (through
  `worker-diagnostics`). Under the full suite's load it reads `double` after a later update
  arrived (6, not 2), in both full runs. It passes alone 3 of 3 and touches nothing here.
- 14 new, all failing on HEAD's code (the modules missing; no hints, no keys):
  `building-plan-line-draw-edit` (6), `-line-draw-typing` (5, through core's canvas controller),
  `-line-tools` (3). `building-plan-beam-defaults` caught a click check without a press (fixed:
  `releasedAsClick`). The building-plan web tests 348 of 348.

Headless (`?form=plan`, the Bedroom's entry; no page errors):

- **Hints:** each tool's own: "Drag to draw a free wall · or click its first end, then type its
  length", and the beam's.
- **Wall, typed:** a click opens the field selected on 0.00, then 2.59 following the pointer;
  2 typed and held; Enter draws a 2.00 m free wall.
- **Wall, refused:** 4.5 past the room: red, "Wall W10 would leave its room."; Enter nothing;
  3 then Enter draws 3.00 m.
- **Wall, second click:** 0.8 typed, then a click below draws 0.80 m down.
- **Esc:** back to pointing; Esc again leaves the tool.
- **Beam:** click, 1.5, Enter draws 1.50 m to the right; 1.2 typed with the pointer above draws
  1.20 m up, the field over its length.
- **Drag:** a free wall still draws freely (0.60 m), its length showing while drawn.
- **Undo:** the last one goes in one step.

Hand-tested 2026-12-01: works. Commits: core `fe091db`, web `7a1ec07`. Step 4 is done.

Raised at the hand test, unrelated (2026-12-01, to decide): an element opened by double-click and
closed (Cancel or Save) lands in different places by its depth, not its kind. Checked headless in
the Bedroom's entry. A door or window (and a wall beam) lies two levels down (Walls › W3 ›
Doors), so N2 opens the wall's dialog on the way, shown on its Doors list with the door marked;
closing the door lands there. A wall, column, room beam or free wall lies one level down: closing
it lands in the room's entry as it was (its canvas, the wall still selected). A room from the plan
page lands in the Floor's Rooms list the same way. The door's Save is accepted into the wall's
draft (`acceptRow` into the parent scope), so the wall still needs its own Save. See the queue.

### Where closing an entry lands: DL1 to DL5 (2026-12-01, hand-tested, committed)

Decided 2026-12-01 after the issue above. I had recommended "closing goes back to where you
double-clicked", the dialogs on the way closing with it and a Save saving through them. The user
chose one rule instead: consistency and no surprises. The breadcrumbs already jump back, and the
list opens beside the canvas, not instead of it.

| # | Decision |
|---|---|
| DL1 | Closing an element's entry (Cancel, Save, Back, a breadcrumb) lands on the list it belongs to, its row marked there and selected on the canvas: in the dialog double-clicked in too, not only in those opened on the way. |
| DL2 | Every route that opens a row through the chain: a double-click on the canvas (Plan or Front), one in the canvas's "n issues" list; the navigation's lists already did. |
| DL3 | The plan page is unchanged: it has no list of its own; closing a floor lands on the plan. |
| DL4 | The canvas keeps its zoom, pan and tool when its dialog shows the list. |
| DL5 | The sidebar's tab stays as it was (Validation stays open). |

Built (web only, wiring in `form-renderer.jsx`): the entry's `focusRow` shows the list towards
the next row (`planChainRef`) whether or not the dialog was opened on the way; the `chained`
option goes. In a dialog, the Validation tab opens no rows (it focuses fields and selects plan
problems), so DL5 needed nothing; the test keeps it.

Tests: `building-plan-entry-close` (2, both failing on HEAD's code: no Rooms list in the floor's
entry). A wall's issue double-clicked in a floor's "n issues" list lands, closed, on the room's
Walls list (the wall marked), then on the floor's Rooms list (the Bedroom marked). The Validation
tab, opened by a stopped Save, stays open. The plan fixture moved to
`tests/fixtures/building-plan-editor.jsx`, shared with `building-plan-editor.test.jsx` (489 to 396
lines). Web 634 of 640 (the 6 known worker failures).

Headless (`?form=plan`, the Bedroom's entry; no page errors):

- **Door:** closed, it lands on W3's Doors list ("Shared door" marked); W3 closed, on the
  Bedroom's Walls list (W3 marked).
- **Wall:** W4 double-clicked, closed: the Bedroom's Walls list, W4 marked.
- **Room:** the Bedroom closed: the Floor's Rooms list, the Bedroom marked.
- **Canvas:** the Bedroom's canvas is the same element throughout, at 97%.
- **Not checked headless:** a double-click in Front (the same call).

Noticed, not changed: a dialog showing a list has no title row (the "Bedroom" bar under the
header), so its panels move up about 30 px. This happens with the navigation's lists too.

Hand-tested 2026-12-01: works. Commit: web `d903060`. Next: the title row jump, asked for at the
hand test.

### A dialog keeps its title row while it shows a list (2026-12-01, hand-tested, committed)

Asked for at DL's hand test. An entry dialog hid its title row (the record's name and status,
`RecordSummary`, under the header) while it showed one of its lists, since the dialog's
navigation came in (upstream `d86c49e`, no reason recorded). Its panels moved up about 30 px on
every switch between the entry's fields and a list, which DL1 made happen on every close. The row
now stays, as the form's own header keeps it on every page. This applies to every repeatable
entry dialog, not only the plan's. Web only (`form-renderer.jsx`); the mobile app is untouched (step 5).

Test: `building-plan-entry-close`, "a dialog keeps its title row while it shows one of its lists"
(failing on HEAD's code). Web 635 of 641 (the 6 known worker failures). Headless (the Bedroom's
entry; no page errors): the canvas at the same top (189 px) and height (747 px) on the entry's
fields, on its Walls list after W4 closed, and back; "Bedroom" shown in all three.

Hand-tested 2026-12-01: works. Commit: web `2d069ac`.

### Shift for moves: SM1 to SM5 (2026-12-01, hand-tested, committed)

Queued at 4f-2 (a column's corner kept to one direction with Shift). Aligned 2026-12-01:

| # | Decision |
|---|---|
| SM1 | Which drags: a column's, a room beam's, a free wall's and a room's move (on its floor): one rule, Shift keeps a free move to one direction. Room walls, doors and windows already move one way. |
| SM2 | As 4f-2's corners: the direction the pointer has moved more since the press, re-decided as it moves; the other coordinate back exactly where it was at the press; Shift or Alt pressed or released mid-drag redoes it at once; Shift before the press still pans. |
| SM3 | The pulls still work along the free direction (the step, faces, lining up); one that would move the held direction doesn't apply. Core's snapping takes the axis; the move commands don't change. |
| SM4 | The status line during these moves names the keys: "Lengths in metres · ⇧ one direction · ⌥ no snapping" (Alt already turned the pulls off in all four). |
| SM5 | Tests per snapping in core and per drag in web, failing on HEAD's code. |

Left out: a beam's or free wall's end dragged with Shift (one direction, or level and plumb as in
CAD); free wall ends already snap level or plumb when close.

**Core.**

- `interaction.js`: `only: 'x' | 'y'` (the axis that moves) on `snapTranslation` (a room;
  `translationAxis` set, the points held, the corner lining-up on that axis only through
  `snapPoint`'s new `axes`), `snapFreeWallTranslation` and `snapBeamTranslation` (through
  `moveWith`), and `snapColumn` (the held coordinate from the column in the scene at the press,
  `heldColumnCentre`).
- `one-way-move.js` (new): `heldAxis`, `holdPoints`, `heldColumnCentre`.
- `column-snapping.js`: `held`. A held axis offers only its held coordinate; a corner or centre
  pull that would move it doesn't apply; a blocked drag slides from its last place on that axis.
- `free-wall-snapping.js`, `snapFreeWallTranslation` (free walls and beams): `only`. The points
  are held; contacts and floor-below pulls that would move the held axis don't apply; lining up and
  the step on the free axis only.
- `free-wall-hold.js`, `holdFreeWallMove`: `only`. It slides along that axis only and goes onto a
  face only where the held axis stays.
- `edge-pan.js` (new): the edge auto-pan timing, moved out of `interaction.js` unchanged so the
  file doesn't grow (519 lines before, 524 after; still over 300, to split on its own).

**Web.**

- `move-one-way.js` (new): `movePoint` (the axis and the held point), `freeMoveRunning`, and
  `freeMoveKey`. `freeMoveKey` redoes the move on Shift or Alt through the canvas's own pointer
  move, which also previews it in core.
- `column-placement.js` and `beam-placement.js` pass `only`.
- Legacy canvas (wiring): the four move branches, `snapRoomOrigin`'s `only`, the keys on keydown
  and keyup, and the status line.
- Texts: `plan.status.columnCorner.*` renamed `plan.status.dragKeys.*` (shared with the moves);
  `plan.status.moveKeys`.

Decided while building: a move that shows no lengths (a room moved on its floor) shows the keys on
their own ("⇧ one direction · ⌥ no snapping"). The line would otherwise keep the tool's hint,
which says "⇧-drag pans".

Tests: core 928 of 928 (4 new, `building-plan-one-way-moves`, one per snapping, failing on HEAD's
code at the held coordinate). Web 642 of 648 (the 6 known worker failures). The new
`building-plan-one-way-moves` has 7 tests:

- 5 fail on HEAD's code at the held coordinate or the status line: a column's, a beam's and a
  room's snapping through the canvas's calls, and the status line twice.
- 2 test the new module (`movePoint`, `freeMoveKey`), failing on HEAD as the module is new.

`building-plan-column-corners` was updated for the renamed key.

Headless (the Bedroom's entry and the Floor's; no page errors):

- **Beam:** moved 1.1 m right with a 0.15 m wobble down: its ends stay at y 2.17.
- **Column:** moved 0.9 m right with a wobble down, Shift pressed only after the move (the key
  redoes it), released without moving: y unchanged.
- **Free wall:** its grip dragged 0.65 m down with a 0.13 m wobble: x stays 1.2.
- **Room:** the Bedroom dragged 0.57 m up on the Floor's canvas with a 0.12 m wobble: x stays 0.
- **Shift released mid-drag:** the beam followed the pointer again (seen in a first run whose
  driver let Shift go before the button).
- **Status line:** "Lengths in metres · Shift one direction · Alt no snapping" for the beam, the
  column and the free wall; "Shift one direction · Alt no snapping" for the room.

Hand-tested 2026-12-01: works. Commits: core `e3d0e09`, web `c90ce82`.

### The switch: SW1 to SW6 (2026-12-01, decided)

The derived engine becomes the only one (the core track's 4f-2,
`reform-backend-nestjs/docs/building-plan-derive-step-3-item-4.md`; called "the switch" here, as
step 4's 4f-2 is the column corners' Shift). Its manual round is taken as done (every hand test
since 2026-11-19 ran on the derived engine).

Where things stand (2026-12-01):

- The derived engine already runs every room, face, corner, cut, partition and data operation
  (`DERIVED_OPERATIONS` in `derive/derived-edit.js`). The old engine only still runs
  `create_floor` and `remove_floor`, the four engine-only operations retired by I2 (`split_wall`,
  `separate_wall`, `join_walls`, `bind_faces`: only core's `operations.js` and 6 test files use
  them), and batches mixing kinds, plus anything a test or host runs without `derivedCommands`.
- Measured in a throwaway worktree with `derivedCommands` on by default: 303 of 928 core tests
  fail, in 55 files. The largest: junctions 44, reconciliation 31, drag regressions 19, footprints
  17, cuts 16, boundaries 14, axes 13, model 9, junction profiles 9, automatic boundaries 9,
  set-length 8, jogs 8, derived face contacts 8. Most read as tests of the old engine's
  internals (lineage, caps' physical owners, repair passes) or of behaviour the agreed rules
  changed (W3 orientation, W5 and W7 identity, R1, opening confirmations).
- The option in hosts: form0-react (`buildingPlanDerivedCommands`: `form-renderer.jsx`,
  `canvas-host.jsx`, `canvas-host-mount.js`, `section-view.jsx`, tests), form0-react-native
  (`form-renderer.jsx`, `canvas.jsx`, two fixtures), form0-cli (the preview's "Geometry engine"
  setting in four locales, its editor and canvas), the Expo template
  (`EXPO_PUBLIC_FORM0_BUILDING_PLAN_DERIVED`), the harness (`engine=current`, `replay-wall.mjs`).
- Reform's apps use form0-core 0.3 to 0.7: not affected until they upgrade (the release step).

| # | Decision |
|---|---|
| SW1 | Units, one commit each: **S1** one engine (`derivedCommands` goes; `create_floor` and `remove_floor` as plain data edits; the four I2 operations removed; the old tests triaged, SW3); **S2** the old engine's geometry and per-operation repair passes removed (loading and validating stored records kept); **S3** A3 grid rounding (SW4); **S4** the option removed from React, React Native, CLI, the Expo template and the harness; then the docs. |
| SW2 | The option removed outright, not kept as a no-op (L3; nothing was published). |
| SW3 | The triage in three classes: **remove** (tests of the old engine's internals, the I2 operations), **rewrite** (the same scenario, expectations changed by agreed rules), **gap** (the derived engine misses what the old one does: brought to the maintainer before fixing). All 303 classified first; the table by group shown and approved by group before anything is removed or rewritten. |
| SW4 | A3 in this round, its own last core unit: commands round what they write to the 0.1 mm grid; the validator's binding check relaxed to that tolerance; geometry nobody edits never rounded. **Revised 2026-12-07 (S3):** taken out of the switch. Rounding each end of a slanted shared wall on its own leaves the rooms up to 0.14 mm off the wall's thickness apart, which the 1 µm checks (the wall clearance among them) refuse; A3 waits in the queue with the condition for taking it up ("S3" below). |
| SW5 | Checks at the switch: plans the derived engine writes open and round-trip (G2); the CLI, React, React Native and IFC exporter suites; the comparison harness with the old engine retires with it. **Revised 2026-12-07 (S2):** no record was ever published with the building plan, so the old records' round trip (the fixtures and the corpus) and the release note (an old record's first derived edit writes its walls in W3's direction) drop. |
| SW6 | Hand test after S4: the CLI preview (no engine setting, edits work), mobile (now on the derived engine: room draw and move, wall drag, split), and a web smoke test (the test page already runs the derived engine). |

Next: S1's triage table (the 303 failures by group and class), for approval by group.

### S1: one engine (2026-12-02, hand-tested, committed)

Triage approved 2026-12-01 (`analyses/building-plan-switch-triage.md`):

- The example and the fixtures that used `bind_faces` are rebuilt on derived commands (a): names
  and ids change, the features tested stay.
- Groups R1 and W1 to W8 as proposed. G5 and G14 are accepted as rewrites; the sibling suites go
  in S4.
- The rule: the derived engine's manually tested behaviour doesn't change; a gap is discussed
  before it is fixed.
- Order: S1, then the gaps one at a time (most serious first: G7, G8, G13, G16, G4, G2), then S2,
  S3, S4.

**Core.**

- `derive/plan-data-commands.js` (new, 44 lines): `create_floor`, `remove_floor` and an empty
  batch are plain data edits, with the same results as HEAD with the derived engine on (54 of 54
  checks: the example and 13 captured plans). A batch mixing data and geometry refuses with
  `invalid_batch`; `split_wall`, `separate_wall`, `join_walls` and `bind_faces` refuse with
  `unknown_operation` (I2).
- `session.js`, `transactions.js`, `canvas-controller.js`: the `derivedCommands` option is gone.
  The session's preview and commit route through `buildingPlanOperationPath` ("plan" or
  "derived"); the old engine's branch is gone from them.
- The example (`examples/building-plan/create-example.js`): no `bind_faces`; the rooms join on
  `create_room` (D2). The shared wall is W3.1 with the Shared door; the Bedroom's remainder is W3
  and Room 2's is W5 (W7, "the shared stretch is new"); the Bedroom's faces are
  [W1, W2, W3, W3.1, W4].
- Tests: about 100 files rewritten or trimmed by group; `building-plan-v2-pieces` deleted (R1).
  The helper `originalFaces` takes faces in outline order (it read the old engine's lineage);
  `sharedFacePair` is new.
- The 78 gap tests are `todo` with their gap id, keeping today's expected results; fixing a gap
  turns its tests back on. Six of them were found while rewriting: `cuts:378` (G12), `cuts:781`
  ×4 (G11), and `reconciliation:139` 0.2/0.5 (G19, a corner's vertex id renewed after a drag out
  and back with `move_wall`).
- `fixtures/building-plan-corner-junctions-today.json`: the outlines today's engine gave after each
  step, recorded on HEAD, so `derived-corner-junctions` compares against them without the old
  engine.

Tests:

- Core: 921 tests, 843 pass, 78 todo, 0 fail; lint and format clean.
- The new tests: the mixed batch, the I2 operations and the two rewritten engine tests fail on
  HEAD's code; the floor and empty-batch test passes there (behaviour kept).
- React: only the 6 known worker failures.
- CLI and React Native fail on their fixtures' `bind_faces` (43 and 14): S4.

Headless: the Shared door is on W3.1, shared by both rooms; an entry opens and closes with Cancel;
no page errors. Add Floor was left to the hand test.

Hand-tested 2026-12-02: works (the names, a floor added and removed, an entry cancelled and
saved, a smoke test of draws, drags, Split and Rejoin, a corner). Commit: core `91084e8`.

Next: the gaps, one at a time, each brought up before fixing; G7 (answers lost when a jog closes)
first.

### G7: a closed jog's return keeps its own height (2026-12-02, hand-tested, committed)

Diagnosed on S1's code, both drag modes: when a jog closes, its return retires. A value of its own
(a note) refused, as I3 (b) says; a height of its own applied and was lost. The cause:
`retirementSurvivor` (`derive/subject-divisions.js`) ignored an automatic piece's thickness and
height when looking for a surviving wall with the same answers. That came from the old engine's
rule for adjacency pieces; the old engine had a second check for returns (`topology.js`) that
counted every answer, which the derived core didn't keep. Moving a room away from a shared wall
with its own height was not affected (the wall survives).

Agreed 2026-12-02:

1. A height counts as the piece's own answer; the thickness still doesn't, as contacts and
   widening write it (F3, F7). A thickness typed on a return is still dropped when the return
   goes (the old engine refused); telling it apart would need where each thickness came from.
2. A height the jog copied from its wall closes with it; once the wall's height changes, closing
   refuses until they match (as values do, and the old engine did).
3. The message stays ("This edit removes a physical piece with unresolved answers or records.");
   its wording goes with G6.

**Core.** `subject-divisions.js`: `wall_height` no longer excluded (one line and the JSDoc).

Tests: core 930, 855 pass, 75 todo, 0 fail; lint and format clean.

- `building-plan-derived-return-answers` (new, 9): both drag modes, both returns (W2.1 between
  the rooms, W3.2 at the open end), a height or a note; a copied height, then the wall's height
  changed. The 3 retiring height cases and the copied-then-changed one fail on S1's code; the
  notes and widen's W2.1 (Room 2 stays notched, F7, so the return stays) pass there.
- `jogs:155` (×2) picks the return on the derived plan (the old `junction` marker is gone): fails
  on S1's code, passes now.
- `reconciliation:260` picks the derived return (exterior): a rewrite, not G7 (its answer is a
  value, which already refused). G7 counts 2 tests.

Headless on the page (a saved state, `captured/state-g7-jog-height.json`, and the steps by hand:
the drag in the Bedroom's entry, Height in W3.2's entry): dragging the shared wall back refuses in
the status line, W3.2 outlined; the plan keeps W3.2's height. The entry's Reset clears the height,
and then the jog closes; typing 3 (the floor's height) keeps it as W3.2's own and still refuses.

Hand-tested 2026-12-02: works (the state, then from scratch; Reset lets the jog close). Asked
during the test: why a separate W3.2 can't keep its own height. It can while it exists; only the
0.60 m return that the drag removes refuses. Commit: core `47cce3c`.

### G8: not a gap, R1 (2026-12-02, committed)

The triage read "Room 2 reshaped" into the drag; it was the test's setup. Setting the floor's
interior walls to 0.5 moves Room 2's top from 3.2 to 3.5 on both engines (the shared wall grows
towards it). The drag (the Bedroom's own south piece, W3, 0.6 m outward beside Room 2's west wall)
follows R1 (item 3): Room 2 holds; the Bedroom's face reaches 3.6 for x 0 to 2.5 and its jog lands
at x 2.5, 0.5 m (the interior width) from Room 2's west face; the two share 0.1 m (W8.1, 0.5 m).
The old engine refused (`wall_clearance_conflict`). It is the mirror of
`derived-face-contacts:151` ("an exterior portion returns across an interior-500 junction"), and
the same before S1 with the derived engine on.

**Core.** `reconciliation:634` rewritten (`fee66d0`): the drag applies, Room 2 holds and gains only
the contact's end (3, 3.6), the Bedroom's outline, the 0.5 m contact; one drag or two give the same
plan. Core 930, 856 pass, 74 todo, 0 fail.

Seen on the page (`captured/state-g8-interior-500.json`, then a few drags; saved as
`state-2026-12-02T10-00-10-300Z.json`, the same plan as one drag, valid): the 0.60 m return can't
be clicked and looks thick. Core's derive shows why: the part of the dragged face the drag can't
take is caps, (3, 3) to (2.5, 3) of W3.1 and the return's upper 0.5 m (2.5, 3) to (2.5, 3.5) of
W8.1; only its last 0.1 m is a row (W8.1). By F4′ a cap has no row, so a click finds nothing. The
material behind them is the corner where the two 0.5 m walls meet (the state sets interior walls to
0.5). Recorded under "A drag's leftover" (queue item 3), with a candidate: a click on a cap selects
its source wall.

### G13: a created room seats as a moved one (2026-12-02, hand-tested, committed)

Diagnosed with exterior 0.4, interior 0.2 and a second room 0.4 m away (where the first room's
wall already is): drags and moves join (the face lands at the shared width; "Keep previous
values?" under `ask`), and the canvas's drawn room joins too (it sends `attach: true` with a
0.25 m tolerance). Only a `create_room` without `attach: true` (as the tests send it, and an AI
or another host could) didn't seat: two 0.4 m exterior walls in one band. The old engine did the
same; its tests then ran `bind_faces`.

**Core** (`34f431e`): `create_room` seats unless `attach: false`, as `move_room`, with no tolerance
unless one is given (exact contact widths: the inherited one or the facing wall's current one).
Three conditions: `derive/room-commands.js`, `session.js` (the "Keep previous values"
re-preparation), `attachment-seating.js` (`seatsAttachedRoom`, unused since S1, goes with S2).

Tests: core 931, 867 pass, 64 todo, 0 fail.

- `building-plan-v2`: the 9 G13 tests run again and fail on HEAD's code; two find room A's wall by
  geometry (they read the old bind operation's `referenceFaceId`). "outside surface identity" is a
  rewrite only (its rooms are exactly the interior width apart, which already joined).
- `building-plan-derived-room-commands` (new test): a created room seats as a moved one does;
  `attach: false` places it as given. Fails on HEAD's code.

Found while diagnosing, recorded as G20 in the triage (to decide after the other gaps): at a gap
matching neither width (exterior 0.2, interior 0.4, a room 0.3 m away) two rooms' walls overlap in
material, accepted by both engines, unseen by validation and the clearance check.

Headless: the example loads, no page errors (the canvas's drawing path is unchanged). Hand-tested
2026-12-02: a room drawn next to the Bedroom still joins.

### G16: resize_room keeps an opening's distance from the end that stays (2026-12-02, committed)

`resize_room` on a room sharing no wall scales it into the new rectangle (`scaleRoom`,
`derive/room-resizes.js`) and moved its openings to their proportional place (the centre scaled).
Item 3's rule 4 keeps an opening's width and its distance from the end that doesn't move; rule 7
("unshared rooms scale as today") meant the outline: the old engine never scaled openings (it kept
the distance from the end that stayed, else the stored offset). A room sharing walls already
resized as face drags (rule 4). Who sends it: mobile (the resize gesture, "Set dimensions"; on the
old engine until S4), hosts and an AI; web and the CLI don't (their room-rectangle handles are off
with core's controller).

Agreed 2026-12-02: one end stays, the distance from it; both ends move, the proportional place (no
end to keep it from; the old engine's stored offset depends on the wall's 0 end, which nobody
sees); an opening that no longer fits refuses; rows still scale with the room.

**Core** (`dcd6577`): `openingStart` in `room-resizes.js` (298 lines: split before it grows).

Tests: core 935, 872 pass, 63 todo, 0 fail.

- `building-plan-derived-room-resizes`: its proportional test replaced by the four cases (left
  side, right side, both, height only) and the refusal; the left, right and refusal cases fail on
  HEAD's code, both and height only pass there (unchanged).
- `model:338` runs again (fails on HEAD's code).

Found: an opening that no longer fits refuses in the command without naming it, so the session
can't offer the "remove the opening?" confirmation face drags get; it reports
`opening_outside_wall`, "The opening does not fit. Move it or change the wall edit." (as on HEAD).
Candidate: name the opening in the refusal (small, with G6's refusal wording).

Checked through core (a probe of the four cases; nothing on the web page reaches it); mobile's
hand test at SW6.

### G4, diagnosed: two causes on slanted lines (2026-12-02)

The 24 tests: Room 2's north-west or north-east corner moved to y = 2.6 slants the shared wall by
about 6.8°, then the shared face moves 0.3 either way. Probed on the derived core and on the old
engine (worktree at `e3d0e09`). Square plans give the old engine's results and round-trip both
ways on the derived core; only slanted lines differ, by two causes:

1. **A growing room's jog is square to the moved line** (16 tests, +0.3: Room 2 pushes into the
   Bedroom). `planEnd` (`derive/face-plans.js`) runs the return along the other room's adjoining
   wall (`junctionReturn`, item 3's built rule 2, core `776f90a`) only when the room shrinks; a
   growing room gets carried-over rule 2's right-angle jog at the station. The old engine puts it
   on the Bedroom's east wall line (x = 5), one straight facade; the derived jog leans by the
   slant (1.2 cm over x = 5 at its foot, 2.4 cm inside at its head; about 15 cm at a 30° slant).
   Item 3 had recorded this difference for review at the switch.
2. **The following room's far end doubles back** (8 tests, corner 0 at −0.3 with `move_wall`).
   The Bedroom's line runs 0.22 m past the station to its corner at x = 2.8, along Room 2's
   corner. On a square plan that stretch is a cap (F4), so the end slides; here it was a wall:
   the cap test measured a candidate as a rectangle band, whose square end at an oblique concave
   corner crosses the room's own clear space (a 24 cm² triangle no wall covers). The end jogged
   and left the stub on the old line: a 0.2 × 0.3 m pocket inside three of the Bedroom's own
   walls, accepted by validation and M7. The same flaw left a staircase when Room 2's x = 5.2
   return was dragged back.

All 24 tests failed on one line, the helper `originalVertices` (old station markers).

Agreed 2026-12-02: **B1** (the cap test fixed) then **A2** (the old engine's return in both
directions: a shrinking room's jog outside the other room's adjoining wall, as now; a growing
room's on its room face, so the jog continues that wall), as two units, G4a and G4b.

Asked at the same time: typing a diagonal wall's run and rise (its projections) is D11, step 6
(queue item 2). Found, not a gap: a slid corner dragged out and back (corner 1, +0.3 then −0.3)
doesn't return on either engine. The shared wall meets the Bedroom's top at 6.8°, so 0.3 m of
drag slides that corner 2.5 m; back, those 2.5 m are the Bedroom's own wall beyond the station,
so the end jogs. Left for a round on slanted plans.

### G4a: caps at a slanted corner (2026-12-02, hand-tested, committed)

Found while prototyping B1 and agreed with screenshots: after a slide, the moved line's old station
lands at its perpendicular image (2.988), splitting the stretch beyond the contact (3.024) in two;
the far piece only touched a cap, so it found no source and stayed a wall, and the vertex between
two caps stayed. The same in the captured meander draft (the normalization fixture): W3.2, a
0.128 m remainder inside Room 2's corner block, split from its cap by an old engine's station.

**Core.**

- `caps.js`: coverage ignores a band's part inside its own room's clear space (on a square plan it
  has none). A covered stretch whose only neighbours on its line are caps takes the source of the
  cap next to it, pass by pass; the first pass is the old rule, so existing caps keep their
  sources.
- `room-stations.js`: a vertex between two caps of one source is removed.
- `stored-rows.js`: `capOf` takes a run of caps of one source covering an edge.

**What changes.**

- After the slanted corner move, the Bedroom's two stretches along Room 2's corner are caps (two
  short rows fewer), as on a square plan.
- Room 2's side dragged away under `move_wall`, or the Bedroom's side dragged towards Room 2 under
  `widen`: the Bedroom's corner slides along Room 2's west wall (x = 2.8) to its outer corner, the
  old engine's outline (the old engine leaves the pocket in the second case).
- Pushed 0.3 into the Bedroom and back (`move_wall`): both rooms return; corners keep their ids,
  the Bedroom's two stations are placed again (one passed by its corner sliding back, built rule
  5; one moved off the contact's end with its line).
- Dragged away and back: the Bedroom returns; Room 2 keeps a station at (5.012, 2.841), from its
  non-square return collapsing: G4b, where growing returns become non-square too.
- The normalization fixture: W3.2 is a cap, 21 walls → 20.
- Item 3's corpus (800 distinct floors, 1008 caps on HEAD): 32 floors gain caps, none loses one;
  21 at oblique corners, 11 runs of caps (W3.2's family, and a square notch where a 0.2 m stretch
  with no subject was written as a new wall). The 10 readable captures write back the same.

Tests: core 939, 884 pass, 55 todo, 0 fail; format and lint clean.

- `building-plan-derived-oblique-caps` (new, 4): the caps after the slanted corner move; the
  Bedroom's outline after Room 2's side dragged away (`move_wall`) and after its own side dragged
  (`widen`); pushed and back, both rooms return. All four fail on HEAD's code, as do the rewritten
  tests below.
- `junctions:149`: Room 2's corners found by id; corner 0 at −0.3 (×8) runs again, with the
  Bedroom's outline. The +0.3 variants (×16) now assert G4b's jog on x = 5 and stay `todo` (G4b).
- `normalization` (3): 20 walls and 34 wall views.

Headless: through the canvas controller with the page's policy (`widen`), on
`captured/state-g4a-slanted.json` (the example with Room 2's corner at (3, 2.6)): the Bedroom
lists 6 walls (the two stretches along Room 2's corner have no rows); its W3.1 dragged 0.3 m
towards Room 2 gives the outline above, 7 walls (W2.1: its east wall's end facing Room 2's
x = 5.2 jog). `state-g4a-slanted-after.json` is that result. Both open on the page, no page
errors.

Hand-tested 2026-12-02: works (the capture, the drag, W2.1 created). Seen, minor, for later: the
selected 0.075 m W2.1 shows a small mark to the right of its grip, and its label ("W2.1 · plaster:
none") is cut off on the left. Commit: core `079cc2d`.

### G4b: a growing room's return continues the other room's wall (2026-12-02, hand-tested, committed)

A2 as agreed. Prototyped first: A2 alone gave the old engine's outlines, but dragging back made the
return slide shut instead of closing like a step, and the moved station landed 3.6 cm off the
contact's end (it moves square to the slanted wall while the Bedroom's corner moves along x = 5):
an extra vertex where G4a had made pushed-and-back exact. Agreed 2026-12-02: fix that in G4b
(option 1), with `boundary-edits.js` (297 lines) split first.

**Core.**

- Extraction, a pure move (its own commit): `derive/stretch-ends.js` (new) holds `leavePassed` and
  the four end reconnections (slide, bend, jog, shift) of `moveRoomStretch`, on the stretch's
  working state; `boundary-edits.js` 297 → 161 lines.
- A2 (`face-plans.js`, `junction-allowance.js`): `junctionReturn(…, onRoomFace)`. A shrinking
  room's return stands outside the other room's adjoining wall, as before; a growing room's on
  that wall's room face, so its own wall continues it. It may stand short of the contact's end (by
  up to the wall's width).
- A contact's end follows the other room's corner along the line (`cornerFollow`: Δ·(d·t)/(d·n),
  d the other room's adjoining wall; zero on a square plan), so the moved station lands at the
  contact's end, not its square image.
- Closing a return along another wall (the moved line back on the parallel line beyond it) works
  as closing a step: the return goes and the stretch regained continues the line beyond.
- `stretch-ends.js` (`leaveAroundReturn`): moved vertices a return's top reached or passed leave
  the line, and so do automatic stations kept between the stretch's end and a return's foot.
  `boundary-rebuild.js`: a regained stretch that reads back past the old line's end belongs to the
  nearest edge there.

**What changes.**

- Room 2 pushed 0.3 into the Bedroom (either corner moved): its return lies on x = 5, the old
  engine's outline. Pushed further or partly back, it slides along that line.
- Pushed and back, dragged away and back (`move_wall`), and the Bedroom's side out and back in an
  entry (`widen`): both rooms return; G4a's leftover station at (5.012, 2.841) is gone.
- Item 3's comparison (351 drags of the old engine, replayed): 8 more face drags give the old
  engine's outlines (the slanted re-edits, 297 to 390), 217 of 265 in all; corner drags and
  refusals unchanged.
- A slid corner out and back (corner 1) still doesn't return ("G4, diagnosed"); the Bedroom's
  return there now runs on Room 2's west wall line.

Tests: core 943, 904 pass, 39 todo, 0 fail; format and lint clean. The extraction alone: 939,
884 pass, 55 todo, as HEAD.

- `building-plan-derived-oblique-returns` (new, 4): the growing return on x = 5; a return short of
  the contact's end leaving nothing of the old line; a further push or pull sliding along it; dragged
  away and back, and out and back in an entry, both rooms returning. All four fail on HEAD's code, as do the 16 junctions variants.
- `junctions:149`: the 16 +0.3 variants run again (G4b). G4a's pushed-and-back test passes as
  before.

Headless: through the canvas controller with the page's policy (`widen`), on
`captured/state-g4a-slanted.json`: Room 2's W3.1 pushed 0.3 m into the Bedroom makes its return
W5.1 on x = 5 (2.538 to 2.84). `captured/state-g4b-pushed.json` is that result; on the page Room
2's entry lists W5.1, no page errors. The drag back in an entry is the new test's last case.

Hand-tested 2026-12-02: works (Room 2 pushed, further and partly back, back to the start; the
Bedroom's side out and back). Commits: core `0190dd0` (the extraction), `d89f946` (G4b).

### The slanted round (G4), surveyed, fixed and committed (2026-12-20, 2026-12-21)

Roadmap chunk 4's first part; the survey and the open points are in the harness's
`diagonals/README.md`. In one sentence: with Room 2's north-east corner raised to (8, 2.6), the
shared wall pushed 0.3 m into the Bedroom and dragged back leaves the Bedroom's W3 0.47 m long
(it was 2.99 m), a 2.5 m W3.3 and a 0.3 m step W3.2, because the Bedroom's line bends 6.8° where
the shared wall ends: out, that bend slides as a corner; back, the dragged stretch steps. The
drags the other way refuse on that plan; the north-west variant returns everywhere since G4b.
Chunk 6 (a drag's leftover) is a different cause; the survey's sweep found three of its cap
leftovers, square plans included.

Fixed (aligned 2026-12-20, option B): the bend where a shared wall ends acts as that wall's end.
A stretch moved up to it ends as at a straight station: the shared wall's stretch with a return
along the other room's wall, the room's own wall beyond it with a step square to it (core
`contact-bends.js`). A short drag (2 cm) still slides the bend. The first hand test (2026-12-20)
found four more, fixed with it:
- A room growing into the other squares its corner up where the contact ends (it left a 12 mm
  W3.3 beside the return).
- The Bedroom's W3 stepped up and dragged back past its start closes the step at the bend and
  goes on as a direct drag (it slid along W3.1, shortening it until the Shared door's question).
- A drag back within 0.15 mm of a stop lands on it (`drag-stops.js`): the web's point rounding
  made such drags refuse with a thickness mismatch, square plans too.
- The snap no longer holds a shared wall's face with the other room's faces in line with that
  wall's far face: the Bedroom's W3.1 needed Alt to go into Room 2.

The cap leftovers, and with answers a 12 mm W5.1 after a 0.1 m push, stay in chunk 6 (a `todo`
in core's `building-plan-derived-oblique-rounds`). Tests: core 1230, 1228 pass, 2 todo; the
corpus of 800 floors and item 3's replay unchanged; web 726, CLI 375, mobile 205. Hand-tested
2026-12-21: works. Commits: core `fac50b2` (G4 with the first three), `30f046e` (the snap). The
public docs need no change.

### D11: typed run, rise and angle on a diagonal (done 2026-12-21)

Roadmap chunk 4's second part; the survey and the open points are in the harness's
`d11/README.md`. What: a diagonal room wall's, free wall's or beam's run and rise (its two
right-angle projections) and its angle, typed on the canvas, through one combined core command
(today the same edit takes a corner move and a parallel move). Not in it: a corner-to-corner
diagonal measurement (magicplan's "Set Diagonal").

Decided 2026-12-21: **the run and rise are along the plan's x and y**, for all three kinds (a
free wall or a beam often has no neighbouring wall to measure from). The rest was aligned on the
mockup below: the user agreed to all 14 recommendations (2026-12-21).

Mockup 2026-12-21: https://claude.ai/artifact/DeMswAHfwn8159GZHGn13v ("Run, rise and angle
(D11)", private; sources in the harness's `d11/mockup/`). A live board (A1 on c1's Room 2 top
wall and on a free wall: click a pill, type, Tab), the placements A1–A3, the angle references,
what each typed value moves (c1 numbers), and a table of 14 points. Decided 2026-12-21 (the
user agreed to every recommendation, points 1 to 14):
- **Placement A1:** while a diagonal is selected, a dashed right triangle from the kept end,
  inside the room (on a free wall or beam its run leg starts at the kept end), with run, rise and
  angle pills on it. Not chosen in the mockup: A2 dimension lines outside (they cross the
  neighbour), A3 values under the canvas (off the plan).
- **Labels and keys:** numbers only; projection pills dashed; the open field tagged (Run · x,
  Rise · y, Angle · from x). Tab: length → run → rise → angle, round again; Shift+Tab back.
- **Ends:** T3 for all four values, same marks; G37's bend and T4's split points stay.
- **What moves:** a typed run keeps the rise, a typed rise keeps the run; the diagonal turns about
  the kept end, the wall beyond slides parallel, a neighbour on the shared wall follows (c1: rise
  0.600 → 0.300 takes the Bedroom's W2 from 2.759 to 2.880).
- **Angle:** from the run (the plan's x), 0° to 90°, its arc where the run leg meets the wall; a
  typed angle keeps the length. Alternatives shown: nearer axis (flips at 45°), the corner's inside
  angle (no corner on free walls and beams), a bearing (needs a direction and a north); keeping
  the run.
- **Run or rise 0:** allowed, it straightens the wall; negative refused.
- **Side, not piece:** one triangle per side, corner to corner; pieces between stations keep only
  their length pills (c1's Room 2 top side has two stations along it).
- **Elements and hosts:** room sides, free walls, beams; a wall-to-wall beam read-only;
  clearances unchanged. Web all of it; the CLI preview has no typed lengths, so D11 stays out with
  them (form0-docs-zudoku to say so); mobile with step 5. One core command by ids, like
  `set_length`, with G37's reach guard.
- **Laser meter (a note):** every field goes through the same edit call and takes a number with or
  without its unit, ended by Enter or Tab; a meter measures true lengths, so it feeds the length
  pill.

Build plan, decided 2026-12-21 (the user agreed to both recommendations and the units): `set_length` takes exactly one of
`length`, `run`, `rise`, `angle` (degrees from the plan's x); core runs a typed run, rise or angle
as today's two edits in one preview (`set_length` along the side, then `move_corner` along the wall
beyond's line), with no `derive/` change. `d11/probe-d11-compose.mjs` gives the mockup's c1
numbers exactly (W2 2.732, 2.880, 2.644). Units: core's command (room sides, free walls, beams),
then the web's triangle and pills, one hand test, separate commits; then the docs.

Core unit built 2026-12-21 (uncommitted; waiting for the web unit and one hand test):
`slope.js` (`buildingPlanSlope`, exported: a line's run, rise and angle, null within half a
millimetre of x or y; `slopeTarget`), `slope-commands.js` (`resolveBuildingPlanTypedLength`: one
value of `length`, `run`, `rise`, `angle`; a room side's chain), `linear-length-commands.js`
(`resolveLinearSlope`: a free wall's or beam's free end moves; both ends resting, refused),
`length-commands.js` (the reach check reads run, rise and angle; `locateEnds` exported), the
session (a chain only a typed command makes, its steps in turn on one candidate, a length step
resolved on the plan the step before left, the other order if refused, "Keep previous values"
prepares it again from what was typed), `derive/derived-edit.js` (the self-facing check reads a
chain's steps) and `derive/entry-return.js` (a chain counts as a drag), neither touching how a
floor is derived, so no corpus check; five refusal sentences in fr/it/es. Order found while
building (`d11/probe-d11-compose.mjs`, `ORDER=turn`): **turn first** (the corner along the wall
beyond's line, then along the new line), else slide first: with Room 2's left corner moving
(run 4.5), sliding first left the Bedroom a 6 cm step and a leftover slant at x 3.5, turning first
one clean slant; with the Bedroom's bend kept (its default end), turning first is refused
(`wall_clearance_conflict`) and sliding first lands. Test first: `building-plan-set-length-slopes.test.js`,
10 tests, all red before. Core 1246 (1244 pass, 2 todo, as before plus 10); format and lint
clean. Sweep (`probe-d11-sweep.mjs`, every whole diagonal side of c1 and c0, each end kept, run
±0.3, rise ±0.1, angle ±3°): every applied value reached; refused only by the plan (c1: the bend
moved, 6; the shared door's cut question, 2; Room 2 into the Bedroom, 1; c0: `uncovered_edge` once,
the Bedroom's notch wall moved 0.3 out). Neighbours: with the Bedroom's slanted side typed (bend
kept), Room 2's straight top wall steps where it stops being shared (inherent: its own W5 stays),
and some values leave a few-cm kink by the Bedroom's corner or the step at the old shared end
(x 5.0): the same as dragging that corner today (G4's family, chunk 6), not new with D11.

Core fix found while building the web unit (2026-12-21, uncommitted, in the core unit): a free
wall with a door or window took its chain's first piece for its length (`.find(kind ===
'length')`; the whole length follows the chain), so a run typed on a free wall resting on the
room's wall at its far end moved that end. Now its whole length decides. Test first (red: applied,
not refused); core 1247 (1245 pass, 2 todo).

Web unit built 2026-12-21 (uncommitted; waiting for one hand test with the core unit):
`slope-lengths.js` (pure: the triangle from the kept end, its right angle on the room's inside or,
on a free wall or beam, below the run from the kept end; the three values keyed from the side's
length's key, `group`, so Tab goes length → run → rise → angle and round, and from any other
length skips them; where the pills stand; an angle's text, one decimal and °, typed with or without
it), `draw/slope-triangle.js` (the dashed legs, the arc, the right angle's square, the pills with a
dashed border; the value typed solid in the accent, the values it changes in the accent),
`LengthEdit` with a `measure` (the command carries `run`, `rise` or `angle` in place of `length`;
an angle parsed in degrees), `length-typing.js` (a pill's value from its dimension, the field told
which measure is open), the field's tag over it ("Length", "Run · x", "Rise · y", "Angle · from
x"; a plain length has none), `length-pills.js` (Tab's ring; a value's change read from its own
value), the canvas (`planLengths` gives the selected diagonal room row's, free wall's or beam's
triangle; `drawSlope` draws it after the lengths). Finding while driving it headless: in a room the
selected row's own chain stands inside the room too, so the run pill met the side's whole length
and the angle's met the door's gap; each pill now slides along its own leg, within it, to the
nearest spot clear of the pills drawn before it (else stays). Tests first: `building-plan-slope-
lengths.test.js` (10), `building-plan-slope-typing.test.js` (5: a run, a rise, an angle in degrees,
not an angle, Tab; a beam's rise), the field's tag (1). Web 742 of 742 (127 files) on local
core; CLI 375, mobile 205; format clean. Headless on c1 (`d11/web-slope.mjs`): the bottom-right
Bedroom's slanted top row selected, run 5.00 → 4.5, rise 0.60 → 0.3, angle 6.8° → 10 give core's
numbers (the top-left Bedroom's W2 2.732, 2.880, 2.644); Tab run → rise → angle → length → run;
Esc puts the plan back.

Hand-tested 2026-12-21 (the user: "Everything works, we can commit"); committed core `76a3b54`,
web `32ec5ee`. Open (the user, at the hand test, for a short discussion): with the bottom-right
Bedroom's W3.1 selected everything shows, but it is packed (the side's length, the run, rise and
angle, the gaps either side of the door and its width); all of it is needed, so the question is
whether it can read more easily. The docs commit waits for that.

Decided 2026-12-21 (the user, no mockup): **quieter at rest, full when used.** The triangle and
its pills are drawn quieter until one of the side's values (its length, run, rise or angle) is
hovered or typed, then at full strength; nothing hidden, A1 unchanged. If that is still too
packed, the next step is the triangle only on demand (shown while the side's length is hovered or
typed, Tab reaching run, rise and angle). Options weighed: a split by selection (the wall its
shape, the door its gaps; changes S9 for every side) and the triangle outside the room (crosses
the room next door on a shared wall; reverses A1).

Built 2026-12-21 (uncommitted, waiting for the hand test): `slopeInUse` (`slope-lengths.js`: one
of the side's own values under the pointer or typed; read-only values never), the triangle's
legs, arc and square at rest 0.75 px at 55% (1 px in use), its pills' values muted with a fainter
dashed border (`drawPill`'s `quiet`). Tests first: `building-plan-slope-triangle.test.js` (2) and
one in `building-plan-slope-lengths.test.js`, red before. Web 744 of 745 (the one,
`worker-diagnostics.test.jsx`'s numeric setters, an engine worker terminated under the full run's
load; 32 of 32 alone, twice). Seen headless on c1 (`d11/web-slope.mjs PIECE=0 AT=0.9`, W3.1
selected beside its door): the door's gaps and the side's 5.036 read first, the run, rise and
angle behind them; full again with a value open.

Hand test 2026-12-21: still too evident. The user asked why clicking 5.036 with only the room
selected (no wall row) shows no run, rise or angle (as built: A1 shows them for a selected
diagonal row only), and proposed showing them only when a diagonal's length is opened (option 2's
direction).

Decided 2026-12-21 (the user agreed to all five points; A1 changed): **run, rise and angle only
while a diagonal's length is open.** (1) Opened by a click on a diagonal whole side's length, or
Tab into it, whether the room or the wall row is selected; a free wall's or beam's the same; not
on hover (pills appearing under a moving pointer; no hover on mobile); a piece's length never.
(2) While open, as hand-tested: the triangle at full strength, its values clicked or reached by
Tab, Enter or Esc closes it with the field, and it stays up after a Tab-apply for the next value.
(3) The quieter style goes (never seen at rest). (4) Accepted: run, rise and angle aren't seen
without opening the length, so never on a view-only canvas or a read-only diagonal (a beam wall to
wall). (5) A1 now reads "shown while the diagonal's length is open" instead of "shown when the
diagonal is selected"; where it stands, its look, the tags and the end marks stay. The laser
meter is unaffected (it feeds the length pill, which opens the triangle).

Built 2026-12-21 (uncommitted, waiting for the hand test; the quieter style dropped, never
committed): `slope-lengths.js` `slopeShownKey` (the field's length, else the one Tab or a pressed
pill opens next, so the triangle stays up between two of its values), `roomSlopeFor` (any
diagonal whole side of the room whose length or values that key names, the room or a row
selected) and `elementSlopeFor` (a free wall's or beam's), in place of `selectedSlope` and
`elementSlope`; the canvas's `drawSlope` asks for the triangle only then; `draw/slope-triangle.js`
loses its read-only option (only a typeable length opens it). Found while driving it: while a
length is typed no other pill is hovered (step 4), so the triangle's pills, shown only then, had
no hover cue; `length-pills.js` `slopeSiblingAt` hovers the diagonal's own pills while one of them
is typed (the text cursor and ring), other lengths as before. Tests first: `building-plan-slope-
lengths.test.js` (`roomSlopeFor`, `elementSlopeFor`, `slopeShownKey`), `building-plan-slope-
typing.test.js` (now opens the length first, the room selected, no row; none at rest; the hover;
gone with its field). Web 745 of 745 on local core; format clean. Headless on c1
(`d11/web-slope.mjs`, the room selected; `ROW=1 PIECE=0 AT=0.9` W3.1 beside its door): at rest W3.1
reads as before D11 (the door's gaps and width, 5.036); 5.036 opened shows the triangle; run 4.5,
rise 0.3, angle 10 give core's numbers; Tab run → rise → angle → length → run.

Hand-tested 2026-12-21 ("it works now"). The user then asked whether the other lengths could fade,
more than the dropped quieter style did, while a diagonal's length is open. Committed web
`895b302` (the open-length trigger), then decided 2026-12-21 (the user agreed to the three
points): **the other lengths fade while a diagonal's triangle is shown**, to about 30%, pill and
line together; the open diagonal, its triangle and the lengths the typed value changes (in the
accent, 4e-0) stay at full strength; faded pills stay clickable (a press applies the open value
and opens that one, as today). Only while the triangle is shown: typing a straight length (step
4, hand-tested) is unchanged; one rule for every typed length was weighed (consistent, but it
changes approved behaviour on a screen that isn't packed).

Built 2026-12-21 (uncommitted, waiting for the hand test): `draw/dimensions.js` takes `faded` per
length (line, pill and value at 30%; not while it changes or is typed), `slope-lengths.js`
`slopeFades` (every length but the shown diagonal's own and its values), the canvas works out the
shown triangle (`shownSlope`) before drawing the lengths, then draws it (`drawSlope`). Tests
first: `building-plan-faded-lengths.test.js` (3) and one in `building-plan-slope-lengths.test.js`,
red before. Web 749 of 749; format clean. Headless on c1 (`d11/web-slope.mjs ROW=1 PIECE=0
AT=0.9`): with 5.036 open the door's gaps and width and the piece's 2.998 fade behind the
triangle; with run 4.5 previewing, what it changes (0.618, 0.520, 2.495, 4.54, 4.50, 7.6°) stays
full in the accent, the rest (0.90, 3.00, 3.60) faded.

**Done 2026-12-21** (hand-tested: "it works"): core `76a3b54`; web `32ec5ee` (the triangle and
pills), `895b302` (only while the length is open), `3140dfa` (the other lengths fade); docs
form0-docs-zudoku `fabd43c` (the CLI live-preview page, in four languages: the preview draws no
lengths, so none can be typed there; the React renderer types a length, and a slanted wall's,
free wall's or beam's run, rise and angle). The web canvas's typed lengths have no docs page yet
(the full docs review, roadmap chunk 13). Found writing them: the Italian live-preview page lacks
two paragraphs the English, French and Spanish ones gained (refused edits and the plan's problems
list, 31e501d; doors and windows, 80baa9e and d1f0aec), so it is behind since those commits.
Backfilled 2026-12-21 (form0-docs-zudoku `1f9e647`, labels from the CLI's Italian locale); no
other page of those commits lags in any language. Mobile gets D11 in step 5.

Surveyed 2026-12-21 (core `30f046e`; details and probes in `d11/README.md`):
- Today the web types a diagonal's true length only (its direction kept: the corner slides along
  it, the wall beyond moves parallel). The CLI preview has no typed lengths at all, and mobile has
  none until step 5.
- A typed run or rise is today, in general, two edits: the wall beyond moved parallel to meet the
  new corner, and the diagonal turned about the kept end. `move_corner` alone along x turns the
  wall beyond about its far corner, so it stops being square (not T3). A shared diagonal turns its
  neighbour's side too, as a drag does. A free wall's or a beam's free end just moves.
- **G37 (found, a G4 regression).** In one sentence: on the c1 plan, typing a new length for the
  top-left Bedroom's slanted W3.1 (2.33) leaves it 2.026 m and steps its bottom-left wall W3 down
  36 mm instead. `set_length` moves the wall beyond the bend (W3) parallel and expects the bend to
  slide; since G4 (option B) the bend is the shared wall's end, so W3 steps at it. Before G4
  (`7ff02b1`) the typed value landed. With the bend kept, it lands.

### A drag's leftover, surveyed (2026-12-21, proposal agreed)

Roadmap chunk 6. In one sentence: a wall dragged out and back can leave the wall next to it
shorter, with a stub at the corner that can't be clicked; and once walls have answers, a small drag
can ask about a wall that isn't going away. Survey, probes and numbers: the harness's
`leftover/README.md` (core `76a3b54`).

Causes:
1. The stub: a stretch covered by another wall's end becomes a cap (`caps.js`) before the rule that
   joins alike walls in line runs, so it can't rejoin the wall it came from.
2. The false question ("W3.1 lies inside W2 and is no longer a wall of its own") and the 0.2 m
   leftover row of 2026-11-23: the cap test never asks whether the wall goes on elsewhere. This is
   rule (b), reverted then.
3. Why rule (b) was reverted: a step beside a cap is placed again from the shared wall's end when
   that wall moves (`face-plans.js` `planEnd`), so it jumps 0.2 m. It happens without answers too.
4. Identity: the shared wall counts for its first room only, so it can come back renamed; a cap that
   is a wall again starts blank; a corner dragged back takes a station's marker, and typing that
   side's length is then refused.
5. The canvases' hit test ignores a row's caps, though the highlight covers them.

Agreed 2026-12-21, in units A (1 and 4), B (3, then 2), C (5) and D (6), without undoing the
diagonal work (G4, G37, D11): (1) a covered stretch in line with an outside wall of the same room, alike and with no
Split between, is part of that wall; (2) rule (b) again; (3) a remaining step stays where it stands,
built before (2); (4) the three identity fixes; (5) a click on a cap selects its wall, on web and
the CLI together, mobile with its canvas; (6) a drag past the start closes at the start and goes on
as a direct drag, its own unit; (7) corner drags that can't be dragged back, logged as their own item.

**Unit A, done 2026-12-21** (hand-tested; core `2119420`). In one sentence: a wall dragged out and back
now leaves the plan as it was, the walls beside it with their full length, names and answers.
- A covered stretch in line with an outside wall of its room joins it on write-back, when it has no
  answers of its own beside that wall and the wall is no thicker (F4 amended;
  `derive/covered-stretches.js`, `caps.js`). Beside shared walls only, it stays a cap.
- A stretch the edit uncovers goes to the wall it goes on from, whatever that wall holds. First
  tried: back to the wall that covered it; on the slanted plans that gave W5's end to W3.1.
- A shared wall counts for both its rooms when walls join (`subject-joins.js`).
- A corner landing on a station that lay straight on its line stays the corner
  (`boundary-rebuild.js`). The bend where a slanted shared wall ends isn't straight, so it stays
  (G4, G37), as a Split point does.

Tests first: `building-plan-derived-drag-leftovers.test.js` (19 with the slanted file's failed
before); G4's two `todo`s are plain tests now, its helpers in `tests/helpers/example-rounds.js`.
Core 1259, no todo; web 749, CLI 375, mobile 205. Wide sweep, 960 rounds each: 870 to 956 return
without answers, 776 to 918 with (left: c0's four, and unit B's 38 questions). G4's sweeps: every
round returns. The 800-floor corpus: 9 floors change, the 9 surveyed. Item 3's replay: 8 more drags
give the old engine's walls, none fewer. The slanted drags on the web page: the same log as G4's.

Found, not changed (its own small item, after unit B): with a **Split on W5**, W2 out 0.3 m and back leaves a 0.3 m W3.2,
on HEAD too (0.1 m now returns). A wall that touches a Split never joins a neighbour again, even at
its other end. Lifting that outright fails 5 tests and changes 20 corpus floors.

**Unit B, done 2026-12-21** (hand-tested; core `ebe4e59`). In one sentence:
a small drag no longer asks about a wall that isn't going away, and a step in a wall stays where it
stands when the wall beside it moves.
- *The step first (point 3).* With the top-left Bedroom's W3 out 0.3 m and then in 0.6 m, moving
  W3.1 moved W3's step from x 2.8 to 3. A step that remains is now placed at the end of the moved
  line, so the covered stretch before it moves with that line (`face-plans.js` `planEnd`). An
  outward step stands farther only where the other room's wall would reach it (`clearStation`,
  `junction-allowance.js`). Beyond a slanted shared wall's bend the step slides on its own line
  (`standingStep`, `contact-bends.js`): before, W3 lost its step there and came out tilted. Corner
  drags are as they were.
- *Then rule (b) (point 2).* A covered stretch whose wall goes on elsewhere in the same room is a
  cap and loses nothing, whatever that wall holds: no question, no copied wall
  (`wallGoesOn`, `covered-stretches.js`). The question stays for a wall that really ends up inside
  another.
- *A stretch with other answers stays a cap* until the wall that left it takes it back
  (`wasCapOf`). First tried: recognise such stretches from the plan before the edit. That broke
  option b of 2026-12-14 (a wall's inspection record spread over its neighbour), so it was removed.
- Decided rules kept: option b (W8.2/W5.1), F4, C2. Three tests that described the old leftover row
  now describe the agreed result (`plaster-surfaces`, `room-sides`).

Tests first: `building-plan-derived-standing-steps.test.js` (new, 16, on the square and both slanted
plans, and under `widen`, the canvas’s policy), four more in `…-drag-leftovers`, one in `cap-answers`.
Core plan tests 1280, web 749, CLI 375, mobile 205. Wide sweep with answers: 918 to 956 of 960
return, questions 38 to 0; without answers 956, as before. Steps moved by the shared wall (720
cases): exact returns 396 to 552, none worse. The corpus: no floor changes against unit A. Item 3's
replay: one more drag as the old engine. The diagonals: G4's sweeps all return, G37 and D11's tests
pass, and the slanted drags on the web page give the same log as G4's.

Known, not changed:
- On c0, W5's step leans over the end of the Bedroom's W2. When W3.1 moves away from the Bedroom,
  W2 gets longer and the step moves 12 mm per 0.1 m to clear it. Before, when the Bedroom's side was
  dragged, it stayed and W2's end was cut to 188 or 176 mm instead of 200, and 0.45 m was refused.
  After W3.1 comes back the step is 12 mm per 0.1 m off, before and now alike: the plan doesn't
  record where it stood (`c0-step-clear.mjs`). Not a regression; left as it is (the user, 2026-12-21).
- W3 down 0.4 m then up 0.8 m leaves its step at x 2.8, one wall left of Room 2's left wall W8, where
  a direct drag up 0.4 m puts it at x 3, in line with W8 (`step-aligned.mjs`; asked at the hand test).
  Not from this unit: the second drag keeps the step the first one made. Moving W3.1 used to jump it
  to x 3 by accident. **Unit D** settled it (core `1357060`: the drag closes at the start, then goes on as a direct one).
- On c1, W3's 0.19 m flat piece by the bend doesn't come back once W3.1 has gone up over it (23 mm),
  and W3 out 0.3 m then W3.1 down is refused, as before.
- When W3.1 passes the step's own line, the step has to turn over and can change ends, as before.
- With different answers, W5 reads 3.00 m after W2 in 0.1 m and the 0.1 m inside W2's end has no row
  (unit C: a click on it).
- *The pull back to a wall's own line* hides short drags on the page: at 97% zoom about 0.13 m, and
  0.33 m for W3 and W3.1 (0.2 m of wall band on top; `interaction.js`, not changed; Alt drops it).
- `caps.js` is 319 lines; the user: no split for now (2026-12-21).

**A wall with a Split** (surveyed, agreed and built 2026-12-21; hand-tested 2026-12-22, core `df7c668`). In one
sentence: once a wall had a Split, dragging the wall next to it out and back left a short extra wall;
now that piece joins its wall again.
- Cause: the write-back marks every wall touching a Split (`explicitPhysicalSeparation`), and
  `rejoins` (`subject-joins.js`) kept a marked wall apart at both its ends. The meeting point
  itself is already checked for a Split (`touching`), so the mark only mattered away from it.
- Rule (agreed): the mark no longer keeps apart a wall and a piece an edit divided from it
  (`dividedFromWallId`), or a piece this edit made; the wall it was divided from survives, so it
  keeps its name. The Split's two sides, and two settled walls side by side, stay apart as before
  (G1, G12, the normalization tests).
- It also helps without a Split: a wall dragged so far that more than half of its neighbour leaves
  (W2 1.9 m out and back, W3.1 answered) gave the neighbour's name to the longer piece (W5 came back
  as W5.1). 41 of 1024 long drags came back renamed, now 15 (`long-rounds.mjs`).
- Tests: `building-plan-derived-split-rejoin.test.js` (5, each failing before). Core 1285 plan
  tests and the rest, web 749, CLI 375, mobile 205 pass.
- Measured: a Split on every wall in turn, every wall out and back (`sweep-splits.mjs`, 8208 rounds
  now with c0 answered): no extra wall left (75 in the 6632 rounds measured before); the wide and G4
  sweeps the same; the replay the same; 6 of the 800 corpus floors change, each a 0.01 to 0.5 m stub
  joining its own wall, every Split kept. On the page: `web-split.mjs`.
- Other rules tried: lifting the mark (5 tests fail); by whether the piece existed (6 left on the
  square plan alone); by the rooms it faces (3 normalization tests fail, or 6 left).

**Names after a drag** (found with the Split item; built and hand-tested 2026-12-22, core
`cc4dfc7`). In one sentence: a wall could change name while it was dragged, or come back
with another one; now it keeps its name.
1. *More than half of a wall leaves and comes back.* W3.1 with an answer of its own, Room 2's left
   wall W8 right 1.5 m and back: W3.1 came back as W3.2. Cause: `keptPiece` gave the name to the longer
   returning piece, where the newer wall already stood, and `joinPieceSubjects` kept the wall that wasn't
   divided. Now the wall the other was divided from survives there too, as in the Split item.
2. *A portion dragged further than it is wide.* W1 split 0.5 m from its left end, that portion 0.7 m
   out: the dragged wall became W1.2 and its new side step took W1.1. Older than this chunk. Cause:
   `keptPiece` took the longest piece, and the new step's row copies the wall's identity. Now a step the
   edit adds (marked `step` in `run-edits.js` while the edit runs, never stored) comes after the
   wall's own rows, however long it is.
- Tests: `building-plan-derived-names-after-drag.test.js` (4, each failing before); the round helpers moved to
  `helpers/example-rounds.js`. Core 1289 plan tests and the rest, web 749, CLI 375, mobile 205 pass.
- Measured: a portion 0.3, 0.5 or 0.8 m wide of every wall dragged 0.4 to 1.1 m and back (`portions.mjs`,
  six runs): its step took its name in 172 to 184 of about 625 drags a run, now none, but for 3 on c0 (its
  0.4 m W8.1, below). Long drags without a Split: 15 renamed to 7. Replay: 12 drags closer to the
  reference, none further. The 800 corpus floors, the wide and the G4 sweeps: the same as with the Split item.
- `subject-divisions.js` is 315 lines (306 before): `retireSubjects` and its helpers could move to a
  file of their own. Not done, to be asked.
- Left: c0's 0.4 m W8.1 with a Split in it (a drag past a Split takes it along on that side, G1; or the
  portion is 0.1 to 0.2 m); walls that really go away while the drag is out (covered, or closed) and come
  back as new ones.

**The shared wall's side dragged 0.5 m or more into its room** (found 2026-12-22, a regression of unit A; fixed
and hand-tested 2026-12-22, core `668b69e`). In one sentence: with different answers on W3 and W3.1, dragging
W3.1's side 0.5 m or more into its room and back left W3 0.2 m short, and without them W3.1 came back as
W3.2; now everything comes back as it was.
- Under `widen` the shared wall widens up to 0.5 m; further, it becomes two walls. Before unit A the
  0.2 m beyond Room 2's left wall was a cap of the dragged wall and closed on the way back. Since unit
  A it is part of the dragged wall (2.2 m), and on the way back it stayed: a 0.2 m cap beside W3, or
  a 0.2 m W3.2 beside W5 from Room 2's side.
- *The leftover:* a covered stretch that the edit itself moved, whose wall goes on along the same line,
  is part of the wall it now lies in line with, whatever it holds (`movedWithWall`, `covered-stretches.js`; the
  edges an edit moves: `movedEdges`, `run-edits.js`, never stored). One that stood still while its wall left
  it stays a cap, as in unit B.
- *The name* (older than the chunk): when the walls part, W3.1 stays with Room 2's side (the room that didn't
  move). Without answers of its own that side joins W5, so the name was free and the new step took it. Now a
  wall divided from one that goes away in the same edit takes its label (`wall-labels.js`): the dragged side
  is W3.1, the step W3.2. With answers of its own, Room 2's side keeps W3.1 while the walls are apart.
- Tests: `building-plan-derived-divided-shared-wall.test.js` (4, three failing before; the fourth guards the last
  sentence). Core 1293 plan tests and the rest, web 749, CLI 375, mobile 205 pass. The Split, wide and G4
  sweeps, the 800 corpus floors and the replay: the same as with the names fix. On the page: `web-split.mjs`.
- Measured (`widen-parted.mjs`: three plans, five sets of answers, both sides, 0.5 to 2.3 m, back in one go or
  two): 270 of 480 came back before the chunk, 276 with unit B, 412 now; no leftover stretch and no rename is
  left. The other 68, all before the chunk too: on the slanted plans, Room 2's side with an answer on W3.1 or
  W5 leaves a kink (58), and c1's Bedroom side 1.9 m or more in can't be dragged back (10).
  Not diagnosed. Recommended: with the corner drags that can't be dragged back, after unit D, in this chunk.
  `long-rounds.mjs`: 837 to 852 of 1024, no rename or leftover left.
- First tried: counting the room's own row in `wallGoesOn` for every plan. It changed one stored floor of the
  800 without a drag, so the rule looks only at stretches the edit moved.
- Why it was missed: the wide sweep skips dragging a shared wall away from its room under `widen` (N3), and
  `long-rounds.mjs` was never compared with the core from before the chunk (`long-rounds-head.log` now).

**Unit C: a click on a covered stretch picks its wall** (2026-12-22, hand-tested, committed).
In one sentence: a stretch of wall that another wall's end stands against, such as the last 0.2 m at a room's inner corner,
looked like part of the wall but a click there selected nothing on the web, and in the CLI preview it could take the wrong wall.

- *The rule, on both:* a wall is picked along the line it lights up over (core's `extentPoints`), the nearest line first.
  So click, double-click, hover, drag, Pin and the locked canvas treat the stretch as its wall. Over 1137 stretches in the
  corpus each belongs to exactly one wall. No core change; core has a test of that invariant.
- *What stays on the row:* doors and windows (a click with their tool on a stretch places nothing; before, the CLI put the
  door on the nearest row, and the web let it start up to 6 px past the row's end), and beam and column snapping. "Add door"
  after a click on a stretch still uses the wall itself, at the row's nearest end when there is room.
- *The corner handle* still comes first within 9 px, so at a low zoom it takes the clicks on a short stretch.
- *Found while building, fixed with it:* a selected wall's end marks were drawn at the end of the stretch but pressed at the
  row's end (web); an unselected wall's end, whose mark isn't drawn, took presses meant for the wall beside it (both); the CLI's
  end marks reached 8 plan units (0.4 m) at any zoom, now 8 screen pixels as on the web; the pointer said "faded" where the
  click selects, over another room's wall behind a stretch (web). The CLI's red line now runs over the stretch.
- *Left as it is:* the CLI picks walls within 0.3 m at any zoom, those of the open room first.
- *Code:* web `wall-pick.js`, CLI `building-plan-wall-pick.js`; `findWallNearPoint` takes the line to test per wall. Mobile
  follows with its canvas. Checks and drivers: the harness's `leftover/README.md`, "Unit C". Committed: web `8ad77c1`, CLI
  `32e2d5c`, core's test `9966e0c`.
- *Asked at the hand test: Pin has no Undo.* A pin isn't an edit: it is never written in the record, and it goes when the entry
  closes or the floor changes. So after a drag and a pin, Undo takes back the drag and the pin stays; clicking the wall
  again with Pin unpins it. Left as it is for now (the user, 2026-12-22).
- *Asked at the hand test: is plaster drawn on these stretches?* Yes on the web (the CLI preview draws none), but see next.

**Plaster on slanted walls and their covered stretches** (2026-12-22, hand-tested, core `d5bc2c0`). In one sentence: with a slanted
shared wall, the plaster could stop short at the wall's covered end, or a whole wall's plaster could be drawn crooked.

- *The stretch:* it took the plaster of the wall beside it (D2: the neighbour in line first); at a slant, often a step with none. Now a
  room's covered stretch has its own wall's (the edge's `profile`), the wall a click selects there. D2 stays for corners and wall
  ends outside. With every side plastered differently, 16 of 222 stretches were wrong on the c0 plan, none on straight plans; over the
  corpus 29 of 1133 took another wall's, now none.
- *Found with it, older:* pieces "on one line" were joined by one end only, so a wall at a small slant was drawn level, on the line of a
  2 cm corner piece, up to 15 cm off the wall (7 of 28,000 pieces in the corpus). Now both ends count: none is off a wall.
- Core only (`plaster-surfaces.js`); display only, no geometry, nothing in the record. Tests: `plaster-surfaces` (every piece lies
  along a wall; the slanted case), `cap-extents` (each stretch's plaster is its wall's). Harness: `leftover/README.md`, "Plaster".

**W3 slides along the slanted wall when dragged up past its end** (the user, at the plaster hand test, 2026-12-22; not fixed). In one
sentence: on the plan with Room 2's top-left corner raised (c0), the top-left Bedroom's W3 (bottom left) dragged up past W3.1's left
end gets shorter and shorter, down to nothing, instead of keeping its length.

- *What happens:* W3.1's line is carried on to the left and W3 is cut where it meets it, about 0.4 m shorter per 5 cm: 2.80 m at
  0.60 up, 2.18 at 0.70, 0.51 at 0.90, then refused. On the square plan, and with Room 2's top-right corner raised (c1), the same drag
  keeps W3's length and leaves a step at its right end.
- *The way back isn't exact:* up 0.65 then down 0.65 is refused ("This edit would collapse a wall"); up 0.6, up 0.3, down 0.3
  leaves W3 3.01 m instead of 2.80. Undo works as usual.
- *The earlier fix:* G4's third point, the same slide on c1 with W3 dragged down. It covers a step that ends at the bend where the shared
  stretch ends. Here the step ends at W3.1's covered stretch instead, probably why it isn't covered (not diagnosed).
- *Since when:* the same on `76a3b54`, before chunk 6. On `7ff02b1`, before the diagonal work, the drag asked about the Shared door.
- *Nothing stops W3 at that corner:* a dragged wall is pulled only to walls parallel to it, to the floor below's corners and to its
  own start. W3.1 is slanted. Landing there by a typed distance (0.625) leaves a wall row that reads 0.00 m.
- *Agreed (the user, 2026-12-22), done with unit D:* W3 keeps its length and leaves a step at x 2.8 (x 3.0 since `e573e0a`, below), and the way back
  is exact; a pull to the corner where a step closes, as its own small commit after it.

**Unit D (surveyed and agreed 2026-12-22 on core `d5bc2c0`; hand-tested the same day, core `1357060`).** In one sentence: a wall dragged
one way and then back past where it started now ends up as if it had been dragged there directly; before, it often didn't.

- *On the page, before:* W3 down 0.4 then up 0.8 was 2.80 m with its step at x 2.8; up 0.4 directly, 3.00 m and x 3. On c0, W3.1 down 0.4 then up
  0.8 left an extra wall W3.2 and a 48 mm W3.3. c0's W3 (raised 0.6) up 0.3 more shrank to 0.51 m, and back down read 3.01 m, not 2.80.
- *How the start is known:* core already keeps, per open entry, the plan it opened on and the plan after each change, with whether it was
  a drag (`entry-plans.js`); the kept notch reads it (`entry-return.js`). The canvas's preview and the saved edit both have it. So the start is
  where the wall stood when the entry opened, or after the last change other than a drag that moved it. Save and reopen: a new start.
- *Measured before the change* (`leftover/unit-d/ways.mjs`, 192 drags past the start a run, against the direct drag). Under `move_wall`: today 111 without
  answers and 100 with; stopping at the start first, as separate drags, 192 and 192. Under `widen`, the page's policy: today 123 and 109;
  stopping, 168 and 168. The 24 left in each `widen` run are all a shared wall widened first (N3, below).
- *With another wall moved in between* (`between.mjs`, `ideal.mjs`, square and c0, 864 sequences): the two ways differ in 295; stopping
  gives the plan without the first drag in 186 where one drag doesn't, one drag in 6 where stopping doesn't, neither in 103. Stopping passes 19
  that are refused today and is refused in 2 that pass, on a halfway position.
- *Agreed:* run such a drag as two edits in one, to the start and then on, written back in between (as a typed run or rise, D11, already
  does), one Undo, only the end result checked; if that can't be done, today's single drag. Two passes without the write-back between them
  aren't enough: that is what the entry return does, and c0's W3.1 above is its result.
- *Not done:* closing wherever a step comes in line, without the history. It would move a step someone drew, and covers no slanted wall.
- *The slide (c0's W3), by reading, not tried:* `closedReturn` takes W8.1's line for a return to close. Its guard for a room's own wall
  (`stepToBend`, `contact-bends.js`) only knows a step that ends at the bend; here W3.1's covered stretch lies between. The guard should take the
  corner before a covered stretch too. The user, 2026-12-22: fix it with unit D; the pull to that corner after it, its own commit.
- *Built (core):* `derive/past-start.js` finds the start and makes the two edits; `session.js` runs them, and goes in one when the way by the
  start is refused (4 of 2,647 sequences needed it). Three limits the tests found: a shared wall a drag has widened has no start (N3 stays as
  it was); at the start, a typed length moves only the row it moved before, not the ones in line with it there; a typed length that moves
  several rows in line has no start.
- *The slide, built:* `stepToBend` also takes the corner on the outside of the other room's adjoining wall, just past the shared wall's end, but
  only where a step stands on it. Without a step that corner is a corner like any other (Room 2's W8 on c1 is the same drawing mirrored, and
  must slide), so W3 landed *exactly* on the corner and dragged on still slides: to settle with the pull to the corner, which would land it there.
- *Seen, older than this unit, left as it is:* once W3 is above Room 2's corner the 0.22 m beside W3.1 is a wall of its own (W9), and the step
  that comes back is a new wall, W8.1 or, by some ways, W9 or W3.2 (from 0.4 m up on, on the old core too). And a wall with a thickness of its
  own doesn't always come back (`own-thickness.mjs`: 5 of 60 rounds, the same 5 before; past the start 49 of 60 are as direct, 36 before).
- *Checked 2026-12-22:* against the direct drag, 384 of 384 now match under `move_wall` (211 before) and 336 of 384 under `widen` (232 before;
  the 48 left are all N3). 2,647 sequences on both cores: 75 refused before now go through, none the other way. In the 6 where stopping was worse,
  only the name of a step differs (W9 for W3.2). Sweeps: 13 of 14 the same as `baseline-668b69e/`, `long.txt` better (c0's W3). Plan tests 1311, the
  other 37 core scripts, web 762, CLI 386, mobile 205; the page, 3 sequences and Undo (`web-unit-d.mjs`). One older test changed its setup only
  (`standing-steps.test.js`, the default policy one): it made its step by W3 down 0.4 and up 0.8 in one entry; now each drag has its own.
- *N3, to decide after unit D (the user asked for more explanation, 2026-12-22):* on the page, W3.1 up 0.45 (the wall widens) then down 0.6 takes 0.6 m from Room 2, where 0.15 down directly takes 0.15;
  down 0.45 doesn't come back either. Left out on purpose on 2026-11-22, since coming back must drop the width the drag stored.
  Measured (`corner-pull/n3.mjs`): start, Bedroom to y 3.00, Room 2 from 3.20, wall 0.20. Up 0.45: 2.55, 3.20, 0.65. Then down 0.6: 3.15, 3.80, 0.65
  (directly 0.15 down: 3.15, 3.35, 0.20). Up 0.45 then down 0.45: 3.00, 3.65, 0.65, so Room 2 is 0.45 smaller though the wall is "back".

**The pull to the corner where a step closes (2026-12-22, agreed with unit D; hand-tested the same day, core `ccce075`; the drag from the
corner with it, `e573e0a`).** In one sentence: on a slanted plan, a wall dragged near the place where its step closes now goes exactly there, and from there it
can be dragged on or back like any other wall.

- *On the page, before:* on c0 (`state-unit-d-c0.json`), the top-left Bedroom's W3 (bottom left) dragged up to W3.1's left end stopped on the
  centimetre, 0.62 or 0.63, and kept a step of a few millimetres: a wall beyond a step pulls only when it runs parallel. Landed exactly there
  (typed), W3 was stuck: up, it slid along the slant; down, it was refused ("This edit would collapse a wall").
- *From the corner first (`contact-bends.js`):* W3 standing on the corner just past the slanted shared wall's end now leaves a step, up or
  down, as at the bend on c1. Only at a bend, less than 45 degrees off the wall: the same place at a real corner is the room's own corner, which
  slides (Room 2's W8 on c1). That settles what unit D left open.
- *Found with it, fixed with it:* on c1 (`state-corner-pull-c1.json`), W3.1 pushed 0.3 down, then W3 down level with its end: W3 couldn't go
  back. A 24 mm wall of Room 2's own appears at its corner there, and the shared wall no longer counted as reaching it.
- *The pull (`derive/step-corners.js`, `interaction.js`):* the usual one, 8 px, held to 13, Alt drops it; the guide runs along the wall up to the
  corner. Core finds the corner once per drag with the rule the edit itself goes by (about 1.5 ms), so web, the CLI preview and mobile
  share it. Only a room's own wall beside a slanted shared wall has one.
- *Not done:* the slanted shared wall itself pulled down onto W3's end. Landed there it never came back as it was, and was mostly refused
  (`corners-1.log`): it goes with the slanted drags that still don't come back.
- *Measured* (`leftover/corner-pull/corners.mjs`: the three plans, and each after any one wall moved 0.3): 27 corners found, none on the square
  plan. 25 land, come back and go on as a direct drag. The other 2 are Room 2's 0.3 m step walls on c0, dragged 0.6 m or more: refused
  there, or stuck after, before and now alike.
- *Checked 2026-12-22:* plan tests 1320 (9 new), the other 37 core scripts, web 762, CLI 386, mobile 205. The sweeps: 13 of 14 the same as
  `baseline-668b69e/`, `long.txt` as unit D's. 990 drags and 360 rounds on c0 and c1 are the same as before; of 204 drags from W3 on the corner
  only W3's own change, 7 of them refused before. The page, headless: `web-pull.mjs`, no errors. The CLI preview and mobile weren't driven by hand.
- *Seen, as designed (4c-2):* a drag moves by whole centimetres from where the wall is, so from the corner (y 2.375) W3 dragged back by hand lands
  at y 2.995, not 3.000. Undo goes back exactly. A pull to where the wall started, across drags: not proposed yet, the user to say.

**W3's step isn't in line with Room 2's left wall on c0 (the user, at the pull's hand test, 2026-12-22; the rest of that test passes).** In one
sentence: on the plan with Room 2's top-left corner raised, W3 dragged up past the corner leaves its step one wall's thickness (0.2 m) to the left
of Room 2's left wall W8, where on the square plan the same drag leaves it in line.

- *Not a regression, but unit D's shortfall* (`corner-pull/step-line.mjs`, five cores): on c0 it was never in line. Before unit D there was no step
  there (W3 slid, or before the diagonal work the drag asked about the Shared door). Unit D put it at x 2.8, its wall x 2.6 to 2.8; W8's is 2.8 to
  3.0. "At x 2.8, as on the other plans", as proposed for unit D, was wrong for a drag up: there it is x 3.000 on the square plan and 2.988 on c1.
- *What the user remembered:* unit D did put this step in line on the square plan and c1, for W3 down 0.4 then up 0.8 (0.2 m off before).
- *c1 is 12 mm off* (2.788 to 2.988) since G4: the step stands where the shared wall ends. Older, not part of this.
- *Built 2026-12-22 (the user: before the commits), hand-tested, core `e573e0a`, `derive/step-in-line.js`:* W3 above W8's room side: the
  step stands on that side, W3 3.00 m; below W8's outer side: on that side, W3 2.80 m, as on the square plan. In the 24 mm of height between the
  two there is no step, W3 ends on W3.1's line. So only where W3 is counts, not where it was dragged from, and every way back is exact. The 0.22 m
  W9 beside W3.1 no longer appears past the corner. The pull still goes to the lower of the two places (y 2.375).
- *Found with it, an older bug, its own commit (core `03d4b89`, `derive/jog-retreat.js`):* the step itself (W3.2) couldn't be dragged left ("This edit would break
  the room outline"), nor back after a drag right. A growing wall's end keeps clear of the other room's walls within two wall widths (0.4 m); on
  a shorter step that search went past the step's other end and met Room 2's corner there. It already did on the square plan (W3 up 0.4, then
  the step). The search now ends with the stretch, at the wall its other end slides along.
- *Found on the page, headless, fixed:* W3 pulled back onto the corner from above was stuck ("Captured faces and accepted wall thickness
  disagree"). The page saves lengths to 0.01 mm, so W3 stood 5 µm off the corner; on the slant that put its end 40 µm off Room 2's wall, and the
  next step was built there. The step now goes to its exact place, and "at the corner" is measured along the slant (`corner-pull/hair.mjs`: 576
  landings up to 0.3 mm off either place, then on: all as the direct drag).
- *Checked again on the final source, 2026-12-22 (`corner-pull/checks/final/summary.txt`):* plan tests 1322, the other 37 core scripts, web 762, CLI
  386, mobile 205; the sweeps as before (13 of 14 the baseline's, `long.txt` unit D's). Of 990 drag sequences on c0 and c1, 8 end differently from
  `1357060`, all W3 past the corner. On the page, headless, every step of the hand test, no errors. CLI preview and mobile not driven by hand.
- *Seen, older, left:* with W3 on the corner, W9 dragged down (into Room 2's wall right behind it) says applied and moves nothing.
- *W9 on the corner isn't intended (the user asked at the second hand test, 2026-12-22; not fixed, next).* With W3 exactly on the corner the 0.22 m
  between W3 and W3.1 is a wall of its own; a millimetre and a half lower, or anywhere above, it is part of W3.1 (`corner-pull/w9-when.mjs`). `caps.js` counts a
  stretch as part of the wall beside it only when other walls cover all of its thickness; on the corner a sliver of 12 by 1.4 mm (8.6 mm²) between
  the walls' outer faces stays open, at (2.788..2.8, 2.5746..2.576). It was so before unit D. The rule also reads plans nobody touched: check a
  change with the 800-floor corpus.
- *`contact-bends.js` is 346 lines: not split for now (the user, 2026-12-22).*

**W9 on the corner, surveyed (2026-12-22, on core `ccce075`; approved by the user the same day, both steps).** In one sentence: with W3 pulled to the
corner, the 0.22 m beside it should be part of W3.1, as it is with W3 a little higher or lower.

- *Cause:* the scrap no other wall covers is W9's own thickness, in the outside corner between W3 and W8; always over W3's own run, past W3's square
  end. It grows with the slant (0.3 mm² at 2.3°, 8.6 at 6.8°, 497 at 25.6°; `w9/steeper.mjs`), so W9 appears at every slant, not only on c0.
- *Rule proposed (`caps.js`):* at a bend (under 45°), a stretch's part over the next wall's run isn't its own, as its part inside its own room already
  isn't. No tolerance. Prototype (`w9/prototype-w9.patch`): W9 gone at 12 slants, 2.3° to 25.6°; the 800 floors the same, written plans too; 1,846 drags on
  c0 and c1 the same. Of the corpus's 1,187 candidate stretches none is between covered and more than half open (`w9/corpus-open.log`).
- *Answers:* W3 and W3.1 keep theirs. A plan saved with a W9: it joins W3.1 at the next edit, unless W9 has an answer of its own, then it stays.
- *Found: W9 hides an older fault.* The shared wall W3.1 dragged down past W3 sends its end along W3 (W3 at y 2.39, W3.1 down 0.3: W3 0.41 m long, a
  slanted wall of 2.7 m), and dragging back doesn't restore it. Today with W3 a little below the corner; without W9 it would happen on the corner too.
  W3 left at nine heights (y 1.9 to 2.9), W3.1 moved whole, 72 drags (`w9/ends-by-place.mjs`): down, 19 of 36 right; up, 18 of 36 (16 of the 72 refused).
  The square plan gets all of 24 right and comes back (`w9/square-up.mjs`).
- *Proposed:* W3's end follows `e573e0a`'s rule whichever of the two walls is dragged. A first try (`w9/prototype-shared-wall.patch`) puts the step in the
  right place for 5 cm down, but the way back leaves 24 mm and 0.3 m is refused: not finished. Down first, as its own commit, then W9.

**Both steps built (2026-12-22, hand-tested, committed: `3c06803` W3.1 dragged past W3 and the Split, `9bad51d` W9).** In one sentence: with W3 on the corner there is no W9, and the slanted W3.1 dragged past W3,
down or up, leaves W3 straight with a square step, and comes back.

- *Step 1, W3.1 dragged past W3 (`derive/shared-wall-step.js`):* W3 stands still and ends by the rule its own drag goes by (`stepInLine`): a step on either
  side of Room 2's left wall, or none in between. The same code does the up direction, which the survey had left for the slanted drags.
- *Landing a hair off:* within 0.15 mm of a place where W3's end changes sides, the drag lands on it (`sharedWallStops`, in `stopDistance`). Without it a
  landing that close was refused, or the next drag went elsewhere; the page rounds to 0.01 mm (`w9/hair-shared.mjs`: 179 of 184 go on as from the
  place; the other 5 land 0.2 mm off, outside the tolerance).
- *Slanted the other way (c1):* W3.1 widened and dragged back past its start was refused by the first version of step 1 ("walls cross"); the end that lies
  past the step's line now leaves the outline (`leaves`, `stretch-ends.js`).
- *Where the rule doesn't apply (found by the full checks):* where W3 would keep no length (c1, W3 out and in again leaves a 0.19 m piece between W3.1 and
  the step; W3.1 up was refused), and at a Split, whose step the user placed.
- *A Split carried along a wall, an older fault it uncovered:* Room 2's top wall split, one portion slanted, dragged past the other portion: the Split went
  from x 5 to x 7. On `ccce075` this already happens with W3 lower; with W3 in place, W3's wrong end refused the drag first. Now refused, "This edit would
  collapse a wall", as `building-plan-axes.test.js` already asked for one case (`reconnectEnd`, `w9/split-diagonal.mjs`). Confirmed by the user, 2026-12-22.
- *Step 2, W9 (`caps.js`):* the rule as surveyed.
- *Against `ccce075`:* in the comparison drags, none that applied is refused (only the Split above, by its own test). Two-drag sequences, c0 and c1
  (1,846): 1,801 the same, 30 refused before and applied now, 13 applied with another plan, 2 refused in other words. Drags from the corner: 35 refusals before, 20 now. Long drags out and back (1,024): 874 return, 868
  before. The recorded operations: 4 end with W3 straight and a square step, as c1 already did as drawn, not with W3 cut to 0.47 m.
- *Checks (final code):* plan tests 1,331, other core scripts 37, web 762, CLI 386, mobile 205, all pass; sweeps 12 of 14 the same, the other two as above. 12 long
  drags refused before now come back with the same outline and walls, one corner under a new id. Step 1 alone: plan tests 1,330, all pass; W3 exactly on the corner is step 2's.
- *Seen on the page:* with W3 0.4 up, the 0.225 m beside it is W9; after W3.1 goes down past W3 and back it is W3.2 (the step's name). Same place and length.
- *Left for the slanted drags:* a 24 mm wall W3.3 after W3 at y 2.2 and W3.1 up 0.1 and back; also on `ccce075`, another cause.
- *N3 shows here too:* W3.1 pulled up by the Bedroom's face widens the wall; the same face pulled down again moves the whole wall, so Room 2 ends 0.3 m
  shorter. Not touched: the user decides it next.
- *Driving the page:* W3.1 has a door up to about x 4.6; a drag that starts there slides the door. Grab the wall at x 4.7, or 4.85 once it has moved up.

**N3 surveyed (2026-12-22, on core `9bad51d`; the user chose B the same day, "but this needs to work with the logic we have" of widening, parting and joining again).** In one sentence: the shared wall pulled up by the Bedroom's face gets
thicker, and pulling it back down keeps it that thick and pushes Room 2 away instead.

- *Measured, square plan, one entry (`n3/cases.mjs`):* up 0.45 then down 0.45: Bedroom y 3.00, Room 2 y 3.65 (3.20 at the start), wall 0.65. Up 0.45 then down 0.2: 2.75, 3.40, 0.65.
- *The other order comes back:* down 0.45 then up 0.45: 3.00, 3.20, 0.20 (the entry return, 2026-11-22). Down 0.45 then up 0.6: as up 0.15 directly.
- *A longer drag comes back too:* up 0.6 is past the widest wall (0.70), so the rooms part, 0.80 between them; down 0.6 gives 3.00, 3.20, 0.20. Only a wall
  that is still shared, 0.70 or less, stays thick.
- *From Room 2's face the same, mirrored:* down 0.3 then up 0.3 takes 0.3 m from the Bedroom. Undo after the first drag restores all of it.
- *After a Save* neither order comes back: a saved wall is as thick as it is, and moves whole.
- *Options:* A, leave it. B (recommended), until the entry is saved, a drag back first thins the wall to the thickness it had when the entry opened, with the
  neighbour standing still, then moves it whole. C, always thin first: a wall meant to be thick would get thinner whenever it is moved, so no.
- *What B costs:* in the same entry, the Bedroom's face can no longer push the thickened wall whole into Room 2; Save first, or type the thickness. N3's pinned test (`7195e4d`) changes for the entry
  and stays for outside one.

**N3 built, option B (2026-12-22, hand-tested, committed: core `6391e8c`).** In one sentence: the shared wall pulled up and dragged back gets thin again and Room 2 stays where it
is; pulled up further, in one drag or several, the rooms part at 0.70 m, and dragged back they share one wall again.

- *The rule (`derive/entry-widening.js`):* until the entry is saved, a thickness that dragging gave the wall isn't its own. So several drags end as one would, for all
  four things a drag can do: widen, hold at the widest wall (the thickness field's `max`, else 0.70 m), part (two outside walls need more room than that), join again.
- *Back:* the wall thins to its own thickness with the other room standing still, then moves whole. Its own thickness: when the entry first saw it shared, or after
  the last typed thickness or Undo that changed it. An answered 0.30 comes back as 0.30. With the other room's side moved since, only what this side gave it is thinned.
- *Found, the way up was off as well (on `9bad51d`):* the widened thickness counted as each room's own outside wall, so a second drag parted the rooms late or left them
  thick. Up 0.45 then 0.6: held at 0.70, parted only from 1.30 m on. Up 0.1 then 0.5: parted, each with a 0.30 wall, and joined again at y 2.90 with a 0.30 one. Now as
  one drag of 0.6 (`n3/detach.mjs`). The 0.20 beside W3.1 that Room 2's wall had covered goes back to W3.1 as they part (2.20 m, not 2.00).
- *Also:* what another edit left of the wall while it was thick (W2 moved in: 0.3 m of it is Room 2's outside wall) gives the thickness back with it (`n3/copies.mjs`).
- *Not changed:* a saved wall, or one outside an entry, moves whole. A typed thickness stays. On the way back from parted, the rooms join when the Bedroom's edge is where it
  was; closer than two outside walls before that is refused with a message, as before.
- *Against the direct drag* (`n3/as-direct.mjs`, square, c0, c1, both sides, with and without answers, 204 sequences): 174 the same, 28 before. The other 30, all slanted: 15
  are c1 with answers, where the first drag already leaves a 12 mm wall (W5.1); 6 are c0 with answers once parted; 6 differ in a step's name; 3 in which wall covers a 1 to 4 cm
  scrap. The first two are older, and go with the slanted drags.
- *With something else done in between* (`n3/between.mjs`, 672 sequences): 54 refused, 109 before, none invalid. One newly refused: Room 2's side down 0.2, W2 in 0.3, down 0.5, up 0.7: a gap
  too narrow beside the step W2 left.
- *Checks:* plan tests 1,344, other core scripts 37, web 762, CLI 386, mobile 205, all pass; format and lint clean. Sweeps: 11 of 14 as the baseline, `long.txt` and
  `replay-each.out` as W9's; `widen-parted.log`, a widened wall and back: 104 of 120 return, none before; of the other 16, 12 are c1 with answers from the Bedroom (the 12 mm wall), 4 are c0 with an answer on W5 from the Bedroom
  (`n3/w5.mjs`: the
  same 12 mm wall W5.1, on the way back). One cause, for the slanted drags: a wall that widens or thins on a slant ends 1 cm further along the other room's line, over the next wall there,
  and with an answer on either wall that strip becomes a wall of its own instead of W3.1's.
  Drags on c0 and c1 against `9bad51d` (1,852 sequences): 1,683 the same; the 169 others all widen a shared wall first: 80 refused before go through, 88 end elsewhere,
  1 is refused in other words. The page, five sequences (`n3/web-n3.mjs`): right, no errors.
- *An Undo in between* starts anew, as for the kept notch (G26): up 0.2, up 0.2, Undo, then down moves the 0.40 wall whole.

**Drags that don't come back, slanted walls and corners, surveyed (2026-12-22, on core `6391e8c`; the user agreed to unit 1 first, unit 2 after its hand test).** In one sentence: some walls and corners
dragged out and back in the same entry are refused on the way back, or leave a piece behind, one of them on the plain square plan.

- *Seen on the page (`slanted/web-slanted.mjs`), four cases:*
  1. Square, Room 2's top-right corner down 0.1, then up 0.1: refused, "The wall would run into Bedroom". The first drag leaves the Bedroom a W3.2 of 2 mm. Up to 0.15 m; from
     0.2 m on there is no W3.2 and the corner comes back. The Bedroom's bottom-left corner up 0.1 is the same.
  2. c1, W3.1 up 1.7 by the Bedroom's face, then down 1.7: refused, "This edit would collapse a wall". From 1.58 m on.
  3. c0 with Room 2's side of W5 plastered, W3.1 down 0.7 by Room 2's face (the rooms part), then up 0.7: a spike 0.69 m deep stays in Room 2. The first drag gives the last
     0.31 m of the moved side to W5 (W5.1, in line with W3.2); on the square plan all of it is W3.1's (2.20 m). The way back moves only W3.2.
  4. c1 with W5 plastered, W3.1 up 0.3 by the Bedroom's face, then down 0.3: a wall W5.1 of 36 mm, still 0.50 m thick, stays. It is there after the first drag.
- *How often:* two drags of the same wall or corner against one (`slanted/as-one.mjs`, square, c0, c1, with and without an answer on W5). Out and back: 9 of 254 wall drags and 21 of 398
  corner drags don't return, 14 of the 21 refused. On or partly back: 45 of 256 and 30 of 398 differ (most in a name), 3 of them refused where one drag goes. The shared wall's own drags
  (`widen-parted.mjs`): 84 of 600.
- *Causes:* at least six, unrelated: the three pieces above, c1's refusal, a corner pulled across the Shared door on c0, a corner crossing on c0.
- *Proposal, unit 1:* in one entry, drags of the same wall or corner in a row run as one drag from the plan before the first. Out and back is then the start itself, whatever the first drag
  left. Anything in between (another wall's drag, a typed length, an answer, a question answered, Undo, Save) ends the row. If the one drag is refused, it runs as today. Each
  drag stays its own Undo step.
- *Proposal, unit 2:* the three pieces one drag leaves (cases 1, 3, 4), since they show before any drag back, and after a Save or another wall's drag the way back still meets them.

**Unit 1 built: drags of the same wall or corner in a row are one drag (2026-12-22, core `3d6424e`, hand test passed 2026-12-23).** In one sentence: a wall or corner dragged out and back in the same
entry is where it was, with nothing left behind and no refusal, and dragged on or partly back it ends as one drag would.

- *How (`derive/drags-in-a-row.js`, `session.js` `preview`):* the entry already kept the plans it went through; each now also keeps the drag that made it. A drag that goes on with it
  runs on the plan before the first of the row, by the distance from there. Refused, it runs from the plan as it is, as before, with that refusal's words.
- *What ends a row:* another wall's or corner's drag, a typed length or thickness, an answer, a question the drag asked, Undo or Redo, Save, an opening taken away, a wall pinned
  in between, another way of dragging the shared wall (the preference changed).
- *What you grab moves, no more and no less:* when the drag joined the wall to another in line (W3 and W3.1 parted, W3 up to it: one wall of 5 m) or another room it reached divides it (W2 against a
  third room: W2.1, W12, W2), the row ends too and the wall moves as it stands, as before. Dragging such a piece back still moves only that piece.
- *Two sessions:* the canvas previews in its own session and the entry commits in the form's. Both work the row out from their own plans; the commit's result says `asked` when it asked
  something, and the web and mobile hosts already hand it back whole. No host code changed.
- *Side effect:* what the first drag made (a step's corner, W5.1) has new ids after the second, as in one drag. Nothing in the plan or the record refers to them by then.
- *Measured (`slanted/as-one.mjs`):* out and back, 254 of 254 wall drags and 398 of 398 corner drags return (245 and 377 before); on or partly back, all end as one drag (45 and 30 differed), but 2 where one
  drag is refused and two still go. `widen-parted.mjs`: 600 of 600 (516 before). A live preview costs the same (8 to 14 ms, up to 20 drags in a row).
- *The page (`slanted/web-slanted.mjs`):* the four cases above and a fifth, c1 with W5 plastered, W3.1 down 0.9 by Room 2, up 0.3, up 0.6, then Undo three times: right, no errors. N3's five
  sequences as at its hand test.
- *Checks:* plan tests 1,358, other core scripts 37, web 762, CLI 386, mobile 205, all pass; format and lint clean. Sweeps: 7 of 14 as the baseline, `replay-each.out` as N3's; in the 6 others every
  changed line is a drag that now comes back. The 18 "conflict back" left in `long.txt` are the probe's: it holds a row id that goes as the rooms part (`slanted/row/stale.mjs`: grabbed by place, all return).
  Against `6391e8c` on c0 and c1 (`unit-d/digest.mjs`): 856 with another wall's drag in between the same; 18 of 996 with one wall only differ, all as one drag.
- *Unit 2 still to do:* the three pieces one drag leaves are still there after the first drag.
- *The user's two notes at the hand test (2026-12-23):* W5.1 in step 4 isn't intended (piece 4 below), and W3.1 is hard to put back by hand (the pull, below). The odd shape at W3.1's left
  end in step 5 is a fourth piece, not one of the three surveyed (piece 1 below).

**The pieces one drag leaves (unit 2), surveyed (2026-12-23, on core `3d6424e`; agreed 2026-12-23, being built).** In one sentence: a slanted shared wall that gets thicker or comes apart leaves small
walls at its ends that the square plan doesn't have, and a small corner drag on the square plan leaves one of 2 mm.

- *Four pieces, each with its own cause (harness `leftover/pieces/`):*
  1. c1, W3.1 pulled down 0.48 by Room 2 (0.68 m thick): W9, 7 cm, at its left end, with no answer needed. The wall ends square to its slant; the strip from there to Room 2's left wall is a wall
     of its own, 0.20 thick, so the corner is filled 0.20 deep instead of 0.68 and a notch shows (`end-c1.png` against `end-square.png`). It grows with the thickness: 2.4 cm at 0.30 m.
  2. c0 and c1, W3.1 pulled until the rooms part, with an answer on W3.1 or W5: 7 to 33 cm of the moved side is W5's. The drag moves that strip only to clear the Bedroom's side wall. On the
     square plan it lies inside the corner and joins W3.1; on a slant it isn't wholly inside, and a fallback (`settleBareStretches`, of 2026-11-11) gives it to the wall it was part of.
  3. Square, Room 2's top-right corner down 0.15 m or less: W3.2, 2 mm. A false contact: over 3 mm, two walls 1.7 degrees apart pass as parallel, and the shared stretch recorded lies 3 to 6 mm
     outside Room 2 (`facingPairs` checks one of the two walls' extents).
  4. c1, W3.1 widened by the Bedroom, with an answer on W3.1 or W5: W5.1, 12 to 54 mm. The wall's end slides along W2, so it ends further along Room 2's line, on W5; that strip keeps W5's answer.
- *Proposal, unit 2, four rules, no tolerance in any:* (1) a strip inside the shared wall's own end (the room's side wall carried on across the thickness still meets the shared run) is part of
  that wall; (2) what a drag moves beyond the wall's end goes with the dragged wall; (3) a shared stretch must lie on both rooms' walls; (4) the strip a widened wall's end slides over is that
  wall's, the next wall goes on beyond it with its answers.
- *Prototype (`pieces/wt-proto`, a scratch worktree, all four rules):* the four pieces go; the square plan's rows with the shared wall widened or parted are the same. New walls under 5 cm after a single drag
  (`slanted/scraps.mjs`): square 52 to 44, c1 88 to 52; most of the rest are drags of 5 cm, whose step is that long. c0 52 to 68: 16 drags of the Bedroom's corner at (2.80, 2.37), all refused before,
  go through and leave a W3.2 of 1 to 2 mm. To be solved in the build.
- *Prototype, wider:* the 800 floors are the same. Plan tests: 1,353 of 1,358 pass. Four of the 5 are unit 1's own tests that use the spike to show a row has ended: they need other evidence. The fifth is a
  fault to solve in the build: W3 at y 2.2, W3.1 up 0.1 by Room 2 and back (`move_wall`) keeps a 12 mm corner, from rules 1 and 2 together (`building-plan-derived-shared-wall-step.test.js`).
- *After a Save it changes little* (corrects unit 2's reason in the proposal above). Out, Save, back (`as-one.mjs <plan> saved`): walls that don't return, square 13 and 13, c1 14 and 13, c0 30 and 30; corners, square 7
  and 5, c0 17 and 13, c1 15 and 15. Most are the shared wall: saved, a widened wall moves whole, as agreed in N3. Unit 2 is for what one drag shows: the small walls and the notch.
- *The pull (its own unit, proposed):* dragged back by the Bedroom, a slanted W3.1 isn't pulled to where it was: released 1 cm off, it stays 1 cm off (`pieces/pull-back.mjs`). A drag is pulled to other
  walls in line and to where that same drag began. On the square plan W3 is in line with the start, and from Room 2's side W5 is; from the Bedroom's side on a slant nothing is, nor for an outside wall
  (W1, W7) on the square plan. Since unit 1 the row's start is known: pull to it like to any other line (8 px, held to 13, Alt drops it), web, CLI preview and mobile alike.
- *Unit 2's two open points, found (2026-12-23, prototype):* both the 1 to 2 mm W3.2 of the corner drags and the 12 mm corner come from the polygon cut (`halfPlane` in `footprints.js`): what lies "on" a cutting edge
  was judged by a tolerance that grows as the edge gets shorter (0.45 mm against a 2 mm edge), so a strip fully covered counted as bare. Judged by distance, both go. Still there, as today and not one of the
  four pieces: c0, the Bedroom's corner (5, 2.639) dragged sideways 5 to 10 cm leaves a real step of 6 to 12 mm in Room 2's outline (W5.1).

**The pull back to a drag's start, built (2026-12-23, core `325d4df`, hand test passed 2026-12-23).** In one sentence: while you keep dragging the same wall or corner in an open entry, it is pulled back to where it stood before the
first of those drags, so a slanted or an outside wall can be put back by hand. Agreed 2026-12-23, as proposed above.

- *How it pulls.* As the other pulls: 8 px, held to 13, a guide (here along the wall where it stood), Alt drops it. The row of drags is unit 1's, so what ends the row ends the pull: another wall's drag, a typed value,
  a question, Undo, Save, a wall pinned.
- *Two choices made while building.* It acts only on the way back: a wall 5 cm from its start and dragged further away doesn't first jump back to it. And the nearest wins: with a wall in line nearer than the start, that
  wall pulls, as before; when the start is the nearest it goes before a facing wall too.
- *Where.* `drag-start-pull.js` (new, the two pulls), `interaction.js` (they join the other candidates; what a drag asks of the plan is asked once per drag), `rowStartedAt` in `derive/drags-in-a-row.js`, the session's and
  the controller's `dragStart`. Core only: web, the CLI preview and mobile call the same helper. Tests: `building-plan-snap-drag-start.test.js` (10).
- *Measured.* `pieces/pull-back.mjs`: released up to 5 cm off, every case lands on 0 (before, on the slant and for W1 and W7, as far off as released). The 14 sweeps are the same as unit 1's, line by line. Plan tests 1,368,
  the other core scripts, web 762, CLI 386 and mobile 205 pass (`leftover/pull/checks/`). On the page (`web-slanted.mjs pull`): c1's W3.1, the square plan's W1 and Room 2's corner released 3 to 4 cm short land on
  the start; with Alt, after another wall's drag and after a Save they don't.

**The pieces one drag leaves (unit 2), built (2026-12-24, core `9a98c1b`, hand test passed 2026-12-24).** In one sentence: a slanted shared wall that gets thicker, or comes apart, now has the walls the square plan has, with no
small wall at its ends, and a small corner drag leaves no wall of a millimetre or two.

- *The rules, as built (core only, so web, the CLI preview and mobile alike):*
  1. Piece 1 (W9 and the notch): a strip inside the shared wall's own end is part of that wall (`insideSharedEnd`, `derive/covered-stretches.js`). Only at a real corner: where the line merely bends into the
     next wall (W3 into W3.1), what the other room no longer stands behind is an outside wall. Found by comparing every single drag: without it, c1's W8 moved in 0.2 to 0.3 m took away the Bedroom's W3.2.
  2. Piece 2 (the rooms parted): what the drag moves beyond the wall's end goes with the dragged wall (`movedWallAt`, `derive/run-edits.js`).
  3. Piece 3 (the 2 mm wall): a shared stretch lies on both rooms' walls (`facingPairs`, `derive/pieces.js`), and a polygon cut judges by distance, however short the cutting edge (`halfPlane`, `footprints.js`).
  4. Piece 4 (W5.1): the strip a widened wall's end slides over goes to the wall that is there now, by its rows (`derive/standing-ends.js`, new). A strip with an opening on it stays as it is.
- *One more fault of the same cause, found while building and fixed by rule 4:* W3.1's thickness **typed** from Room 2 on c1 with an answer on W5 gave W3.1 W5's answer; with an answer on both it asked "Shared wall:
  choose one value", which nothing called for.
- *Better than planned:* c0, W3.1 down 0.7 by Room 2, another wall dragged, W3.1 back: the outline is exactly as it was. Before, a 0.7 m spike stayed. Left as a wall of its own: 22 cm of W3.1 past the Bedroom's side (W3.2).
- *Every single drag, before and after (`pieces/single.mjs`, `single-diff.mjs`; 3,456 on square, c0 and c1, four sets of answers):* 96 end differently, each one of the four pieces gone, or a corner drag that was refused and
  now goes through (24; none the other way). With a wall under 5 cm after: 120 before, 76 now; those left are steps as long as the drag, and the ones below.
- *The 14 sweeps and the 800 floors (`pieces/checks/`):* the 800 floors the same. Against the pull's, 12 of the 14 are the same line by line; in the other two (c0, Split walls out and back) 2 more rounds of 1,576 return:
  a split W8.1 gets its names back.
- *Checks:* plan tests 1,377, the other core scripts, web 762, CLI 386 and mobile 205 pass. On the page (`pieces/web-*.log`): the corner at W3.1's left end is solid (`end-c1.png`), the rooms parted leave one wall W3.2 of 2.216,
  W3.1 up 0.3 by the Bedroom is 2.074 with no W5.1, W3.1's thickness typed 300 leaves W5's plaster on W5 only, and no console error.
- *Left as today:* c0, the Bedroom's corner (5, 2.639) sideways 5 to 10 cm: a real step of 6 to 12 mm in Room 2's outline (W5.1).
- *Tests:* `building-plan-derived-one-drag-pieces.test.js` (9). Four of unit 1's tests now tell a row that has ended by W3.2 instead of the spike; the shared wall's step test lost its exception for a 24 mm wall.
  The pull's test file wasn't in core's `npm test` list: added on its own (core `c739dd1`).

**Four notes from unit 2's hand test, reproduced, not decided (2026-12-24, on core `9a98c1b`; harness `leftover/after-unit2/`).** In one sentence: on slanted plans a wall can slide its neighbour away, a corner can be refused for a
fraction of a millimetre, a leftover strip can't be put back into the wall it came from, and the pull on a corner drag makes a small step. Notes 1 and 2 are the same on `325d4df`; unit 2 didn't touch the code of 3 and 4.

1. *The rooms apart (c1, W3.1 down 0.73 by Room 2), the Bedroom's W3.1 up: W3 gets shorter, then goes.* W3.1 meets W3 at only 7 degrees, so W3.1 moved parallel slides their corner along W3 by 8 times as much: W3 is 2.988, then
   2.149 (up 0.1), 0.47 (0.3), 0.05 (0.35), gone at 0.4. Dragged back it returns, also after a Save; with an answer of its own on W3 the plan asks before W3 goes, without one it goes silently. With the rooms joined the same drag
   leaves a step instead (W3 2.800, W3.2). To decide: keep the slide (what a parallel move means), or make a step as with the rooms joined. Probes `notes.mjs`, `more.mjs`.
2. *Square, Room 2's top-right corner down 0.1, then the Bedroom's bottom-left corner down: "The wall would run into Bedroom (room 2)".* A fault: refused at any distance, 2 cm included. The first drag leaves a bend at (3.002, 3), so
   the second turns W3 alone, and its outer face passes over Room 2's corner (3, 3.2) by 0.02 mm (down 0.02) to 1.2 mm (down 0.3), worked out by hand (`overlap.mjs`). `buildingPlanBoundaryClearanceIssues` (`footprints.js`)
   allows no overlap at all (1e-6 m). Without the first drag Room 2's corner follows and it goes through. To survey: Room 2's corner following here too, or a tolerance.
3. *c0 after step 7 (W3.1 down 0.7, W7 down 0.2, W3.2 up 0.7), Rejoin between W3.1 and W3.2: "These portions face different rooms".* The refusal is right: W3.1 is shared with the top-left Bedroom, W3.2 is an outside wall. W3.2
   came from W5, and with no answer on W5 it joins W5 by itself. A fault beside it: with W5 answered, Rejoin between W3.2 and W5 says applied, asks nothing and changes nothing, so W3.2 can't be put back
   (`rejoin-plaster.mjs`). To survey: that Rejoin asks which value to keep, as a Split's does; perhaps the refusal naming the wall it can rejoin.
4. *c0, the Bedroom's corner (5, 2.639) sideways leaves a step (W5.1) in Room 2's outline.* Not a fixed 6 to 12 mm: 12 % of the distance (12 mm at 0.10, 49 mm at 0.50), since W3.1 slants by that much and the corner moved level leaves
   its line. The page causes it: the pull holds the corner level with where it was, even when the hand follows the slant (`corner-pull.mjs`). Proposal: a corner is also pulled along its own slanted wall's line, and that pull goes
   before the level one while the hand follows the slant; moved level on purpose, the step is right.

*Notes 3 and 4 built 2026-12-29 (core `fa66441`, `e0009c9`, on `feat/building-plan-to-test`, waiting for the hand test): "The edits that go wrong, built", below. Note 1: kept as it is (the user, 2026-12-29).*

**Note 2, surveyed (2026-12-24, on core `9a98c1b`; harness `leftover/note2/`; prototype `proto.patch`, nothing built, to decide).** In one sentence: after a room's corner is dragged a few centimetres so that a wall shared part-way
slants a little, the floor refuses almost every later edit, or loses its shared wall without saying so.

What a person sees (square plan, Room 2's top-right corner down 0.1, Save): W1's material, W7 out 0.1, W4 out 0.1 and the Bedroom's bottom-left corner down are all refused ("The wall would run into Bedroom (room 2)"); that corner up
0.1 goes through and W3.1 is no longer shared. It happens from about 0.02 to 0.19 m (0.1 to 2.2 degrees), with the Bedroom's bottom-left corner dragged up too. Four causes:

1. *The slant is read as straight* (`room-lines.js`). At a bend where the shared wall ends, the first drag leaves two vertices 2 mm apart ((3.002, 3) and (3.004, 3.00004)). `roomLines` compares each vertex with its two neighbours only, so
   each passes, and the Bedroom's bottom side is read as one line from (5, 3.04) to (0, 3), 24 mm off. The contact goes; every edit writes the floor from that reading. Fix: a run is straight when all of it lies on the line between
   its ends, else it ends at the vertex farthest off.
2. *The bend stays when the wall beside it turns* (the note itself, `corner-commands.js`). The turned W3 passes over Room 2's corner by 0.03 mm (down 0.02) to 23 mm (down 1.5). Fix: the bend slides along the shared wall's line to
   where W3 passes that corner (1 to 50 mm); Room 2 and the shared wall don't change, and back is exact, after a Save too. Drags the other way as today.
3. *G4's rule misses a downward slant* (`contact-bends.js`): there a strip a few mm long lies between the shared wall's end and the bend. W3 down 0.02 is refused, and W3.1 up 0.02 slides the bend 0.5 m along W3 (first drag 0.2 or
   more). No plan of ours has this slant (c1 is its mirror). Fix: the strip counts as the wall's end.
4. *A strip of 0.15 to 0.3 mm belongs to no wall* (`pieces.js`): the corner moved by 8 to 15 mm is refused, and the page shows the code `uncovered_edge`. Fix: covered means its middle lies inside the shared wall.

Measured (`pairs.mjs`: a corner drag of 0.1, saved, then every corner and wall by 0.1): refused for clearance 160 to 56 of 2,548 (square), 345 to 279 of 4,386 (c0), 217 to 113 of 2,821 (c1); first drags that leave a stuck floor 5 to 0.
The 800-floor corpus reads the same, core's 364 derived-geometry tests pass. Driven on the page (`web-note2.mjs`, `web-head-stuck.log`): the same refusals; W3 up 0.3 goes through but not level (2.700 at one end, 2.724 at the other).

Left by the prototype on the square plan, of what a person drags: four refusals for an overlap of 0.002 to 0.04 mm (the check allows 0.001 mm, the grid's own tolerance is 0.15 mm), and Room 2's W8 pushed left (or the Bedroom's W2
right) 0.1 after the slant, for 2 mm: Room 2's corner slides along the slant past the bend, cause 2 again for a wall's drag.

Proposed: causes 1, 3 and 4 in one commit (1 alone would refuse W3 up, which goes through today), cause 2 in a second, one hand test for both; the clearance check allows the grid's 0.15 mm. To decide: that, and whether W8 comes along.

**Built, hand-tested and committed (2026-12-24: core `e798ff6` causes 1, 3, 4 and the two finds, `8389603` cause 2; all four causes and the 0.15 mm allowance agreed the same day). Next, in this order (the user): W8 pushed left, the corner at
the shared wall's other end, then notes 3, 4 and 1.** Tests: `building-plan-derived-small-slant.test.js` (causes 1, 3, 4, the allowance and the two finds below)
and `building-plan-derived-corner-bend.test.js` (cause 2), failing before each part; the test plan c2 is c1's mirror, the downward slant no plan had.

- Cause 2 is a simpler rule than the prototype's: the bend stands where the two walls' bands meet at the other room's corner (`corner-bends.js`), whichever way the wall turns, so its place depends on the shape alone and a drag back returns.
  The prototype handled one side only: with Room 2's corner *raised* 0.1 to 0.6 and the Bedroom's bottom-left corner dragged down through straight, both HEAD and the prototype refused. Out and back with a Save between, 16 cases of ten
  distances (`swing.mjs`): 160 of 160 return exactly.
- Found while building, cause 3 again: W3.1 beside a downward slant, pushed down by its own thickness or more, "would make the room's walls cross". The shared wall's end didn't follow the other room's corner (`face-plans.js`).
- Found while building, on HEAD's plain square plan too: after a Save, a shared wall dragged back a few hundredths of a millimetre off was refused with "Captured faces and accepted wall thickness disagree." The drag lands on a corner less
  than 0.15 mm away, but the wall got the thickness of the distance asked for (`face-commands.js`). `hair.mjs`: left only at exactly 0.15 mm.

- Found by the pair sweep, a loss of cause 1's fix: on c1, once Room 2's joint (its top side, where the shared wall ends) had been dragged by hand, W8 couldn't be pushed in. The drag leaves 12 mm of the side, read as a step to the shared
  wall's end; a scrap almost in line with that wall is no step (`stepToBend`). HEAD refused some of these drags too.

Checks (`note2/checks/`): core 1,395 plan tests and its 37 other scripts, format, lint; web 762, CLI 386, mobile 205; the 14 sweeps and the 800-floor corpus the same as HEAD's. Pairs, refused for clearance (HEAD to built): square 160 to 48 of
2,548, c0 349 to 278 of 4,386, c1 218 to 99 of 2,821, a downward slant of 0.6 411 to 303; the shared wall lost: 10 to 0, 0, 20 to 2, 3 to 1. Went through on HEAD and refused now: six on c0 (HEAD dropped W3.1) and two on c1 (HEAD left a 10 cm
spike, or cut W3 from 2.99 to 1.56 m). Single drags (`pieces/single/note2-*`): square the same; on c1 the Bedroom's bottom-left corner now moves the bend by 2 to 20 mm (0.05 to 0.6 m) where it stayed. On the page: `web-hand1.log` to
`web-hand4.log`, 14 steps, none refused.

*After W8 (decided 2026-12-24), older than this unit:* **the corner at a slanted shared wall's other end** (`other-end.mjs`). Square plan, the Bedroom's bottom-left corner down 0.1, Save, then its bottom-right corner up or down 0.1 to 0.6: refused, "would
make the room's walls cross" or "run into". HEAD refuses about a third of such pairs at any slant; after a slant of 0.1 it went through by dropping W3.1, now it says no. That corner turns the shared wall itself, about a bend it already has.

Not in this unit, on HEAD as well: W3 given another thickness beside an upward slant (0.21 to 0.3 m), then turned to nearly straight, is refused (`invalid_binding`, `binding_thickness_mismatch`; `thick-one-step.mjs`); and a thinner W3 (0.1
or 0.15 m) can't be typed beside a downward slant of 0.3 or 0.6, since typing a thickness doesn't move the bend (`thick-set.mjs`).
*Corrected 2026-12-24 (the wider check):* both were measured with the whole floor's thickness, not W3's: the probes address the wall in a way core ignores. For W3 alone it is the other way round, see family 1 of "The wider check, run".

*Proposed 2026-12-24, not decided:* a sweep over many plans (mirrored, rotated, three rooms, a corridor, unequal thicknesses) that flags what is wrong in itself: an ordinary drag refused, a shared wall lost, a drag back that doesn't return.
The sweeps so far use one two-room layout and mostly compare a change with HEAD, so the downward slant was missed until note 2.

**W8 pushed left beside a slant, surveyed (2026-12-24, on core `8389603`; harness `leftover/w8/`; prototype `proto.patch`, nothing built, to decide).** In one sentence: once the shared wall slants down to the right, Room 2 can't be made
wider to the left at all; nor the Bedroom to the right, in the mirror.

Square plan, Room 2's top-right corner down 0.02 to 1, then W8 left 0.005 to 2: refused at every distance (`survey.mjs table`). Room 2's top side runs on along the slant, into W3's band (2 mm for 0.1 m after a slant of 0.1). With the
slant the other way it goes through: the side runs on clear of W3 and the Bedroom doesn't move.

- *A, prototyped (recommended):* Room 2's side turns at the bend and follows W3's outer face. The Bedroom stays as it is, the stretch along W3 is shared (W3.2, with W3's answers, a door on W3 asked about: `after.mjs`, as on the square plan
  when W3 and W3.1 have different answers; without answers W3.1 grows there, here it can't, being at an angle). Every distance from 0.05 up goes through, the mirror too, and back returns (one stray point 6 mm from the bend to clear).
- *B, not tried:* the slanted wall gets longer and takes W3's end along. No new wall, but W3 tilts, which nobody touched: 2 cm for 1 m after a slant of 0.1, 12 cm after 0.6.

A leaves two shared walls, W3.1 and W3.2, meeting at a shallow bend, and dragging either slides the bend: W3.1 down 0.1 takes 1.2 m of W3, and 5 of 24 follow-up drags are refused or ask about W3.1's door (`after.mjs`, `then.mjs`). G4's
answer, a step at the bend, brings them to 2 in a rough prototype; those two need the step on the other side of the wall. Left by A: at slants up to 0.1, pushes of 5 to 20 mm (the slant the other way refuses some as well).

**W8 beside a slant, built (2026-12-24; A with the step at the bend, agreed the same day), hand-tested and committed: core `33db49f`. Next: the corner at a slanted shared wall's other end (built, below).** `derive/shared-wall-bend.js`, called from `planEnd`; nothing in it applies where a room has a Split at the bend.

- *The push* (`followOuterFace`): Room 2's side turns where it meets W3's outer face and follows it, also when W8 was first pushed in and then out past the bend. The new bend is a station, as the Bedroom's is, so pulling W8 back closes it
  (`closeOnBend`) and Room 2's corner keeps its identity. Only for a wall that crosses the slanted side and passes the bend: the pair sweep found W8 short of the bend turned early (or refused), and the Bedroom's W3, almost along the slant,
  slid 1.7 m down the face instead of making its step.
- *The step* (`stepAtSharedBend`): dragging W3.1 or W3.2 leaves the other standing. A room that grows steps at its bend; the one that shrinks, a wall's width further, clear of the other's step. A step already there goes along, closes, or changes
  sides, after a Save too. With W8 out by less than a wall's thickness there is no room for the step: Room 2's side runs to its corner, and turns at the bend again on the way back (`turnAsStepCloses`).
- *A typed thickness for the whole plan* moves both walls in one edit: the bend goes straight to where they meet (`bendsMeet`). One after the other, the first slid it 1.7 m and 0.1 was refused.
- *Two older faults it met:* the corner fill between walls of unequal thickness at a shallow bend crossed itself (`wallCornerPolygon`; "Cannot project an invalid room polygon" for W3.1 widened to 0.3 beside W3.2 at a slant of 0.6), and a station
  6 mm from the bend stayed on the Bedroom's side once the wall that ended there was gone (`takenBack`, `caps.js`).
- *Left, logged:* at slants up to 0.1, W8 pushed 5 to 20 mm (the slant the other way refuses some as well). W3.1 one way, a Save, then twice as far back: refused in one direction, at the wall's other end, on the committed core and without W8 too;
  for W3.2, as on the square plan.
- *Checks (final code):* plan suite 1408, the other 37 core scripts, format, lint, web 762, CLI 387, mobile 205; the 14 sweeps as on `8389603`. Pairs of drags on five plans (14,929): 54 refused before now go through, five outlines lose a
  redundant point on a straight side, nothing else changes. The page driven headless (`w8/web.sh hand1` to `hand4`): at the opening zoom W8's drag ends at the canvas edge, where the plan scrolls, so zoom out twice first.

**The corner at a slanted shared wall's other end, built (2026-12-24, agreed the same day), hand-tested and committed: core `a3dd23d`.** In one sentence: once the shared wall slants, the corner at its other end can be dragged like any other;
before, it was mostly refused, or it slid the next room's wall metres away. `derive/turned-contact-end.js`, called from `planEnd` and `corner-commands.js`.

- *The other room's side* (`turnedContactEnd`): Room 2's side turned with the dragged corner and was cut where the two lines meet, far along its own wall or behind it. It now makes the step it makes on the square plan, beside the dragged
  room's wall: outside it when the shared wall gets shorter (x 2.8), on its room face when longer (x 3). A plain bend only where the two lines meet between the two.
- *The shared wall's own bend* (`bendBesideTurned`): when the wall turns about it, the bend slides along the own wall (W3) to where both walls meet at the other room's corner, which stays; through level as well.
- *Agreed with it:* when W3.1 ends up level again, W3 stays where it is and steps; the whole wall used to move.
- *Kept:* a step dragged past its start flips in place or is refused, as on the square plan (decision F). A typed run, rise or angle keeps its bend (G37, D11): their own corner moves carry `keepsBend`, and `towards` on the first of two
  steps so that no step is left on the way (`slope-commands.js`). The first full run found this, not the survey, which had run the derived tests only.
- *Precision:* a thickness typed after a slant leaves Room 2's corner 0.02 mm off, which refused the way back; the place of meeting now keeps the shared wall's thickness exact.
- *Numbers:* the corner after a slant, 224 of 224 go through (131 before); dragged back, 280 of 280 return; typed values on slants refused 59 of 240 (80 before), none newly. Pairs of drags on five plans: refused 1080 (1311 before). Three that
  went through are refused now: two of them lost the shared wall (c1, up0.3), one left W3 0.5 m long (up0.3).
- *Checks (final code):* plan tests 1469, the other 37 core scripts, format, lint, web 775, CLI 387, mobile 205; the 14 sweeps as W8's; the 3D view of walls that meet as before (nothing throws, 0 rooms off, 22 of 400 walls).

*Asked at the hand test: W5.1 in Room 2, intended?* Yes. Room 2's top-right corner down 0.31, Save, the Bedroom's bottom-right corner up, then down: released at y 3.00 (level with W3, where the page pulls it) W3.1 is level and W5 keeps its slant,
so they are 0.124 m apart at x 5 and W5.1 is the step between them. Released where it started, y 3.124, W3.1 and W5 are one straight line and there is no step.

*Reminder, to do after the wider check (the user, 2026-12-24); older than this unit, found by its survey:* a rise or angle typed on a slanted W3 beside the bend, with the bend kept, is often refused ("length not reached"): 24 of 288, 25 on the core before this unit. Holding the bend there leaves 4 but adds
13 other refusals, so it was left out (`typed-w3.mjs`).

**The wider check, decided 2026-12-24 (the user): next, before notes 3, 4 and 1.** The sweeps use one two-room layout. The new one: that layout mirrored and rotated, three rooms in a row, three meeting at a corner, a corridor, unequal
thicknesses, an L-shaped room, each square and slanted. It flags what is wrong in itself: an ordinary drag refused, a shared wall lost, a drag back that doesn't return, a corner nobody touched that moves, a wall end far from where it was. No
product code; the result is a sorted list, and nothing is fixed until the user picks.

**The wider check, run (2026-12-24, on core `a3dd23d`; harness `leftover/wider/`; nothing built, the user picks).** In one sentence: on plans with equal thicknesses and two rooms the drags hold up well; what goes wrong comes with outside walls
thicker than inside ones, with three rooms meeting at a corner, after a Save, and in a mirrored plan.

Nine plans, square and slanted: 8,200 single drags of 0.1 and 0.3, each back, back after a Save, mirrored and turned a quarter; then 36,760 pairs (a drag, a Save, every drag of 0.1) on eight square plans. The counts leave out joints (the points where a
shared wall ends) and points the canvas gives no handle; `families.mjs` prints them. Families overlap. Causes aren't surveyed yet.

*What is fine:* dragged back in the same entry, every single drag returns. No corner nobody touched moved, no wall end went far away, no shared wall was lost except by drawing the rooms 0.7 m apart, where they part. A quarter turn never changes a
wall or corner. Three rooms in a row: nothing refused, in single drags or pairs.

1. **Outside walls thicker than the shared wall: the shared wall can't be slanted.** Outside 0.25, inside 0.2 is enough: of 40 drags that would slant it (0.02 to 0.6 m), 30 are refused ("The wall would run into Bedroom"); with equal walls or a thicker
   shared one, none (`thickness/slants.mjs`). On the page: outside 0.3, inside 0.2, Room 2's top-right corner up or down 0.3. 69 single drags on `thin` and `own`. The same for one wall: W3 alone can't be typed 0.25 or more beside a downward slant,
   and beside an upward one the Bedroom's bottom-left corner is then refused. Two core tests should have caught it, but thicken the whole floor: with W3's or W3.1's own thickness 17 of their 45 cases fail (`thickness/tests.mjs`).
2. **A floor stuck after an ordinary drag.** Square plan, W5 (Room 2's own top wall) 0.15 of its own: the Bedroom's right wall W2 out, Save, and 54 of 66 drags and every typed value on any wall are refused ("Wall W5 of Bedroom (room 2) has its own
   thickness (150 mm), but the wall it joins is 200 mm"), until W5 is typed 0.2 or reset, or the new wall W9 is typed 0.15. The drag that makes it says nothing. On the page.
3. **A door jumps.** Corridor, square: its top-left corner 0.1 or 0.3 left or right, and the door to the top-right room, 6.6 m away, moves 0.2 m; after a Save, back, 0.2 m more in the same direction. On the page. Smaller elsewhere: after out, Save, back,
   a door on a wall that turned is off by 20 mm or more in 160 single drags, by less in 785 (half of them under 1 mm).
4. **Three rooms meeting at a corner.** Square: the bottom-left room's top-right corner up 0.3, Save, back: refused ("would make the room's walls cross"); the next room's corner up 0.1, Save, back too; the corridor plan the same. On the page. With one of the
   walls slanted, the corner there and the wall between the bottom rooms are often refused at once (31 single drags). After a Save, over all plans: 99 refused on the way back, 60 with another outline by 10 mm or more.
5. **A mirrored plan behaves differently.** An own wall dragged out by up to its thickness makes its step beside the other room's wall at one end (x 2.8) and in line with its room face at the other (x 3): in the mirror, and on one plan at its two ends. On the
   page with Alt held; without, the pull holds the wall. 67 single drags with another outline, 63 that go one way and are refused the other (29 with three rooms at a corner: a slanted shared wall can't be pulled in at all in the mirror; on the page).
6. **A joint can't be put back after a Save.** Square: the point where W3.1 starts, down 0.3, Save, back: refused ("The wall would run into Bedroom"). On the page. 114 refused, 62 with another outline by 10 mm or more.
7. **Small walls beside a slant** (note 4, on every plan): 161 single drags leave a wall under 5 cm, mostly the corner at the shared wall's end dragged level.
8. *Smaller:* a joint dragged along its wall is accepted and nothing changes (95); a step's corner dragged exactly onto its other corner is refused, 1 cm short of it goes (decision F).

*Found beside it:* `set_property` with `subject: { type: 'wall', id }` instead of `wallId` or `faceId` is accepted and sets the whole floor's value. Three core tests and the earlier thickness probes do that (list in the harness README). The third, W1's material after a small slant,
holds with `wallId` too. To decide: core refuses an address it doesn't know, which also matters for plans edited by an AI's commands.

*Proposed order:* 1 (with the two tests put right), 3, 2, then 4 with 5, since their refusals are on the same plans, then 6; 7 is note 4.

**Numbers 1, 2, 3 and the step of 5, surveyed (2026-12-25, on core `a3dd23d`; harness `leftover/wider-fixes/`; prototype `proto-2.patch`, nothing built, to decide).** In one sentence: with outside walls thicker than inside ones the shared wall can
be slanted, a wall with its own thickness no longer leaves the floor stuck, the corridor's door stays, and an own wall dragged out makes the same step at both ends.

- *1, the cause:* a wall ends square. Beside a slant the extra depth of a thicker own wall goes a few millimetres into the other room at its corner, and the edit was refused. *The fix, two parts:* that end is trimmed along the other room's side, only
  where it would go in (`thick-ends.js`, new, used by `footprints.js`; the saved plans tried, 5 thicknesses by 5 slants, are drawn as before); and a leftover strip beside the shared wall is judged at that wall's thickness, not the outside walls'
  (`stripWidth`, `caps.js`). Tried and dropped: giving the strip to the shared wall (`proto-strips.patch`, `clear-ends.js`), which refused 5 to 12 of about 60 later drags.
- *2, the cause:* both rooms' walls claimed the stretch, and which one won hung on which room's id sorts first; where W5 won, its 0.15 didn't fit the 0.2 between the rooms. *The fix:* a wall whose thickness doesn't fit gives way, the shared wall runs
  on and W5 keeps 0.15 on the rest (`lengthened-rows.js`). In every order and layout (`claim.mjs`). *A consequence:* W2 out 0.3, Save, back: the 0.3 m stay as W3.2, 0.2 thick, since W5 has a thickness of its own; without a Save it returns exactly.
- *3, the cause:* the end of a shared wall skipped the place it stood on when it looked for one to stay at, and took the other shared wall's end, a wall's width away; the door is measured from there. *The fix:* an end with shared walls on one side only
  stays (`corner-stations.js`). A wider rule broke three tests (a corner moved by millimetres was asked about).
- *5, the step only, the cause:* a corner's material belongs to the wall that comes first clockwise, so in the mirror the step didn't see the other room's corner. *The fix:* that corner counts as the other room's whichever wall it is drawn with
  (`material.js`, `jog-retreat.js`). Same step both ways round in the four cases of `step-side.mjs`.
- *The address:* core refuses `set_property`, `set_defaults` and `set_provider` with a `subject` (`invalid_subject`, `property-edits.js`) in place of setting the whole floor. No host sends one.

*Numbers, single drags (`run-3/`, `compare.mjs`, `regress.mjs`):* slants refused outright 18, now 0. Refused, corners, walls and joints: `own` 63 of 536, now 46 of 792; `thin` 59 of 260, now 71 of 772 (the added ones are on slants that couldn't be made); equal walls 44 of 792, the
same. The mirror: another outline 67, now 3; refused one way only 63, now 37. No drag that went is refused now, 74 refused ones go, and on the plans with equal or thicker shared walls no flag is new or larger. W3's and W3.1's own thickness (`thickness/tests.mjs`): 17 of 45
fail, now 2.

*Numbers, pairs of drags with a Save between (`run-2/pairs`, `run-2b/pairs`):* refused 680 of 36,760, now 401 of 37,966: `own` 188 to 53, `thin` 183 to 77, `stagger` 110 to 84, the others the same or a few less. 60 are refused only now, none of which went before (`pairs-check.mjs`):
the first drag was refused then, or the second already was, or the step stands on the other side. The first run did find four on `ell` that went before: a wall no longer than the corner is thick (0.2 m) stepped back until nothing was left; there the step stays at its end now.

*Existing floors:* the 800 of the corpus re-derived and written back, all the same.

*Tests on the prototype:* 1469 plan tests, 3 to settle. "W3 of another thickness … clears the corner too" measures W3's square end, which is now trimmed: its measure has to change for a W3 thicker than the shared wall. "A thickness typed after the slant" keeps two of its cases
refused (W3.1 typed 0.1, half W5's 0.2, with Room 2's top-right corner raised 0.1, then its top-left corner pulled 0.1 or 0.3 towards the Bedroom: "walls cross", as before). The third asks for the address refusal to be translated or listed as English only.

*Left as it is:* on `usual`'s c0, W3.2 and W8 stand back to back: 7 of 66 drags refused, the ones measured 1 to 10 cm of real overlap. A 12 mm edge that is a whole side of a room becomes a wall of its own (W9), which refuses the shared wall's bend on c1; it belongs with 4 and 6.
The mirror's strip that is a wall in one layout and part of the next wall in the other (106 slanted drags). *4 and 6* have other causes, several of them, and are proposed as the next unit.

**Numbers 1, 2, 3, the step of 5 and the refused address, built (2026-12-25, hand-tested the same day).** Core `92af97c` (1), `5360cbb` (2), `5ab3222` (3), `e450a83` (the step of 5), `141b382` (the address); each passes its tests alone. As surveyed above; what differs from the prototype and what was decided:

- New: `thick-ends.js` (the trim, called from `footprints.js`, 0.04 ms a draw) and `derive/strip-width.js`, out of `caps.js`, which is over 300 lines already.
- *Tests, first:* 14 in five files, 10 failing before (`-thick-outside-walls`, `-own-thickness`, `-corridor-door`, `-mirrored-step`, `building-plan-property-address`); `tests/helpers/room-layouts.js` draws a plan from outlines, mirrored if asked. Three older tests now use `wallId`;
  W3's square end is measured only up to the shared wall's thickness; two cases are left out as refused and logged here: Room 2's top-right corner raised 0.1, W3.1 typed 0.1, Room 2's top-left corner pulled 0.1 or 0.3 up, towards the Bedroom.
- *The page, driven headless (`wider-fixes/web-fixes.mjs`):* all steps of the hand test, no page error.
- *Checks (final code, `wider-fixes/checks-final/`):* plan tests 1483, the other 37 core scripts, format, lint, web 776, CLI 388, mobile 205. The wider check as on the prototype: single drags flag for flag, pairs 401 refused (680 before). The 14 sweeps as the last unit's, but for the
  internal ids of a new wall face in three replayed drags; the 3D view as before (22 of 400 walls). Pairs of drags on the example's five plans (15,221): 51 differ, all on c0: in 45 W8's step stands clear of the Bedroom's corner (y 3.2, was 3.0), 6 refused before go.
- *Next, agreed 2026-12-25:* the wider check, the replays and the existing floors move from the harness into form0-core as a geometry test suite, before 4 and 6 (roadmap, chunk 6).

**The geometry test suite, surveyed (2026-12-25, on core `141b382`; harness `leftover/geometry-suite/`; agreed as proposed the same day).** In one sentence: the checks this chunk ran by hand can move into form0-core as one command of about 33 minutes, with every result stored in git, and a
half-minute part of it in `npm test`.

*Measured (one lane):*

- Single drags of 0.1 and 0.3 m on nine plans, 53 slants: 8,157, each with its way back in the same entry and after a Save, 4.4 min; the mirrored and quarter-turned plans add about 6. (8,968 in the earlier count: points without a handle are left out now.)
- Pairs with a Save between, eight square plans: 37,966 in 7.3 min; with the way back 14.7. The way back found 11 outlines or refusals before the last fixes, none after; the rest it says is names and walls that are gone.
- Node 22 and 24 give the same single drags to the last digit, so one stored baseline does for both.
- Stored as text (what changed on the plan, to 0.01 mm): singles 1.8 MB, pairs 6.7 MB; compressed 0.18 and 0.39 MB. Refused or asking today: 241 singles, 719 lines of the pairs.
- Existing floors: 800 distinct (773 and 27 from drafts), 22 MB, 0.23 MB with Brotli. Recorded drags: 560, of which 351 distinct, 0.09 MB. Only test values in the floors, nothing private (form0-core is public).
- `npm test`'s plan part: about 4.5 min on one lane.

*The quick part, measured on ten steps of this chunk (`history.sh`, `pick.mjs`: the single drags on eleven cores, `76a3b54` to `141b382`):* every step changes some single drag, from 8 to 2,272. 13 plans at 0.3 m (978 drags, about 32 s) see all ten, the smallest fixes by one to four drags; every
10th drag (816) sees them too, but which drags those are moves whenever a plan is added; the square plans alone (678) miss three; every 20th (408) misses two.

*Proposed:*

1. *What counts as changed:* goes, refused or asks, and the reason; an outline or a wall's end 0.02 mm or more off; a wall's thickness or the room beyond it; a door's place; what doesn't come back. A wall's name too, listed apart. Not internal ids, nor messages' words.
2. *A changed result fails the run* and is listed with before and now, new refusals first, then what looks wrong in itself (the wider check's flags), then the rest. If it is meant, `npm run test:geometry -- --update` rewrites the stored results, and the commit shows them. Refusals are a file of their own
   (`refused.txt`), so a new one is a line in the commit.
3. *Quick part in `npm test`:* the 13 plans at 0.3 m with their ways back.
4. *CI:* the full run in a job of its own, four lanes, Node 24, when `src/building-plan/` or the suite changes, and by hand; `release:check` keeps only the quick part. How long GitHub takes isn't measured. *(Changed with the user 2026-12-26: after a merge into `main` and by hand, never on pull requests; see unit 5.)*
5. *Where:* `tests/geometry/`, results as text, floors and recorded drags as Brotli files; none of it is in the npm package. `room-layouts.js` and the harness's `plans.mjs` become one helper.
6. *Added to what ran until now:* the plan with outside walls 0.3 and inside 0.2, the usual case, which no sweep runs (about 1 min). *Left out:* the way back in pairs (an option), and typed lengths, which come with the typed rise and angle (queue, 3).

*In units:* (1) plans, single drags, the quick part, the command; (2) pairs, on the slanted two-room plans too; (3) Splits, answers and long drags (about 11 min today, not in the wider check); (4) existing floors and recorded drags; (5) the CI job and the docs. Each is tried on an older core and on a
fault put in on purpose, to see it fail. No product code changes.

**The geometry test suite, unit 1: single drags (2026-12-25, tried by the user and committed the same day, core `af6c1a0`).** In one sentence: `npm run test:geometry` tries 8,836 single drags on ten plans beside stored results and fails on any change; 35 seconds of it run in `npm test`.

- *Built in core (`tests/geometry/`, its README explains it):* `plans.js` (ten plans, 59 slants, `usual` new), `drags.js`, `singles.js`, `plan-state.js` (what a plan shows, as text), `differences.js`, `looks-wrong.js` (the wider check's flags), `changes.js` (the kinds of change, new refusals first),
  `stored-results.js`, `run.js` (`--plan`, `--all`, `--update`). `tests/helpers/room-layouts.js` and the harness's `plans.mjs` are one helper now, with `plan-turns.js`. Tests: `building-plan-geometry-changes` (what counts as changed) and `-geometry-quick` (13 plans at 0.3 m).
- *Stored:* 2.3 MB of text (0.2 MB compressed), 288 drags refused, `refused.txt` 585 lines with the ways back and the turned plans. A plan's way back, and a mirrored or turned plan, has a line only when it doesn't return or goes otherwise. `--update` keeps the line of a result that didn't change.
- *Checked (harness `geometry-suite/`):* all 8,104 drags the survey recorded end the same, with their ways back (`port-check.mjs`); a second run, on Node 22, 0 changes in 650 s (539 s on Node 24). It fails when it should (`fails.sh`): on the core before the step's fix 69 changes (52 of them the mirrored plan), before the
  corridor's door 24, and with a step put 1 mm off on purpose 109. The quick part fails on all three.

**The geometry test suite, unit 2: pairs (2026-12-25, tried by the user and committed the same day, core `07f3499`).** In one sentence: the suite now also tries a drag, a Save, then every drag from there: 61,068 second drags on 14 plans, 13 minutes more; a whole run is about 21.

- *Built in core (`tests/geometry/`):* `pairs.js`, `pair-changes.js`, `stored-pairs.js`; `parts.js` (which plans each part tries, and how it is read, compared and stored); `expected-files.js` (the files, shared). `run.js`: `--part singles|pairs`, `--plan two-c0` (one slant), `--back`. `PAIR_PLANS`: nine plans as
  drawn (all but the corridor) and the example's two rooms with five slants. Test: `building-plan-geometry-pairs` (how pairs are compared, on made-up results). `npm test`'s quick part stays the single drags.
- *When a first drag ends otherwise, nearly every drag after it does too:* those are counted on its line, and only what is refused now is listed. A first drag that is refused stays with the single drags.
- *Stored:* 12 MB of text (0.75 MB compressed; the survey's 6.7 MB was for eight plans), `refused.txt` 2,064 lines, 1,479 of them pairs: `wall_clearance_conflict` 885, `invalid_room_geometry` 388, `binding_thickness_mismatch` 171, other reasons 35.
- *`--back`* also drags each second drag back at once and lists what doesn't return; it never fails the run. Not after a Save: about 8,000 pairs don't return then, as a quarter of the single drags don't (stored there), partly by design (a shared wall then moves only its own room).
- *Checked (harness `geometry-suite/`, `unit2.sh`, `fails2.sh`, `unit2-final.sh`):* the 37,966 pairs the survey recorded end the same (`port-pairs.mjs`); again on Node 22, 0 changes; single drags again, 0. It fails when it should: before the step's fix (c0) 71 changes, before the wall with its own thickness (`own`) 190, 84 of them
  refused, with a step 1 mm off 120. After `--update` on that fault, 0 changes and only the changed lines rewritten. Core 1,509 plan tests, the other scripts, format, lint, package.
- *Found in today's engine, not fixed (small):* c1 (Room 2's top-right corner raised 0.6), W5 pushed into Room 2 by 0.1 and saved; the point where the shared wall ends on the right, dragged down 0.1 and back in the same entry: the door ends 9.9 mm off. The same point is refused for 0.02 (`binding_thickness_mismatch`) and 0.05
  (`uncovered_edge`), and returns for 0.2. `geometry-suite/unit2/two-not-back.mjs`.

**The geometry test suite, unit 3: Splits, answers, long drags (built 2026-12-25, tried by the user and committed 2026-12-26, core `99feb0c`).** In one sentence: the suite now also divides every wall and drags what is left, gives the walls where two rooms meet answers of their own, and drags everything from 2 cm to 1.9 m: 13,100 long drags and 17,315 from divided walls. A whole run is now 105,443 drags, 3,033 of them refused, about 40 minutes (it was 21).

- *Built in core (`tests/geometry/`):* `splits.js` (every wall divided 0.5 m from each end and in the middle, Rejoin, then every drag of 0.1 and back; nine plans), `longDrags` in `singles.js` (ten other distances and back, a shared wall in two goes too; 20 plans). New plans, the example's two rooms: `answers` (W3, W3.1 and W5 each with
  a material, two sides with a finish), `concrete` (W3.1 only), `finishes` (two sides only), `whole` (the setting that moves a shared wall whole both ways, which the CLI preview offers). They are in the single drags too, `answers` in the pairs. `--part singles|long|splits|pairs`.
- *Counts as a change now:* a wall's own answer (material, a side's finish), and a Split point that is gone. An answer that is on no wall any more looks wrong. Inherited answers aren't written, so the older files stay as they were.
- *A wall dragged far parts into two; dragged back, the one that stands where it was dropped is grabbed,* as a person does. Two single drags stored as "gone" (`thick-c1`, `thick-up0.1`) turned out to return.
- *One reader and writer for every part* (`stored-results.js`; `stored-pairs.js` is gone): the 73 files of units 1 and 2, read and written again, keep the same lines (`unit3/rewrite.mjs`).
- *A Save between the Split and the drag changes nothing:* 0 of 3,768 drags on two plans, so the suite drags from the saved plan, a quarter faster. Splits then 0.3 m found nothing that 0.1 doesn't: left out.
- *Checked (harness `geometry-suite/`, `unit3.sh`, `port-3.mjs`, `fails3.sh`, `unit3-final.sh`):* 3,688 wall drags as the old sweeps made them (the example plan, `move_wall` at plan level) end the same. On the code merged with the mobile chat's first part (`a714fe3`), stored on Node 24 and run on Node 22: 0 changes in all four parts (singles 10,372, long 13,100, Splits 17,315,
  pairs 64,656 with the second drags dragged back too: one doesn't return, the door unit 2 lists). Core's `npm test` (1,516 plan tests), format, lint; the package has 391 files, none from `tests/`; 0 product files changed.
  Committed on `744ff0b`: the commits between touch the plan's canvas, commands and refusal texts, no wall engine file; the suite's tests passed again there.
- *Each new part fails when it should:* on the core from just before a fix of its own kind, Splits on `df7c668^` 334 changes, 26 newly refused; answers on `ebe4e59^` 54 and 7; long drags on `668b69e^` 142 and 6. With a step 1 mm off on today's core: 92, 8 and 20. After `--update` on that fault, 0 changes and only
  the changed lines rewritten.
- *The way back grabbed the wrong wall beside a tiny step (found by the last run, put right the same day).* `--back` listed 7 pairs that don't return, where unit 2 listed 1. Six were steps of 2 to 12 mm: the step slides a few millimetres along the slanted wall as it is dragged, and the wall nearest to where it was
  dropped was then the slanted one. The suite now takes only a wall that runs the same way: the six return (`unit3/six-not-back.mjs`, `unit3-again.sh`, a test in `building-plan-geometry-quick.test.js`). The three parts that store ways back, run again: no stored line was wrong.
  The same for corners (the nearest within 2 cm, not the first) was tried and left out: a corner slides too, and an older one can be nearer (`unit3/two-corners.mjs`).
- *Stored:* 21 MB of text in 116 files (1.5 MB compressed), `refused.txt` 3,433 lines.
- *Found in today's engine, not fixed:*
  1. **With any answer on W3.1 or W5 (plaster on W5 is enough), the top-left Bedroom's right wall dragged 0.1 to the right and saved, that room's bottom-right corner can't be dragged up or down any more.** The engine breaks inside and says `invalid_operation`, "Cannot read properties of undefined (reading 'edges')":
     `meetsExistingWall` (`run-edits.js`) looks for an edge the edit took out. The same from Room 2's side (its left wall to the left). 28 pairs on `answers`; as old as `76a3b54`, before this chunk. `unit3/found.mjs`, `found-stack.mjs`. Proposed: right after the suite, before the rest of the queue.
  2. Small: `own` (Room 2's left wall 0.3 thick), that wall divided 0.5 m from its top: the top part pushed out 0.1 goes through and changes nothing. One other wall in all the stored results does that (`corner`, after a first drag). *Built 2026-12-29, core `894295a`, not hand-tested yet.*

**The geometry test suite, unit 4: saved floors, recorded drags (2026-12-26, tried by the user and committed the same day, core `10b31f9`).** In one sentence: the suite now also works out 800 saved floors again and replays 351 recorded drags, each back at once, in 12 seconds, and `npm test` runs all of them.

- *Built in core (`tests/geometry/`):* `saved-plans.js` (parts `floors` and `recorded`), `saved/floors.json.br` and `saved/drags.json.br` (323 KB together; 247 saved plans hold the 351 drags). The older parts' helper opens a saved plan too (`openSnapshot` in `room-layouts.js`). A saved plan stands where a first drag does in the stored files:
  no new format. `expected/floors.txt` and `recorded.txt`, 424 KB.
- *Decided with the user:* all of both in `npm test` (10 s more, beyond the 13 plans agreed at first); each drag with the shared wall setting it was recorded with (the old tool moved it whole always: 36 results differ, and the plan `whole` tries that); each drag back at once too.
- *New in what is written and compared:* free walls, windows, columns, a cleared thickness (`W3 none`), and the answers a drag asks to choose from first (`asks apply/preserve`; 65 drags or ways back ask). The 115 older files read and written again: the same text.
- *The names mapped once, everywhere in the floors.* The mapping used until now left out a room's own default thickness: three floors came out at 0.22 for the 0.25 they were saved with. 795 of the 800 end as in the survey's separate run, the other two but for spaces in an answer.
- *Not faults:* two floors are refused, a wall would divide across a door (`opening_crosses_split`); 277 look different from how the old engine saved them, mostly names and which stretch is whose. What is stored is today's result.
- *What a floor checks:* the plan worked out again as its first edit does. Opening a plan alone doesn't do that.
- *Fails when it should (harness `geometry-suite/fails4.sh`), floors / drags that change:* `76a3b54` 9 / 271, before `ebe4e59` 4 / 228, before `df7c668` 4 / 215, before `668b69e` 0 / 150, a step 1 mm off 0 / 38 (33 refused; that fault is in the drags' code, which the floors don't run). After `--update` on it, 0.
- *Checked (`unit4-final.sh`):* both parts and the four older ones on Node 22, stored on 24: 105,794 drags and 800 floors, 3,035 refused, 0 changes. Core's `npm test` (1,617 plan tests), format, lint; the package has 452 files, none from `tests/`; 0 product files changed. `unit4/try-fault.sh`: the fault on a throwaway copy, for the user's try.

**The geometry test suite, unit 5: GitHub runs it, and the docs (agreed, built and committed 2026-12-26, core `5c3c9fe`).** In one sentence: after a merge into `main` that touches the plan, GitHub runs the whole suite by itself, and pull requests don't wait for it.

- *Decided with the user, in place of the job on pull requests agreed 2026-12-25:* they merge every few days and CI takes 32 s today, so 35 minutes of suite on each was too much. Now after a merge into `main` (`src/building-plan/`, `src/schema/building-plan-*`, the example, the suite and its helpers), and by hand. Publishing starts from a GitHub release, so the result is there before it; it doesn't block one.
  The repository is public, so GitHub's standard runners cost nothing.
- *Built in core:* `.github/workflows/geometry.yml`, four jobs on Node 24 (singles; long with the saved plans; Splits; pairs), no new option in the runner; about 13 minutes here for the longest. A file of its own: `paths` then does the choosing. A test fails when a part of the suite is in no job.
- *The plan's tests, several files at once on CI only* (`scripts/test-building-plan.mjs`, by `CI`, which GitHub sets; one at a time elsewhere). Without it the ordinary CI would go from 32 s to about 7 minutes once the plan is in a pull request: the plan tests take 6.3 minutes here, one at a time; two at once, 3.2, all 1,618 passing (`unit5/checks.sh`), so none depends on running alone.
- *Docs in core:* `CLAUDE.md` (and its two copies, `AGENTS.md`, `GEMINI.md`), `CONTRIBUTING.md`, the suite's README.
- *Not tried on GitHub:* nothing is pushed. The button to run it by hand appears once the file is on `main`. To look at after the first merge: how long the four jobs and the ordinary CI take.

**The crash with answers (surveyed and agreed 2026-12-26, both faults in one unit; built and committed the same day: core `ae594c1`, all checks run; hand-tested 2026-12-28).** In one sentence: when the wall two rooms share has become two walls because of an answer (W3.1 and W5.1), a corner at its end can't be dragged up or down, and dragged sideways it can take the door along and swallow the short wall.

- *What a person sees, both driven on the page (plaster on W5, `state=state-square-w5.json`):*
  1. The top-left Bedroom's right wall 0.3 to the right, saved or not, then its bottom-right corner up or down: nothing moves, the status line says "Cannot read properties of undefined (reading 'edges')". The same at every distance tried from 0.02 to 1 m, from Room 2's side too, and on slanted plans.
  2. **New, and silent:** the same wall 0.3 to the right, then that corner 0.18 to the left with Alt: the door on W3.1 goes from x 4.05 to 4.17, W5.1 is gone and W5's plaster is on Room 2's whole side of W3.1. It happens whenever W5.1 ends up shorter than the wall is thick. Without answers the door stays.
- *Why, two causes:*
  1. `cornerNeighbourRuns` gives Room 2 a run per wall, W5.1's and W3.1's, though they are one straight line that turns as one. The first run puts a step between them, the second takes it out again, and `meetsExistingWall` looks for that step. Skipping the lookup hides it: the drag goes, and the second fault shows instead (the door 0.1 m off, W5.1 gone).
  2. `snapStations` moves the point where a shared wall ended to its new end. The point between W3.1 and W5.1 is no such end, but W5.1's far end within a wall's width is taken for it.
- *Tried on a copy (`answers-crash/proto.patch`):* walls that follow each other on one line turn as one run (as `mergeStretches` does for thicknesses), and a point between two shared walls stays when two met there before the drag and still do. Holding it whenever two meet there after the drag was too broad: 76 pairs that go today asked a question.
  Measured: the suite's pairs on `answers` 58 changes, 24 refused `invalid_operation` and 2 `invalid_room_geometry` go now, 30 no longer ask about W5.1, 2 keep W3.2 (brick) where it became concrete; none newly refused or asking. Single drags and Splits on the plans with and without answers (13,052), 800 floors, 351 recorded drags: 0 changes. 114 corner and diagonal tests pass.
  Against the same drags without answers (200, five slants): the outlines are the same; 12 doors stand up to 13 cm elsewhere, closer to where they were. Why, and why it is left: the next entry.
- *Not affected:* typed thicknesses, alone or both walls at once.
- *Built in core:* `corner-neighbours.js` (walls shared one after another on the same two lines turn as one), `corner-stations.js` (`stationsBetweenShared`), `corner-commands.js`. Five tests in `building-plan-derived-corridor-door.test.js`, all failing before.
- *Checked on the finished code (2026-12-26, `answers-crash/checks-final/`):* the whole geometry suite, 105,794 drags and 800 floors: the 58 pairs above and nothing else. Stored: 56 lines gone from `refused.txt`, none new; every pair on `answers` that goes still returns when dragged back.
  Core 1,623 plan tests and 37 other scripts, format, lint; the 14 sweeps, the five plans' pairs and the 3D view as the last unit's; web 780, CLI 388, mobile 205.
  The wider check's own drags weren't run apart: the suite holds them.
- *Driven on the page with the fix:* the corner up 0.3 and back, down 0.5 and back, saved first or not: it goes, returns exactly and asks nothing. Then 0.18 to the left with Alt: the door stays at x 4.05, W5.1 stays (0.12 m) and W3.1 gets no plaster. Down 0.3 stops at 0.2, in line with W5: the snap, not the fix.
- *Beside the other chats (checked 2026-12-26, before building):* the plan's commands and form0-cli's form filling touch none of these files. The mobile chat's `feat/building-plan-faster-drags` (uncommitted, 39 core files, `derive/pieces.js` and `derived-edit.js` among them) touches none either: the fix applies on it and four probes end the same.
  It adds two test files to `npm test`'s one long line in `package.json`, so this unit adds no test file. **Whoever merges second runs `npm run test:geometry -- --part pairs --plan answers` again:** this unit changes those stored results.

**Numbers 4 and 6 of the wider check (surveyed 2026-12-26 on core `ae594c1`, built the same day on the user's OK, hand-tested and committed 2026-12-28, core `3f017a9`; harness `leftover/three-and-joints/`).** In one sentence: a corner or a shared wall's end point dragged and saved often couldn't be dragged back; now it comes back, and a shared wall made level again leaves no small walls.

- *Today:* 350 of the suite's single drags are refused on the way back after a Save (`refused.txt`, all plans and slants). On the 14 square plans, 88 refused or asked about and 24 with another outline by 10 mm or more. Dragged back before the Save, every one returns.
- *A, the shared wall's end point (number 6; 85 of those 112, and 14 more with answers):* off its line and saved, the wall has an end piece a few millimetres long. `cornerRun` stops there, so the wall turns about a point 5 mm short of its corner and lands a hair inside the other room.
  Tried: the run goes on past a wall's own end piece. And a point dropped exactly on the next one of its wall becomes one with it ("would collapse a wall" today; plans with answers or an own thickness).
- *B, three rooms at a corner, "walls cross" (6 on the square plans):* the third room has a small step beside the dragged corner, with a point on it where the old contact ended. On the way back its corner goes past that point, which stays behind, and the outline crosses itself. Tried: the points it passes leave (`stretch-ends.js`).
- *C, "a gap too narrow" (3, and the L-shaped room's 3 other outlines):* a corner raised by less than a wall's thickness leaves two walls of 0.2 m on the end of the wall below (W11 and W3.2 on `corner`). G9's rule takes such a block along, but measures it as if the wall were level: on the slant it is 4 mm too long and stays. Tried: the rule allows for the slant (`end-situations.js`).
- *With all three, on the square plans:* every case above that was tried comes back exactly, doors to a few millimetres. 
- *Slanted plans, the first run of the whole suite (`abc-*.txt`):* B and C cost nothing. A was too broad: 20 single drags and 146 pairs that go today were refused, and 13 left a sliver of wall. All at the bend of a shared wall that slants down towards Room 2, where the wall's end piece is right beside the dragged point.
- *A, narrowed (`proto-final.patch`):* the end piece at the wall's far end is always passed, the one beside the dragged point only when the drag makes the bend straighter and doesn't go along the wall on the other side. On all 768 single drags of an end point (`joints.mjs`, 12 s): 246 come back that don't today (277 with the broad rule), 46 refused ones go, none is newly refused.
  One drag no longer comes back, on four plans (c2, the Bedroom's end point down 0.1). In a sample of 3,300 pairs: 145 refused ones go, 5 are newly refused, and 306 of the slivers under 5 cm that such drags leave today are gone.
- *The whole suite on `proto-final.patch` (`final-*.txt`; 105,936 drags, 800 floors):* of the 350 ways back refused after a Save, 284 go now and 66 still don't, nearly all room corners (`row` 12, `corridor` 10, `corner` 10, `stagger` 9); 19 of the 284 end with an outline 10 mm or more off. 63 single drags refused at once go now, none is newly refused.
  Pairs: 239 refused or not returning go now, 4 are newly refused, 3 leave a new sliver. Splits 48 and long drags 56 better, none worse. Floors and recorded drags: 0 changes.
- *Worse:* c2, the Bedroom's end point down 0.1, no longer comes back (`thin`, `usual`, `thick`, `own`; on `two` it was refused). Four doors 4 to 50 mm off after the way back: the sliding door below. Pairs: c1 and up0.1, Room 2's end point left 0.1, then its top-left corner up 0.1.
- *Found with it, to do in the same unit: the shared wall made level again (`level.mjs`, the plain example).* One end of the wall down or up 0.05 to 0.3, saved, then the other end as much, 2 cm less or more: of 48, today refuses 25, the prototype 9 (two of the four newly refused pairs are this). Those that go leave a sliver of 3 mm to 3 cm beside the wall's end, on both.

  *Built, core `3f017a9`.* The end point's rule is simpler than the prototype's, because the strips it left are dealt with where they come from:
  - `corner-run.js` (new, from `corner-commands.js`): an end point's run goes on over the rest of its wall up to the room's corner, the wall's own end piece on either side included; not when it is dragged along the wall beside it (the other room's corner stands there). Dropped on the next point, the two become one.
  - `stretch-ends.js`, `leaveBehindCorner`: a wrapped corner takes with it the end points it passes.
  - `end-situations.js`: a junction's corner block may be longer on a slant.
  - `pieces.js`: two lines that face each other over a few millimetres are judged parallel over as much as they are apart. Made level again, W3 passed Room 2's corner 0.8 mm long at 2 degrees and was taken for a shared wall: `invalid_binding`.
  - `corner-stations.js`: an end point that settles doesn't pass the point beside it (a spike of 0.5 mm).
  - `covered-stretches.js`, `coverScraps`: a strip between a shared wall and the room's corner, up to half the wall's width, is that wall's end when at least 95 % of its material is the walls' beside it; so is the piece across a third wall's end, between two shared walls. A wider version took away the 0.189 m wall of c1 (W8 moved in, above) and a 0.2 m one: both stay walls.

  - `session.js`, `dragsWallEnd` (2026-12-27, found by the whole suite on the final code): 26 pairs that go today were refused. The whole shared wall turned where today a step of 10 cm is left beside it, and came a fraction of a millimetre into the other room's corner. An end point refused with its whole wall now goes without it (`edgesOnly`), as today: the session's second try, as for a typed slope or a drag past its start.
    20 of the 26 go again. The other 6 stay refused: the first drag now takes the whole shared wall along, so the other room's corner is 10 cm nearer. Today's code refuses the same second drag on that same plan (`cross.mjs`).

  Tests: `building-plan-derived-way-back.test.js` (10); each rule taken out fails at least one. The shared wall made level again: 48 of 48 go, no small wall left (25 refused before).
  Single drags of an end point (768): none newly refused, none that came back and no longer does. Left as walls where a thicker wall meets a thinner one: c2 down 0.1 on `thick` and `own` (10 and 5 mm), `thick` down0.1, down 0.1 and 0.3 (16 mm, under 12 cm). In pairs 9 more, 1 mm to 4 cm: 5 on `thick` and `own`, 2 on `two` after a first drag that widened the wall, 2 on `two` with all walls equal (Room 2's left wall out 0.1, then the Bedroom's end point down 0.1, on c2 and down0.1: 4.0 and 3.2 cm).
  Today's code leaves a wall of about 10 cm in the same places, but for one: c2, the shared wall in 0.1 from the Bedroom, then its end point left 0.1 leaves 0.8 mm where today nothing is left.
  Typed lengths, runs, rises and angles (3,322 on every slant, `typed.mjs`): none newly refused, 8 refused ones go.

  *All checks on the final code (2026-12-27, `checks-final/`).* The geometry suite, results stored: of the 350 ways back refused after a Save, 66 are left (1 of 84 on the square plans); single drags refused at once 312, now 220; pairs 1555, now 1150; long 848, now 772; splits 266, now 216.
  Refused or not returning, and fine now: 317 single drags, 304 pairs, 76 long, 50 splits. Worse: the 6 pairs, the 12 short walls above, and 15 ways back where only the door is off (0.08 to 50 mm, the sliding door below). `ell`, R's corner down 0.3, goes now but not the same way when mirrored (refused before). Floors and recorded drags: 0 changes.
  `refused.txt` has 963 lines less and 44 more: 32 were refused before and give another reason, 6 are the pairs, 6 follow a first drag that now ends otherwise or was refused (today's code refuses all 12 on the same plan).
  Plan tests 1633, core's other scripts 37, web 780, CLI 388, mobile 205, all pass; the slanted plans' sweeps are the same as the last unit's; the 3D view throws nowhere.
  On the page (`web.sh`): the hand test's three sets as listed in `building-plan-hand-tests.md`, and the crash's steps again, the same as before. On today's code, run in core and not on the page, set A is refused on the way back, set B leaves walls of 5 and 9 cm, set C is refused on the way back.
  In set A the door ends 5 cm to the right after the way back: the sliding door. Points 3 cm apart where the wall was made level again: the canvas gives only the outer one a handle, and that one comes back exactly.
  Between these checks and the commit another chat merged 29 commits into the branch (form commands, the form's session; eight small changes in the engine's older files, none in `derive/`). On the merged code core's `npm test`, format and lint pass. The whole suite did not run again on it: the user, 2026-12-28, leaves it to the chat that merges next. It should show 0 changes.

**No dot where W5.1 meets W5 (the user, at this unit's hand test, 2026-12-28; older than the unit, not surveyed).** In one sentence: a short wall that a drag leaves in line with the next one has no dot at that end, so you only see it is there by clicking it.

- *Seen:* the three-room plan (`state-three-rooms.json`), the Kitchen's top-right corner up 0.5. W5.1 runs from (3, 2.7) to (3, 3.0), then 20 cm are W5's own end piece (W3 joins there from the right), then W5 from (3, 3.2). Nothing marks (3, 3.0) or (3, 3.2).
- *Why:* `canvas-snapshot.js` draws a corner's handle only where the outline turns, and the small dot of an automatic point only where both sides of it are wall faces. A point beside a wall's end in a straight line gets neither (`hasHandle` in the suite's `plan-state.js` follows the same rule).
- *Proposal:* the small dot, not a handle, where a wall face ends in line with a wall's end piece, as where two faces meet; one dot for the pair of points, at the end of the shorter wall. To check: strips of a few millimetres on slants must stay without one, and mobile and the CLI draw the same list.

*Built 2026-12-29, core `a47d020`, not hand-tested yet (below).*

**The edits that go wrong, built (2026-12-29, agreed with the user the same day; core branch `feat/building-plan-to-test`, not hand-tested yet; harness `edits-go-wrong/`).** In one sentence: edits that were refused, or said "applied" and changed nothing, now do what was asked, a wall that ends beside another has its dot, and a corner slides along its slanted wall.

1. *Rejoin of two walls that were never one* (`fa66441`, `cut-rejoin.js`): neither came from a Split of the other, so none was chosen to stay and the write-back, which keeps different answers apart, was left to join them. The longer stays now, then the lower label; values that differ are asked.
2. *A short part of a divided wall pushed out* (`894295a`, `jog-retreat.js`): the other room's wall past the part's far end counted as in the way, and the step was pulled back over the whole part. 17 stored `splits` results changed: 15 refusals that go now, and the push that changed nothing with its way back.
3. *A typed rise, run or angle beside a kept bend* (`2320bf1`, `slope-commands.js`, `session.js`): the bend slides by millimetres as the side turns, so the value aimed from its old place missed. It is aimed again, four times at most; the second reaches it.
4. *A split free wall with one part removed* (`0657c84`, `partition-leftovers.js`): a Split point stays only where two parts still meet.
5. *The dot* (`a47d020`, `wall-joints.js`): a wall's face beside another wall's end has it too, on the web, the phone and the CLI. Rejoin there says "Another wall ends between these portions, so they can't be rejoined."
6. *The corner's pull* (`e0009c9`, `corner-slant-pull.js`): the corner follows its own slanted wall until the hand is 5 px nearer to level or plumb. Found on the page: at 62 % zoom a corner dragged back landed 8 cm above its start, because the corner above was as near; within 8 px the start comes first now.

*Found with it, not surveyed:* on a slight slant (the shared wall's right end 0.1 up, or 0.6), a room's corner dragged 0.1 along it leaves a 10 cm piece of wall that can't be pushed out at any distance, "The wall would run into Bedroom (room 2)". The same before, with "This edit would break the room outline". Harness `edits-go-wrong/other-reason.mjs`.

**A piece of wall beside another room's that can't be pushed out (chunk 15, surveyed 2026-12-31 on core `48c2a86`; harness `short-piece/`; built 2027-01-01 on the user's OK, not hand-tested yet: core `5f80d0a`, `b8bde4f`).** In one sentence: where a slanted wall between two rooms carries on past its bend, the piece past the bend can be pulled in but never pushed out, because the other room doesn't give way as it does for a shared wall.

- *Seen:* the example with the shared wall's right end 0.1 up. Room 2's left wall 0.1 out: its top side grows by W9, 10 cm, beside the Bedroom's W3. W9 pushed up is refused at any distance, "The wall would run into Bedroom (room 2). Try a smaller drag...". Not only short ones: the left wall 1 m out leaves a W9 of 1 m, stuck the same way.
- *Why:* W9 goes on along the slant and W3 is level, so they aren't parallel (1.1° there, 6.8° at 0.6 up) and aren't one shared wall. Pushed, W9 moves alone into W3. With the slant the other way Room 2's side bends and keeps to W3, shared, and the push goes.
- *How often:* every corner and wall of the suite's plans dragged 0.1, 0.3, 0.5, 15,096 plans: 244 such walls stuck, in 220 of them (1 in 69), none on a plan drawn square. 44 of 2 to 20 cm, 189 longer, 11 under 2 cm.
- *Proposal:* when such a push is refused, try it again with the other room's stretch across moving too, as far as it must to stay clear, with a step at each end: what the square plan leaves with a Split there (`square-split.mjs`). Same pattern as `edgesOnly` in `session.js`; refused both ways, the first refusal.
- *Tried on a throwaway copy (`trial.patch`):* 149 of the 244 go, 444 of 454 pushes come back to the start when pushed back at once (10: the script found no wall to push back). No push that goes today changed. Four pairs groups of the suite (`two-up0.1`, `two-c1`, `own-square`, `ell-square`, 15,246 drags): 4 changed, all refused before. Of the 95 left, 47 are where three or more rooms meet (`corridor`, `corner`).
- *Risks:* the other room gets a notch; a push by a door there may still be refused; a refused push is worked out twice in the preview. Not run: the core tests, long drags, Splits, the canvas.
- *Not proposed:* bending Room 2's side so it keeps to W3 from the first drag. It would change drags that go today and give the room a corner nobody drew.
- *Seen with it, not surveyed:* after one drag of 0.1, 576 other walls can't be pushed out either, for other reasons: 366 shared ones over 1 m, 210 with no other room near. 114 are on `thick-c0`, 162 on `corner-down` and `corner-down0.1`. How many are right to refuse isn't known.
- *Built 2027-01-01.* The user: "I'm only worried that we are creating several exceptions. Or is this a backup for very specific scenarios?" It is a backup: one more way in the list of ways a refused edit is tried again (`session.js`, `attempt`); a push that goes never gets there. `derive/facing-beside.js` (new) finds the other room's side across, how far it has to go, and a place for its step at each end; `face-commands.js` moves it with the pushed wall, as the other side of a shared wall moves.
  - *Two older faults, fixed at their source in a commit of their own (`5f80d0a`):* `facingGap` took a line nearly square to another as facing it, over a millimetre or two of overlap, and a step landed 0.2 m off or left stubs a few millimetres high (also on square plans); `retreatStation`, on some plans, left a pushed wall nothing to move, and the push counted as done. Now it is refused.
  - *The trial's count was too good:* some of its "149 of 244" moved a whole side of the other room, its door with it, or left spikes of 3 mm. Found by looking at every result for what looks wrong, not only whether it went.
  - *Also parallel walls:* where the shared wall is thinner than the outside ones, two walls an outside wall's thickness apart aren't one shared wall either, on square plans too. They give way the same.
  - *Measured (`both.sh`, first drags of 0.1, 0.3 and 0.5, each wall beside another room's pushed by four distances):* of 731 such walls 265 were stuck at every distance, 98 are now; of 2,924 pushes 624 went, 2,299 do now, 1,672 of 1,675 come back exactly when pushed back at once. None that went before changed. Mirrored the same, but for 9 walls that differ at one distance. 19 results look wrong to the script, 20 mirrored: of those read, all are shared pieces of a few millimetres where the push equals the wall's thickness.
  - *Left refused on purpose, each would need a rule of its own:* where the other room's side is too short for a step, where three or more rooms meet, and some second pushes where a step would stand on an existing one.
  - *After a Save* a pushed wall dragged back leaves the other room's notch: they are two walls, not one shared wall. In the same open entry it returns whole. Where the two are parallel and the outside walls thicker than the shared one (`thin-c0`, `thick-c0`), a short way back after a Save is refused: "W3.2 would overlap W8.2 by 0.20 m. Move it at least 0.20 m further away, or close enough to share the wall" (G20's rule, 4 new lines in `refused.txt`). Farther back it goes, and so does the other room's wall pushed back (`saved-back.mjs`).
  - *The geometry suite (106,700 drags):* 37 changed. 23 refused before go now; 13 end without the stubs; 1 that moved nothing is refused. Stored again. A typed length beside a bend (5.5 to 6 m on Room 2's top side in the test) is reached now; the test that expected a refusal there has another case.
  - *Checks:* core's plan tests 2,008 and the rest of its suite, web 748, CLI 524, phone 245 and 97 screens, the IFC exporter 45. On the page: the hand test's steps, and the same on the core before.

Checks: plan tests 1,943, web 421, phone 243 and 92 screens; the whole geometry suite, with 23 results stored again (the 17 above, and 6 `pairs` refused before and now for another reason). The steps, each driven on the page: `building-plan-hand-tests.md`.

**A door slides with a turned corner (found 2026-12-26 by the crash's check, older than it, not surveyed; its place in the queue is the user's).** In one sentence: a corner dragged sideways takes the door on its wall along as soon as it also goes a few millimetres up or down.

- *On the example, no answers (`answers-crash/door-slides.mjs`; the same before the crash's fix):* the top-left Bedroom's bottom-right corner 0.3 to the right leaves W3.1's door at x 4.05. With 5 mm up as well, the door is at 4.293, 24 cm to the right; 0.6 to the right, 49 cm. To the left the same.
- *Why (read, not surveyed):* `moveCorner` keeps the points of a side whose line stays (`keepsLine`). On a side that turns, every point between is stretched in proportion (`turnMap`) and the door keeps its share of W3.1; then the end of the shared wall snaps back to Room 2's corner, and the door doesn't.
- *The 12 doors above are this:* without answers the door slides along with the corner. With one, the point between W3.1 and W5.1 slides too; once it has passed the shared wall's end, W5.1 is gone and the door is nearer its place, until it jumps (pushed 0.05 first: 4.057 at 0.22, 4.292 at 0.30; `door-jump.mjs`).
  A rule for those 12 alone would only make one slide like the other. If the door and that point keep their distance from the end that stays, both go away.
- *Surveyed 2026-12-28 on core `1579813` (harness `leftover/door-slides/`; waits for the user's OK, nothing built).* The same on today's code: 0.3 right and 5 mm up, the door 24 cm to the right. `turnMap` stretches everything between the end that stays and the corner by the wall's new length, doors included; a level drag doesn't go through it.
  - *Tried, on throwaway copies:* 1. nothing on the turned wall is stretched, the points where walls meet included (`patch.py`, `RULE=hold`): too broad, on `singles` of `two`, `answers`, `own` 22 drags newly refused, 25 look wrong, 4 corner tests fail.
    2. only doors and windows keep their distance from the end that stays, in both rooms, the outlines as today (`patch-doors.py`): none newly refused, no outline changed, 352 results that were refused or didn't return do now, all 157 corner and diagonal tests pass. The probe's ways back after a Save all end at 4.050, the hand test's set A too (4.102 today).
  - *What 2 changes:* the door only, 1,599 of 1,600 other results, half of them by 15 mm or less, 37 cm at most. 16 ways back after a Save and 7 mirrored drags are listed as worse, to read in the unit. A corner dragged so far in that the door no longer fits asks about the door, as a level drag does (0.6 left, 5 mm up); today the door slides to fit.
  - *Not tried:* the long drags and Splits.
- *Built 2026-12-28 on the user's OK, hand-tested and committed the same day: core `3404458`.* `derive/turned-openings.js` (new) holds the place of each door, window and wall beam on a turned wall, in both rooms, and puts it there once the walls have settled; `corner-commands.js` calls it. Tests: `building-plan-derived-turned-openings.test.js` (5; 3 failed before, the window and the beam on a plain outside wall already held).
  - *Where it showed:* only on a wall that another room's wall meets part-way. On the page a corner drag stays level or plumb unless Alt is held, so with Alt, on a wall already slanted, or by a plan command.
  - *Checked, selected parts (the user, 2026-12-28: the full suite only on specific occasions):* 594 plan tests around it; single drags on all 14 plans (10,372: none newly refused, `refused.txt` unchanged; ways back after a Save that don't return 2,324 to 713, drags that differ mirrored 436 to 127), saved floors (0 changes), recorded drags, pairs on `two` and `answers` square (doors only). On the page: sets A to D. `singles` and `recorded` are stored again.
  - *To do:* `long`, `splits` and `pairs` still have the doors' old places stored. One full run with `--update` once the next fixes in `derive/` are in.
  - *The 16 and 7 listed as worse:* the slanted plans themselves start with the door elsewhere; no drag newly fails to return.
  - *Found with it, older:* a shared wall's own drag beside a slanted wall slides its door up to 6 cm on the plan as drawn or mirrored, not on both (`corner-left`, the wall at 4.1, 3 out 0.3, mirrored; `corner-right`, 1.498, 3, as drawn).
  - *Not changed:* a column against the wall goes along with the corner, on a level drag too (at x 4.75, 0.3 right: 5.013). That is D1, agreed 2026-11-21 (columns and free walls keep their fraction at a corner move).

### G37: a typed length never moves the bend where a shared wall ends (2026-12-21, hand-tested, committed)

In one sentence: on the c1 plan, typing the top-left Bedroom's slanted W3.1 (or its W3 with the
far end kept) moved the bend where the shared wall ends, and the wall stepped instead of reaching
the typed value; now the bend stays, as a split point does, and the other end moves.

Found by D11's survey (`d11/README.md`; `probe-g37-ids.mjs`: every whole-side length of the
square, c0 and c1 plans typed ±0.3 from either end, 104 of 108 reached; the 4 misses are W3.1 and
W3 moving the bend). Decided 2026-12-21 (the user: G37 first, then D11's mockup), option 1:

- A side's corner that is a station (a vertex marked where another room's wall meets, which a
  neighbour's slant bent, G4) moves nothing when a length is typed: core's sides give it no rows
  (`moves: []`) and mark it `bend`, so the default keeps it and its end can't be swapped to move
  (the web needs no change). Asked to move by a command, `set_length` refuses it
  (`length_end_fixed`, "keep it and type the other end").
- A guard: a typed room-side length that the edit doesn't reach (within half a millimetre, T10)
  is refused, so a case missed here can't land silently. It also guards D11's command.
- Not chosen: the pre-G4 slide for typed lengths only (it brings back the slanted leftover).
- `length-commands.js`, `room-sides.js` and the session, not `derive/`: no corpus check.

Built 2026-12-21: `room-sides.js` (a side's corner that is a station: no
rows, `bend`), `length-commands.js` (`set_length` refuses moving a bend; `buildingPlanLengthReached`,
the guard), `session.js` (the guard after the edit: `length_not_reached`), the two sentences in
fr/it/es. Test first: `building-plan-set-length-bends.test.js`, 6 tests, 4 failing before (the
default end, W3.1 typed, the refusal, the guard; W3 typed and c0's drawn corner passed, kept as
guards). Tests: core 1236 (1234 pass, 2 todo, as before plus 6), web 726, CLI 375, mobile 205.
The sweep (`probe-g37-ids.mjs`): every whole-side length offered reaches its value (104); the
bend's four are no longer offered. On the page (`web-type.mjs 2.33`): W3.1 2.330, the bend kept
(a square), W2 out to x 5.301, no page error. Web, CLI and mobile need no change.
Hand-tested 2026-12-21 (the user: "works perfectly"); commit core `0960817`. The public docs need
no change (they don't document typed lengths).

### G2: walls an edit creates are written in the record reader's shape (2026-12-02, committed)

Diagnosed on HEAD after G4: 12 of the 15 tests already passed (junctions ×8, corners ×4: the walls
they created were the stubs G4a made caps). The other 3 (`axes:306` ×2, `cuts:110`) compare the
plan with the plan read back from its record. A subject an edit creates (`newSubject` in
`subject-joins.js`; `partitionSubject` for free walls) has no `providerOverrides` or `repeatable`,
and the write-back copied subjects as they were; the reader always adds both. Measured: the record
written, read and written again is the same (a free wall, a jog drag, a new room), so nothing
reaches storage or hosts (they work through records); only the in-memory plan right after an edit
differed from the plan reloaded.

Agreed 2026-12-02: (a) walls in the reader's shape at the write-back, one place. Rooms a command
creates still lack the reader's empty fields and `null` answers (`room_note`): the session has no
form metadata; no effect on records; recorded, not changed.

**Core** (`f285f99`): `stored-walls.js` writes `providerOverrides` and `repeatable` on every wall.

Tests: core 946, 922 pass, 24 todo, 0 fail; format and lint clean.

- The 15 G2 tests run again; `axes:306` ×2 and `cuts:110` fail on HEAD's code.
- `building-plan-derived-wall-shape` (new, 3): a free wall, a new room's walls and a Split and drag
  read back as written; the first two fail on HEAD's code, the third passes there (kept for cover).

Nothing on the page to hand test (as G16): checked through core and the suite.

### G1 and G10, diagnosed (2026-12-02)

Grouped for diagnosis (both a Split's cut id where it shouldn't be); two causes, so two units.

**G1.** Room 2's east wall Split 1 m from its south end, that portion dragged out 1 m, then the
jog's step dragged 2 m onto the north wall line: the upper Split portion collapses. The step's line
joins the line beyond it (a `shift` end with no station, `stretch-ends.js`), which dropped the
cut's vertex there without its cut; the step's other end kept the cut alone, on the new corner
(9, 6.2), and Rejoin refused it for good (`cut_not_aligned`). The old engine's bug that `56cd5e5`
fixed, whose rule I3 (b) adopted; the derived engine had it before S1 too. Also: the old corner
(8, 6.2), now in line between W6.2 and W7, stayed a plain vertex (a corner to the canvas, nothing
for Rejoin), where the old engine made it an automatic boundary.

**G10.** The shared wall Split, then the Bedroom moved 10 m away: both rooms keep one cut id, and
a Rejoin in the Bedroom rejoins Room 2's Split too (Room 2's two walls merge): an edit of a room
nobody touched. The write-back divides the wall when the rooms part (W5/W7 identity), not the cut
on it. The old engine gave the moved room's copy its own id.

Agreed 2026-12-02 (prototyped in a scratch worktree at HEAD):

- G1, **A1**: where the moved line's end leaves for the jog's foot, a cut on it stays if the foot
  carries the same cut (the jog between the Split's portions closed: a straight Split point);
  otherwise a Split portion collapsed onto a corner and the cut retires in that room. Not chosen:
  a general check for lone cut vertices (a bent Split point, decision D, looks the same).
- G1, **B2**: a vertex left in line at a piece end without a boundary id gets one, shared by both
  rooms as an inserted station's (`placeRoomStations`). Not chosen: marking only this foot.
- G10, **C1**: the write-back divides a cut with its wall: one cut while a piece of wall (or a
  cap's source) runs from its vertices in both rooms; when the rooms part, the stationary room's
  keep the id (as walls, `preferredRoomIds`), the others get a new one. Not chosen: new ids in
  `move_room` only (misses a detach while widening, a face dragged away, `resize_room`).

Found while measuring: the corpus check (memory "derive-corpus-check") read every width as 0.2.
The corpus uses the old property names in the specifications, the walls and the floor; merging
the specifications, as done for G4a, keeps the old key beside today's, whose providers (the floor
defaults) are missing. Mapped in all three, HEAD has 1154 caps (1008 unmapped). G4a's figures (32
floors gained caps, none lost one) were measured unmapped.

### G1: a collapsed Split portion retires its cut (2026-12-02, hand-tested, committed)

A1 and B2 as agreed.

**Core.**

- `stretch-ends.js` (`settleCut`): in a `shift` end with no station, the line's end vertex leaves
  for the foot; its cut stays when the foot carries it, else retires in this room (217 lines).
- `room-stations.js`: a collinear vertex left at a piece end without a `physicalBoundaryId` gets
  that end's marker, as an inserted station does (180 lines).

**What changes.** The step dragged onto the north wall line: no vertex keeps the cut; the corner
(8, 6.2) is an automatic boundary between W6.2 and W7, and Rejoin there gives one north wall.
Closing the jog the other way (the upper portion dragged out into line) keeps the Split point at
(9, 4.2), straight, as before.

Tests: core 947, 925 pass, 22 todo, 0 fail; format and lint clean.

- `split-collapse` (×2, G1) run again; they fail on HEAD's code.
- `split-collapse` (new): a jog closed by the other portion keeps its cut, straight; passes on
  HEAD's code too (cover for A1's other branch).

Measured against HEAD: item 3's replay (351 old-engine drags) identical; the corpus (800 floors,
mapped and unmapped) and the test page's captures (15 floors) write back the same.

Headless: through the canvas controller with the page's policy (`widen`), on
`captured/state-g1-jog.json` (the example with Room 2's east wall Split and its lower portion out
1 m): W6.2 (the step) dragged 2 m up lands on the north wall line, (8, 6.2) a boundary, no cut
left; Rejoin there leaves W3.1, W5, W6.1, W7, W8. `state-g1-collapsed.json` is the result. On
the page Room 2's entry lists W3.1 W5 W6.1 W6 W7 W8 W6.2 and W3.1 W5 W6.1 W7 W8 W6.2; no page
errors.

Hand-tested 2026-12-02: works (the step onto the north wall, Rejoin at the station, Undo; the jog
closed the other way keeping its Split). Commit: core `bade8c6`.

### G10: a Split divides with its wall (2026-12-02, committed)

C1 as agreed.

**Core.**

- `derive/cut-divisions.js` (new, 76 lines), `divideCuts`, called once in the write-back after
  the stations are placed: per cut, the rooms whose vertices of it share a wall (a piece, or a
  cap's source at a bent Split point) are one group; with more than one group, the group of a
  stationary room (`preferredRoomIds`) keeps the id, the others get a new one.

**What changes.** A room moved away from the shared wall's Split has a Split of its own; the
room that stayed keeps the id, whichever room moves; a Rejoin in one leaves the other's Split
and walls. Moved back, the two Splits stay apart (as the old engine), and a Rejoin in one leaves
a boundary there. Unchanged: a side dragged away while a portion is still shared, a bent Split
point (one cut in both rooms). A first version that looked only at the walls touching the cut
vertex broke `axes:358` ×4: at a bent Split point those stretches are caps.

Tests: core 951, 930 pass, 21 todo, 0 fail; format and lint clean.

- `cuts:238` (G10) runs again; fails on HEAD's code.
- `building-plan-derived-cut-divisions` (new, 4): a room moved away, either one (×2); moved
  back; a side dragged away and a bend keeping one cut. The first three fail on HEAD's code; the
  last passes there (cover).

Measured against `bade8c6`: item 3's replay identical; the test page's captures (17 floors) the
same; the corpus mapped: 2 of 800 floors change (two states of one old test whose 0.25 m default
lives in form values the stored snapshot lacks, so its rooms read as unshared and the Split
divides, consistently); unmapped 19 (every width 0.2).

Headless: through the canvas controller with the page's policy, on `captured/state-g10-split.json`
(the example with the shared wall Split 1.5 m from its x 5 end): the Bedroom moved 3 m up has
its own Split; a Rejoin there leaves the Bedroom's bottom one wall (W3) and Room 2's Split with
W3.2 and W3.1. `state-g10-moved.json` is the plan after the move. Both open on the page, no page
errors.

Found: moving the Bedroom back after that Rejoin refuses (`invalid_binding`, "The wall binding
has a missing or invalid extent."). Not G10's: HEAD refuses the same join reached another way (the
Bedroom moved away, Room 2's former shared wall Split, the Bedroom moved back), and so did the
derived engine before S1; the old engine applied it (the joining room gets a station facing the
other's Split). The write-back gives Room 2's 0.5 m Split portion a zero-length binding on the
Bedroom's 1.5 m edge. Recorded as G21 in the triage. Before G10 the same sequence applied only
because the Rejoin in the Bedroom also rejoined Room 2's Split.

Agreed 2026-12-02: G10 committed before G21 (option 1), G21 the next unit, ahead of G17 + G19.
Commit: core `046a0f1`.

### G21: a Split on either side divides the shared wall (2026-12-02, hand-tested, committed)

**Diagnosed.** Facing room lines make a shared wall from parts between both lines' stations;
`mergeParts` (`derive/pieces.js`) then joins contiguous parts of one subject, unless a cut stands
where they meet on the first line of the pair. It never looked at the other room's line. Joining
the Bedroom over Room 2's Split (x 3.5) made one shared piece from x 3 to 5: Room 2 had two rows
on one wall, the wall's segment came from its 0.5 m reference row, and the 1.5 m row got a
zero-length binding (`invalid_binding`). The derived engine had it before S1 too.

Agreed 2026-12-02: **A**, a cut on either room's line divides the shared wall; the other room
gets a station facing it (the old engine's join). Not chosen: B, keep the piece whole and make
the binding writer cope (a Split on one face that divides nothing: no boundary for the other
room, nothing for Rejoin).

**Core.** `pieces.js`: `cutBetween`, a cut on the other room's line where two parts meet,
checked by `mergeParts` (226 lines).

**What changes.** The Bedroom moved back over Room 2's Split, after a Split made while apart or
after G10's move away and Rejoin: it joins, with a station at (3.5, 3) facing the Split, the old
engine's outlines; two shared walls, x 3 to 3.5 and 3.5 to 5. Rejoining Room 2's Split then
gives one shared wall, the station gone.

Tests: core 953, 932 pass, 21 todo, 0 fail; format and lint clean.

- `building-plan-derived-one-sided-cuts` (new, 2): the join over a Split made while apart, then
  its Rejoin; G10's sequence. Both fail on HEAD's code (`invalid_binding`).

Measured against `046a0f1`: the corpus (mapped and unmapped) and the test page's captures (19
floors) write back the same. Item 3's replay: 2 of 351 drags change, one scenario recorded twice
(79, 171): a Split portion of the shared wall pushed 0.6 m into Room 2, dragged back with
`move_wall`. The derived engine (HEAD too) leaves the rooms' Split points 0.2 m apart afterwards
(the Bedroom's at x 3.5, Room 2's at 3.3; the old engine brought Room 2's to 3.5); on HEAD the
0.2 m between them was one wall with a Split on Room 2's side only, now it is a wall of its own
(W3.3). The Split points not lining up again goes with G3 + G9 (drags back into line, G9's
scenario).

Headless: through the canvas controller with the page's policy, on
`captured/state-g21-apart.json` (the Bedroom 3 m up, Room 2's top wall Split 0.5 m from x 3): the
Bedroom moved back joins (W5.1 and W5.2 shared, a station facing the Split); Rejoin of Room 2's
Split leaves W5.2. `state-g21-joined.json` is the joined plan. Both open on the page, no page
errors.

Hand-tested 2026-12-02: works (the join over Room 2's Split, its Rejoin). Commit: core `beb13f4`.

### G17 and G19: rewrites, W3's direction and re-made geometry's ids (2026-12-02, committed)

Diagnosed together (the Shared door moving in some variants): no door moves.

- **G17 (4) and G19's door test (1).** In every failing variant the door spans x 3.6 to 4.5
  before and after each drag. The derived write-back writes each wall in W3's canonical direction
  (its reference row on side +1); a wall stored the other way runs the other way after an edit,
  and its openings' offsets count from the other end, so the tests, which found the door by its
  start (segment start + offset), saw its other edge, 0.9 m away. Which variants: the mirrored
  test plans (made by negating a canonical plan's side signs), and G17's plain exterior one, where
  Room 2's wall W5 takes the stretch over and its direction comes from Room 2's row.
- **G19's reconciliation test (1).** With 0.2/0.5 the thicker shared wall notches Room 2; the
  drag into the Bedroom removes the notch and the drag back makes it again where it was, the
  same label on its step (W5.1), with new vertex ids and a new wall id. The reflection plays no
  part (the plain plan does the same). The derived engine keeps no memory of geometry an earlier
  edit removed; Undo restores the ids. A step with answers of its own can't go (G7).
- Earlier guess not borne out: no floating-point ties, nothing for S3.

Measured on item 3's corpus (names mapped): the first derived write-back turns 1318 of 6077 walls
the other way in 582 of 798 floors (and every wall of 24 mirrored test floors): 1154 exterior
walls the old engine stored with their room side at −1, 382 shared walls; 65 openings stand on
them. They don't move; their offsets change once.

Agreed 2026-12-02: (a) for both, as rewrites (as G5 and G14): W3 stands; geometry that goes and
comes back is new. Not chosen: keeping a surviving wall's stored direction (W3 changed, which
sides, Front and the outside face rely on); reusing ids by matching earlier plans (needs history
the derive doesn't have).

**Core** (`6599049`, tests only): `openingSpans` (helper: openings by their two ends in either
order); `automatic-boundaries:94` (×4) and `drag-regressions:406` compare spans;
`reconciliation:141` checks corner positions and wall labels. Core 953, 938 pass, 15 todo, 0
fail; format and lint clean. Nothing visible: checked through the suite.

Release note (SW5, the queue's item 6): the first derived edit of a record the old engine wrote
writes its walls in W3's direction; about a fifth of the walls run the other way and their
openings' offsets count from the new start; nothing moves. A consumer reading offsets with their
wall's axis (the IFC exporter) stays consistent; one diffing records sees those offsets change
once.

### G3 and G9, diagnosed (2026-12-02); G3 rewritten (committed)

**G3: a test artefact.** The engine does what the test expects. The test ran under the default
`widen`, where Room 2 detaches on the way (F7), and its `move` helper followed every id through
`sharedFaceId`, which reads the rows' lineage (`jogOriginFaceId`, which the derived write-back
writes "as today", `stored-rows.js`): given the Bedroom's own piece W3, it returned the shared
stretch divided from it, already at y 3.6, so the controller sent a zero-distance drag ("applied",
nothing changed). With `move_wall` and W3 dragged by its own id, W3 snaps to 3.6 and the Bedroom's
bottom is straight, at all four zooms. Rewritten (core `fa4b5a3`): `move_wall` (F5, as W1) and
the last drag by its own id. Core 953, 942 pass, 11 todo, 0 fail.

**G9: what a push leaves in the following room doesn't come back.** The shared wall Split at x 3.5,
the Bedroom's portion pushed 0.6 into Room 2: Room 2 wraps round the new 0.2 m shared step, its
jog at x 3.3, its Split staying at (3.5, 3.8) on the moved line. The 0.2 m between its jog and its
Split (y 3.8) is a wall of its own, W3.4: the corner block's material, where the step meets the
pushed portion, covered by no other wall (F4). Dragged back, Room 2's face of the pushed portion
(right of its Split) moves and W3.4 stays: a 0.2 × 0.6 m slit inside Room 2, which M7 refuses.
The old engine put Room 2's Split on Room 2's jog (x 3.3), so everything right of it went back,
and realigned it to 3.5 on closing; item 3's replay drags 79 and 171 are that second half (from
the old engine's pushed state, the derived drag back leaves the rooms' Split points 0.2 m apart).
The derived engine did the same before S1.

Where it reaches: under `move_wall`; outside an entry `widen` applies the drag back and Room 2
stays pushed (F7). **Inside an unsaved entry** the entry return (the kept notch, option 2) makes
`widen`'s drag back return the whole wall first, so it meets the same M7 refusal: the normal web
flow reaches it (corrected 2026-12-02; first reported as `move_wall` hosts only).

Options: (a) fix now: the drag back carries, in the following room, the stretch between its jog
and the dragged piece (or the push puts that room's Split on its jog, as the old engine), and the
Split points realign when the jog closes (79/171); touches `face-plans.js`' following stretch and
cut placement, to size with a prototype. (b) move G9 and the 79/171 alignment to queue item 3
(a drag's leftover), the same mechanism (what a drag created stays behind instead of following
its wall). (b) was chosen before the entry finding; asked again 2026-12-02: **(a)**, prototyped
first.

### G9: a junction's corner block moves with the stretch (2026-12-03, hand-tested, committed)

Prototyped, then built as agreed. The rule, where a moved stretch's ends are read
(`endSituation`): caps between a stretch's end and the line's end already moved with it; now so
does a junction's corner block, a wall of that room alone from the stretch's end to the line's
end, no longer than the wall on the next line is wide there (the jog's wall, or a cap's source at
the corner), whose answers match the moved stretch's wall (`sameCapAnswers`, as F4′ for caps). A
block kept a wall by answers of its own stays, and the drag refuses as before (M7; a first version
without that check broke M7's own test).

**Core.**

- Extraction, a pure move (its own commit, `789ce5e`): `endSituation` and its line helpers from
  `face-plans.js` (285 → 239 lines) to `derive/end-situations.js`.
- `end-situations.js` (`cornerReach`, 99 lines); `prepareEnds` takes the primary's subjects, passed
  by its four callers (`face-commands`, `thickness-commands`, `corner-commands`, `run-edits`).

**What changes.** A Split portion of the shared wall pushed into the neighbour and dragged back
returns both rooms, their Splits facing at x 3.5 (the old engine's result), under `move_wall` and
under `widen` inside an unsaved entry (the entry return). Dragged back part way, the neighbour's
jog shortens: on HEAD it applied but left a 0.2 × 0.3 m finger of Room 2 between the step and the
pushed portion. A further push is unchanged. Item 3's replay drags 79 and 171 still leave the
Split points 0.2 m apart: they start from the old engine's pushed state (Room 2's Split on its
jog), which the derived engine doesn't make; left.

Tests: core 957, 947 pass, 10 todo, 0 fail; format and lint clean.

- `cuts:82` (G9) runs again with `move_wall` (F5); fails on HEAD's code.
- `building-plan-derived-corner-blocks` (new, 4): dragged back with `move_wall`, part way, with
  `widen` in an entry (these three fail on HEAD's code), and a corner wall with a finish of its own
  still refusing (passes there: kept).

Measured against `fa4b5a3`: the corpus (mapped and unmapped), the test page's captures (21
floors) and item 3's replay unchanged.

Hand-tested 2026-12-03 on `state-g10-split.json` in the Bedroom's entry: works (pushed and back,
part way). Seen during the test, expected: with the Shared door 0.10 m from the Split, the push
refused (the new 0.20 m step would stand in the door); the door moved 0.10 m further, the push
applied. Commits: core `789ce5e` (the extraction), `76bab72` (G9).

### G12: a jog the Split spans retires as an automatic piece (2026-12-03, hand-tested, committed)

**Diagnosed.** The shared wall Split at x 4.5 from Room 2, a piece made 0.4 (Room 2 anchoring):
the Bedroom is notched to y 2.8, and the notch's step at the Split (W3.4) is a wall (F4) holding a
copy of the piece's answers, 0.4 included (F1). Reset, the notch closes and W3.4 retires; refused
(`wall_retirement_conflict`). The step carries the cut at both ends (item 4's 4a rule 3), so the
write-back marks it `explicitPhysicalSeparation`, as every wall touching a cut
(`stored-walls.js`), and `retirementSurvivor` then counted its copied thickness as an answer of its
own. Every thickness round trip on a Split piece refused (either piece, either room anchoring,
`midline`, a reset or 0.2 typed back, inside an entry or not); without a Split it applies. The old
engine kept the step as a profile, not a wall: same outlines, the reset applied. An exterior 0.4
Split portion dragged out and back applied only because the portion still held 0.4.

The marker has a second reader: `separated` (`subject-joins.js`), a marked wall never joining a
neighbour on its own. G1's boundary at (8, 6.2) relies on it (the collapsed step stays apart from
W7).

Agreed 2026-12-03: **option 2**, the marker stays and retirement reads a jog the Split spans as
automatic. Not chosen: option 1, not marking such a step at the write-back (the step would then
join in line on its own: G1's step merges into the north wall, no boundary, its tests rewritten;
records change).

**Core** (`eadacb7`).

- `extract-subjects.js` (`jogAtCut`, 123 lines): a wall whose rows all run between two vertices of
  one cut is noted `cutJog`, read from the stored geometry and never written (as `lastWidth`;
  `stored-walls.js` drops it).
- `subject-divisions.js`: `retirementSurvivor` treats it as automatic, its thickness ignored (G7);
  copied values and height still count.

**What changes.** A thicker Split piece reset, or its width typed back, closes the notch: both
rooms as before, the two steps gone (the step at the Split and the one past Room 2's west wall).
Unchanged: a step's copied value refuses once its wall's value changes (as G7's heights); a
thickness typed on the step itself goes with it (G7's limit); G1.

Tests: core 970, 962 pass, 8 todo, 0 fail; format and lint clean.

- `cuts:378` and `cuts:589` (G12) run again; `cuts:589`'s wall count after the reset is 2 lower
  (F4: the notch's two steps are walls while notched). Both fail on HEAD's code.
- `building-plan-derived-cut-jogs` (new, 13): either piece × either room anchoring × both anchors;
  the inherited width typed back; inside an unsaved entry (`widen`, `move_wall`); a copied finish
  closing with its step (these 12 fail on HEAD's code); a changed finish still refusing (passes
  there: kept).

Measured against `76bab72`: the corpus (mapped and unmapped), the test page's captures (21 floors)
and item 3's replay unchanged.

Headless: on `captured/state-g12-thick.json` (the example, the shared wall Split at x 4.5, the
piece x 3 to 4.5 at 0.4), W3.1's thickness reset in its entry through core's record editor with
the page's policy: HEAD refuses; now the notch closes, W3.3 and W3.4 retire, Cancel restores the 12
walls. The capture opens on the page, no page errors.

Hand-tested 2026-12-03: works. Seen during the test, held (to confirm, possibly unrelated): edge
cases when the notch is very small. Commit: core `eadacb7`.

### G11 and G18: rewrites, a portion's stored face and a pin the drag leaves alone (2026-12-03, committed)

**G11 (5): a test artefact.** A partition (1, 1) to (4, 1) in the Bedroom Split at x 2, a portion
moved to y 1.5 (or 1.6), then straightened. A free wall's return stands centred on its split point
(4a-4), so the moved portion's stored face ends half the wall's width past it (2.1 or 1.9). The
tests straightened by the face as split (to x 2), which from the stored face is no parallel move
(`partition_alignment`). The old engine kept its return on one side of the split point, so its
stored face was the face as split. Sent as the canvas (and an AI reading the plan) sends it, the
stored face moved back into line: `cuts:781` (×4) straightens keeping its cut and Rejoins to one
wall, the window at 1.5, 0.6 wide; `cuts:888` asks `opening_cut_requires_confirmation` for a window
on the return (4d, the old engine's answer), then removes it, Undo restoring it.

**G18 (1): not a gap.** Interior walls 0.5, `ask`, the Bedroom's W2 dragged 4 m east with Room 2's
W6 pinned. The old engine refused because its own reshape changed W6 where the shoulder reached its
corner. The derived drag leaves W6 as it is: the Bedroom runs along Room 2's bottom at W5's current
width (R1), W5 wholly shared with its face unmoved, and the plan validates; under `ask` the new
contact's review is asked (the G5 family), either answer giving the same plan. Pins are enforced:
a drag that would move or divide a pinned face refuses (`pinned_wall_conflict`), under both drag
modes, before any question (the preview checks pins; the check runs again after a decision).

Agreed 2026-12-03: both as rewrites (tests only).

**Core.** `194b6b5` (G11): the two straightenings send the stored face moved. `e629ac3` (G18): the
drag applies after the review, W6 and Room 2's corners unchanged (the station where the Bedroom's
old corner was goes), the plan valid; pinning W5 for a 1 m drag (its shoulder divides W5) still
refuses, the plan unchanged.

Tests: core 970, 968 pass, 2 todo (G15, G6), 0 fail; format and lint clean. Nothing visible:
checked through the suite.

### G15 and G6: a free wall refused at creation, and refusals that say what to do (2026-12-03, hand-tested, committed)

**G15 (1): not a gap.** `create_wall` refuses a free wall partly outside its room
(`free_wall_outside_room`, "Wall W9 would leave its room.", D8), and the derived engine did before
S1 (`e3d0e09`); only the old engine accepted it, and the triage read the next edit's refusal into
it. `footprints:398` authored exactly that wall: rewritten (`f496534`) with the free wall (4, 4) to
(6, 4) inside Room 2; the Bedroom's detachment leaves it as it was, drawn.

**G6 (1) and the refusal wording.** Diagnosed:

- The face collapse ("This edit would collapse a wall.") and the derived corner's ("This corner
  would collapse a wall.") said nothing about what to do (the old engine's: "… Move rejected; try a
  smaller drag.").
- `resize_room`'s own refusal named the door ("Door 1 no longer fits its wall. Move it first.") but
  carried no opening id, so the session's opening flow (`prepareBuildingPlanEdit`) replaced it with
  the general "The opening does not fit. Move it or change the wall edit."
- G7's ("This edit removes a physical piece with unresolved answers or records. Resolve them before
  continuing.") named neither the wall nor the way out.
- Found before the hand test, fixed in this pass at the user's request: a corner or face drag past
  the far end gave `polygonIssue`'s own words ("The room boundary intersects itself.", "The room
  has collapsed."); "turn the room inside out" and "would break the room outline" said nothing
  either.

No test or host read the old wording.

Agreed 2026-12-03:

1. Collapses end "Try a smaller move." (which wall collapses isn't known where an end can't be
   placed, so it isn't named).
2. `resize_room`'s refusal carries the opening's id: the session asks "This edit cuts through Door
   1. Keep the previous layout, or confirm this position and remove the opening.", as face drags
   already do (option a). It replaces G16's refusal.
3. G7's names the wall (its label, else its automatic label): "W3.2 has answers or records of its
   own that this edit would remove. Reset or remove them in its entry first."
4. The outline refusals say what the edit would do, then "Try a smaller move.": "This corner would
   make the room's walls cross." (or collapse the room, or turn it inside out; "This edit" on a face
   drag); "would break the room outline" gets the same ending.

**Core.** `21e4ce8` first: `scaleRoom`, `openingStart` and `edgeLength` moved from
`room-resizes.js` (298 to 236 lines) to `derive/room-scaling.js` (69), a pure move. `fae1906`:
`stretch-ends.js` (both collapse refusals), `corner-commands.js`, `room-scaling.js` (the opening's
id and subject), `subject-divisions.js` (`wallName`), `outlineRefusal` in `geometry.js` beside
`polygonIssue` (used by `corner-commands.js` and `boundary-edits.js`), `boundary-rebuild.js`.

Tests: core 978, 978 pass, 0 todo, 0 fail (no gap left as a todo); format and lint clean. 16
checks fail on HEAD's code:

- `jogs:97` back on, with the exact wording.
- `derived-corner-commands` (6 new): onto and past the far end of each wall, across the room, a
  notched outline broken.
- `derived-face-commands` (2 new): W3 and W1 dragged 3 m across the Bedroom.
- `derived-return-answers`: G7's 6 refusing cases check the message.
- `derived-room-resizes`: G16's test asks to remove the door, confirms (removed), Undo restores.

Headless on the page: on `state-g7-jog-height.json`, W3.1 dragged back in the top-left room's entry
refuses in the status line with the W3.2 message, the plan unchanged; on the example, the
bottom-right room's corner (8, 6.2) dropped on (8, 3.2), then dragged past it, gives the collapse
and the walls-cross messages. The preview bundles core when it starts and rebuilds only for
form0-react: restart it after a core change.

Hand-tested 2026-12-03: works.

Found while probing, agreed 2026-12-03 to address next, before G20:

- **G22**: on `state-g7-jog-height.json`, W7 dragged up 2.5 applies, Room 2 losing its part from
  x 3 to 5.2; `undo()` then throws (`TypeError` in `session.js`), both drag modes. Also at
  `eadacb7`; the old engine refused the drag.
- **G23**: a corner move pushing a door off its wall (the top-left room's corner (5, 3) moved to
  (3, 3)) gives the general message: `respanRoom`'s refusal (`corner-commands.js`) carries no
  opening id, as `resize_room`'s did.

### G23 and G22: a corner move that pushes a door off asks; undo after a drag that drops part of a room (2026-12-03, hand-tested, committed)

**G23 (found at G6).** A corner moved along its wall past a door, or onto the station where the
door's stretch collapses, gave the general "The opening does not fit. Move it or change the wall
edit.": `respanRoom` (`corner-commands.js`) and `removeStation` (`corner-stations.js`) refused
without the opening's id, so the session's opening flow couldn't name it (as `resize_room` before
G6). Agreed 2026-12-03 (the same answer as G6's `resize_room`): both name it, and the session asks
"This edit cuts through Shared door. Keep the previous layout, or confirm this position and remove
the opening." `span-remap.js` already gave the opening as `subject`, which the flow reads. A sweep
of every face drag and corner move on the example and `state-g7-jog-height.json` (both drag modes)
now finds no general opening message: every refusal says what to do, or asks.

**Core.** `bba62ac`. Tests: `derived-corner-commands` (2 new, failing on HEAD): the Bedroom's corner
(5, 3) moved to (4, 3) and to (3, 3) asks with the door's id, the plan unchanged; confirming removes
the door, the plan valid; Undo restores it. Core 980 pass, 0 todo, 0 fail.

Headless on the page: the web host asks with the browser's `confirm()`; dismissed, the plan stays
and the message shows in the status line; accepted, the door goes and the corner moves (to (4, 3):
Room 2's top gains a station at x 4; to (3, 3): the Bedroom's east wall turns diagonal). Hand-tested
2026-12-03: works.

**G22 (found at G6).** On `state-g7-jog-height.json`, Room 2's W7 dragged 2.5 m up (past the step
the shared wall's 0.6 m notch made) applies, and `undo()` threw (`TypeError` in `session.js`), on
the page too (Undo left a page error and the plan dragged). Diagnosed:

- The drag's outcome follows the derived rules: the moved line passes W8's far end, so its corner
  slides on to the next edge it meets (x 5.2) and the corners it passes leave the outline
  (`reconnectEnd`'s slide rule, `stretch-ends.js`): Room 2's part from x 3 to 5.2 goes, W8 retires,
  W3.1 (the Shared door's wall) becomes the Bedroom's alone. At 2.3 m a 0.1 m strip stays; at 2.4 m
  the line lands on the step's top and refuses ("would make the room's walls cross"). The old
  engine refused the drag.
- The crash is the history's: an order change records the full id lists, and undone it comes
  first, while the list still holds what the edit left, so each removed id became an undefined
  entry and the next change threw; redone, its check called the history stale. Only an edit that
  removes from (or adds to) a list and reorders the rest hits it (here Room 2's edges: 3 of 8
  removed, the rest reordered). W7 landing exactly on 3.6 (the Bedroom's line, where the canvas
  snaps) reorders nothing, so the first page check passed.

Agreed 2026-12-03: (A) the order change reorders the entries that are there (undone, the added
ones go to the end, where their own changes remove them, and the removed ones return at their
index; redone, the list must hold the entries of `after`); the drag's outcome is kept (the preview
shows it, Undo works, and a room moved away already leaves a shared door on one room's wall).
Not (B), recording such a list whole, which would refuse an undo when another unsaved entry changed
the same list.

**Core.** `c615283` first: `diffBuildingPlanSnapshots`, `locate`, `patch` and `applyChanges` moved
from `session.js` (827 to 700 lines) to `history-changes.js` (129), a pure move. `1ccee30`: the
order change. Tests: `building-plan-history-changes` (new, 6, failing on HEAD): a list reordered
with removals, with additions, with both, with an entry changed, undone and redone exactly; the
G22 drag rebuilt from the example (the notch, then W7 2.5 m up), undo and redo, both drag modes.
Core 986 pass, 0 todo, 0 fail.

Headless on the page: before the fix, W7 dragged to 3.31 left a page error on Undo and the plan
dragged; with it, Undo restores the room (to 3.31 and to 3.6), no page errors. Hand-tested
2026-12-03: works.

### G20: an edit that would make two rooms' walls cross is refused; G24 found (2026-12-07, hand-tested, committed)

**Diagnosed** (probes in `.local-test-harnesses/form0-building-plan-20261102/g20/`, README there).
Reproduced on HEAD and on the old engine (`e3d0e09`): identical on every path. Two rooms' exterior
walls facing each other closer than both widths together are reached by `create_room` without
seating or with `attach: false`, `move_room` without a tolerance, any face drag (the canvas sends no
tolerance; a drag near a neighbour's line snaps to it, one further off doesn't), a floor's exterior
thickness and one wall's thickness. The canvas's drawn and moved rooms (`attach`, 0.25 m) are safe
with 0.2 m exterior walls but not with thick ones: gaps between e + 0.25 and 2e still overlap (0.5 m
walls at a 0.8 m gap). The triage row's "with or without `attach`" was too broad: the 0.3 m example
seats with the canvas's tolerance. Two kinds:

- **Crossing**: the gap wider than the thicker wall, narrower than both: the walls run into each
  other, which can't exist.
- **One band**: the gap equal to the thicker wall: one wall between the rooms written as two
  exterior walls, the family seating joins (G13). A gap narrower than the thicker wall already
  refuses (the clearance check: the wall would enter the room).

Item 3's corpus (800 floors): as the old engine stored them, 31 one band (rooms never bound before
`bind_faces`); re-derived, 5 crossing (all floors whose 0.25 widths live in form values the snapshot
lacks) and 2 one band. No real derived plan crosses; none of the 22 test-page captures is flagged.

Agreed 2026-12-07, option A: a refusal in `derivedCandidateIssues`, beside the clearance check and
Q5, on every edit (validation can't say what to do at the time; seating can't help a thickness).
Not B (one band refused too: it would turn G24 into a refusal instead of a join, refuse a shoulder
drag already hand-tested, and G13's `attach: false`), C (seat instead: rooms jumping up to 0.6 m,
thicknesses still unchecked), D (a plan problem only) or E (accept). Details:

1. Only an edit that makes walls cross, or cross deeper (per pair of rooms, by overlap area), is
   refused: a plan saved with crossing walls stays editable.
2. "W9 would overlap W3 by 0.1 m. Move it at least 0.1 m further away, or close enough to share the
   wall."; for a data edit (a thickness) "… Choose a thinner wall or move the rooms apart.". The
   edited wall comes first. Walls are named by label only, a change from the agreed "Room 1's wall
   W3": rooms are numbered by their order on the floor, and on the test plan the new room's own
   name was "Room 1" (its automatic name) while the message's "Room 1" meant the top-left Bedroom.
3. Measured along both rooms' own edges: corners and caps are left alone; narrow gaps between two
   rooms' walls (a joint may be intended) aren't refused.

**Core.** `1356f84`: `derive/facing-wall-overlaps.js` (new, 117 lines), Q5's helpers exported from
`self-facing-walls.js`, `wallName` from `subject-divisions.js`; `derived-edit.js` is now 294 lines
(extract before the next addition). Tests: `building-plan-derived-facing-walls` (new, 6; 5 fail on
HEAD, the sixth checks what must still be accepted): every path inside and outside an unsaved
entry, the canvas's drawn room at 0.5 m walls, both thickness edits, a rotated plan, a plan that
already crosses (an edit elsewhere and a move away apply, a move closer refuses).
`contact-jogs:153` drags 0.2, not 0.25 (the step's wall then touches Room 2's). Core 992 pass,
0 todo, 0 fail. Prototyped first: refusing both kinds failed 9 tests (G24's 4, the shoulder's 3,
G13's `attach: false`, `contact-jogs:153`); crossing only, 1.

Headless on the page (`captured/state-g20-third-room.json`: the example plus a room R#1, named
"Room 1", at x 0 to 2.5, y 4 to 6): in its entry, W9 dragged 0.7 m up refuses in the status line,
the plan unchanged; 0.8 m (and 0.77 to 0.81, snapped) joins the Bedroom's W3 as before; W10 0.2 m
towards the bottom-right Bedroom refuses; W10's thickness 350 mm refuses (by the field and in the
status line), 300 mm applies. A drag under about 12 px doesn't start, on any wall (as before).
Hand-tested 2026-12-07: works.

**Found: G24.** At the example with interior 0.5 (`automatic-boundaries`' fixture), the Bedroom's
W2 dragged out along Room 2's top joins the new stretch with Room 2's W5 at 0.2; dragged back and
out again, the two 0.2 walls stay in one band (2.8 m, or 1.8 m after a 2 m drag), for every return
tried and both answers. The old engine joins every time; the derived engine stacked them before S1
too. Cause: the join writes an explicit `wall_thickness: 0.2` on the stretch, which keeps it when
it returns to Room 2's wall (W5/W7 identity); removed from the stored data, the next drag joins.
Also one band, to look at with G24: `reconciliation`'s shoulder at 0.5/0.2 (`move_wall`, the
shared wall dragged 0.3 m), the Bedroom's 0.3 m jog wall on Room 2's W8's axis over 0.1 m.

The reboot between 2026-12-03 and 12-07 cleared the chat scratchpad: every scratch worktree (13,
pruned) and the page drivers went with it; the old worktrees' diffs could no longer be saved.

### G24: a stretch dragged along a neighbour's wall at its width joins it (2026-12-07, hand-tested, committed)

**In one sentence.** A wall dragged along a neighbour's wall, back and out again could leave two
walls stacked in the same strip instead of one shared wall; now it always becomes one shared wall.

**Diagnosed** (probes in `.local-test-harnesses/form0-building-plan-20261102/g20/`, README there,
"G24"). Two places ask "will these rooms share a wall here?" and read different walls:

- F3 (`explicitContactWidths`, `face-contacts.js`), which gives a stretch the edit lengthened along
  another room's wall that wall's current width when the contact wouldn't form by itself, read the
  facing wall's width at the middle of the facing (`contactWindow`).
- The derivation reads the contact stretch by stretch (where either room's walls end), from the
  wall of the room whose id sorts first.

When the neighbour's wall carried its own thickness equal to the gap, F3 judged the contact formed
and wrote nothing, while the derivation read the dragged room's wall (no value: the 0.5 interior
default) and didn't form it. Two ways in: the first join's own 0.2 left on the stretch that went
back to Room 2's wall (the drag out, back, out again); or 0.2 typed on Room 2's W5 (its exterior
width already), then one drag. On HEAD it hit only when the Bedroom's id sorted first, and only
when the returned stretch covered the middle of the facing (out 2, back, out 1.5 stacked; out 1.5,
back, out 4 joined). `create_room`'s seating was not affected.

Agreed 2026-12-07, option A: F3 reads what the derivation reads. Not B (drop the join's width when
the stretch returns: the typed case stays, and a typed value can't be told from the join's) or C
(a contact forms if the gap matches either wall: changes which contacts form on stored plans).
While implementing, the middle reading turned up (the swapped-ids test failed): F3 now checks every
stretch, through the derivation's own division.

**Core.** `aa3b7e3`: `contactSubjectId` and `contactStretches` (`line-spans.js`, 69 lines) shared by
the derivation (`pieces.js`, no change in behaviour) and F3 (`face-contacts.js`, 171 lines), which
writes the width unless every stretch forms the contact. Tests: `building-plan-derived-contact-widths`
(new, 3, all failing on HEAD): out, back and out again (three sequences, both answers, in and out of
an unsaved entry); W5 typed 0.2 then a drag; the rooms' ids swapped. Core 995 pass, 0 todo, 0 fail;
item 3's replay (560 drags) and corpus (800 floors) identical to HEAD.

Headless on the page (`captured/state-g24-interior-05.json`: the example, interior walls 500 mm), in
the top-left Bedroom's entry at 50%: W2 to 7.01, back to 5, out to 6.51: the new stretch shares
W5.3 with the bottom-right Bedroom (its Walls list W1, W2, W3, W3.1, W5.3, W4); on HEAD that exact
sequence stacks. At 62% a 2 m drag snaps to the other Bedroom's right edge (8.00), out of the
canvas at that zoom. Hand-tested 2026-12-07: works. The shared stretch is 200 mm, not the 500 mm
interior default, by design (F3, R1: it joins at the width of the wall it meets, as a single drag
did before); typing 500 mm on it then applies and moves the bottom-right Bedroom's top down to 3.5.

**G25 (the shoulder, found at G20).** Not F3: at exterior 0.5, interior 0.2, the shared wall dragged
0.3 m into the Bedroom with `move_wall`, the run starts at the corner block's outer edge (G9), which
is Room 2's W8's outer face, so the Bedroom's new 0.3 m jog wall and W8 fill one 0.5 band over
0.1 m. Agreed 2026-12-07: after S4, looked at on the page first.

### S2: the old engine's code removed (2026-12-07, committed)

**In one sentence.** Nothing changes for someone using the plan: since S1 every edit ran on the
derived engine and nothing a host or a stored record calls reached the old engine's code; S2
deletes it.

**Mapped first** (tools in `.local-test-harnesses/form0-building-plan-20261102/s2/`: `symbols.mjs`
finds what the package's two entry points, `src/index.js` and `src/building-plan/browser.js`, can
reach, function by function). The old engine's only link to live code was `session.js` importing
`buildingPlanEditContext` from `candidate-reconciliation.js`; the repair loop beside it
(`reconcileBuildingPlanCandidate`) had no caller since S1. No public export, host repository
(React, React Native, CLI, templates: no deep imports) or measuring tool used the removed code; two
pre-switch probes (`replay-b27762d4.mjs`, `pass-knockout/patch.mjs`) no longer run, and
`native-adapter.mjs` is a bundle `build-native.mjs` rebuilds. Only three tests reached it: S1's
rewrites had moved the rest onto the public API. Prototyped in a worktree at `aa3b7e3`
(`s2-prototype-cut.patch`): core 992 pass; the corpus digest and every corpus snapshot opened
(`open-digest.mjs`) identical to HEAD.

**No old records.** No package was published with the building plan: form0-core's last release is
0.11.0 (2026-11-01), React, React Native and the CLI published by 2026-11-02, and
`src/building-plan` began on 2026-11-03 on `experiment/building-plan-model` (not on `main`, in no
tag); Reform runs 0.3 to 0.7. SW5 revised (its row above). Pre-version-2 payloads were already
refused without migration (`model.js`, `records.js`), so there was no migration code to remove.
The old engine's fixtures (`normalization-captured`, `session-34ce7725`,
`corner-junctions-today`) stay as input for derived tests, and the corpus as the measuring tool for
`derive/` changes, where a difference is now information rather than a changed record.

Agreed 2026-12-07:

1. D1: everything unreachable in `src/building-plan` outside `derive/` (its test-only exports
   stay: the tests and corpus tools use them).
2. D2: the live helpers moved out first, as a pure move.
3. D3 (b): `model.js` (805 lines, 662 after) only loses code here; its validator moves to its own
   file as S3's first commit, where S3 adds to it.
4. D4: the three tests below; for `boundaries`, option (a): the test and the filter it covered go.
5. D5: comments that named today's engine updated.

**Core.**

- `7b21cea` (pure move): `buildingPlanEditContext` to `edit-context.js`, `junctionIntersection` to
  `geometry.js`, `partialOpeningCuts` to `opening-edits.js` (its only user). Core 995 pass.
- `d7c8d0e` (S2): 13 modules removed (`operations.js`, `axis-edits.js`, `physical-pieces.js`,
  `topology.js`, `material-profiles.js`, `junction-edits.js`, `editing-cuts.js`,
  `candidate-reconciliation.js`, `partition-edits.js`, `boundary-edits.js`, `contact-holds.js`,
  `wall-extents.js`, `wall-divisions.js`), and the old engine's parts of `model.js` (rebinding,
  `createBuildingPlanRoom`, `facesOfWall`, `resolveRoomFaceProperty`), `corner-profiles.js` (the
  thickness corners; `wallCornerPolygon` stays), `wall-merge.js` (`mergeWalls`),
  `attachment-seating.js` and `custom-rows.js`: 29 files, 5,891 lines out.
- `opening-edits.js`: the filter for partial opening cuts already in the plan goes. Every edit runs
  this check, so a plan the session writes holds none: 0 of the corpus's 800 floors after the
  derived write-back (1 before, the old engine's).
- Tests: `boundaries` "an unrelated floor edit cannot offer removal for a pre-existing partial
  opening elsewhere" (a plan only the old engine could make) and `reconciliation` "contact
  isolation retains the reference owner after an uncovered leading extension" (an old internal)
  removed. `v2` "automatic retirement preserves independent physical and surface provider intent"
  rewritten in `building-plan-derived-return-answers` (2): the example's jog (the top-left
  Bedroom's shared face dragged 0.6 into the bottom-right one, `move_wall`); its return W3.2 with
  an explicit unknown provider answer, on the wall or on a side, against W3's answer refuses to
  retire (`wall_retirement_conflict`); the same answer retires. It passes on HEAD (behaviour kept)
  and fails with retirement ignoring provider answers.
- Core 994 pass, 0 todo, 0 fail; lint and format clean. React (local core): only the 6 known worker
  failures.

Nothing visible: checked through core and the suites. Headless on the page with the new core
(G24's driver on `state-g24-interior-05.json`): the same result as G24's, no page errors. The
`core-old` worktree removed (S2 needed no comparison with the old engine).

Next: S3 (A3 grid rounding), starting with `model.js`'s validator moved to its own file.

### S3: A3 grid rounding taken out of the switch (2026-12-07, decided)

**In one sentence.** Nothing changes for someone using the plan: positions stay stored as edits
compute them (cleaned to 1 nm, as today). Rounding them to the 0.1 mm grid would move points by at
most 0.05 mm, but on slanted plans it made the plan refuse ordinary edits, so A3 leaves the switch.

**Measured** (tools and the prototype in `.local-test-harnesses/form0-building-plan-20261102/s3/`):

- Off the grid today (`off-grid.mjs`): in the test page's captures, 97 of 526 corner coordinates of
  rooms without slanted walls and 25 of 96 of slanted rooms, all within 0.05 mm (values such as
  12.99275 or 11.077203407: drawing, pulls to other walls, seating). Drags already move by the
  centimetre step (`drag-step.js`); the canvas keeps openings to the millimetre.
- Prototype (`s3-prototype-round-edited.patch`): every point an edit moves (room corners, free-wall
  paths, elements) put on the grid in one place before the write-back (`followAndWrite`), points
  it left unchanged; the validator's binding checks at 0.15 mm. 104 of 994 tests fail, nearly all
  with slanted walls or on rotated plans: `wall_clearance_conflict` 74 times against 3 (ordinary
  drags of slanted shared walls refused, "The wall would enter Room N"), and lengths no longer
  exact (a wall beam divided at a Split stored 0.9999 instead of 1; a free wall drawn on whole
  numbers at 2.000011).
- Why: each end of a slanted shared wall rounded on its own leaves the two rooms up to 0.14 mm off
  the wall's thickness apart. The derivation compares at 0.15 mm (`derive/grid.js`); the wall
  clearance, room overlap, facing walls, contents placement and the validator compare at 1 µm.
  Relaxing only the binding check (SW4 as decided) holds only for plans without slanted walls.
- G17 and G19 were not floating-point ties (their section, 2026-12-02): nothing for S3.

Options: (a) A3 in full: round what edits write and move every check that compares rooms and walls
to 0.15 mm (about 10 modules, the 104 tests to triage, typed lengths on slanted walls no longer
stored exactly); (b) round only what an edit is given (a drag's distance, a corner's target, a new
room's corners, the Split station, typed lengths), what follows from it exact, nothing relaxed
(little gain: drags are already stepped); (c) take A3 out of the switch.

Decided 2026-12-07: **(c)**. SW4 revised (its row above); the switch ends with S4. A3 waits in the
queue ("Held") with the condition for taking it up: **S3/A3 are needed only when something depends
on stored coordinates being exactly equal or on a common grid and can't use the 0.15 mm tolerance**:
a polygon library on an integer grid (Clipper2 for material and caps), an export, sync or merge
that compares plans value by value, or a bug traced to floating-point drift that the 1 nm cleaning
and the 0.15 mm tolerance don't absorb. Even then it comes with the 0.15 mm tolerance in every
check that compares rooms and walls. The validator's move to its own file (S2's D3 (b)) goes with
it: its reason was S3 adding to it.

No core change, no core commit. Next: S4, mapped first.

### S4: the engine option removed from every host (2026-12-08, checked, committed)

**In one sentence.** In the CLI preview's Settings, "Geometry engine" is gone, and so is the note
under "When dragging a shared wall" that pointed to it; on the web and on mobile nothing changes
(the option was never on screen there).

**Commits:**

- form0-react `f08ba0a`: `buildingPlanDerivedCommands` removed from `FormRenderer`, the section
  view, the canvas host and its mount, and 18 test files. `building-plan-derived-engine.test.jsx`
  deleted (it only checked that the option reached core). `worker-record-path`'s rooms share their
  wall when created, one thickness apart, instead of through `bind_faces`.
- form0-react-native `e8811c0`: the prop and its plumbing (editors, screen context, canvas). The
  engine fixture keeps only the boundary-row refusal; the touch fixture's rooms join when created.
- form0-cli `972cc28`: the Settings select, the shared-wall note, five keys in each of the four
  locales, the renderer's setter, the event client's getter, the preview sessions' option, and
  `appendSettingsSelect`'s `help` argument (both its users gone). The engine test cut to the
  boundary-row refusal and renamed `building-plan-boundary-row.test.js`; the fixture finds the
  shared face by its wall.
- Not in git: the Expo template's uncommitted local engine switch discarded (saved as
  `s4/expo-local-engine-switch.patch`); the harness's `preview.mjs` (`engine=current`) and
  `replay-wall.mjs` stop passing the option (the copies before are in `s4/`).

**Triage** (approved 2026-12-08). After the fixtures were rebuilt, 15 tests failed. All were
rewritten; none was removed, and none is a gap:

- React Native touch (4): the door and detachment tests looked the face up by index or by height,
  which now finds the remainder W3 (the top-left Bedroom's bottom, x 0 to 3) instead of the shared
  W3.1. They take the face on the shared wall. Detaching (the top-left Bedroom moved 10 m left)
  retires W3.1, and each remainder keeps its id and stretches to its own room's edge: W5 from 3 to
  8 along the bottom-right Bedroom, W3 the moved room's full width.
- CLI drawing (4): W3.2 was the old engine's label for the top-left Bedroom's remainder (the CLI's
  `verify-building-plan-continuous-drag.mjs` drags it at x 1.5). The drags now move each room's
  remainder: W3 down from the top-left Bedroom, W5 up from the bottom-right one. The junction is
  rebuilt mid-drag, the drag reaches its endpoint, and the other room only gains junction points,
  as the test asked before. The triage had proposed dragging W3.1 from each side; that carries the
  neighbour's corners, a different case, so the remainders keep the test as it was.
- CLI copy decision (4): widening the top-left Bedroom lengthens the shared stretch on the derived
  engine instead of splitting it, so no question came. The test splits W3.1 (`split_face`), as
  core's own test of the question does. Both pieces keep the answer, and an applied split returns
  its new cut, to select.
- CLI pending thickness (1): the jog is one resize: W3 1 m into the top-left Bedroom (its corners
  at y 0, 2 and 3, now checked).
- CLI Add beams (2): not caused by S4. Since core's wall beams (`4fbfd03`) the test opened the
  wall-beam list (`face_beams`) from a room ("Open the parent editor first"); the old fixture's
  failure hid it. A room's beams open from the room, and a new case adds a wall beam from one of
  the room's wall rows, as doors and windows are added (2 more tests).

Each rewrite fails when its rule is broken (mutated copies in `s4/mutations/`): a door on W3 instead
of W3.1 fails the three door tests (no question; no projection in the bottom-right Bedroom); a 1 m
move that doesn't detach fails the detachment test; dragging W3.1 instead of the remainders fails
the four drawing tests (the neighbour's corners move). On HEAD these files failed whole, as their
fixtures used `bind_faces`.

**Results:** React 640 of 646 (the 6 known worker failures; 2 tests fewer, the deleted file), the
smoke test on the page as G24's. React Native node 196 of 196, jsdom fixtures 67 of 68 ("Rooms 2",
failing on HEAD too). CLI 327 of 327 (325 plus the 2 wall-beam cases). The CLI preview checked
headless (`s4/cli-settings-drive.mjs`): Settings end with "When dragging a shared wall" (widen,
move_wall) and no note; saving "move_wall" persists and reopens; no page errors. No reference to
the option remains in any repository (`git grep`).

Left out, to revive or delete later: form0-react `scripts/verify-building-plan.mjs` and the CLI's
five `scripts/verify-building-plan-*.mjs` (2026-11-06 to 11-10, run by no npm script). Two use
fields core no longer has (`floor_elevation_m`); the other four use the CLI fixture with the old
engine's labels (W3.2). (Triaged 2026-12-08: see "The old verify scripts".)

Next: the SW6 hand tests (CLI preview edits, mobile, web smoke test), then G25.

### SW6: the hand tests (2026-12-08, CLI preview done, mobile moved to step 5)

**In one sentence.** In the CLI preview, drawing and moving a room, dragging a wall, Undo and
Redo, a Split and a door all work; its Settings dialog now shows "Building Plan Editing" like the
other groups and scrolls on a short window.

**Checked:**

- CLI preview, headless first (`sw6/cli-edits-drive.mjs`, real pointer, 11 steps, no page errors):
  in the floor's entry, a room drawn at 10 to 13 × 0 to 3 and moved 1 m down; W2 (the top-left
  Bedroom's right wall) dragged 1 m right, the room becoming 0 to 6 wide; Undo and Redo; in the
  top-left Bedroom's entry, W1 split (W1.1 appears) and a door placed on W4; both entries saved,
  none left open. Then by hand on the same preview (`sw6/cli-preview.mjs`, port 4182): all works.
- Web smoke test: headless at S4 (G24's page drive).
- Mobile: moved to step 5 (decided 2026-12-08), where the touch editing is reworked anyway. The
  Expo template already links the local form0-core and form0-react-native, so it runs the derived
  engine.

**Found at the hand test, fixed** (form0-cli `ab782c1`):

- "Building Plan Editing" looked unlike the other Settings groups. It was a fieldset: its title sat
  on the border in normal weight; it could not shrink, so its long selects ran past the dialog's
  right edge and were cut off; and each label flowed inline with its select. It is now a settings
  group like "Record preview" and "Building Plan Labels", and its three selects use the "Record
  classification" row (label above a select that fills the row), built by one helper instead of
  two hand-written copies.
- The dialog could not be scrolled: on a 390 × 640 window it was 894 px tall, its top 127 px above
  the window and Save below it. It now fits the window, 16 px from each edge, and its body scrolls
  between the title and the buttons.
- Checked headless at 1400 × 900 and 390 × 640 (`sw6/settings-look.mjs`, `sw6/settings-scrolled.mjs`):
  Save in view; the three groups with the same border, padding and bold title; every select inside
  its group; no page errors. CLI 327 of 327 (no test loads the preview's browser files).
- Left as it was: two long choices are cut off in their closed select at the dialog's 360 px width
  ("Apply new defaults automatically (default)", "Move it towards the neighbour, widen it away
  from it (default)"); the open list shows them whole.

Next: the old verify scripts (left out at S4), then G25.

### The old verify scripts (2026-12-08 to 12-09, triaged, revived, committed)

**In one sentence.** The CLI's real-pointer checks run again, eight npm scripts
(`verify:building-plan:<name>`); a reload of the CLI preview no longer runs out of plan modules;
and in an entry, a drag back returns only what the entry's own drags pushed, not the give-way of
a typed thickness.

Triage (harness `verify/TRIAGE.md`, agreed 2026-12-08: the limit tied to the module count, the
scripts as recommended, React's deleted, G26 option (b) diagnosed first).

- *The limiter* (form0-cli `784cf85` move, `8fdde4b` fix): a page load fetches every plan module
  (204) and a reload revalidates each, so the old 1000 a minute ran out at the fifth reload. The
  limit is now the module count × 25 page loads a minute, per client; a test loads every module
  ten times.
- *G26* (form0-core `6dbc49a` move, `3336927` fix; option 1, the restart rule): each plan an entry
  went through records what made it (opened, a drag, anything else); a neighbour's face that
  anything else moved counts from the plan after it. The managed canvas passes its operation to
  `synchronize`. Accepted cost: a push made before a typed thickness or an Undo is no longer
  returned. Hand-tested: the bottom-right Bedroom's notch after the typed thickness stays (its
  give-way).
- *N3 pinned* (form0-core `7195e4d`): a shared wall widened by a drag away, then dragged back
  towards the neighbour, moves whole at its widened width (F5/F7), in an entry and outside one;
  left out on purpose at option 2 (2026-11-22). Found as "G28" by the out-and-back check, which
  was dropped.
- *The CLI scripts* (form0-cli `761f1dc`): `-cancel-preview` (its red-pixel check had nothing to
  check: Cancel is checked on the record), `-continuous-drag` (relabels), `-junctions` (the step
  is a wall, F4), `-default-boundaries` (the face followed by id; the preserve half deleted; a
  shared wall's face must move the drag's way, where it lands is core's: R1 lands it one interior
  wall from the neighbour, F7 holds it at the widen limit; W2 lands exactly). The 1701-line
  `-preview` split into four (`-preview-drawing`, `-editors`, `-walls`, `-thickness`) over
  `scripts/building-plan-preview/` (`seeds.mjs`, `harness.mjs`), each scenario with lifecycle
  events off and on: 16 kept (9 passing, 7 rewritten: the thickness typed in mm with both anchors
  and Reset, a Split piece its own wall, the derived example's face counts, "Split distance [m]",
  nested editor widths and edge pan without observations or wall grouping); 10 deleted (the two
  observation ones, the six old-geometry ones, jog corner and shared diagonal: core covers them).
  A room's walls are answered 200 mm, not "0.2" (a 0.2 mm wall before). `-default-boundaries` is
  388 lines, to split later.
- *React* (`e506dcc`): `scripts/verify-building-plan.mjs` deleted (the pre-refresh UI, no npm
  script).

Headless: every npm script passes (harness `scripts-unit/npm-*.log`); core entry-return 12 of 12.

Found, queued (2026-12-09: addressed when needed):

- *G27*: dragging W2 far right and releasing asks "Review wall changes"; while it is open the plan
  shows its old shape, so the change is confirmed unseen (CLI canvas pixels and plan unchanged).
  Not traced; React not checked.
- *G29*: the room wall editor's labels skip the plan's presentation: "Thickness (m)" over a value
  in millimetres (200), "Height (m)" for "Height [m]"; the floor's fields show their units. A
  value typed by the label (0.2) makes a 0.2 mm wall. Not traced.

Next: G25.

### G25: a shared wall moved with move_wall gives one plan from either side (2026-12-09, hand-tested, committed)

**In one sentence.** In the CLI preview with "Move the whole wall both ways", dragging the
top-left Bedroom's side of W3.1 up past its width now leaves the same corner as dragging the
bottom-right Bedroom's side: the top-left Bedroom's step one interior wall from W8, the stretch
between them a shared 200 mm wall (W8.1), not two 500 mm walls in one band.

**Looked at on the page first** (harness `g25/`, the derived example at exterior 0.5, interior 0.2):
the corner looked clean either way, as both walls draw in the same dark fill; the band was in the
plan only. Up to the shared wall's width (0.2) both sides gave one plan. Beyond it, dragged from
the bottom-right Bedroom (either drag mode) the step landed at x 2.8 and W8.1 was shared; dragged
from the top-left Bedroom with move_wall the step stayed at x 2.5, outside W8, while W8 lengthened
beside it: one band over the drag less 0.2 (0.1 m at 0.3, 0.6 m at 0.8). Only the CLI reaches it:
web and mobile use widen, and no host sends `resize_preserve_group`.

**Cause.** Not G9's corner block (traced: it changes nothing here). `resizeOnce` edited the dragged
room's run first; a shrinking room's new step is seated (R1, `seatJogStation`) against the walls in
place. Dragged from the bottom-right Bedroom, that room grew first, so W8 was already longer when
the top-left Bedroom's step was seated; dragged from the top-left Bedroom, its step was seated
before W8 grew. Option B agreed 2026-12-09 (one plan from either side; A, accept, and C, one 0.5
shared wall, set aside).

**Core** (`ce334cc` move, `2a654de` fix):

- `face-commands.js`: the growing room's run is edited first, whichever side is dragged (3 lines).
- Pure move first (the reconciliation file was 815 lines): its fixture to
  `tests/helpers/building-plan-reconciliation.js`, the two G5 question tests to
  `building-plan-shared-wall-questions.test.js` (997 of 997 on HEAD's code).
- New test (`building-plan-derived-shared-wall-drag`, fails on HEAD): at 0.3 and 0.8 m both sides
  give the same rooms and walls, labels included, and the step's wall is interior 0.2, shared by
  both rooms, as long as the drag less 0.2.
- Rewrite (agreed 2026-12-09): "a shared wall moved out and back writes no answers (G5)
  (0.5/0.2)". With `inheritedChangePolicy: 'ask'` the drag out now asks once ("1 inherited physical
  value(s) would change": the stretch of W8 becomes the shared interior wall), as the drag from the
  bottom-right Bedroom already did on HEAD. The test answers "Use new defaults" and checks as
  before: no answers written, the drag back free, both areas returned. Fails on HEAD's code.

**Results:** core 998 of 998; format and lint clean. Item 3's replay: the tallies unchanged; only
drags 435 and 442 change, G25 itself, now ending with the shared W8.1 as the old engine did. CLI
327 of 328: the plan-module limiter test returns 404 whenever core is served from a worktree (HEAD's
code fails it the same way); it passes from the core checkout. The corpus and the captures not
re-run: the change is in an edit command, not in deriving a stored plan. The CLI page headless:
the step at x 2.8, as from the other side. Hand-tested 2026-12-09 on the CLI preview (exterior
walls 500 mm, move_wall): works.

Found, queued:

- *G30*: with "ask" chosen for inherited changes (CLI Settings; not the default), answering "Keep
  previous values" to that question leaves the same band, from either room; on HEAD already from
  the bottom-right Bedroom. Web and mobile never ask (their policy is apply).

Next: the IFC exporter suite against the derived core (SW5), then closing the switch.

### SW5: the IFC exporter on derived plans; the switch closed (2026-12-09, checked)

**In one sentence.** Plans the derived engine writes export to IFC as before, in both schemas;
with that, the switch is done: the derived engine is the only one in core, React, React Native and
the CLI.

**The IFC check** (harness `ifc/check.mjs`): form0-exporter-ifc takes core's export and has no
form0-core dependency (its tests build plans by hand: 5 of 5 pass). Plans written by the derived
core, exported full (`exportBuildingPlan`) and compact (`exportBuildingPlanGeometry`), converted in
IFC4 and IFC2X3: the derived example, the example at exterior 0.5, and that plan after W3.1 moved
0.8 up with move_wall from each room. Both export formats give the same IFC in every case; 9 walls,
2 spaces, the Shared door and its opening (11 walls and 13 space boundaries after the drag); G25's
two sides give the same IFC (ids and timestamps masked). Diagnostics, informational and expected
by the exporter's own tests: `nominal_opening_fill` (the door's panel depth) and, in IFC2X3,
`derived_wall_axis` (the axis adjusted to the wall's solid span; the survey length kept).

**The switch, SW1 to SW6:** S1, S2 and S4 done; S3 decided (A3 held until needed); SW5's checks
done (round trip at G2, the CLI, React and React Native suites at S4, the IFC export here); SW6 done
for the CLI preview and the web, mobile moved to step 5. Gaps G1 to G26 and G28 closed (fixed,
rewritten or not a gap); the old verify scripts revived or deleted.

Left, not blocking: G27, G29, G30 (queued, addressed when needed); `-default-boundaries` split
(388 lines); the scratch worktrees in the harness (`g25/wt`, `g25/wt-head`).

Next: queue item 2, step 6 (new data), aligned first; when to merge and publish (queue item 6) to
decide with it.

### After the switch: everything before mobile, then the release (2026-12-09, agreed)

**In one sentence.** Nothing is published yet: form0-core, form0-react and form0-cli stay off npm
and the web template off main until the queued gaps, step 6, the drag's leftover and the small web
items are done. Then comes the release, then step 5 (mobile).

- Order: G29, then G27 and G30 diagnosed together (with the decision whether core's
  `editingPolicy` keeps every option the CLI's Settings offer, or narrows to what web and mobile
  use), then step 6 (queue item 2, its list's order), the drag's leftover (item 3) and the small
  web items (item 4). A3 (grid rounding) to discuss before step 5. Recommended: keep it held, or do
  it right after the diagonals unit, which works on the same slanted plans.
- Holding the release keeps "no published plan records" through step 6: its data changes need
  no migration and no "experimental" note. The release decisions (versions, the records note)
  come back after item 4.
- Asked: does step 6 cover typing a diagonal's projections? Yes: run and rise (D11) and angles, for
  room walls, free walls and beams (agreed 2026-12-02), after the round on slanted plans. To settle
  at its alignment: the axes (the plan's x and y, or the neighbouring wall; settled 2026-12-21:
  the plan's x and y, see "D11"), which end stays (T3:
  the "0" end; the other wall slides parallel, one combined core command), what an angle is
  measured from, and how the projections show on the canvas. A corner-to-corner diagonal
  measurement (magicplan's "Set Diagonal") is not in step 6.

### G29: room wall labels keep their unit and translation (2026-12-09, hand-tested, committed)

**In one sentence.** In the CLI preview a room wall's fields read "Thickness [mm]" over 200 and
"Height [m]", in its entry and in the floor entry's room lists, and plan labels stay in French,
Italian or Spanish; before, they read "Thickness (m)" over 200, so 0.2 typed by the label made a
0.2 mm wall.

**Cause** (harness `g29/`): core's presentation was right (`labels.mjs`: every plan numeric field
gets its unit), and `renderField` drew the presented label. Then every required-state update
rewrote it from the raw schema field (`updateFieldRequired`, `form-state-manager.js`), back to the
schema's English "Thickness (m)", while the value stayed in millimetres. The floor's fields only
looked right because their schema labels already say "[mm]". Web and mobile present the field in
their field renderer on each render: CLI only.

**CLI** (`d29a1a5`, option A of three; B, a separate span for the asterisk, and C, labels without
"(m)" in core, set aside): `updateFieldRequired` writes the presented label. New test in
`building-plan-measurements.test.js` (en and es, a room wall's thickness and height, a floor
field), failing on HEAD's code with "Thickness (m) *".

**Results:** CLI 329 of 329 against the local core; verify preview-thickness 6 of 6,
preview-editors 8 of 8; the page headless: every room wall field "Thickness [mm] *", "Height
[m] *". Hand-tested 2026-12-09 on the CLI preview: works.

Left alone: the freshness review (`submission-review.js`) lists raw labels with raw JSON values
in metres, consistent with each other.

Next: G27 and G30, diagnosed together.

### G27 and G30: diagnosed together; core keeps every Settings option (2026-12-09, agreed)

**In one sentence.** Both gaps are real and both are fixed in core; core's `editingPolicy` keeps
every option the CLI's Settings offer, and the CLI now copies custom answers automatically by
default, as web and mobile do.

- G27 (harness `g27/`): not CLI-only. The core canvas controller cleared the drag preview
  (`previewView = null`) before the host's write; managed hosts (the CLI and React) ask the
  session's questions inside `writeRecord`, while the controller awaits it, so the canvas drew the
  plan before the edit. On the CLI page, with the question open, the pixels equal those before the
  drag.
- G30 (harness `g30/`): with move_wall both rooms are edited. "Keep previous values" re-prepares
  with the kept contact thickness and records the contact as kept (`context.kept`), but
  `explicitContactWidths` matched contacts only against rooms the edit left alone, so the kept
  width was dropped (traced: kept contacts found, no contact widths written).
- Decided: keep every setting in core (not narrowed to what web and mobile use); fix G30, then G27
  (a pure move first: the controller was 1326 lines), then the CLI's default (2a: copy answers
  automatically in the CLI; core's default stays off).

### G30: "Keep previous values" after move_wall keeps one shared wall (2026-12-09, hand-tested, committed)

**In one sentence.** In the CLI preview with "Preview and ask" and "Move the whole wall both
ways", answering "Keep previous values" after moving W3.1 up past its width now gives one shared
500 mm wall between the top-left Bedroom's new step and the bottom-right Bedroom's left wall, from
either room; before, two 500 mm walls overlapped in one band.

**Core** (`6cabaeb`): `face-contacts.js` matches kept contacts against every other room; F3 still
only against rooms the edit left alone. New test in `building-plan-shared-wall-questions.test.js`
(from either room: one wall on that line with both rooms' sides and its own 0.5 answer; the drag
back returns both rooms and drops the answer), failing on HEAD's code ("walls in one band").

**Results:** core 999 of 999, format and lint clean; CLI 329 of 329; item 3's replay identical to
HEAD's. Hand-tested 2026-12-09 on the CLI preview (exterior walls 500 mm) holding Alt: works.
Without Alt the drag back stopped 0.15 m short and left a step: G31 (below), on HEAD too; drags
back by the exact distance return cleanly on HEAD and with the fix (harness `g30/sweep.log`).

### G27: the canvas shows a drop while its host asks (2026-12-10, hand-tested, committed)

**In one sentence.** While a drop's question is open ("Review wall changes", "Shared wall: choose
one value"), the canvas shows the edit it asks about, and Cancel draws the plan as it was; before,
it showed the plan before the drag, so the change was confirmed unseen. Web too: React runs the
same controller.

**Core** (`13b9b39` move, `cd17c06` fix):

- Pure move first: `buildingPlanCanvasSnapshot` to `canvas-snapshot.js` (the controller from 1326
  to 940 lines; it re-exports the function, so nothing imports differently). Core 999 of 999, CLI
  329 of 329.
- `canvas-controller.js`: the proposal's view (`proposalView`, shared with `previewOperation`)
  stays while the host commits and asks; the `finally` clears it on every way out. New test in
  `building-plan-canvas-preview-questions.test.js` (a managed drop that asks: the canvas shows the
  drop while asking; after Cancel, the room where it was), failing on HEAD's code (10 for 3.2).

**Results:** core 1000 of 1000; CLI 329 of 329; web 640 of 646 (the six known worker failures);
the CLI page in floor and room entries: with the question open, the canvas equals the drag; the
cancel-preview verify: all six Cancel cases restore the plan. Hand-tested 2026-12-10 on the CLI
preview: works.

Limit, by design: while an inherited question is open the canvas shows the "Use new defaults"
result; after "Keep previous values" it redraws. Showing each answer's result while asking needs
one preview per answer (G32's option b, set aside).

### The CLI copies custom answers automatically by default (2026-12-10, hand-tested, committed)

**In one sentence.** A fresh CLI preview starts with "Copy custom answers automatically" ticked, so
a split copies wall answers without asking, as on web and mobile; unticking it in Settings brings
the question back, and core sessions still start with copying off.

- CLI (`65bd56c`): `building-plan-editing-policy.js` holds the CLI's defaults over core's;
  `form-preview.js` builds its policy through it (on load, on Save, as the fallback). Saved
  Settings win (Save writes every key). New test `building-plan-editing-policy.test.js`; the
  cancel-preview verify turns copying off for its Cancel cases and checks a fresh page starts
  ticked.
- Only answers whose field splits with `on_split: 'confirm'` ever ask; the CLI template's wall
  fields are `copy`. The hand test used a preview with a "Survey note" (confirm) answered on W3.1
  (harness `cli-default/`).
- Docs (form0-docs-zudoku `33569a2`, en, it, fr, es): "starts on in the CLI, React and React
  Native, and off in core sessions".

**Results:** CLI 332 of 332; the verify passes (at HEAD it fails at the fresh page's checkbox).
Hand-tested 2026-12-10: works.

Found, queued:

- *G31* (found at G30's hand test): with magnets on, dragging a moved stretch of a shared wall back
  stops it 0.15 m short of its old line and leaves a step; each further drag can add one. Core's
  drag magnets (`interaction.js`, `snapTranslation`) line up a moved wall's centreline with a
  parallel wall's and capture anywhere across that wall's band: the bottom-right Bedroom's 500 mm
  exterior top wall, which only touches the stretch end to end, captures every release from about
  2.73 to 3.2 and puts the stretch's face at 2.85; the top-left Bedroom's own 500 mm wall would
  line up centrelines too (3.15), so nothing pulls it back to 3.0. Since 2026-11-05. Core code, so
  web too wherever a dragged wall meets a thicker one end to end; not yet checked on the web page.
  Options: (a, recommended) a band captures only where the walls overlap along their length, and a
  stretch in line with its own room's wall lines up face to face; (b) only stop the end-to-end
  capture (the drag back lands at 3.15); (c) the stretch's place when the entry opened as a
  target.
- *G32* (found at G27's hand test): "Review wall changes" says only "1 inherited physical value(s)
  would change", so "Keep previous values" reads as "keep the plan as it was". Agreed 2026-12-10,
  option a: the message names the wall and its values ("… its thickness would change from 500 mm
  (exterior) to 200 mm (interior)"), and so do the buttons ("Use 200 mm", "Keep 500 mm") when one
  value changes; units and translations through the plan's presentation. Option b (each answer's
  result on the canvas) set aside unless a is not enough.

Next: G31, then G32, then step 6.

### G31: a wall dragged back lands on its room's line (2026-12-10, hand-tested, committed)

**In one sentence.** With magnets on, a stretch of a room's wall moved off the room's line now
drags back onto it: in the CLI preview W3.1 moved up and kept at 500 mm comes back to y 3 and both
Bedrooms are rectangles again, and on web's settings the top-left Bedroom's 500 mm W3 moved up
comes back in line with W3.1; before, both stopped 0.15 m short, at 2.85.

**Cause** (harness `g31/`, `magnet.mjs`, `magnet-web.mjs`, a trace in `candidates.mjs`): core's
drag magnets (`interaction.js`) lined up a moved wall's centreline with every parallel wall's, the
dragged room's own walls too (500 mm beside 200 mm: 3.15, not 3); a 500 mm wall meeting the stretch
end to end captured every release across its band (2.85 to 3.2) and, as contact, was ranked first;
and the target that had caught the drag (the latch) beat a closer one. Since 2026-11-05. Core code:
web and mobile too.

**Core** (`58ef612`; a first prototype, band capture only where walls overlap along their length,
set aside: it failed `building-plan-reversals`' two tests pinning end-to-end band capture):

- A wall of the dragged room in line with it lines up face to face; other rooms' walls keep their
  centreline alignment (pinned in `building-plan-interaction`).
- When several walls pull: walls facing each other along their length first (rooms attach as
  before), then a target the drag is close to over a band's capture, then the closest; the held
  target only breaks ties.
- New test `building-plan-snap-own-line.test.js` (both cases at zoom 1 and 4, a continuous drag as
  the hosts snap it), failing on HEAD's code (2.85 for 3).

**Results:** core 1002 of 1002, format and lint clean; CLI 332 of 332; web 640 of 646 (the six
known worker failures); mobile node 196 of 196; the CLI page without Alt: released at 3.0, 3.03 or
3.1, both rooms rectangles again. Hand-tested 2026-12-10 on the CLI preview, with the "ask" and
move_wall Settings and with the defaults (web's): works.

Left as it was: at zoom 4, overshooting the line by more than 0.16 m (to 3.3) still snaps back to
2.85 through the end-to-end band; a 0.3 m drag out without Alt lands at 0.15 m at the page's zoom,
on W5's centreline (a target by design).

Next: G32, then step 6.

### Step 6, 1: the band kind kept on submit and reload (2026-12-10, hand-tested, committed)

**In one sentence.** A saved and reopened plan keeps its ring beam, lintel band and sill band rows
as bands; before, they came back as beams added by hand, and the next edit added a second row of
each band to every wall (the core example: 28 wall beams became 55).

**Before it** (agreed 2026-12-10: step 6 first; the drag's leftover diagnosed with the slanted
round; the small web items and A3 after step 6): CLI `3c1b6ac`, the default-boundaries verify
clicks the review's first result instead of the stale "Use new defaults"; the scratch worktrees of
core (8) and the CLI (1) removed without force, their leftover changes saved beside each item as
`*-leftover-<base>.patch`.

**Cause** (harness `step6-band-kind/`, `round-trip.mjs`): `wall_beam_band` is internal, so its role
is derived (`internalField`, `building-plan-contract.js`), and the structured record leaves derived
fields out. Every other derived field is rebuilt from the row's model or geometry when the plan is
written; the band kind lived only in the row's answers, so nothing rebuilt it, and the band pass
(`band-rows.js`) added fresh rows beside the ones it no longer recognised.

**Decided** (2026-12-10): **A**, the kind in the beam row's model, beside `ownValues`; the hidden
field stays derived, rebuilt from the model. Not B (the field stored as an answer): the copying and
"copy answers" rules would have to handle an answer the engine owns. No fallback for records
without it (none was published with the building plan): captures saved before, such as
`state-d1-bands.json`, open with their bands read as beams added by hand.

**Core** (`ee39c55`): `writeWallBeam` stores the kind in the model, `readWallBeam` reads it from
there only, and the projection refresh (which the record evaluator runs on a loaded record)
rebuilds the hidden field from the model (`refreshWallBeamBand`, `wall-beam-records.js`); the
choice value is built in one place (`bandValue`, `band-rows.js`). New test
`building-plan-band-kind-record.test.js` (each kind and a beam added by hand through both key
modes, an edit after reload adding nothing, the field rebuilt on load), all three failing on HEAD's
code.

**Results:** core 1010 of 1010, CLI 332 of 332, mobile node 196 of 196, web 640 of 646 (the six
known worker failures); the IFC export of a saved banded record labels its 27 band beams with their
kind (none before, `ifc-bands.mjs`), the IFC check unchanged. The test page (harness only, patch
`step6-band-kind/preview-record.patch`): Submit keeps the record in `captured/`, `?record=<file>`
reopens it as the CLI preview restores one; submitted, reopened: 9 ring beams, 9 lintel bands, 9
sill bands and the beam added by hand. Hand-tested 2026-12-10: works.

Checked on the reopened page (`page-fields.mjs`, real Chromium): band rows keep their distance and
length read-only and the ring beam its underside; a beam added by hand and a room beam are editable
(a room beam's length aside, calculated from its ends). A first jsdom probe read the fields before
the form's evaluation settled and suggested otherwise; not a gap.

### Step 6, 2: the plan's system fields (aligning, 2026-12-10)

**In one sentence.** Nothing changes on screen yet: this settles which fields a plan writes into
its record, so that whoever reads a saved record (exports, connectors, calculations) finds its
geometry in plain, consistent fields.

Findings, decisions, the proposed catalog per element, the points to confirm and the units:
`building-plan-system-fields.md`. Decided by the user: geometry rules G1 to G4 (metres throughout,
plain position fields, wall references with id and label, a few saved measures), room area and
wall length shown read-only, no new field type (read-only Numeric and Text fields core writes),
the two dead version 1 controllers removed, labels without their element's name ("default
status" kept on the floor's plaster), data names renamed to match. Reform's docs are left as
they are until Reform takes geometry up (it has none yet), the band kind's note among them.

Unit 1 (hand-tested, committed 2026-12-10): the version 1 controllers removed, React `0c3680d`
(with the adapters that fed it; without version 2 metadata the canvas host mounts nothing), CLI
`7a7d7c9` (its placeholder stays). Nothing changes on screen.

Unit 2 (hand-tested, committed 2026-12-10, core `8eb034e`): a plan field's stored key comes from
the plan's key, its element and its own key only, so a saved record keeps its answers when its form
is edited (a field added, a data name renamed, a field moved into a section, the plan renamed);
before, the code also took data names, the section and the field's position (the template's floor
note lost its answer when core added the band fields on 2026-11-24). Keys unique in an element; a
lock test on core's stored names. Decided with it: the rule after the release and unit 7 (versions
when a record opens), `building-plan-system-fields.md`.

Unit 3 (hand-tested, committed 2026-12-11, core `5279f6a`; CLI, React tests, mobile fixtures, IFC
exporter and docs repo with it): core's plan fields take the catalog's names, labels and order. The
floor shows "Structural clear height" and "Default status of interior plaster"; doors, windows,
beams and columns show "Label", objects "Name"; a window's "Distance from floor" is "Sill height";
an opening's or wall beam's distance from the wall start comes right after its label. Every core
key is `bp_` and its data name; core's receivers say `receiver: true` in their binding. Captures
converted. Found with it: the CLI offers routing for `door_offset` and `window_offset`, which core
refuses (a proposal to align, `building-plan-system-fields.md`).

### 3D view: approach and units (2026-12-13, agreed, not scheduled)

**2026-12-24:** what it waited for (door swing, the diagonals) is done. The user wants it in a chat of its own, beside the geometry work: 3D-0 next, logged in `building-plan-3d.md` (that chat starts it), code in worktrees of its own.
Handoff: harness `handoff-2026-12-24-3d-view.md`. Still open: whether it ships in the release before mobile (3D5).

**In one sentence.** A third option in the view switch, Plan | Front | 3D, shows a room or a whole
floor in 3D, view only, built from core's live geometry and drawn with Three.js on the web; it
waits for door swing and the diagonals (step 6), and may come before step 5.

Earlier mentions, none of them a decision: the wall beams round, 2026-11-24 ("a future 3D viewer
wouldn't make the front view wasted work"; the GitHub issue proposed then was never created, A was
built instead); the IFC export round with Codex, 2026-11-30 (for web and mobile previews, derive a
mesh or glTF from the same plan and draw it with a viewer such as Three.js), kept as one line in
`reform-backend-nestjs/docs/building-plan-export-alignment.md` ("BOT and geometry").

Agreed (2026-12-13):

1. *3D1, the source: core's geometry*, the plan as it is in the editor, unsaved edits included;
   not the IFC export. The IFC route (core, then IFC text, then an IFC parser, then a mesh) works
   on saved records only (the converter takes a schema and a saved record), needs an IFC parser in
   the browser and on mobile (the writer is Node-oriented: `step-file.js` imports `node:crypto`),
   loses what only the editor has (element ids, unknown heights, problems) and rebuilds a whole
   file on every edit. What it would give, the shapes Revit receives, matters for the export, not
   for a view.
2. *3D2, two definitions of the solids for now*: the view's own (in core, see 3D3) and the IFC
   exporter's (`form0-exporter-ifc`: `prepareWall` and `wallBeamGeometry` in
   `building-plan-ifc.js`, `wall-mitres.js`). The view is for looking: a wall of unknown height is
   drawn to a fallback as in Front, simpler joins are acceptable, and it follows every edit. The
   exporter writes known facts only, with joins Revit accepts. Both read core's facts, so they can
   differ in shape (joins, cuts at openings, bands), not in measured dimensions. To revisit when a
   third consumer appears, a difference between the view and an export is reported, or the
   exporter's solid rules change; the shared rules would then move into core for both.
3. *3D3, rendering*: Three.js on the web, in form0-react, loaded only when 3D is first opened.
   Mobile must work the same, after step 5's work on mobile's geometry engine; its renderer is
   chosen then. So everything above the renderer lives in core, shared by web and mobile, and each
   host only hands the result to its graphics library.
4. *3D4, scope*: view only; a room (in a room's entry) and a floor (on the plan page and in a
   floor's entry). Not now: floors stacked into the building, selecting or opening an entry from
   3D, editing in 3D, a glTF download.
5. *3D5, timing*: after door swing and the diagonals (run and rise, angles; step 6); possibly
   before step 5 (mobile), placed in the queue then. Before step 5 also means before the release,
   as ordered on 2026-12-09 ("After the switch: everything before mobile"), unless the release
   goes first: to decide then.

To settle at its alignment (3D-0, proposed):

- *Where the triangles are made*: in core (proposed: a renderer-free function returning plain
  arrays of positions and indices grouped by element, with no dependency), so web and mobile draw
  the same; or by each host from core's solids.
- *What is drawn*: walls with their openings as holes (doors from the floor, windows between sill
  and head), wall beams and bands, room beams, columns, free walls, each room's floor outline at
  its elevation; doors' leaves and swings once step 6 has them; plaster or not. The floor slab is
  not modelled (deferred in the IFC export too).
- *Unknown heights*: Front's rule (a room's walls of unknown height drawn to its highest level
  plus 0.5 m, at least 1 m) and how 3D marks them (Front draws a dashed top and "Height
  unknown"). A door, window or beam of unknown height isn't drawn, as in Front.
- *The room's view*: its own walls only, or its neighbours faded (Front's half strength); a room
  with its own elevation.
- *The switch*: Plan | Front | 3D, always in view, each option disabled where it doesn't apply
  with a tooltip saying where it works, as Front today (no layout jumps). 3D enabled in room and
  floor entries and on the plan page; in a wall's or an element's entry either disabled, or the
  room with that element in the accent colour, as Front's element entries.
- *The camera*: orbit, pan and zoom; fit on open and Front's "Fit view"; its own view kept, as
  Plan and Front keep their own zoom; shortcuts on Alt+Shift.
- *Three.js in form0-react*: a dependency or an optional peer; what it adds to a host's bundle;
  the CLI preview and the web template.
- *Tests*: jsdom has no WebGL, so automated tests cover core's solids and triangles and the
  switch; the drawing is checked by hand on the test page (headless only if WebGL runs there, one
  run at a time).

Units (proposed; each hand-tested and committed on its own):

- *3D-0*: the alignment round above, with a mockup.
- *3D-1, core*: a new module, the 3D view of a room or a floor (name to settle), display only, in
  metres: each wall piece's footprint (the plan's, openings not cut) with its bottom and top, its
  openings (position along the wall, sill, head), its wall beams and bands; room beams, columns,
  free walls; the rooms' floor outlines; every solid with its element's id and kind, unknown
  heights flagged. Node tests: the example's shared W3 and its door, a diagonal room, a wall of
  unknown height, a sill band through a door, a free wall.
- *3D-2, core*: the triangles: a wall built from pieces beside, above and below each opening (no
  polygon library), beams, bands and columns as boxes; plain arrays grouped by element. Tests on
  counts, bounds and closed solids. Merged into 3D-1 if small.
- *3D-3, web*: the switch gets 3D; the room's 3D in a room's entry; Three.js loaded on first use;
  the theme's colours, light and dark; the camera and Fit view.
- *3D-4, web*: the floor's 3D on the plan page and in a floor's entry.
- *3D-5, mobile*: the same, after step 5's geometry engine work, with the renderer chosen then.

### The small web items (agreed and built 2026-12-29, committed, not hand-tested yet)

Six items of the queue below, agreed 2026-12-29 ("Yes let proceed and keep track of the approach and progress in
internal docs"), one commit each. The user's condition: none may slow a drag, since the search for a room's name did
(core `9ec2b37`, `479994f`). So whatever has to be worked out is worked out at rest, on hover or at a release. Nearly
all of it is in core's canvas, so the phone has it too. The CLI preview has no typed lengths, no Shift and no status
line of this kind; nothing changes there.

| # | What | Commits |
|---|---|---|
| 1 | A length that can't be typed says why | core `680194a`, web `03363aa` (a test's comment) |
| 2 | "Kitchen changes too" | core `cb7da91`, web `a93d4ac` |
| 3 | Split starts on the selected wall | core `b4a0647` |
| 4 | The room's name keeps clear of the lengths | core `8ecdf78`, web `c2bc5a2` (a test) |
| 5 | Shift keeps a beam's or free wall's end level | core `0f31fbd` |
| 6 | The dialog path is never cut | web `9400009` |

Left out, the user: arrow-key nudges, the template modal's loading state, the split of `interaction.js`.

**1. Why a length can't be typed.** One text said "it follows from the rest of the plan" for every case. Core now
says which: `canvas/length-reasons.js` (`lengthReasonKey`), from what the length already carries (`held`: 'bent',
'resting' or 'standing'; the pins; the split points; the beam or band of a room length). Ten texts,
`plan.length.*`. Asked for on hover only.

**2. "Changes too".** An edit in one room can move a wall another room shares. `changed-rooms.js`
(`otherRoomsChanged`) compares the rooms' outlines before and after, split points ignored; the controller does it for a
typed value's preview and after an edit is applied, never at a drag's step (`changedRooms`). The status line says it in
place of "lengths in metres", in the text's own colour; the phone in its panel's line. It goes at the next press, an
undo, or when another room is opened. "another Bedroom changes too" when the other room has the open room's name (the
example's two Bedrooms); two rooms are both named, three or more counted. A host that hands back its record and a new
scope object after each edit doesn't clear it.

**3. Split on the selected wall.** The phone's Split did it already (`actions.js`); it moved into the tool
(`setTool`, `split-typing.js`), so the web has the same: select, Split, type, Enter. The mark starts in the middle, or
at the nearest side of a door or window there. The wall isn't left selected (4e hand test, 2026-12-01), except on a
phone, whose panel is about it. After Enter the web keeps the tool, as after any Split.

**4. The room's name and the lengths.** `canvas/room-name.js`. The name stays in its own place unless a length's value
or line covers it. Then, in order: the place nearest the room's middle clear of lengths, columns, beams and other names,
in full size, then smaller (0.85, 0.7); a place off the values with a line through it; the place the values cover least,
as the values do among themselves (S11). It stays where it was put while that is clear, so it doesn't jump as other
walls are selected, and goes home once home is clear. At rest only: during a drag, a pinch, a typed length or a move of
the view it keeps its offset. The lengths are now laid out before the names are painted (`layLengths`,
`layDimensions`) and drawn after, the same work in another order.

**5. Shift on an end.** An end of a room beam or free wall locks horizontal or vertical with the other end when close
(8 px); with Shift however far, the nearer of the two (`level`, in `snapFreeWallEnd` and `snapBeamEnd`). The pulls along
its line go on; with Alt too there are none, and it is still level. Out of the room it stops where its line meets the
face, not back towards where it last fitted off the line. Pressed or let go of during the drag it takes effect at once
(`freeEndRunning`, as SM2). It holds for an end a drag is drawing too; not for a wall or beam drawn by clicks, where
Shift and a click pan. Status line: "Lengths in metres · ⇧ horizontal or vertical · ⌥ no snapping". Without Shift the
code's path is the same, so the geometry suite wasn't run.

**6. The dialog path.** Noted at 700 px as "keeps its first part, cut, against Cancel". It was measured with
`scrollWidth` and `clientWidth`, whole pixels. Two faults: at some widths it read as fitting while cut by less than a
pixel (reproduced at 652 px); on a screen scaled to 125% one that fitted could read a pixel too wide, and stayed
"… › Walls › this entry" at every width. Each part's text is now compared with its box to the fraction
(`isCut`, `dialog-path.jsx`).

**Drag speed, before (core `9c14141`) and after item 4**, `mobile/drag-survey/in-a-row.mjs`, no JIT, three runs in
turn, 21 drags each: a floor of 18 walls 11.5 and 11.8 ms a step, one of 48 walls 21.3 and 21.9 ms, single runs from 19
to 26; of it drawing 1.8 and 1.8, 2.05 and 1.97 ms. Within the noise.

**Checks.** Tests of their own: `building-plan-length-reasons` (8), `-also-changes` (7), `-split-on-wall` (4),
`-room-name-clear` (7), `-level-ends` (8), `dialog-path-menu` (one more, five failing on the old measuring). After item 5
every core plan test but the three files named for geometry, the web's plan tests, the phone's 243 and its 92 screen
tests; after item 6 the 37 web test files that open a dialog. Each item tried on the test page
(harness `small-items/two.mjs`).

### A question has the keys, and a typed length makes way for it (2026-12-30, committed, not hand-tested yet)

Found while writing the docs' React page, agreed with the user the same day ("for sure we don't want to save when a
question is open").

- **Keys** (web `6a2e286`). The entry's dialog and the form listen on the capture phase and took Esc before the
  question, which listened after them: Esc did nothing, though G34 meant it to keep the previous layout. Alt+S saved the
  entry with the question open, Alt+Q put "unsaved changes" on top of it. Now an open question or message (every managed
  alert, not the plan's alone) takes Esc first, and the entry's and the form's shortcuts wait (`keysHeld`). The CLI's
  preview and the phone never had it.
- **The typed length** (core `8cf539e`). `canvas/typed-field.js`: while a question is open on the canvas, what is being
  typed is set aside (`typedNow`), so no field is told, no end marks are drawn, and the plan shows its lengths as after a
  drag. Kept as it was: the previous layout kept brings the field back with what was typed. Split's distance and typed
  drawing go the same way. A question in the centred dialog (no canvas shows its floor) changes nothing.

Checks: four new tests (`building-plan-canvas-frontend` in core, `building-plan-docked-question` here); core's canvas
tests (211) and the whole web suite (734); the test page on a page and in a modal, from a drag and from a typed length
(harness `docs-house/react-question-keys.mjs`, `react-question-example.mjs`).

### A plan's fields in feet and inches, and typing in them (2026-12-30, committed, not hand-tested yet)

Found while looking at the units for the docs, and agreed by the user the same day: "Yes to both but this should apply
only to plan's field". Two things: the web rewrote a number while it was typed (`toDisplay` rounds, the number box is
controlled: a thickness typed 62.55 ended as 635, in metres too), and in a form in feet and inches the drawing says
`8' 10"` where the field said 8.83 and made 810 of what was typed. The schema stays `NumericField`, the value metres.

- **Core** (`1a9d28f`): `field-text.js` writes and reads a measure (a length in feet and inches, a thickness in inches, where
  a number alone is inches; an area and everything in metres stay plain numbers); `field-draft.js` keeps what is typed until
  the field is left, as the phone's number field did. By the presentation: `measureOf`, `readsFeet`, `fieldText`,
  `readField`, `unreadField`. The questions and refusals write values the same way ("7 7/8"" for "7.9 in").
  Millimetres show their tenth: 12.5 read 13.
- **A bug in the drawing's parser**, found by the tests (`5d21934`): `15/16"` was read as 1 5/16", and 11/16 and 13/16 likewise.
- **Web** (`8dcf917`, `plan-number-field.jsx`), **phone** (`bd22dfa`, `plan-feet-field.jsx`), **CLI preview** (`998d272`,
  `building-plan-number-fields.js`). Only with the built-in number component: an application's own `NumericField` component is
  still given the decimal number. In the preview, the server's answer to one key was written over the next: it is not now.
- A text that is no length keeps its place when the field is left, with "Not a length: type it like …" under it. The field's
  value is then the last one that could be read. Save isn't stopped by it.
- **The terminal** (core `8ba207f`, CLI `126af0e`, 2026-12-31, the user: "if we need to align terminal as well I'm ok"): it showed
  decimal ft and in; now it writes sizes, places and changes as the fields do (`plan.shown`, `plan.inWords`), and `set` reads an
  answer as the field reads it (`plan.read`): `4 7/8` and `8 10` need no marks, and 12.5 mm is not kept as 13. In a command's own
  arguments feet and inches need their marks (`--width 12' 6"`), since a space parts two numbers there. An AI's commands are
  still written in metres with their unit, as they run.
- **A length given as text with a metric unit** (core `6f2d083`, 2026-12-31, the user: "we should fix the 12.5 mm that becomes 13"):
  `12.5 mm`, from code, an AI or the terminal, was kept as 13 mm where a bare `12.5` was 12.5. `readLength` rounds to the tenth of
  a millimetre now, the plan's grid, for every metric unit (`1.25 cm`, `0.0125 m`). What is typed on the drawing still rounds to the
  millimetre, the finest its lengths show.
- **Left as it is**: the preview doesn't tidy a number in metres when it is left (62.55 stays, the web shows 62.5).

Tests: core `building-plan-field-text`, `form-commands-plan`, web `building-plan-number-field`, phone `building-plan-question-units.fixture`, CLI
`building-plan-number-fields`. Runs: web 742, phone 245 and 94, CLI 523 (524 with the terminal's), core 1910 of the plan's and the commands' tests; the geometry suite
not run, no geometry changed. Typed key by key in a browser on all three (harness `docs-house/react-feet-fields.mjs`,
`phone-feet-fields.mjs`, `cli-feet-fields.mjs`, the last also with late answers).

### Next (queue, updated 2026-12-01)

**Superseded (2026-12-17):** what is left, in order, is kept in `building-plan-roadmap.md`;
this queue stays for its record and details.

Done since the queue of 2026-11-26: step 4, typed lengths (4a to 4g, see "Step 4: decisions"
and each unit's section), with where closing an entry lands (DL1 to DL5), the dialog's title row
kept while it shows a list, and Shift for moves (SM1 to SM5).

Order agreed 2026-12-01 (each unit aligned first):

1. **The switch** (done 2026-12-09; the core track's 4f-2, `reform-backend-nestjs/docs/building-plan-derive-step-3-
   item-4.md`): the derived engine becomes the only one. Its manual round is taken as done: the
   test page has run the derived engine by default since 2026-11-19 and every hand test since was
   on it. Today `buildingPlanDerivedCommands` is still off by default, so a host that doesn't set
   it gets the old engine without what was built since. Mostly core (the old engine's suites
   triaged, its geometry retired, A3 grid rounding, before new data lands); then the option goes
   from CLI, React and React Native. (2026-12-07: A3 taken out of the switch, "S3"; held below.)
2. **Step 6, new data** (see "Data proposals"), starting with the wall-beam band kind lost on
   submit and reload (a data loss) and the plan system fields reviewed with
   `reform-backend-nestjs/docs/building-plan-v2-system-fields.md`; then door swing, column
   placement, diagonals, sill bands clear of openings. Checked against Reform and the IFC
   export (`form0-exporter-ifc`), whose geometry these change. The open decisions of the mockups
   page that belong to step 6 (D11 among them) settled there.
   **Diagonals** (agreed 2026-12-02): today a diagonal room wall's, free wall's or beam's true
   length can be typed (4b, 4d-2; a free wall's and a beam's clearances square to it and along
   it); run and rise (D11) and angles are not, for any of the three. Step 6 covers all three
   kinds, run and rise and angles, details at its alignment. Before it, as its first core unit,
   **the round on slanted plans**: a slid corner dragged out and back doesn't return ("G4,
   diagnosed"); typed run and rise drive the same corner moves. Done 2026-12-21 (core `fac50b2`,
   `30f046e`; "The slanted round (G4), surveyed, fixed and committed").
3. **A drag's leftover** (core design round, on one engine): see item 2 of the queue of
   2026-11-23; caps must follow their source wall's drags first. Also seen at G8 (2026-12-02):
   a drag's leftover that ends as caps can't be clicked (caps have no row); candidate: a click on
   a cap selects its source wall.
4. **The small web items, finished or dropped before mobile copies them:** a read-only length's
   tooltip per reason (core says why it is fixed); Split starting on the selected wall; a pill
   layout avoiding other pills and the room's name (4d-1b's C); arrow-key nudges (C7); an edit that
   changes another room naming it in the status line ("Room 2 changes too"); Shift on a beam's or
   free wall's end (left out of SM); `interaction.js` split (524 lines).
5. **Step 5, mobile**: catch up everything web-only since the bands (their drawing, Front, the
   click option, "View only", the header path, step 4, the moves' Shift where it applies) on one
   engine; settle "+ Add" (open question 4).
6. **Merge and release**: three long-lived branches (core `experiment/building-plan-model`, web
   and mobile `feat/ui-refresh`), nothing published; web tests run against local core through the
   harness. When to merge and publish core (after the switch, or after step 5) to decide; decided
   2026-12-09: after item 4, before step 5 ("After the switch: everything before mobile"). With it:
   the commands an AI can call (`set_length`, `create_free_wall`, `create_beam`, `resize_column`,
   `split_face`, …) documented (form0-docs-zudoku). No release note on old records: none was
   published with the building plan (SW5, revised 2026-12-07; the note planned at "G17 and G19"
   dropped).

Not yet placed (2026-12-13): **the 3D view** (Plan | Front | 3D, a room and a floor, view only;
see "3D view: approach and units"): after door swing and the diagonals (item 2); before or after
step 5, decided then.

Held (2026-12-03, from G12's hand test, to confirm): edge cases when a notch is very small. The 10
old scratch worktrees of form0-core were lost in a reboot (2026-12-07) before their diffs were
saved (prototypes of committed units); their entries pruned.

Held until needed (2026-12-07, "S3"): A3, grid rounding to 0.1 mm. Only when something depends on
stored coordinates being exactly equal or on a common grid and can't use the 0.15 mm tolerance (a
polygon library on an integer grid, an export, sync or merge comparing plans by value, a bug traced
to floating-point drift), and then with the 0.15 mm tolerance in every check that compares rooms
and walls. The prototype and its measurements: `.local-test-harnesses/form0-building-plan-20261102/s3/`.

Small, any time: the surfaces' invariants over the F4 corpus; surfaces in the derive output; Esc
in the "n issues" list inside a dialog; the mobile fixture "Native titles a room screen with its
position on the floor" (failing on HEAD too); an untouched new row's Cancel still asking (kept
unless decided). Deferred: the adopt-on-publish typing race; rows applied whole ("Note for later,
rows applied whole"); core's evaluation beside the record; reordering rows; a question's elements
highlighted on the canvas (after mobile).

### Next (queue, updated 2026-11-23)

Done this round: the room tool's start preview (`40f827d`); the navigation unit, decided with a
mockup (https://claude.ai/artifact/VVdRCqjjSLKYS5xtNfjfKa): N1 rooms only from a Floor canvas
(`665230e`), N2 every level a real dialog (`9c056f5`), N3 the header path (`84b53aa`); after
their hand test, Cancel about data only (`99f5674`), a Floor canvas for rooms only (`52c9165`),
clickable breadcrumbs (`aee3e91`); the F7 note on the kept notch in reform-backend-nestjs
(`a0cbf3a`); step 2 decided (above) and built: 2a, 2a-2, 2b, 2c (core `d26df06`, web `28356e2`,
`39cec5c`); U6 (core `08b7240`, web `21d2a4a`); a shared wall shown as shared (core `2c6b3c8`,
web `b005511`, mobile `6166420`); a drawn free wall stacking on the wall below (core `f872899`).
Earlier this round: the floor below F1 to F3 and its fit, Save showing why (see "Next"
before this one in the log).

1. **Wall beams**, a core design round (open question 1; Reform checked, no blocker; see "Data
   proposals", beams on walls). 3a (today's room beams) is done: see "3a: room beams".
   Decided 2026-11-24 (WB1 to WB10, see "Wall beams"); units 0, 1, 2a, 2b, 2c and 3 done. Next:
   2d (`1651924`), 2e (`beb7c67`). Bands unit 1 (`72ad993`), unit 2 (`c723306`), unit 3 (`ae65a18`, web `371496d`), 3b (`e39cf31`, web `f8a87fd`; hand-tested 2026-11-25). 4a hand-tested and committed (see "Bands unit 4a"); a stopped Save's feedback and the nested section's highlight (`d2e2f5b`); refused typed values as field errors (core `9e629fb`, web `d510a5d`); no source tag on a refused value (`7efad5d`); 4b (core `c8d9805`, web `ccb6abb`); 4c (core `3337647`); unit 5 (core `2f592bc`, web `aad7606`); D1a/D1b (core `69ab451`, web `458824b`), D1c (core `0c79f86`, web `cc8dcf9`); A aligning (see "A: the read-only front view"). floor defaults for bands, B (see "Floor
   defaults for bands": the floor and wall answers, band rows kept in step, their values
   inherited, clashes, new openings' heights); then the drawing unit (D1, bands and local
   beams) and the front view (A, read-only). The role starter field is dropped.
2. **A drag's leftover** (core): the part of a dragged row the drag can't take (W3.2's last 20 cm
   over Room 2's wall corner) stays a row of its own with the row's copied answers. Wanted: part
   of the wall in line with it. Needs caps to follow their source wall's drags first (rule (b),
   tried and reverted 2026-11-23, made it a cap that didn't follow W3).
3. Later: the surfaces' invariants over the F4 corpus; surfaces in the derive output; Esc in the
   "n issues" list inside a dialog (the open-dropdown marker); the mobile fixture "Native titles a
   room screen with its position on the floor" ("Rooms 2" not found, failing on HEAD too).
4. Step 4 (typed lengths, a typed value's refusal under its field and in the entry's status
   line), step 5 (mobile), step 6 proposals (column placement field and canvas command). With
   step 4: rework Split's typed distance (pick the wall first, then type the distance from its 0
   end or click a length; today the box follows the pointer; hand test 2026-11-24).
5. To review: plan system fields with `reform-backend-nestjs/docs/building-plan-v2-system-fields.md`.
6. Open, small: an untouched new row's Cancel still asks (it compares as before; data-only would
   change every RepeatableSection's Add then Cancel). Kept as is unless you decide otherwise.
7. Deferred: core keeping its evaluation beside the record and writing canonical empty choices
   (would let the form drop its data-only comparison; changes exported records, so it needs a
   Reform impact check first).
8. Later, if needed: dragging rows to reorder a RepeatableSection (general feature).
9. After the planned items, mobile included: a question naming plan elements highlights them on
   the canvas behind it; what to do when they're out of view to decide then (see "Bands unit
   4c").

### Test page engine (2026-11-19)

The test page now runs the derived engine by default (`buildingPlanDerivedCommands` unless the
URL has `engine=current`), since it is the engine that stays at the switch; `replay-wall.mjs`
follows the same rule. Everything hand-tested before this ran on the current engine (the
changes were canvas and form changes, the same on both). Restart `preview.mjs` to get it.

### Capturing a plan (harness, for W3)

The test page now has a small "Save state" button (top right). It writes the live form state to
`../.local-test-harnesses/form0-ui-refresh-20261116/captured/`. `replay-wall.mjs` there lists a
saved plan's rooms and walls and replays a wall move through the canvas controller, as the canvas
sends it:

    cd form0-core
    node ../.local-test-harnesses/form0-ui-refresh-20261116/replay-wall.mjs <state.json>
    node ../.local-test-harnesses/form0-ui-refresh-20261116/replay-wall.mjs <state.json> "R#1" W3 0.4

### Opening entries by double-click (decided 2026-11-22; idea added 2026-11-21)

Raised at the M2 hand test: double-clicking a room, wall or door (on the canvas, in the issues
list, in the Floors, Rooms or Walls lists) opens entries with jumps, and it's hard to tell
where in the form you land. To review in a later round: what the page behind does (scroll),
which dialog and which part of it opens, where focus goes, and how the way back reads.

**Today (read from the code, 2026-11-21).** A double-click on a canvas, or an item in the
issues list, opens the element's own entry over the dialog you are in, skipping the levels in
between (`focusRow` in `form-renderer.jsx`): from a Floor canvas, a wall's, column's or door's
entry opens over the Floor dialog, with no Room dialog; from a Room canvas, a door's or window's
over the Room dialog, with no Wall dialog; from the plan page the Floor dialog opens, then the
element over it. Cancel closes that entry and shows the dialog below as it was left (its main
page, not a list). The header names only the list and the row ("Walls", "W3"): nothing says
which room or floor.

**Idea (maintainer, 2026-11-21).** From a Floor canvas, don't enter an element below a room
directly. Cancel goes back to the list the entry belongs to, as it does when a RepeatableSection
row is opened from its list. Breadcrumbs at the top of the form column ("Floors › Ground floor ›
Rooms › Bedroom › Walls › W3"), so it is clear where you are.

**Tied to the console's `invalid_routing_context`.** The error exists only because levels are
skipped. An entry's `change` is sent by the dialog below it (`persistRepeatableEntry`), and core
accepts a list's `change` only from the row that owns the list (the Room for `room_walls`). When
the Room dialog was skipped, the Floor sends it and core refuses it; the edit itself applies. If
no path skips a level, the owner is always open and the fix needs no new event code. If a path
still jumps (the issues list, say), the event goes one level up instead: the Floor gets a
`change` on `rooms` for that room, with the full path to the wall. The bug is on hold until the
navigation is decided.

To settle, with a mockup: one level at a time (a Floor canvas opens rooms only), the whole chain
opened down to the element (Back and Cancel step up one level, each landing in its list), or the
jump kept with breadcrumbs added; where Cancel lands; what a breadcrumb opens; the issues list;
focus and scroll.

**Direction (agreed 2026-11-21): the whole chain.** A double-click opens every level between the
canvas's entry and the element, each as a real dialog (a wall from a Floor canvas opens the Room,
then the Wall over it). Cancel and Back step up one level and land in the list the entry belongs
to, with its row marked. Breadcrumbs in the header ("Floors › Ground floor › Rooms › Bedroom ›
Walls › W3"). Chosen over a Floor canvas that opens rooms only, so one double-click still
reaches a wall. Every change is then sent by the row that owns its list, so
`invalid_routing_context` goes with no new event code. A unit of its own, right after step 3.

**What a double-click reaches, today** (editable canvases; read-only ones reach everything). It
follows what the press does, not a rule: a Floor canvas opens walls and openings but not columns
or beams, because their press returns before it records what to open.

| Canvas | Today | Proposed 2026-11-21 (replaced by the decision below) |
|---|---|---|
| Plan page | rooms, walls (the Floor, then the element over it) | as a Floor canvas, with the Floor dialog under it |
| Floor entry | rooms, walls, doors, windows | rooms; walls, columns and beams (Room › element); a door or window opens Room › Wall with its row marked |
| Room entry | walls, doors, windows, columns, beams | the same; a door or window opens Wall › Door |
| Wall entry | its doors and windows | the same |
| Door, window, column or beam entry | nothing | nothing |

Agreed 2026-11-21: the proposed column, to adjust as we go. The proposed rule: each canvas
opens what it shows at its own scale. On a zoomed-out floor a door
is a few pixels on a wall, so a double-click aimed at the wall often lands on the door. Opening
the wall, with the door's row marked, is then the right result either way. The issues list opens
the whole chain down to the field. The alternative: any element, with the whole chain (up to four
dialogs from the plan page).

Also for the mockup:

- **One Save per opened level.** Nested entries save in layers (`acceptRow` into the parent's
  draft), so a wall edited from a Floor canvas needs Save on the Wall, the Room and the Floor.
  This is the same as opening each level by hand; today the skipped Room saves one step.
- **Cancel asks before dropping saved child edits (corrected 2026-11-22).** The note here said
  Cancel on a Room holding a saved wall edit discards it without asking. That was read from the
  code, not tried, and it is wrong. Plan entries and other RepeatableSection entries share one
  Cancel: it asks ("This record has unsaved changes") whenever the entry's fields or its rows
  differ from what it opened with (`hasEntryChanges`); a saved child edit changes the entry's
  rows. Dialogs the chain opens therefore ask exactly as they do today. The headless check first
  given for this proved nothing: a Floor asks even with no edit (a false change, found at the
  N1 to N3 hand test; see there).

Today, checked headless on the fixture (2026-11-22): on a Floor canvas a room opens the Room, a
wall opens W1 over the Floor (the Room skipped), the door opens "Shared door" over the Floor (the
Room and the Wall skipped); on the plan page a room opens Floor › Room, a wall Floor › W1, the
door nothing.

**Decided (2026-11-22, with the mockup https://claude.ai/artifact/VVdRCqjjSLKYS5xtNfjfKa).**
Revises the 2026-11-21 direction.

- *Principle.* A double-click is a shortcut for clicks you could make by hand. Every dialog it
  opens is an ordinary RepeatableSection dialog: RepeatableSections inside a BuildingPlanSection
  behave like any other (Save, Cancel, titles, validation).
- *What a double-click reaches* (replaces the proposed column above):

  | Canvas | Opens |
  |---|---|
  | Plan page | rooms, as a Floor canvas: Floor › Room |
  | Floor entry | rooms only; a wall, door, window, column or beam opens its room (a shared wall: the room on the pointer's side, its face nearest the pointer, as today's hit test finds it) |
  | Room entry | walls, columns and beams; a door or window opens Wall › Door |
  | Wall entry | its doors and windows |
  | Door, window, column or beam entry | nothing |

  Chosen over the 2026-11-21 rule (a Floor canvas reaching walls and columns, a door opening
  Room › Wall): one dialog per double-click on a Floor canvas, no few-pixel targets, and the wall
  is a double-click away on the Room canvas, where it is drawn large. The cost: two double-clicks
  from a Floor canvas to a wall.
- *The issues list* (M2, "n issues" in the floor row, markers on the elements) stays as it is.
  Its double-click, and a root Validation click on a plan finding (the same `focusRow`), opens
  every level down to the row the finding is on, its field focused, from any canvas: a finding
  names a row, not a pixel. The Validation tab stays each entry's own.
- *Where each dialog opens.* The dialog you double-clicked in stays as you left it, the element
  selected (a list showing marks its row, as a selection does today). Each dialog the chain opens
  for you starts on the list towards the next level, that element selected, so its row is
  marked; the last opens on its page. Save and Cancel show the dialog below as it was: no new
  landing rule, no new row marking.
- *Where you are.* The header of every nested RepeatableSection dialog, not only plan ones, shows
  the path in place of the list's label ("Floors › Ground floor › Rooms"); the bar under it keeps
  the row's title ("Bedroom"). A first-level dialog reads as today ("Floors"), so forms without
  nested sections don't change. When the path doesn't fit between Cancel and Save, its middle
  collapses ("Floors › … › Walls"). Read only in this unit. Seen in the mockup: a list page and
  an entry opened from it share the header; the entry adds its row bar and has Cancel where the
  list has Back.
- *Cancel* asks as today (the correction above). *Save* stays one per level, with no marker for
  levels that hold changes.
- `invalid_routing_context` goes: no path skips a level, so every change is sent by the row that
  owns its list.

### Measurement units (noted for later)

`measurement_system` (si or imperial, default si) is a form attribute, not a BuildingPlanSection
one. Values are always stored in metres; core's presentation converts the form fields (m and mm,
or ft and in) and puts the unit in their labels. On the canvas only the split distance uses it.
Grid, snapping (5 m, 1 m or 10 cm by zoom) and nudges (10 cm) are metric only, so in imperial a
room can't snap to exactly 12 ft. (2026-11-30: that was today's engine; see "4c" for the derived
engine's steps, now per system.) To handle with the first lengths on the canvas (lengths while
dragging, step 3): grid and snap steps per system. 1e shows no lengths.

### Typed values and rounding (noted for step 4, 2026-11-20)

When lengths are typed (step 4), typed values must round the way the snapping does, and core's
contact and overlap checks must allow a small tolerance. Otherwise a column placed flush beside a
door, or at the end of a wall, is refused for a rounding difference.

Decided 2026-11-30 (T10, "Step 4: decisions"): typed values round to the centimetre, or the ⅛ inch
in imperial (what the pills show); a typed edge within half a millimetre of what it meets lands on
it. Imperial grid and snap steps came with 4c (see "4c": one step per system, 1 cm or 1 inch,
at every zoom; the derived engine has no zoom step and no nudges).

## Data proposals (step 6, to agree before any core work)

**The plan's system fields** (2026-12-10, aligning): `building-plan-system-fields.md`.

**Keep sill-band material clear of doors and windows.** Core already flags a sill band that
overlaps a window on the same wall segment and at the same height. Doors have an explicit
exception today. Review that exception and make the resulting geometry rule consistent for
both opening types. The clear aperture must stay open, and contact at the sill or jamb is
allowed. Decide whether a generated band should remain one full-span row whose solid is cut
at the opening, as in the IFC export, or whether the editor needs separate band extents. Cover
a door crossing the band, a window overlapping it, and a window resting on its top. Use the
same rule for core validation, the editor preview and exchange geometry.

*Surveyed 2026-12-29* (core `8b9f80e`, no code changed; harness `sill-bands/today.mjs`, `drawn.mjs`). The rule is
decided (the user, 2026-12-29): one for doors and windows, the band stays one row and is cut at the opening. What
windows do today, W1 with the floor's band at 0.75 to 0.90 and a window on it, 0.9 to 2.1:

| Edit | Today | With the rule (proposed, waiting for the user) |
|---|---|---|
| The window's sill lowered to 0.6 | the whole wall's band goes down to 0.45-0.60, as its own value | the band stays, cut at the window |
| Its sill lowered to the floor | the band goes to -0.15-0: a problem, Save blocked | the same: cut, no problem |
| A vent under the band raised into it | the band goes up | the same |
| A window added with a sill typed inside or under the band | a problem, Save blocked | no problem |
| The band raised into a window (floor or wall row), or answered Yes over a low window | "Openings in the way" asks: Fit, Keep, Cancel | no question for a sill band, so no Fit |

Unchanged: a new window's sill starts at the band's top; lintel bands and the ring beam (push, question, problem);
beams added by hand; the record's shape (one row, the wall's whole length); the IFC export (cuts any beam at any
opening already, `wallBeamGeometry`). Already cut in the drawing: Front in a wall's or room's view (the opening is
painted over the band) and 3D (0.60 of 0.75 m2 left at a 1 m window). Not cut yet, for doors too: Front in the
band's own entry (the band is painted last, whole) and the plan's dashes, which cross the gap.

*The user's answer, 2026-12-29:* the band moving with its window was agreed before and is a good feature (it was:
"push, never pull", 2026-11-24, unit 2e; the table above should have said so). The rest is agreed. If the push stays
(harness `sill-bands/keep-push.mjs`): the band is one row, so it goes down under the wall's other windows too (one of
two windows lowered from 0.9 to 0.6: the other stands 30 cm over the band), and raising the window again leaves it
down; a window lowered to 0.4 pushes where one added at 0.4 cuts; below the band's depth the push ends under the
floor. Proposed: the push stays, but a push that would end under the floor leaves the band where it is, cut. Asked:
whether the question (Fit), also agreed before (2026-11-25, unit 4b), stays too, its "Keep them" cutting the band.
The user, the same day: yes, build it.

*Built 2026-12-29* (core `9c14141`, web `c0e703b`, on `feat/building-plan-to-test`, not hand-tested yet). In place of
the table above, for sill bands only:

| Edit | Now |
|---|---|
| A window's sill lowered into its band | the band goes down with it (as before), its own value; one that would end under the floor stays where it was, cut |
| A vent under the band raised into it | the band goes up (as before) |
| A window added with a sill inside or under the band | the band is cut, no problem |
| The band raised into a window, or answered Yes over a low one | "Openings in the way" asks: "Fit the openings", "Cut the band" (was "Keep them, I'll fix them"), "Cancel" |
| A lintel or sill band edit that clashes with both kinds at once | the old words, as something is left to fix |

How it is made:

- `band-openings.js` is the one place that says which openings reach into a band (`openingsInBands`) and whether the
  band is cut there (`isCutAtOpenings`: sill bands). The problems, the question, the push, the plan and Front read it.
- The plan's snapshot gives each wall beam its `cuts`, ratios along its axis line, only where an opening takes the
  band's whole height: the dashes stop there. Where some of the band is left over or under the opening they go on.
- Front's view gives a sill band its `cuts` (the parts taken away) and its shape an `outline`, a path
  (`canvas/front/cut-outline.js`), drawn in place of the box: on the web in `front-svg.jsx`, on the phone by core.
- Not touched: 3D and the IFC export (they cut already), the record, the commands, the CLI preview (it draws no bands).
- Cost: 0.005 ms of a snapshot's 1 ms on a floor with nine bands, so nothing on a drag.

Checks: core's new `building-plan-sill-band-cuts` test (nine cases) and all its plan tests, web's plan tests, the phone's
node tests and screens; the steps on the page (harness `sill-bands/web.mjs`). Three older tests said the old rule and
were changed. The geometry suite was not run: no wall, corner or opening can move by this.

**Keep the wall-beam band kind on submit and reload** (added 2026-11-27; done 2026-12-10, option
A, the kind in the beam row's model: see "Step 6, 1"). The editor's
`wall_beam_band` identifies ring, lintel and sill bands; the structured serializer strips it as
derived, even on the canonical `wall_beams` row. The beam's dimensions and identifier survive but
not its kind. Preserve the hidden, machine-readable kind once on the owning wall's beam row; keep
omitting the room-side `face_beams` copies. Do not infer the kind from the displayed name. Verify
submit → saved structured record → reload for all three band kinds and for an ordinary beam with
no band kind. This is needed wherever validation or downstream consumers use the typed kind after
reload. Check existing records whose kind is absent and choose a targeted storage approach during
Step 6 alignment.

**Door swing.** Two system fields on Door: `door_hinge_side` (left, right) and `door_swing`
(inward, outward), both as seen from the room that holds the row; missing values read as right
and inward. A door on a shared wall has a row in each room; core keeps the twin mirrored.

**Beams on walls.** Today a beam is two points inside its room (`beam_start_u/v`,
`beam_end_u/v`) with width and depth; `beam_wall_segment_index` and the ratios are read-only
leftovers that core's model doesn't read. Wanted (2026-11-18): beams over a wall, over an opening
or under a window, starting at a distance from the wall's left end and never longer than the
wall, several per wall in any combination.

- One row per beam. A multiple-choice field on the wall would hold each placement once (two
  lintels over two windows wouldn't fit) and would be a second source of truth next to the
  rows. The idea of a choice with visibility rules fits per beam: a single choice on each beam
  row, with the numeric fields it needs shown by visibility rules.
- Proposed home: wall beams as children of Wall, like doors and windows (`wall_beams`), so they
  follow the wall when it moves or splits, as openings do. Beams across a room stay under Room.
- Proposed fields: `beam_label`; `beam_offset` (m from the left end, seen from inside the room,
  default 0); `beam_length` (m, offset + length ≤ wall length, default the rest of the wall);
  `beam_position` (single choice: top of the wall, over an opening, under a window, at a
  height); `beam_elevation` (m, the underside, shown for "at a height"); `beam_width`,
  `beam_depth`. Room beams gain `beam_elevation`.
- On the canvas: select, drag the two ends and the body along the wall, type offset and length.
  The position and height are edited in the form and shown in a front view of the wall.

**Column placement against a wall** (agreed as a follow-up of unit 3, 2026-11-20). A
single-choice system field on the column row: flush inside, centred on the wall's midline, flush
with the far face (and none, for a column standing free). Core keeps the placement when the
wall's thickness changes and when the column's size changes. Later, a canvas command to change
it (a mockup first). To settle when proposed: which wall it refers to (a corner column touches
two), and what "centred" does when the column is wider than the wall.
Decided 2026-12-20 (the user, option B; harness `columns/README.md`): core records the column's
wall and placement in its row, hidden and read-only like doors' wall fields, from 4b's contacts;
nothing to edit and no canvas command for now (they can come later without changing data); plus
two gaps found in the survey (centring on a midline hard to hit; the CLI placing and dragging
columns without core's snapping). Done 2026-12-20: core `7ff02b1` (the fields; a midline's guide
while a column is centred on it), CLI `7d23855` (core's column snapping), docs `5ceaff2`.

**Plaster.** No new data. Thickness drawn to scale (2 px minimum on screen), with its value as a
label when the wall is selected.

**Run and rise on a diagonal wall.** Two existing operations (a corner move and a parallel move);
one combined core operation is the clean way. Widened 2026-12-02: diagonal room walls, free walls
and beams, run and rise and angles (see the queue, item 2).

## Status

| Item | Status |
|---|---|
| Research, mockups, decisions round 1 | Done (2026-11-18) |
| Step 1, units 1 to 3, 1b, 1c and 1d | Done and committed (form0-react, form0-core) |
| Plan page width, dropdown source tag, step 3 first part (hit areas, opening clicks and preview, wall grip) | Done and committed |
| 1e: move-only `canvas-adapters.js`, M1 (refusals in the status line) | Done and committed |
| 1e: M2 (issue markers and list) | Done and committed |
| 1e: V1 (scope levels), with a larger "!" | Done and committed |
| Same label on both faces of a wall field (form0-react, core example) | Done and committed |
| The selected element's name | Done and committed |
| Openings on a 1 cm step (form0-react, form0-core) | Done and committed |
| W3: a wall that can't be moved | Not reproduced; "Save state" kept for next time |
| Free walls fading in their own room; remove confirmation shortcuts | Done and committed |
| A free wall selected as a whole, "This side" and "Other side" | Done and committed |
| Unit 2: free wall snapping; a free wall's thickness without a tag | Done and committed |
| Unit 3 columns: pulls, inside the room (and its walls as far as core allows), no overlaps; drawn with their diagonals; typed sizes keep columns and beams in place | Done and committed; far face and centred on room walls with 4a |
| 3b: placing by "select, then add" with an insertion mark (columns, doors, windows; web, then mobile with step 5) | Done and committed (web); mobile with step 5 |
| 4a-1: columns in core (in the room and its walls, centred ones and ones flush with a wall's interior face standing out, centres at midline junctions, no overlaps, on every derived edit; u/v limits dropped; "C#1"; sections in mm) | Done and committed |
| 4a-2: free walls kept inside their room (their drawn line, room edits included, refusals naming the wall) | Done and committed |
| 4a-3a: free walls drawn, moved and checked by their centreline (snapshot `sidePoints`, the controller converting; thickness keeps the centreline) | Done and committed |
| 4a-3b (ends cut along faces, the body kept inside the room), 4a-3c (highlighted as a whole, "This side" in its own entry), 4a-4 (bending a free wall at its split point; its return centred on it) | Done and committed |
| Derived engine: 4b (attached contents follow their wall: free walls and columns; a column keeps its placement when its wall's thickness or its size changes; a column in a corner follows a corner move) | Done and committed |
| After the 4b hand test: the L junction (inner corners built, a selected wall drawn up to its room's corner, corner tolerance 0.1 mm); a face snapped into line carries what touches it; "Save state" keeps the open plan, the test page opens a capture with `?state=` | Done and committed |
| Beams: snapping, rule 1, following their wall (left out of 4b; open question 1, wall beams or room beams) | 3a done and committed (2026-11-23): snapping, lengths, columns under beams, beams over columns, 15 by 30 cm, the name beside it, rule 1 named with core's outline, following; next wall beams as a core design round (Reform checked 2026-11-22, no blocker) |
| Caps in the record (a face's row up to the room's corner; tried and dropped: the station at the other room's corner drives face drags) | Deferred; would need the face commands reworked |
| Console `invalid_routing_context` on `room_walls` (found 2026-11-21: an entry opened from a canvas skips levels, so its change is sent by a row that doesn't own the list; the edit applies) | Gone with N2 (every level a real dialog); committed |
| Column placement field and canvas command | Step 6 proposal |
| Plan system fields (legacy column and beam wall fields among them) | Aligning (2026-12-10): decisions, the proposed catalog and its units in `building-plan-system-fields.md` |
| `canvas-host.jsx` split (move only) | Done and committed (2026-11-20) |
| Opening entries by double-click (jumps) | Done and committed (N1 rooms only from a Floor canvas, N2 every level a real dialog, N3 the header path, clickable breadcrumbs; Cancel about data only; a Floor canvas for rooms only) |
| Step 3 decisions (handles, cursors, lengths, pin badge) | Decided 2026-11-21 |
| 3c-1: handles, cursors and the pin badge | Done and committed |
| 3c-1b: cursors and handles follow what the canvas allows; the dragged handle filled | Done and committed |
| 3c-2: lengths for doors, windows and a room being drawn (`draw/dimensions.js`) | Done and committed |
| Plan shortcuts in the top dialog only; Cancel's refusal names the edit in the way (form0-react, form0-core) | Done and committed |
| 3c-2b: a room being drawn snaps; the full chain along a side with several openings | Done and committed |
| Undo and Redo off in an entry with nothing of its own to undo (form0-react, form0-core) | Done and committed |
| 3c-3: lengths for room walls and corners | Done and committed |
| A length shorter than its pill: the pill outside its segment | Done and committed with 2c (S11) |
| A pushed wall: the neighbour's indent kept (option 2 decided) | Done (core `bcd0861`: entry return, scope plans, the canvas's preview scope; hand-tested 2026-11-22) |
| A new entry's Undo removed its own row (core: the opening edit) | Done and committed |
| The stray cap piece (core footprints); a floor's number in its title | Done and committed |
| Floors shown by level (list and tabs; display only) | Done and committed |
| 3c-4: lengths for free walls and columns | Done and committed |
| A split point holds its wall's line; a free wall's return can be moved (core) | Done and committed |
| Step 3 | Done (2026-11-22); see "Step 3: wrap-up" |
| The floor below (F1 a new floor's entry shows its floor, F2 drawn, F3 pulls, an empty floor fitted to it) | Done and committed, with the room tool's start preview; free walls and columns (U6) too |
| A drawn free wall stacking on the wall below (midlines below for its ends) | Done and committed (core) |
| Save with a required plan field cleared shows the validation | Done and committed |
| Step 2 (lengths, plaster, Show menu) | Done and committed (2a, 2a-2, 2b, 2c; 2026-11-23) |
| A shared wall shown as shared (a wall's own height beats its rooms' by design; option 1) | Done and committed (A: the icon and note; C: "Whole wall" / "Shared wall"; mobile: the words) |
| Mobile fixture "Native titles a room screen with its position on the floor" ("Rooms 2" not found) | Failing on HEAD too, found 2026-11-23; not traced |
| Step 4 (with a typed value's refusal under its field and in the entry's status line) | Done and committed (2026-12-01) |
| The switch (the derived engine the only one) | Done 2026-12-09. Decided 2026-12-01 (SW1 to SW6); S1, G7, G13, G16, G4a, G4b, G2, G1, G10, G21 done and committed, G8 rewritten as R1, G17, G19 and G3 rewritten (2026-12-02), G9, G12 and G6 done and committed, G11, G18 and G15 rewritten (2026-12-03); G23 and G22 (found at G6) done and committed (2026-12-03); G20 and G24 (found at G20) done and committed (2026-12-07); S2 done and committed (2026-12-07; SW5 revised: no record was published with the building plan); S3 decided (2026-12-07; SW4 revised: A3 taken out of the switch, held in the queue); S4 done and committed (2026-12-08: React, React Native, CLI; 15 sibling tests rewritten, none removed, a wall-beam case added); SW6 (2026-12-08): the CLI preview hand-tested, its Settings dialog aligned and scrolling (`ab782c1`), the web smoke test at S4, mobile moved to step 5; the old verify scripts (2026-12-08 to 12-09): the CLI's revived with npm scripts and the preview one split in four (`761f1dc`), the plan-module limiter sized to the module count (`8fdde4b`), React's deleted (`e506dcc`), G26 fixed (core `3336927`), G28 not a gap (N3 pinned, core `7195e4d`), G27 and G29 queued; G25 (found at G20) done and committed (2026-12-09, core `ce334cc` move, `2a654de`), G30 found and queued; SW5's IFC exporter check done (2026-12-09); the switch closed 2026-12-09 (queued: G27, G29, G30; mobile at step 5; A3 held); after it: G29 fixed (2026-12-09, CLI `d29a1a5`), G30 fixed (2026-12-09, core `6cabaeb`), G27 fixed (2026-12-10, core `13b9b39` move, `cd17c06`), the CLI copies answers automatically by default (2026-12-10, CLI `65bd56c`); G31 and G32 found and queued; G31 fixed (2026-12-10, core `58ef612`), G32 fixed (2026-12-10, core `c0984f8`), G33 queued; next step 6 |
| Step 6 | In progress: 1, the band kind kept on submit and reload, done and committed (2026-12-10, core `ee39c55`); 2, the plan system fields (`building-plan-system-fields.md`): units 1 to 4, 3b and authors' events in plan entries done and committed (2026-12-12), units 5 (positions in metres, core `71d7495`) and 6 (measures, core `7bcea51`, CLI `219b25a`) done and committed (2026-12-12), the docs update for units 4 to 6 done (docs repo `6d33d56`), unit 7 done (2026-12-13); the web template's survey done (2026-12-14); its hand test's follow-ups in progress (`building-plan-system-fields.md`, "From the hand test (2026-12-14)"): a side's answers follow its room and buried walls ask, done; the answer sweep's findings: 2 and 1 done; the red required asterisk done (web `409849b`); the pills (G35) done (2026-12-15); finding 3 done (core `2793075`); a wall a room shrinks off asking, done (core `39dbd0c`, docs `2043eaf`); then door swing, column placement, diagonals (run and rise and angles), sill bands |
| Step 5 | To do; after step 6, the drag's leftover, the small web items, A3's discussion and the release (2026-12-09) |
| form0 docs review | At the end of the geometry engine development (after step 5, mobile; decided 2026-12-12): a full review of the docs repo, deciding which pages to update and which new ones to write, since core, the CLI, React and mobile gained many features. Until then each unit adds only what it changes; step 6, 2 gets one update after unit 6, for what a saved record holds for a plan |

## Open questions

1. Beams: wall beams under Wall (proposed) or under Room with a wall reference. Whether "over
   an opening" / "under a window" / "top of the wall" keep the beam's height in step with that
   element (the window's head changes, the beam moves; core derives the height) or only set it
   once (the beam keeps its number). Following needs to know which opening; the beam's own span
   could tell (the opening under it). Reform impact checked 2026-11-22: additive, no blocker
   (see "Step 2: decisions", beams); to settle in the wall beams design round after 3a.
   Decided 2026-11-24: under the physical wall, the height stored (P2) and kept in step by
   contact, no opening reference (see "Wall beams").
2. Plaster: answered 2026-11-19. The recorded wall thickness is the wall only; plaster is
   additional, so its band is drawn on the face, into the room.
3. Same label on both faces of a wall field (found at M2). Agreed 2026-11-19, done (see
   above). Proposed: (a) in form0-react, the
   findings carry the tag the form shows after the label, so the Validation tab and the issues
   list read "Finish · Exterior" (the outside copy is its own data name, `finish_outside`, and
   the plan metadata marks it `outside`); (b) in core's example schema, "Room-side finish"
   becomes "Finish", since the form tags the side. Not proposed: core rewriting the copy's label
   in the contract (English text in the schema, shown twice next to the tag).
4. "+ Add" in plan lists (raised 2026-11-26, parked): adding on the canvas as the toolbar does
   where the entry's canvas places and moves the kind, or not. Kept as RepeatableSection's Add
   (opens the new row's entry) until step 5 (mobile), which has to decide how adding works without
   a toolbar. See '"+ Add" parked'.
