# Building plan system fields (step 6, 2)

Status: decided (2026-12-10, three rounds); units in progress (see "Units"). Harness notes and
scripts: `.local-test-harnesses/form0-building-plan-20261102/step6-system-fields/`.

## Why

The fields a plan writes are what anyone using the building plan feature gets: in the saved
record, in exports and connectors, and in conditions and calculations. Today a saved record carries
most of its geometry only inside JSON (`*_model`, `room_vertices`, `wall_geometry`). Columns and
room beams are stored as fractions of their room's bounding box. Several hidden fields are never
saved and never read. Labels and data names differ from element to element. The aim is one
consistent catalog, settled before the first release while no plan record is published.

## Findings (2026-12-10)

- **Hidden fields nothing reads**, all derived (left out of a saved record): `column_wall_segment_index`,
  `column_wall_ratio`, `beam_wall_segment_index`, `beam_start_ratio`, `beam_end_ratio` (E7,
  written by the web canvas: `column-placement.js`, `beam-placement.js`, `add-elements.js`, passed
  through core's `canvas-controller.js`, `draw-commands.js`, `canvas-snapshot.js`);
  `door_/window_segment_index`, `_start_ratio`, `_end_ratio`, `door_/window_/wall_beam_wall_reference`
  (written by core, `records.js` `writeOpening`). Their only readers are the two dead controllers below.
- **What keeps positions when a room is resized is core's model, in metres** (`resize.mjs`): a
  free-standing column stays put, a column against a wall follows the wall, a room beam from wall
  to wall stretches, a door keeps its offset in metres. The box fractions (`column_center_u/v`,
  `beam_*_u/v`) are only how the position is written down; core recomputes them on every save.
  Columns and room beams keep their position only there (their model leaves it out); objects keep
  theirs in their model.
- **One straight span per physical wall** is enforced (`model.js`, `invalid_wall`), so a segment
  index is always 0 and the ratios restate the offset.
- **Dead code:** React's `src/building-plan/legacy/building-plan-controller.js` (2982 lines) and the
  CLI's `src/server/static/building-plan-controller.js` (3044 lines) run only for plan metadata
  that isn't version 2; core makes only version 2 and its expander refuses version 1 schemas; no
  test imports either. React's `legacy/building-plan-canvas.js` is the live canvas and stays.
- **The issues list** shows the element's path beside a field's label (`validation-panel.jsx`,
  `recordPathLabel`), so short labels stay clear there.
- **Reform's doc** (`reform-backend-nestjs/docs/building-plan-v2-system-fields.md`, 2026-11-08)
  uses field names that no longer exist. Reform has no building geometry yet (the user,
  2026-12-10): its docs are left as they are and reviewed when Reform takes geometry up.
- Today's full list: `step6-system-fields/system-fields.md` (from `list.mjs`); the saved record's
  tree: `record-shape.mjs`.

## Decided (the user, 2026-12-10)

1. **Geometry in the saved record**, for every element:
   - G1: every saved coordinate in floor-local metres (columns and room beams leave box fractions);
   - G2: each element's position also in plain numeric fields, not only inside JSON;
   - G3: anything on a wall saves which wall it is on, and its place along it in metres; segment
     indexes and ratios go;
   - G4: a few measures core calculates are saved.
2. **Shown or hidden:** room area and wall length shown read-only; coordinates hidden.
3. **Wall references carry both** the wall's id and its label (W1).
4. **No new kind of field:** NumericField and TextField, read-only, shown or hidden; not
   CalculatedField (it would need geometry builtins and could disagree with core). Core writes
   them; internally they use the existing role for "written by core, kept in the record"
   (`geometry`, today `room_vertices`, `wall_geometry`, the box fractions), and when core reads a
   record it rebuilds the plan from the model and these positions, never from the measures.
5. **Geometry calculation builtins** later; they may read core's plan directly. These fields serve
   exports and ordinary calculations now.
6. **Remove the two dead controllers** (React, CLI).
7. **Labels consistent now:** a field's own label doesn't repeat its element ("Label", "Width" in
   a door's dialog); the floor keeps the words that say what a field is about ("Interior
   predominant wall thickness", "Ring beam depth"); the plaster defaults keep "default status".
8. **Data names renamed to match** the labels, now.

## Conventions (decided)

- **Data names keep the element prefix** (`door_width`, not `width`): exports, connectors and
  calculations show a data name without its dialog, where `width` alone wouldn't say whose.
- **Words:** `name` says what an element is, chosen or typed, and can repeat: a floor's and a
  room's (choices, Bedroom, or an Other answer) and an object's (typed, such as Radiator; "Object 1"
  is only a placeholder). `label` says which one it is: a code core sets automatically to tell
  elements apart on the plan, for walls (W1), doors and windows (Door 1), wall beams and room beams
  (B#1) and columns (C#1) (rule decided 2026-12-10). `offset` for the
  distance from the wall's start (shown "Distance from wall start"; the model's word, the same for
  doors, windows and wall beams); `sill_height` for a window; `underside` for a beam's or a band's
  height from the floor; `_x`, `_y` for floor-local metres; `_id` for an element's id; `_wall_id`,
  `_wall_label` for the wall it is on; `_area`, `_perimeter`, `_length` for measures. Every core
  field's key is `bp_` and its data name (unit 3; 14 were `bp_custom_...`, core's receivers).
  Which fields an author may route: `routable: true` in the binding (floors, rooms, walls).
- **Order in a dialog:** label, place along the wall, sizes, height from the floor.
- **Ids:** core's element id (the one in `*_model`, also used by the model's own references such as
  `wallId`), with every element saving its own id in a plain `<prefix>_id` field, so a reference
  can be matched with a plain field. Decided (not the record row's id, which rows
  already have, but hosts may give rows new ids, for example when a record is copied).

## Target catalog (decided)

"Saved": kept in the submitted record. Fields not listed stay as they are today (the room context
fields `context_room_*` and the applicability flags, both derived and not saved; the room-side copies
of a wall's answers, doors, windows and wall beams, which are never saved).

**Floor** (`floors`)

| Field                                       | Label                                                 | Shown            | Saved | Change                                                                                             |
| ------------------------------------------- | ----------------------------------------------------- | ---------------- | ----- | -------------------------------------------------------------------------------------------------- |
| `floor_id`                                  | –                                                     | no               | yes   | new                                                                                                |
| `floor_name`                                | Name                                                  | yes              | yes   |                                                                                                    |
| `floor_upper_number`                        | Upper floor number                                    | for upper floors | yes   |                                                                                                    |
| `floor_basement_number`                     | Basement floor number                                 | for basements    | yes   |                                                                                                    |
| `floor_elevation`                           | Story elevation                                       | yes              | yes   |                                                                                                    |
| `floor_structural_clear_height`             | Structural clear height                               | yes              | yes   | from `floor_height`                                                                                |
| `floor_interior_wall_thickness`             | Interior predominant wall thickness                   | yes              | yes   |                                                                                                    |
| `floor_interior_plaster`                    | Default status of interior plaster                    | yes              | yes   | from `floor_interior_wall_plaster`, "Select a default status for interior wall plaster" (option A) |
| `floor_interior_plaster_thickness`          | Interior plaster thickness                            | when plastered   | yes   | from `floor_interior_wall_plaster_thickness` (cut to 42 characters with its code)                  |
| `floor_exterior_plaster`, `_thickness`      | the same, exterior                                    |                  |       | the same                                                                                           |
| `floor_ring_beam`, `_depth`                 | Ring beam, Ring beam depth                            | yes              | yes   |                                                                                                    |
| `floor_lintel_band`, `_underside`, `_depth` | Lintel band, Lintel band underside, Lintel band depth | yes              | yes   | from `_distance_from_floor`                                                                        |
| `floor_sill_band`, `_underside`, `_depth`   | the same, sill                                        |                  |       | the same                                                                                           |
| `floor_model`                               | –                                                     | no               | yes   |                                                                                                    |

**Room** (`rooms`)

| Field                          | Label                   | Shown     | Saved | Change                                        |
| ------------------------------ | ----------------------- | --------- | ----- | --------------------------------------------- |
| `room_id`                      | –                       | no        | yes   | new                                           |
| `room_name`                    | Name                    | yes       | yes   |                                               |
| `room_elevation`               | Story elevation         | yes       | yes   |                                               |
| `room_structural_clear_height` | Structural clear height | yes       | yes   |                                               |
| `room_area`                    | Area (m², ft²)          | read-only | yes   | new: inside its walls, columns not subtracted |
| `room_perimeter`               | Perimeter               | read-only | yes   | new: along its inside faces                   |
| `room_vertices`                | –                       | no        | yes   |                                               |
| `room_model`                   | –                       | no        | yes   |                                               |

**Room's wall** (`walls`, one row per room side; its dialog also shows the wall's own fields)

| Field                                       | Label  | Shown     | Saved | Change                                      |
| ------------------------------------------- | ------ | --------- | ----- | ------------------------------------------- |
| `wall_face_wall_id`, `wall_face_wall_label` | –      | no        | yes   | new: its physical wall                      |
| `wall_face_length`                          | Length | read-only | yes   | new: this wall along the room's inside face |
| `wall_face_model`                           | –      | no        | yes   |                                             |

**Wall** (`physical_walls`, with `wall_sides` for its two sides' plaster)

| Field                                                  | Label                             | Shown | Saved | Change                  |
| ------------------------------------------------------ | --------------------------------- | ----- | ----- | ----------------------- |
| `wall_id`                                              | –                                 | no    | yes   | new                     |
| `wall_label`                                           | Label                             | yes   | yes   | label from "Wall label" |
| `wall_height`                                          | Height                            | yes   | yes   |                         |
| `wall_thickness`                                       | Thickness                         | yes   | yes   |                         |
| `wall_ring_beam`, `wall_lintel_band`, `wall_sill_band` | Ring beam, Lintel band, Sill band | yes   | yes   |                         |
| `wall_start_x`, `_start_y`, `_end_x`, `_end_y`         | –                                 | no    | yes   | new: its axis           |
| `wall_length`                                          | –                                 | no    | yes   | new: along its axis     |
| `wall_geometry`, `wall_model`                          | –                                 | no    | yes   |                         |
| `wall_plaster`, `wall_plaster_thickness` (sides)       | Plaster, Plaster thickness        | yes   | yes   |                         |

**Door** (`doors`)

| Field                             | Label                    | Shown | Saved | Change                                                                            |
| --------------------------------- | ------------------------ | ----- | ----- | --------------------------------------------------------------------------------- |
| `door_id`                         | –                        | no    | yes   | new                                                                               |
| `door_label`                      | Label                    | yes   | yes   | label from "Door label"                                                           |
| `door_offset`                     | Distance from wall start | yes   | yes   | moved second                                                                      |
| `door_width`, `door_height`       | Width, Height            | yes   | yes   |                                                                                   |
| `door_wall_id`, `door_wall_label` | –                        | no    | yes   | new, replacing `door_wall_reference`                                              |
| `doors_model`                     | –                        | no    | yes   |                                                                                   |
| removed                           |                          |       |       | `door_segment_index`, `door_start_ratio`, `door_end_ratio`, `door_wall_reference` |

Door swing (2026-12-17), after Height: `door_hinge_side` (Hinge side: Left, Right) and
`door_swing` (Opens: Into this room, Away from this room), shown, saved and required, seen from
the row's room and stored once in the wall's side 1 terms; a new door gets Right / Into this room.

**Window** (`windows`): as a door, plus `window_sill_height` (Sill height, from
`window_distance_from_floor`), after Height. Windows (2026-12-17), after Sill height:
`window_type` (Type: Single casement, Double casement), `window_hinge_side` and `window_swing` as
the door's; Hinge side hidden and not required on a double casement, its value kept; a new window
gets Single casement / Right / Into this room.

**Wall beam** (`wall_beams`: ring beams, bands, beams added by hand)

| Field                                       | Label                            | Shown | Saved | Change                                          |
| ------------------------------------------- | -------------------------------- | ----- | ----- | ----------------------------------------------- |
| `wall_beam_id`                              | –                                | no    | yes   | new                                             |
| `wall_beam_label`                           | Label                            | yes   | yes   | from `wall_beam_identifier`, "Beam ID"          |
| `wall_beam_offset`, `wall_beam_length`      | Distance from wall start, Length | yes   | yes   |                                                 |
| `wall_beam_width`, `wall_beam_depth`        | Width, Depth                     | yes   | yes   | moved before the underside                      |
| `wall_beam_underside`                       | Underside from floor             | yes   | yes   | from `wall_beam_distance_from_floor`            |
| `wall_beam_band`                            | –                                | no    | yes   | saved, still rebuilt from the model (step 6, 1) |
| `wall_beam_wall_id`, `wall_beam_wall_label` | –                                | no    | yes   | new, replacing `wall_beam_wall_reference`       |
| `wall_beams_model`                          | –                                | no    | yes   |                                                 |

**Column** (`columns`)

| Field                                           | Label                | Shown | Saved | Change                                           |
| ----------------------------------------------- | -------------------- | ----- | ----- | ------------------------------------------------ |
| `column_id`                                     | –                    | no    | yes   | new                                              |
| `column_label`                                  | Label                | yes   | yes   | from `column_identifier`, "Column ID"            |
| `column_width`, `column_depth`, `column_height` | Width, Depth, Height | yes   | yes   |                                                  |
| `column_center_x`, `column_center_y`            | –                    | no    | yes   | from `column_center_u/v`, in metres              |
| `columns_model`                                 | –                    | no    | yes   |                                                  |
| removed                                         |                      |       |       | `column_wall_segment_index`, `column_wall_ratio` |

Column placement (its wall, `column_wall_id` and `column_wall_label`, and how it stands against
it) comes with its own unit: decided 2026-12-20 as hidden, read-only fields core writes, like
doors' wall fields (option B, harness `columns/README.md`). Done (2026-12-20, core `7ff02b1`,
docs `5ceaff2`): `column_wall_id`, `column_wall_label`, `column_placement` (Flush inside,
Centred, Flush with the far face, In the wall), and `column_second_wall_id`, `column_second_wall_label`,
`column_second_placement` for a column touching two walls, in the wall list's order; all empty
for a column touching none. Role `reference`, saved (`column-walls.js`).

**Room beam** (`beams`)

| Field                                          | Label                | Shown     | Saved | Change                                                          |
| ---------------------------------------------- | -------------------- | --------- | ----- | --------------------------------------------------------------- |
| `beam_id`                                      | –                    | no        | yes   | new                                                             |
| `beam_label`                                   | Label                | yes       | yes   | from `beam_identifier`, "Beam ID"                               |
| `beam_length`                                  | Length               | read-only | yes   |                                                                 |
| `beam_width`, `beam_depth`                     | Width, Depth         | yes       | yes   |                                                                 |
| `beam_underside`                               | Underside from floor | yes       | yes   | from `beam_distance_from_floor`                                 |
| `beam_start_x`, `_start_y`, `_end_x`, `_end_y` | –                    | no        | yes   | from `beam_*_u/v`, in metres                                    |
| `beams_model`                                  | –                    | no        | yes   |                                                                 |
| removed                                        |                      |           |       | `beam_wall_segment_index`, `beam_start_ratio`, `beam_end_ratio` |

**Object** (`objects`)

| Field                  | Label | Shown | Saved | Change                                                    |
| ---------------------- | ----- | ----- | ----- | --------------------------------------------------------- |
| `object_id`            | –     | no    | yes   | new                                                       |
| `object_name`          | Name  | yes   | yes   | label from "Object name"                                  |
| `object_x`, `object_y` | –     | no    | yes   | new: its position, moved out of its model like a column's |
| `objects_model`        | –     | no    | yes   |                                                           |

Units: lengths and coordinates in m (ft), thicknesses and sections in mm (in), areas in m² (ft²):
the presentation needs an area measure. Labels in all four languages (`presentation.js`
translations).

## Decided, second round (the user, 2026-12-10)

1. Data names keep the element prefix.
2. Ids: core's element id, saved in a plain `<prefix>_id` on every element.
3. The "Length" shown in a room's wall: this wall along the room's inside face, saved on the room's
   wall row; the wall's axis length saved hidden on the wall.
4. `_offset` kept in data names, shown "Distance from wall start".
5. The band kind saved in `wall_beam_band`, so an export reads ring, lintel or sill without the
   JSON (still rebuilt from the model).
6. The units below, in that order.

## Decided, third round (the user, 2026-12-10)

1. **Objects' position** in `object_x`, `object_y`, hidden and saved, in metres, as for columns
   and room beams, and no longer in their JSON (`objects_model` today holds
   `"position": {"x": 1, "y": 1}`).
2. **Stable stored keys** (below), as unit 2, before the renames.
3. **The test page's captures** migrated with a harness script after each unit that changes
   stored keys.

## Stored keys move when an element's field list changes (found 2026-12-10)

A plan field's stored key is its data name plus a code (`floor_note_b1f5bd85`). The code comes from
the plan, the element, the field's data name and its position in the element's field list
(`fieldCounter`, `building-plan-expander.js` `compileFields`). Adding, removing or reordering a
field changes the code of every field after it in that element, the form author's own fields
included: when the band fields were added to the floor (2026-11-24), the template's floor note went
from `floor_note_b1f5bd85` to `floor_note_3dee4b24`, so a capture from 2026-11-19 reopens without
its floor note. After the release, a core update adding a field (door swing, for one) would do the
same to saved records.

Proposed: the code from the plan, the element and the data name only, not the position (data names
are unique within an element; to check at the unit). It changes every key once, which costs
nothing before the release; afterwards a new field changes no other key, and a rename changes only
its own.

## The test page (`?form=`, harness)

Its forms follow core by themselves: `?form=plan` is core's example, the template forms are read
from the web template, and core expands their plans when the page loads (the template's plan
overrides only add the author's fields, and name no system field). Restart the page after a core
unit. The saved captures (`?state=`, `?record=`, `captured/`) hold values under the stored keys:
after a unit that changes keys they reopen with those fields empty, and after positions in metres
without their columns' and room beams' places. Proposed: a harness script per such unit, mapping
each old key to its data name with the previous core's expansion (a worktree at the commit
before), then to the new name and key, and box fractions to metres; the originals kept aside.

## After the first release (the rule, decided 2026-12-10)

Once records exist, core's stored names (the lock test's list,
`form0-core/tests/fixtures/building-plan-stored-keys.json`), the element structure and the model
format are a contract: a change to any of them bumps the plan version and comes with a migration in
core's record reader (unit 7). Before the release such changes are free, and a deliberate one
updates the lock list (`UPDATE_STORED_KEYS=1`). Adding a field changes no other stored name.

Added with unit 7 (the user, 2026-12-12):

- **Every change after the release bumps the version, additions included** (a new field such as
  door swing, a new property in a model). An older app that reopens and saves a record drops every
  value it doesn't know (checked: core's `buildFormRecordSnapshot` and `createStructuredRecord`
  keep only the fields of the app's own expansion); the version is what makes it refuse instead.
- **The `*_model` keys and their `version` never change**, so any app can read a plan's version.
- **Reform needs a minimum app version before it ships a plan version 3** (its mobile app above
  all: people don't update at once and work offline). An older core also refuses a form with a
  field type it doesn't know (`Unsupported field type`), so this is Reform's general rule, not a
  plan one. Reform's docs are left alone for now (see Findings).

## Units (agreed order; each aligned, tested on HEAD first, hand-tested, its own commit)

1. **Remove the dead controllers** (React, CLI); the "no metadata" fallback mounts nothing. Done
   and hand-tested (2026-12-10): React `0c3680d` (with `makeAdapters` and its key lookup, which fed
   only that controller), CLI `7a7d7c9`. Web 640 of 646 (the known six), CLI 332 of 332, the CLI
   preview drawing check 8 of 8; harness `step6-unit1/`.
2. **Stable stored keys:** a field's stored key from the plan's key, its element and its own key
   only (decided 2026-12-10, widened from "without its position": the plan's and the field's data
   names and the section it stands in left out too, so a record keeps its answers through any edit
   an author makes, as for ordinary fields); keys unique in an element; a lock test on core's
   stored names. Done and hand-tested (2026-12-10): core `8eb034e` (with the example's outputs,
   stale since 2026-11-10, regenerated first in `2e9cb1b`); captures converted; harness
   `step6-unit2/`.
3. **Renames, labels and order** (no behaviour change): core's contract and blueprints, records,
   band rows, default names, presentation and its translations, review questions, canvas snapshot,
   examples and tests; the IFC exporter (`column_identifier`, `beam_identifier`,
   `wall_beam_identifier`, `beam_distance_from_floor`); the docs repo's
   `pages/*/core/fields/containers.mdx` (`floor_height`, four languages). Done and hand-tested
   (2026-12-11): core `5279f6a`, CLI `aeb3aa3` (its authoring tree reads `receiver: true` instead
   of the `bp_custom_` prefix), React tests `4dc1558`, mobile fixtures `7979295`, IFC exporter
   `2a96e4b`, docs repo `60a8f59`. 53 captures converted (`migrate-captures.mjs`, with plain
   renames inside the floor's model); harness `step6-unit3/`.
   _Found with it (2026-12-11, `step6-unit3/routable-probe.mjs`):_ the CLI shows `door_offset` and
   `window_offset` as "system routing", but core's validator refuses routing for them (only
   fields in the static blueprint can be routed; the offsets are added later, in the contract).
   The CLI decides from how core made a field (`receiver`), while core decides from its own rule.
   Decided and done (2026-12-11, hand-tested): core marks what the author can do (`routable:
true`) from one rule its validator uses too, and the CLI reads it; `receiver` went. The rule,
   chosen with it: only a floor's, room's or wall's own fields can be routed (a route sends a value
   to the elements inside; on the other elements it did nothing, and `wall_beam_offset` was
   accepted while the door's and window's offsets were refused). Core `52e7d0b`, CLI `afe3e8d`,
   docs repo `f8171a0`; harness `step6-routable/`. Found with it and done (2026-12-11, hand-tested): the CLI's form editor listed no wall beams entry, so an author couldn't add their own wall beam fields from it; CLI `4403e8e`, harness `step6-cli-wall-beams/`.
4. **Ids and wall references:** the `_id` fields, the `_wall_id` and `_wall_label` fields, the band
   kind saved; the unread hidden fields removed with the web and core code that writes them.
   _Found while aligning (2026-12-12):_ core's `derived` fields are left out of a submitted record,
   so the removed fields never reached one, and the band kind didn't either. Decided (the user,
   2026-12-12): a new role, `reference` (core already excluded it from edits, but nothing used
   it): hidden, read-only, written from the model on every record write, never read back, saved.
   The ids, the wall references and the band kind take it. The wall label is the one the wall's
   list shows (typed, else W1, W4.1). The new fields come after each element's own fields, so
   entries and list titles are unchanged. As a side effect, authors can use them in calculations
   and conditions (`$door_wall_label`, `$door_id`; checked in trusted and safe mode). Found with
   it: the CLI preview has its own canvas copy that sent the same wall values; it lost them too,
   and the CLI's form editor leaves `reference` fields out of an entry's system fields, like the
   other hidden fields. `column-placement.js` and `beam-placement.js` stay (snapping, previews,
   drag lengths); only their wall value functions went. Which wall a column stands against comes
   back with column placement, worked out by core. Done and hand-tested (2026-12-12): core
   `8e42b55` (the stored keys lock: 14 out, 17 in), web `1387c46`, CLI `aadabd1`. Core 1038 of
   1038, web 642 of 649 (the known six and the worker flake), mobile 196 of 196, CLI 334 of 334,
   the CLI drawing check 8 of 8, the IFC exporter 5 of 5. 47 captures lost the removed fields; a
   capture saved before the unit gets its ids at its first plan edit. Harness `step6-unit4/`
   (`show-record.mjs` prints a saved record's plan rows).
5. **Positions in metres:** columns, room beams and objects; the wall's axis ends. Done and
   hand-tested (2026-12-12): core `71d7495` (the stored keys lock: 6 out, 12 in). The canvases
   still talk in fractions of the room's box, converted by core (`canvas-controller.js`,
   `canvas-snapshot.js`); the new fields are in `building-plan-position-fields.js`. Core 1056 of
   1056 (the 6 new tests fail on HEAD), web 646 of 652 (the known six), mobile 196 of 196, CLI 334
   of 334, the CLI drawing check 8 of 8, the IFC exporter 5 of 5 (its output unchanged). 33
   captures converted from each room's vertices (74 values; originals in
   `captured/before-unit5/`), none moved when read back; a capture saved before the unit gets its
   walls' axis ends at its first plan edit. Hand test: an object created at the room's centre
   stayed at (2.5, 1.5) when the room was resized; no room beam was drawn by hand, so beams rest
   on the tests and the converted captures. Harness `step6-unit5/` (`show-positions.mjs` prints a
   saved record's places).
6. **Measures:** room area and perimeter, the room's wall length (shown), the wall's axis length
   (hidden); the area unit in the presentation. _Found while aligning (2026-12-12, harness
   `step6-unit6/`):_ a room's outline often has caps, stretches no wall row covers (25 of 69 rooms
   in the captures, mostly a wall's 0.2 m end at a corner), which the canvas gives to the row they
   continue; a wall's axis stops at the room's corners (W1 3.71 m, centre to centre 3.91), the axis
   its saved ends follow and the IFC exporter's `SurveyAxisLength`. Decided (the user,
   2026-12-12): a room's wall length is what the canvas shows, caps included (a free wall: end to
   end), so a room's boundary walls add up to its perimeter; area and perimeter from the room's
   outline, columns and free walls not subtracted nor counted; the axis length from
   `wall_geometry`; role `reference`, not required (a record saved before the unit gets them at
   its first plan edit); Area and Perimeter after Structural clear height, a room's wall Length
   after Label; m² to the hundredth, ft² to the tenth; notes as field descriptions, translated in
   core's presentation; values cleaned of float noise; `presentation.js` keeps its translations
   (past 300 lines) for now. Found on the page: web, mobile and the CLI preview hide a field core's
   `fieldState` calls `managed`, and core said so for every field it writes; now only hidden
   ones. Done and hand-tested (2026-12-12): core `7bcea51` (`record-measures.js`,
   `building-plan-measure-fields.js`; the stored keys lock: 4 in), CLI `219b25a` (the authoring
   tree lists shown references, protected). Core 1065 of 1065 (the 9 new tests fail on HEAD), web
   646 of 652 (the known six; a non-plan worker test raced under load, passes alone), mobile 196 of
   196, CLI 335 of 335, the CLI drawing check 8 of 8, the IFC exporter 5 of 5 (its output
   unchanged). Captures need no conversion. Hand test (web): a resized room 2.98 × 2.97 m read
   8.8506 m², 11.9 m, its boundary walls summing to it, a free wall 2.46 m. Mobile and the CLI
   preview show the fields through the same core rule, not checked on screen. Harness
   `step6-unit6/` (`show-measures.mjs` prints a saved record's measures).
7. **Versions when a record opens** (decided 2026-12-10, before the release): a plan saved by an
   older version runs its migrations in order (none yet: version 2 is the first released); one saved
   by a newer version than the app knows shows a clear message instead of the plan, and its plan
   data is left untouched when the record is saved. Today core throws a bare error for any model
   that isn't version 2.
   _Found while aligning (2026-12-12, harness `step6-unit7/`):_ a version 3 plan failed the whole
   record (`record_evaluation_failed`): the plan page showed an empty canvas beside its Floors list,
   core's developer message in red, Add Floor enabled; Submit saved nothing and said nothing. So it
   failed safe, without a word. Keeping a newer plan untouched on save would need core to carry the
   stored rows from reopening to saving (both drop what the app doesn't know). Decided (the user,
   2026-12-12), option B of three: make the safe failure clear, nothing more; the migration runner
   comes with version 3, when a migration's shape is known. The record opens read-only with a
   dialog ("This record opens read-only": the message, then "Plan version 3; this app reads version
   2."), shown once each time it opens, over the page (no layout shift); the header shows Viewing
   and keeps Edit, disabled (its tooltip says why on web), and, as on any read-only record, a
   disabled Submit; the plan shows "This building plan was saved with a newer version of the app.
   Update the app to see or change it." and the version line in its canvas's box, without tools,
   floor tabs or Floors list (Add Floor disabled in the header, as on any read-only record). The
   CLI preview shows core's message on its canvas, unchanged. Web and mobile texts in English
   (`plan-text.js`, the localization phase later).
   Done and hand-tested (2026-12-13; core `07b193d`, web `2de940e`, mobile `577ff54`, docs repo
   `f6984d6`): core (`record-versions.js`: the `newer_plan_version` error with both numbers,
   `findNewerBuildingPlanVersion` for hosts; the reader, the record evaluator and the canvas
   controller report the code), web (`newer-plan.jsx`:
   the check before the engine starts, so the record opens read-only from its first paint; the
   dialog; the canvas host and the plan page), mobile (the same, `newer-plan.jsx`). Core 1071 of
   1071 (4 of the 6 new tests fail on HEAD; 2 guard what stays), web 649 of 655 (the known six; 2
   of the 3 new fail on HEAD), mobile node 196 of 196 (run with the local-core loader,
   `s4/local-core.mjs`; without it `managed-events` hangs on the installed core, on HEAD too), the
   mobile renderer fixtures 70 of 71 (2 of the 3 new fail on HEAD; `Native titles a room screen
with its position on the floor` fails on HEAD too, looking for a row "Rooms 2"), CLI 335 of
   335, the CLI drawing check 8 of 8, the IFC exporter 5 of 5 (its check unchanged).

3b. **Automatic labels** (queued 2026-12-10, after unit 3, aligned first): the formats core writes
when an element is created (W1 and W4.1, Door 1, Window 1, Object 1, C#1, B#1, bands by their
kind) and, separately, what the canvas shows (which labels, when, and its codes when a label is
empty: F#1, R#1, W#1). An inventory of both, then a proposal.

_Inventory (2026-12-11; code, and the test page's canvas text, harness `step6-3b/canvas-text.mjs`)._

| Element              | Written at creation (core)                                                                       | List row  | Web canvas                                                                                                                  | Mobile canvas     |
| -------------------- | ------------------------------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Floor                | nothing (the person picks a name)                                                                | its name  | tab: its name, F#n if none                                                                                                  | tab: its name     |
| Room                 | "Room 2", in the editor's language (an Other answer)                                             | its name  | always, inside the room; English "Room 2" shortened to R#2, "Stanza 2" not; R#n if none                                     | always, as stored |
| Wall                 | W1, W2; a wall split or copied from W4: W4.1 (kept in the model, follows edits until typed over) | its label | when selected: "W1 · plaster: none"; W#n if none                                                                            | nothing           |
| Door, window         | "Door 1", "Window 1", in the editor's language, numbered per floor                               | its label | when selected: always D#n or W#n, its place on that wall face, whatever its label (a door labelled "Shared door" shows D#1) | nothing           |
| Column               | C#1, per floor                                                                                   | its label | when selected: its label (C#n if none)                                                                                      | nothing           |
| Room beam, wall beam | B#1, one numbering per floor for both                                                            | its label | when selected: its label; a wall's beams and bands listed with their heights ("Ring beam 2.70")                             | nothing           |
| Band                 | its kind: "Ring beam", "Lintel band", "Sill band"                                                | its label | as beams                                                                                                                    | nothing           |
| Object               | "Object 1", in the editor's language                                                             | its name  | not drawn                                                                                                                   | not drawn         |

Also: the front view names openings by their label ("A door" if none), columns and beams by
theirs (C#n, B#n if none), walls by their label; refusals say "Beam B#1". The web canvas shortens
a label that starts with its kind's English word and holds a number ("Door 3" to D#3, "Column 12"
to C#12, "Room for guests 2" to R#2), in the canvas code (`formatShortLabel`), not in core.

_Found._ (1) Doors and windows: the canvas never shows their label, and its W#n for a window reads
as a wall. (2) The shortening works only in English and only on the web. (3) Three styles: words
(Room 2, Door 1, Object 1), codes with # (C#1, B#1), codes without (W1, W4.1); walls have both
(W1 stored, W#1 as the canvas's fallback).

_Proposal (to align)._ P1: the canvas shows each element's own label or name, as its list row
does, doors and windows included; the web's shortening goes; when a label is empty, core's
snapshot gives the same fallback the list shows. P2: one style for codes: C1, B1 like W1 (the #
came from the canvas's codes, 2026-11-20, which P1 retires). P3: words stay for rooms, doors,
windows and objects, in the editor's language, numbered per floor (decided 2026-11-16). P4: what
shows at rest stays: room names only, the rest when selected (Show has no names switch).

_The user's answers (2026-12-11)._ P1 agreed, changed: the canvas shows short names in every
language for every element except floors and rooms, which show their full label (a room's with
shortening rules when the room is too small). Short names in P2's style (letters and a number),
with a couple of letters where one would clash. P3 and P4 agreed. Next: the short names element
by element, to align.

_Short names, decided (2026-12-11)._ Core computes them (one module) and the snapshot gives them
to every canvas (web, mobile, the front view); the web's `formatShortLabel` goes. English initials
in every language, the number from the automatic label ("Door 3" and "Porta 3" are D3): walls W1
and W4.1, doors D3, windows WN3 (two letters only where one would clash), columns C1, room and
wall beams B1. Floors and rooms show their full name (a room's cut with "…" when it doesn't fit at
0.7: changed with the hand test, it shrank down to 0.4 and was never cut). A label the person
typed shows as typed; an emptied one shows nothing. Bands keep their words in the selected wall's
list ("Ring beam 2.70"). Stored labels don't change, so lists, refusals and messages keep them
("Beam B#1", "C#1 belongs to Bedroom"). Asked (2026-12-11): since the canvas abbreviates anyway,
store words for walls, columns and beams too ("Wall 4.1", "Column 1", "Beam 1"), as for doors
and windows? The user: no, keep them as they are for now.

Done and hand-tested (2026-12-12): core `66f0633` (`short-labels.js`, `buildingPlanFittedLabel`),
web `2ad3587`. Core 1033 of 1033, web 641 of 649 (the known six, a worker flake that passes
alone, and a front view test that looked up C#1, changed with it), mobile 196 of 196, CLI 334 of
334, the CLI drawing check 8 of 8; harness `step6-3b/`. Mobile draws only room names, in full; it
doesn't cut them yet (step 5). The user, with the hand test: the text could shrink less before
it's cut (0.7 now; a later tweak).

_Found with the 3b hand test (2026-12-12)._

- **A click selects nothing in a wall's entry** (the door in W3): as decided on 2026-11-26 (a
  wall's entry is view only; hovering its row lights it up, a double-click opens it;
  `buildingPlanLockedSelection` turns click selection on).
- **An opening across a wall junction:** core doesn't check it. Decided (the user, 2026-12-12):
  refused, like an opening that doesn't fit its wall, counting a wall joining on either side and
  the corners at its ends. Then set aside the same day, before any code: a survey records an
  existing building, where a door or window may well run into a joining wall (a partition built
  later against a window, or a measuring mistake to sort out afterwards), and a refusal would
  push the person to record something else than what they see. Not refused, not checked for now.
  If the plan gets non-blocking warnings one day (none exist: plan issues always refuse), this is
  one to show. The proposal, if it comes back: a model check next to "does not fit on its host
  wall", in its own module; a joining wall's thickness blocks the host wall where it meets its
  axis (T, crossing, corners, a bend); a straight continuation (W3, W3.2) doesn't count; wall
  edits checked too; captures listed first.
- **Typing in a choice's Other box loses letters** (the room's name: "Living and dining room"
  typed at 60 ms a key kept "Lvn nddnngroom"; at 300 ms all of it; harness
  `step6-3b/typing-probe.mjs`). In a plan entry, text and number fields wait until the person
  leaves them (`completeRow` answers `draft`); an Other box is a choice change, so every key saves
  the whole plan (about 100 ms or more), and the entry then takes the plan's values back,
  overwriting the letters typed meanwhile. Affects the room's name, the object's category and an
  author's own choices with Other in plan entries, on web and mobile; text and number fields,
  and choices outside a plan, don't. Decided and done (2026-12-12, hand-tested on web): core
  treats typing in an Other box like a text field's (`row-typing.js`; a picked option still
  saves at once), and leaving the box saves, as for a text field, without the authors' `blur`
  event (choices send none, here as elsewhere). Change events are unchanged: every key fires
  them, as for a text field. Core `1189814`, web `484d146`, mobile `954d8a3` (the same hook; its
  hand test on a device with step 5); harness `step6-other-typing/`.
- **Authors' events in plan entries** (the user, 2026-12-12: they should work there as they do
  elsewhere): not checked. No test covers an author's own events (`ON('change', …)`,
  `SETVALUE`) inside a plan entry, and fields there carry a suffix on their data name
  (`room_name_3a3e1993`), so `ON('change', 'room_name', …)` may not reach them. Queued: what an
  author can write for plan fields today, compared with ordinary repeatable sections, before
  anything is decided. _Checked (2026-12-12, harness `step6-events/`):_ with the names in the
  author's schema (`room_note`, `room_name`, `building_plan_rooms`) no handler runs in a plan
  entry, and nothing says so; with the plan's internal names (`room_note_f32c1c5b`,
  `building_plan_rooms_689ded79`) `change` and `edit-repeatable` run, as in an ordinary row. Core
  maps the author's names to the internal ones in calculations and conditions of plan fields
  (`scopeBuildingPlanExpression`), not in the form's events code. A plan's own fields are unique
  only within a node (an ordinary form's data names are unique in the form), so `note` can be in
  rooms and in walls. Decided (the user, 2026-12-12): core maps the author's names in the events
  code to the internal ones, as for calculations (the field an `ON(…)` targets, `$field`
  references, field names given as plain text to `SETVALUE`-style builtins); a name an event uses
  must be unique across the plan, or the schema is refused with a message naming the elements; a
  name built while the event runs isn't mapped. An event naming a field the form doesn't have is
  reported, not silent. Repeatable events target plan elements by their `node_overrides` names
  (`rooms`, `walls`, `doors`…). To check with it: whether `new-repeatable` fires for an element
  drawn on the canvas. After unit 4.
  _Found while aligning (2026-12-12, harness `step6-events/`, `lifecycle.probe.jsx`):_ people
  open a room's wall rows (`walls`) and the door, window and beam rows listed in them
  (`face_doors`…), never the physical walls or their openings, which no entry opens. Lifecycle
  events: opening an entry runs `load-repeatable`, then `new-repeatable` (create) or
  `edit-repeatable`; Add in a list and the canvas's Add floor run `new-repeatable`; an element
  drawn on the canvas (a room, a column) opens no entry and runs nothing, and opening it later
  runs `edit-repeatable`. Submission runs `validate-repeatable` for every row, physical walls and
  sides included. The authoring check flagged `$room_name` and never checked the names ON, OFF and
  SETVALUE give. Decided with the plan (the user, 2026-12-12): element names mean the rows people
  open (`walls` a room's wall, `doors` the ones listed in it); both a warning when the form loads
  and the authoring check; `new-repeatable` stays as it is for drawn elements, documented;
  `event.fieldKey` stays the internal name, documented; `SETVALUE` on a field the plan writes
  (storage, geometry, derived, reference) is reported. A form with two plans: the names are checked
  across the form, so the system fields and element names, in each plan, can't be used in its
  events (the message names both plans); qualified names (`survey.rooms`) could come later.
  Done and hand-tested (2026-12-12): core `a571e6d` (the expander translates the events code;
  `event-code-names.js` reads its names and warns once at load; `building-plan-event-names.js`
  the plan's table and the refusal; `form-event-names.js` for the authoring check;
  `free-references.js`, the scope walker, shared with the expressions), web `26bf27e` (the test),
  docs repo `d638360` (`events-overview.mdx` "Events in a building plan" and `containers.mdx`,
  four languages). Core 1050 of 1050 (9 of the 12 new tests fail on HEAD; the other 3 guard
  what stays unchanged), web 646 of 652 (the known six; the 3 new ones fail on HEAD's core),
  mobile 196 of 196, CLI 334 of 334, the CLI drawing check 8 of 8, the IFC exporter 5 of 5. Test
  page: `?form=plan-events` (harness only). Not done: `getFormEventReferenceCatalog` (the CLI's
  event reference list) doesn't list plan fields.

_Unit 5 aligned (the user, 2026-12-12)._ Found: core's snapshot already holds every position in
floor metres; only `records.js` writes columns' and room beams' places as fractions of the room's
box (and reads them back); objects keep theirs in `objects_model`; a wall's axis is in
`wall_geometry`, in metres; the IFC exporter reads core's export. Decided: (1) only the saved
record changes; the canvases (web, CLI preview, mobile) keep talking to core in fractions
(`centerU`, `startU`), converted by core. (2) `column_center_x/_y`, `beam_start_x/_y`,
`beam_end_x/_y` replace the fractions and `object_x/_y` the object's position in its model, role
`geometry` (what core reads the position from); `wall_start_x/_y`, `wall_end_x/_y` on the wall row,
copies of `wall_geometry` never read back (role `reference`). (3) The docs repo: one update after
unit 6, for what a saved record holds for a plan; the full docs review comes at the end of the
geometry engine work (`building-plan-ui.md`, Status).

The form0 docs update (the user, 2026-12-12: units 4 to 6, and the stored key shape documented as
stable): docs repo `6d33d56`, "What a saved record holds" under BuildingPlanSection
(`containers.mdx`, four languages: the fields core writes, what it reads back and what is a copy,
`~bp_` + data name + a suffix that doesn't change between versions), areas in m² or ft², measures
among the fields the plan writes (events page), a link from the records page. Docs check passes.

Unit 7, versions when a record opens: done and hand-tested (2026-12-13), see its entry under
Units. With it every unit of this item is done, the set-aside openings across a wall junction
apart.

The event reference list (a follow-up of the authors' events, 2026-12-13, core `4a82b8c`):
`getFormEventReferenceCatalog`, which the CLI's AI assistant gets in its authoring context (no
other reader in our repos; not in the docs repo), walked the schema as written and listed none of a
plan's fields (the web template's survey: 28 references, while events can use 103 plan names).
Decided (the user): core lists them from the table events already use (`buildingPlanEventNames`),
by the names authors write, with the lists they sit in as `parentPath` (`['floors', 'rooms']`, a
room's wall rows `walls`, the author's own lists inside them) and `buildingPlan: {plan, element,
written}`, `written` for the fields the plan writes (SETVALUE refuses them); left out: the plan's
JSON (`*_model`, `room_vertices`, `wall_geometry`) and a name that belongs to more than one field.
An already expanded form gives the same list. The survey now has 120 references, 92 of the plan
(28 written). Core 1077 of 1077 (5 of the 6 new tests fail on HEAD; 1 guards what stays out), CLI
335 of 335. Harness `step6-followups/` (`show-event-references.mjs` prints a form's list).

The web template's survey (`form0-web-tmpl-react-vite`, `building-condition-survey`): done and
hand-tested (2026-12-14). Decided with the user (2026-12-13):

- **An example plan to start from**, only in the survey (the other starter forms stay empty: they
  fill quickly, and their empty start is what shows their required fields and checks). One floor,
  four rooms sharing walls, an entrance door, two inner doors, three or four windows, a boiler,
  answers that show the new fields; **Add a building layout** on Yes, the rest of the survey
  empty. No new control: the survey's registry entry names `start-record.json` (next to its
  schema), used by every way of opening it (both pages and both overlays); deleting the floor
  starts from scratch; a developer removes the line for an empty start. A script builds it with
  core's commands; the sync script copies it to mobile (wired with step 5) and checks core reads
  it. The template gives the plan's rows new ids each time it opens (the pg and sqlite connectors
  key child rows by them).
- **The extra fields**: the floor's typical wall material, passed to its walls (the wall's
  construction material becomes that choice); the wall's observed condition with a damage
  description and photos when it isn't good; the wall side's finish as a choice; the room's floor
  finish with the finish to order from its area; the room's condition and observations; the
  object's category as a choice with a service date for a boiler; an event asking for a photo when
  a wall is urgent.
- **Rooms surveyed** (the list outside the plan) shows only without a layout; with one, rooms are
  inspected in the plan (their own data names).

Built as decided. Commits (2026-12-14, nothing pushed): core `faf2a7a`, web `dcf6b8b`, web
template `6f37321`, CLI `54f4646`, mobile `50d1077`, mobile template `5d570ae`, docs repo
`9a150c0`. Found on the way and fixed, each with a test that failed first:

- Core: an outside copy's conditions read the outside side; a row's calculated fields and lists
  are skipped when its values are written (a wall with a calculated field was refused); an
  author's floor default (`inherit_to`) names no source on the floor, as core's own; a plan list's
  title field names the author's fields.
- Web and mobile: a plan row copied into its screen no longer sends the fields only the engine
  writes ("Invalid value update for finish_to_order_m2"); a room's own fields carry no "Room side"
  tag; a side's own answer reads "This side", not `wall_face`. The CLI preview's tags and sources
  read as web's.
- Web, worker mode: "Maximum update depth exceeded" (each reply's new value copies completed the
  row again); a root worker's replies for an entry's scope taken as its own state; a window
  double-clicked on a room's plan, which opens its wall too, failed ("walls requires a versioned
  model identity": an entry read as empty until its worker answered, older than this unit); fewer
  round trips (a room's Save 1.1 s to about 0.7 s; the main thread 0.47 s). The six worker tests
  known to fail were the published core loaded in worker threads: the harness config now loads
  local core there (web 667 of 667).
- Web, StrictMode (development): closing a level a canvas double-click opened landed on its
  parent's fields, not its list: a dialog's "open on its own fields" and its list's mark now run
  once.
- Docs: "Your fields on walls: room side, whole wall and defaults from above" (Containers, four
  languages).

From the hand test (2026-12-14):

- "This record has unsaved changes" with nothing changed: found and fixed (web `86f50ac`). An
  untouched floor counted its rooms' calculated "Finish to order" (not in the record it opened
  with) as an edit: what only the engine writes is no longer compared. And a click by a door's
  edge, with no drag, resized the door (the edge went to the pointer): an edge now changes only
  once dragged, by how far the pointer moved. Mobile compares an entry with a plain deep equal
  (no display-state or empty-value rules either): with step 5.
- Widening the Living room to 5.5 m on its **bottom** side gave W3.2 beside W3.1: the side's start
  (T3) is its right corner, so the room grows left, past the Bedroom; W3.2 has the outside beyond
  it (0.30 m) and W3.1 the Bedroom (0.12 m), so they stay two walls (`rejoinAutomaticPieces`:
  same rooms, width and answers). On the top side the room grows right: W3 and W7.1, apart
  because W7.1 keeps W7's side answers: Tiles on the Bathroom's side (W3's has none, which alone
  keeps them apart) and the Kitchen's Paint, now on the side facing the Living room.

  Decided (the user, 2026-12-14): a side's own answers (`wall_face`: the system plaster fields and
  the author's fields on a room side, their rows included) follow its room, not the piece.
  1. A side that goes from one room to another starts from its defaults.
  2. A side that goes from the outside to a room keeps its answers (already the rule, core test
     `building-plan-v2.test.js`, docs Containers).
  3. A side that goes from a room to the outside starts from its defaults.
  4. First, its own commit: a side kept on the wrong room.

  The whole-wall answers stay (the wall is the same). With the reset simulated (keys deleted),
  inside the Living room's entry, widening to 5.5 m and narrowing back joins W7.1 to W7 again:
  `mergeWallSides` doesn't take deleted keys as conflicting, and the wrongly worded question about
  W7.1 ("Bathroom: Wallpaper / Kitchen: Paint") doesn't come up. Outside an entry, narrowing back
  leaves the Kitchen 5.62 m and W2 0.62 m (the shared wall's `widen` policy, as decided). Harness
  `step6-side-answers/`.

  Point 4, done (hand-tested, committed, core `4c441ca`): removing a wall's reference room, or
  narrowing it off a piece, gave its side +1 to the new reference room, so the Bathroom's W7
  showed the Kitchen's Paint as its own room side. The wall's basis came from its reference row,
  which was gone. An anchor now keeps the side its row was on, and a wall with no reference row
  takes its direction from another room's row and side. Checks: core 1084 of 1084, the 800-floor
  corpus and item 3's 351 operations unchanged, the web, mobile, CLI, template and IFC suites.

  Points 1 and 3, done (hand-tested, committed, core `f5b98e3`, docs `16a7c05`): silently, as
  decided. Each side remembers the room it faced (`previousSideRooms`, read from the stored
  walls; a division copy asks its source); after the divisions and before the joins, a side
  whose room isn't one of its piece's rooms any more loses its overrides, values, rows,
  properties and records. A split's "Review wall changes" leaves out a side that every copy
  cleared. Checks: core 1087 of 1087, the corpus and item 3's operations unchanged, web 674,
  mobile 197, CLI 337, template 25, IFC 5. The user's retest: inside the Living room's entry,
  5.5 m then 5 m joins W7.1 to W7 again, the Bathroom's side keeps Tiles and the Kitchen's Paint.
  From the retest: narrowing outside the entry left W7.1 under W2's widened end, an "Exterior"
  side buried inside W2. A stretch wholly inside other walls is a cap (F4, C2) unless its answers
  differ from its neighbour's; the test read W7.1's Living side Wallpaper, which the reset clears
  a step later. Decided (the user, 2026-12-14): the cap test leaves out a side that left its
  room, and compares the stretch's side towards the room with the neighbour's side towards it
  (point 1: matched by answers alone, the Bathroom's Paint on W7.1 matched the Kitchen's Paint on
  W7 and was dropped). Then (point 2, option a): a stretch kept a wall only by its room's own
  answers asks, as a cut door does: keep the previous layout, or remove the answers.
  Point 1 and the fix, done (hand-tested, committed, core `df090bf`): checks core 1090 of 1090,
  the corpus and item 3's operations unchanged, web 674, mobile 197, CLI 337, template 25, IFC 5
  (harness `step6-buried-side/`).

  Why these came one at a time (2026-12-14): the swap, the Paint carried to a new room, the cap
  test reading answers the reset clears, and the cap test matching by value are one gap. Until
  `previousSideRooms`, derive kept no link from a side to the room it faced, so each step that
  moves answers told the sides apart its own way (sign, reference row, answers). Only the reset and
  the cap test use the link so far; joins, rejoins, division copies (by sign) and the corner block
  (`end-situations.js`, by answers) don't. The corpus and the replay compare wall structure, not
  side answers, and the corpus floors carry almost none: the hand test found each one.
  Point 2, done (hand-tested, committed, core `84ceab3`, docs `53cf3db`): only when the edit
  buries the stretch (a side faced
  another room before; one already outside stays a wall, C2), the stretch is a cap all the same
  and the session asks first ("W7.1 inside W2": "After this edit, W7.1 lies inside W2 and is no
  longer a wall of its own. Its own answers go with it: Surface finish on Bathroom's side:
  Wallpaper."; "W7.1 removed, with its Wallpaper" / "Keep the previous layout"). Core only
  (`derive/caps.js` `lostCapAnswers`, `write-back.js` `buried`, `buried-walls-question.js`,
  `session.js`); hosts show it through the shared question path. Docs: Containers. From the hand
  test (the user): the question names W7.1 and W2, but nothing on the canvas shows which walls
  they are; queued as G34 (switch triage): a question highlights the walls and elements it names.

  The 0.035 case (2026-12-14): without the Bedroom, widening the Living room grows its last edge
  over the strip, the strip's copy of W7 joins W3.1 on one piece and `mergeWallSides` gives W3.1's
  unanswered Bathroom side 0.035; with it, the edge gets a corner at 5.12 and the strip stays its
  own wall. Decided (the user): option b, in the sweep unit: a lengthened edge always gets a
  corner where another room's wall began, so the rejoin rule decides.

  Decided (the user): after point 2, an answer sweep, harness only. Every side of every corpus
  floor gets a unique answer naming its room; item 3's operations are replayed; after each, every
  answer must be on a side facing the room it names (or have faced the outside: rule 2), or have
  been removed by a rule (the reset) or a question. And an extent check: on a room line the edit
  didn't lengthen, an answer must not come to cover more of it (the 0.035 case). What it finds
  goes through one shared helper (the room a side faced and faces), not a fix per step.

  The sweep, built (2026-12-14, harness `answer-sweep/`): item 3's 351 distinct operations, both
  drag policies, one answered side per room (2106 runs) or every side (702), 23 s. Found:
  1. An answer spreads along a lengthened edge (35 operations, the 0.035 case): a row whose edge
     is lengthened follows its end over another room's existing wall, the two walls meet on one
     piece and the merge spreads the answer one of them has (op 21: W3.1's room 35 answer comes to
     cover W3's 2 m too). A station alone does not separate them (the write-back drops the vertex
     when the whole line faces one room).
  2. On plans at an angle, a new jog copying a wall got the room's answer on its outside side
     (14 operations).
  3. With every side answered, on sloped plans: a "choose one value" question about a wall the
     edit's final plan does not have, so answering it gives "stale proposal" (6 operations); 4
     drags refused only then (not looked at yet).

  Agreed behaviour, not gaps: rule 1 resets, answers dropped after a choose-one question, the
  point 2 questions, and the refusal when a room shrinks off a whole wall with its own answers.

  Decided (the user, 2026-12-14): finding 2 first, then finding 1 with option b extended (the
  lengthened row also stops following where the other room's wall began; stretches with
  different answers stay separate walls, unanswered ones join as today), each its own unit with
  the sweep rerun; then a wall a room shrinks off asks like a buried one instead of refusing
  ("W3 removed, with its Wallpaper" / "Keep the previous layout"), its own unit. Finding 3, its
  own unit, after finding 1.

  Finding 2, done (hand-tested, committed, core `4d9e0fe`): a division copy's direction is read
  from the rooms on its piece (its row of the room the source's side +1 faced), not inherited
  across the angle, where rounding decided the sides about half the time.

  Finding 1, done (2026-12-14, hand-tested, committed, core `90e7662`, docs `924b669`): a row
  whose edge an edit lengthens follows its end (the span remap marks the stretch it gained, and so
  does a corner drag), but where that stretch lies against another room's wall that was there before and the
  two walls don't answer alike (the rejoin rule's comparison, each side as it faces), that wall
  continues over it and the row stops there (`derive/lengthened-rows.js`). Decided (the user):
  only when the answers differ (b); walls that answer alike keep today's result. An entry return
  is left alone. In the example: Room 2's side of W5 answered Tiles, the Bedroom widened 1 m
  under Room 2: W3.1 stays without a finish (before, Tiles spread over all of it) and the metre
  between the rooms is W5.1, Tiles on Room 2's side. Accepted with (b): in the reconciliation test
  "south-junction contact protects physical inspection records", the shared wall's record no
  longer spreads; the stretch becomes W8.2, which turns interior and asks about its thickness
  (`ask`), and with records on both walls the split copies W8's to the piece instead of refusing.
  Also fixed (found by the sweep, op 476): a buried wall that no single wall's material covers (a
  corner) was said to lie "inside W1", a far wall; now "inside other walls" (core `fdc0db5`). Sweep:
  answers spread 108 → 0 (one side per room) and 70 → 2 (every side; both a jog's copy, agreed);
  choose-one questions 98 → 16. Item 3's replay: 4 operations differ, each where the wall there
  has an explicit thickness the lengthened one doesn't.

  Finding 3, done (2026-12-15, committed, core `2793075`): straightening a sloped shared
  wall left a sliver of wall (the wall's width times the angle: 8 mm in the sweep, about 8 cm for
  a steep slope) that both walls claimed, so the edit asked which answer applied to it, or named
  a wall the plan no longer had and answering failed as stale. The slope bends the line across
  (Room 1's under a dragged Room 2) where its turned line crosses the old one; straightening
  carried that bend round Room 2's fixed corner, a mitre's length past where it began. Now the
  bend's end goes back across from the turn's pivot (`derive/turn-ends.js`): the walls come back
  as before the slope with every answer in place, and nothing is asked. Sweep (every side):
  stale 12 → 0, choose-one questions 16 → 0; item 3's replay unchanged. Decided (the user): the
  sliver fix only; the write-back guard first tried (drop a join choice whose wall the rejoin
  folds away) is dropped, as nothing reaches it once the sliver no longer forms. The 4 clearance refusals are a room shrinking off a wall
  with its own answer: queue item 3.

  Next, in order (2026-12-14 evening): the required asterisk in red, done (web `409849b`, mobile
  `22acce0`, CLI `d4caff5`, docs `4237616`); the pills (G35, below), done; finding 3,
  fixed (above); a wall a
  room shrinks off asks like a buried one, done (below); then G34 with G33.

  A wall a room shrinks off asks (queue item 1), aligned 2026-12-15 (harness `shrunk-off/`). Today
  `retireSubjects` refuses a wall left with no piece when it has answers or records of its own
  and no same-answer survivor (`wall_retirement_conflict`: "Reset or remove them in its entry
  first"); its only site. Decided (the user, 2026-12-15, "ok for all as you recommend"):
  1. Every such refusal asks instead, not only a room shrinking off: also a closing jog's return
     with its own height or note and a step's changed finish (reverses G7's "keeps what is its own
     by refusing", I3 b). Nothing that applied silently before starts asking; what it holds is
     listed, an automatic piece's stored thickness included. Openings keep their own removal
     review; `remove_room` never gets there.
  2. Wording (English until G33): one wall, title "W3 no longer in the plan", message "After this
     edit, W3 is no longer part of the plan. Its own answers go with it: Surface finish on Living
     room's side: Wallpaper.", buttons "W3 removed, with its Wallpaper" / "Keep the previous
     layout". Listed: the whole wall's answers, each side's worded by the room it faced (or "on
     the outside"), records. Several: "Walls no longer in the plan", "W3 and W3.1 removed, with
     their answers". With a buried wall: one question, "Walls removed by this edit", a clause per
     wall. G34 will need the removed wall drawn (the candidate has none).
  3. Core rename: the write-back's `buried` becomes `removedWalls` (`reason: 'inside' | 'gone'`),
     `buried-walls-question.js` becomes `removed-walls-question.js`, the decision `remove-walls`.
  4. The re-derive after a "choose one value" answer (`reconcilePrepared`) still refuses when it
     would newly remove a wall with answers (a guard; not seen reached).
  The 4 clearance refusals (ops 295, 325, 355, 385) are not this: with W3.2's and W8.2's room-2
  sides answered, W3.2's answer keeps its stretch a wall, room 2 keeps a 0.2 m notch its jog's
  wall fills, and W8.2, outside before (C2), stays a wall by its answer: two of room 2's walls on
  the same material, rightly refused as a slit. Only W8.2 answered is this unit's case. Left as
  they are (the user).

  Done 2026-12-15, after the user's hand test on web, mobile and the CLI preview (core
  `39dbd0c`, docs `2043eaf`): `retireSubjects` lists the
  wall with all it holds (`caps.js` `heldWallAnswers`) and retires it; the write-back returns
  `removedWalls` (buried, then gone); `removed-walls-question.js` words one, several or mixed;
  the session asks first, as for a buried wall. Tests: `building-plan-removed-walls.test.js` (4),
  the mixed case in `building-plan-cap-answers.test.js`, and the tests that expected the
  refusal, in six files (G7's returns, a step's finish, a contracting piece's material or
  records, the write-back alone, an older jog test and a reconciliation test) now expect the
  question. Checks: core
  1117 of 1117; sweeps: the refusals 83 and 147 all ask and apply, nothing else changed, except
  one run (op 512, every side) now refused as a slit, which it already is on HEAD with fewer
  sides answered (the retirement refusal came first); item 3's replay unchanged; web 674, mobile
  197, fixtures 75 of 76, CLI 344, template 25, IFC 5. On a test page: the question, Keep and
  Remove (harness `shrunk-off/`).

  G34 with G33 (queue item 2), aligned 2026-12-15 (the user: "yes I agree"). Found: core builds
  five plan questions (walls removed, choose one value, Review wall changes, Openings in the way,
  Bands with values of their own); each reaches the hosts as a plain MESSAGEBOX (title, message,
  buttons), with nothing naming its walls. The canvas shows the proposal behind it, so a removed
  wall isn't drawn at all, and the centred dialog dims the page and covers the canvas's middle.
  The door cut (`confirmOpeningRemoval`) is the host's: the browser's `confirm` on web and the
  CLI (English, blocks the page), an Alert with its own words on mobile. The session gets the
  plan's locale, not the form's `measurement_system`. Refusals are English too (174 sites, 44
  files). Decided:
  1. Two units, G34 first, then G33 (it translates every question text, G34's included).
  2. Core names what a question is about: each plan question carries the walls, openings and
     bands it names (ids), and a removed wall's outline from the plan before the edit; built
     where the text names them. Authored MESSAGEBOX unchanged.
  3. The canvas draws them alike on web, mobile and the CLI preview: a wall kept in the
     selection colour with its label as the question writes it; a removed wall dashed where it
     was, with its label; an opening's outline highlighted; the rest as it is.
  4. The dialog: plan questions docked at the bottom of the canvas (a bottom sheet on mobile),
     the canvas undimmed and panned so the named walls sit above it; authored MESSAGEBOX stays
     centred. A mockup first (the user: "let's create a mockup before proceeding"): private
     Design canvas, https://claude.ai/artifact/KJMFZ3fLc97ghdBXFMtjyM, generated by
     `g34-focus/mockup-gen.mjs` (today, docked, centred, a kept wall named, the door cut, mobile).
     Decided after it (the user, 2026-12-15): docked at the bottom; and (1) blue, a light fill with
     a blue outline, for what the question names and the edit keeps, dashed red for what goes, on
     every question; (2) the selection set aside while a question is open; (3) pan and zoom keep
     working, the rest of the editor faded and waiting; (4) a label as the question writes it
     ("Door 1", not the canvas's D1); (5) the door cut: "Door 1 no longer in the plan" / "After
     this edit, W7 ends before Door 1, so Door 1 is no longer part of the plan." / "Door 1
     removed" / "Keep the previous layout".
  Decided after core (the user, 2026-12-16): the door cut's other wordings as proposed (across a
  new end or cut "After this edit, Shared door no longer fits on W3.1, so Shared door is no longer
  part of the plan."; its wall gone "After this edit, W5 is no longer part of the plan, and Door 1
  with it."; several "Openings no longer in the plan", a clause per wall, "Door 1 and Door 2
  removed"); and on the three surfaces: (1) a light veil over all but the canvas's drawing area,
  pan by drag and zoom by wheel or pinch working, the canvas's own buttons (undo, Plan/Front, the
  zoom pill) waiting; (2) after the answer the canvas goes back to where it was before the
  question panned it; (3) every plan question docks on the canvas showing its floor, one naming
  nothing too; with no canvas on screen, the centred dialog.
  Implemented 2026-12-16 on core, web, mobile and the CLI preview, not committed, for the hand
  test. Choices made in the code, to confirm there: a question's focus carries `floorId` (its
  marks' floor, else the edit's), which picks the canvas; the last canvas mounted that shows that
  floor and is on screen takes it, the one that asked first (the door cut); a canvas showing Front
  is not one (centred dialog); framing moves the least it can and zooms out only when what the
  question names doesn't fit above the card; the view and the selection come back 220 ms after the
  answer, so a question that follows at once keeps them; plan shortcuts wait while one is open. On
  mobile the sheet sits over the bottom of the entry's screen (not a Modal, so the canvas pans and
  pinches; Android's back keeps the previous layout), the header and the fields fade and wait,
  the screen scrolls to the drawing area and stops scrolling, and the selection isn't drawn but its
  rows stay, waiting, so nothing below moves; the plan page's canvas (no entry) keeps the centred
  dialog. An authored MESSAGEBOX can't dock: its options are normalized before they reach the
  registry.
  Hand test 2026-12-16: all four cases work. Since: the answers' text centred; the move to what a
  question names, and back, eases over 300 ms instead of jumping (none when the system asks for
  less motion; a press or a touch stops it). A door a room's wall is dragged past stays, on the
  stretch that is now the other room's alone and faces outside, without a question, as walls a
  room leaves do; the user went ahead with that (asking then stays an option, not queued).
  **Done 2026-12-16**: core `7de1c3d`, web `3cb3546`, mobile `043d701`, CLI `4b0c486`, docs
  (Containers, four languages) `60fdf0e`. Found at its hand test: G36, a band over a whole wall
  refuses an edit that shortens the wall by more than half ("Lintel band would be too short.",
  `building-plan-switch-triage.md`); fixed 2026-12-16 (core `cd659ff`), G33 next.
  5. The door cut becomes a core question like the others (core words, the openings
     highlighted, the same dialog), in G34.
  6. G33: question texts only (titles, messages, buttons) in fr/it/es through the plan's
     translations, values in the form's measurement system as the fields show them (the session
     gets `measurementSystem` beside `locale`). The refusals are their own unit right after.
     Aligned 2026-12-16 (the user): whole-sentence templates in a core `question-texts.js`
     (fr/it/es keyed by the English, as the tag texts); `measurementSystem` beside `locale` on
     the editor and session, a locale on the canvas controller (the door question), the CLI
     preview sending the page's locale and units to its server-side editor; values as the fields
     show them with the locale's decimal sign (2,6 m); names localized in questions ("Poutre
     B#1"), refusals still English; every translation in one table for review before the hand
     test.
     **Done 2026-12-16** (hand-tested in another language and in imperial on web, mobile and the
     CLI; the translation table reviewed): core `7d08cf4`, web `2bdb372`, mobile `aa7ce74`, CLI
     `2927465`, docs (Containers, four languages) `761e8e9`. Each question picks a whole sentence
     from `question-texts-{fr,it,es}.js` (101 sentences; a test checks every one has all three
     languages with the same placeholders, and that every sentence a builder says is in the
     table). Kept as made in the code: names that are answers stay in the language that made them
     ("Room 1" in an English plan asked in French), fallback names are localized ("Pièce 1"); a
     band row's own values read to the millimetre, as its fields; the session refuses a
     measurement system other than si or imperial; the canvas's own session takes the locale and
     units it has at its start; lists put "; " between parts (" ; " in French). Mobile now gives
     its canvas the form's units, so drags on an imperial form land on the inch, as on web. Found,
     not changed: the Shared wall note ("Shared with {rooms}", G35) names rooms in English
     ("Room 2", "(room 2)"), to word with the refusals. Next: the refusals.
  7. The refusals (with the plan's problems and the Shared wall note), surveyed 2026-12-16
     (harness `refusals/README.md`): 199 sites in 50 core files, about 112 distinct sentences a
     person can meet (about 145 once composed ones are whole), 38 integrator errors; three carry
     values (thicknesses, the facing walls' overlap); rooms named by position ("Room 2") even
     when named; the hosts show core's `message` and already give core locale and units, except
     web's `getBuildingPlanProblems` call; the note also leaves a choice room name untranslated.
     Ten points to align, proposals there. Found: mobile and the CLI preview don't show the
     plan's problems.
     Aligned 2026-12-16 (the user): all ten as proposed. Refusals keep their English `message`
     and carry their sentence and raw parts (`text`, `params`); core words them in the plan's
     language and units where issues leave it (session, editor, canvas controller, problems);
     integrator errors stay English; names as questions give them (rooms by their name, in
     English too); thicknesses as their field, the overlap's distance as the canvas writes
     lengths; rewordings proposed in the review table before translating; the plan's problems
     gain their lengths (4a's agreement); the Shared wall note worded by the presentation. The
     plan's problems: on mobile at step 5; the CLI preview leaves them out on purpose (same core
     behaviour, not every feature), said in form0-docs-zudoku.
     English pass accepted 2026-12-16 (the user, harness `refusals/english-pass.md`): rooms by
     name, "0.10 m", problems with their heights, a made-up name in lower case mid-sentence, 37
     rewordings (no "partition", "row", "face", "editor", "physical", "Move rejected"), 71
     English-only sentences. Core done, not committed: 136 sentences and 3 part words in fr/it/es
     (`refusal-texts-{fr,it,es}.js`), French "de"/"que" elided before a vowel in refusals and
     questions alike (`sentence-fill.js`); a band or room keeps the name it was given (an
     answer). Review table: artifact "Plan refusal translations"
     (https://claude.ai/artifact/F6iqi2QiLxHJ4xkYEokAMn). Hosts, not committed: web gives the
     floor entry's problems the plan's locale and units (`floorPlanProblems(context, speech)`, the
     Validation panel was English); mobile and the CLI need no code since G33 (a test each).
     Hand-tested 2026-12-17 (the user: "Everything works") and committed: core `b7d1c0f`, web
     `0d2ce31`, mobile `7fd7155`, CLI `80339fb`, docs repo `31e501d` (the CLI preview leaves the
     plan's problems out, so its Save row accepts such a floor; web keeps the entry open).
     Found at the hand test: a refused value shows the same sentence once per wall under its
     field (floor clear height 0: nine times, plus one for an opening); the user: "it should be
     summarized". Every host joins all of a refusal's messages (web `form-renderer.jsx`, mobile
     `form-renderer.jsx`, CLI `static/form-preview.js`). Queued, to align: each sentence once,
     where, and whether a count shows. English until localization: `localization.md`.
  8. One sentence once (found at 7's hand test), surveyed and aligned 2026-12-17 (harness
     `one-sentence/README.md`): each distinct sentence once, in order, no count; one core helper
     (`buildingPlanIssueMessages`, with `groupBuildingPlanIssues`, web's canvas grouping moved
     to core) on every join: web's field error, Validation, status line and record issues;
     mobile's alert line, removal warning and record review; the CLI's banner, Save refusal and
     plan panel line (which showed the first sentence only). Mobile's canvas, first message
     only, waits for step 5. Hand-tested 2026-12-17 (the user: "It works") and committed: core
     `9cc32d2`, web `7198abb`, mobile `ee57b43`, CLI `20b83c2`; no docs change. The big chunks
     left are one list from now on: `building-plan-roadmap.md`.

- The tags and pills of a plan field (G35), asked at the hand test: what "Room side", "Whole
  wall" and "Exterior" mean against what shows inside a field ("This side", Reset, "Floor/Room
  default"), and whether it is consistent. Two layers today. The tag after the label says where
  the field sits: Room side; Exterior; Opposite face; Whole wall, or Shared wall with a note
  naming the other rooms; This side / Other side on a free wall. Inside the field, where the
  value comes from: inherited (dashed, a link icon: Floor, Room or Form default); Reset (set
  here, a default behind it); or a chip naming where it is set ("This side", "This wall") when
  nothing is behind it. Not consistent: "This side" means two things (a free wall's side, and
  "set on this side", which under "Exterior" reads like the room's side); the own-answer chip
  repeats the tag; "Exterior" and "Opposite face" are English only (the others go through
  `plan-text.js`).

  Decided (the user, 2026-12-14): inside a field, only what isn't obvious, the inherited source
  or Reset; an own answer with no default behind it gets no chip, as an ordinary field, so "This
  side" only names a free wall's side. And consistent wording: the tags parallel (the user's
  example: "Room side" / "Exterior side"). Web, mobile and the CLI preview. Agreed order: the
  modal fix, the side answers' reset, then this unit ("the pills"). It wasn't written here and
  fell off the queue during the follow-ups; restored 2026-12-14 evening, when the user asked
  again.

  Seen since (W3.1's entry, 2026-12-14), to settle at its alignment: the tags are small grey
  capitals but "Shared wall" is blue with an icon (a button for its note); the source tags are
  sentence case with a link icon; "Calculated" is plain capitals with no tag; the source labels
  ("Floor default", "This wall", …) are English only on all three platforms, as "Exterior".

  Alignment, 2026-12-15. Found on the test page (W3.1 and the
  Bedroom's exterior W1; harness `g35-pills/look.mjs`) and in the three renderers:
  - The tag logic is copied on web, mobile and the CLI and has drifted: core sets `opposite`
    only when a wall's far side faces the same room (a free wall), so "Opposite face" is mobile's
    and the CLI's word for the web's "Other side"; there a free wall's own side reads "Room side"
    (web "This side") and its thickness "Whole wall" (web: no tag). Reset reads "Reset" on web,
    "Reset to inheritance" on mobile and the CLI.
  - "This wall" / "This side" also name an inherited source: a door's field following its wall's
    default (core's inherit scope `physical_wall` or `wall_face`). With those chips gone, that
    case needs a word ("Wall default" proposed).
  - Most source chips are an empty Form default: 6 of 9 on W3.1, 9 of 12 on W1 (only
    Construction material, "Masonry", has one).
  - The grey tags and chips (muted on the press fill) are about 3.9:1, under 4.5:1 for small text;
    the muted text on white is about 5.1:1.
  - Nothing in the family is translated: `plan-text.js` is English only; core's presentation
    table (`presentation.t`) translates the field labels beside them in fr, it and es.

  Proposed (to align): words Room side / Exterior side, This side / Other side (free wall, all
  three), Whole wall / Shared wall, sources Floor / Room / Wall / Form default, Reset; style A
  (capitals, Shared wall grey), B (one sentence-case pill) or C (tags as plain muted text, pills
  only inside the field), C recommended; translations through core, with the tag choice moved
  into core (`presentation.fieldTag`, a `freeWall` flag on the field state), a refactor to
  confirm; point 5, "Form default" only where the form gives a value (b) or everywhere (a).
  Mockup (private Design canvas, 2026-12-15): today, A, B, C, C with 5 (b), and C and A in
  Spanish; https://claude.ai/artifact/V8BWyyK8LDJuaL3ecNoLKZ, generated by
  `g35-pills/mockup-gen.mjs`.

  Decided (the user, 2026-12-15, after the mockup):
  - Style C: the tag after the label is plain muted text, sentence case, no fill; Shared wall the
    same text with its icon and a dotted underline (the button for its note). Pills only inside
    the field: an inherited source (link icon, dashed field) or Reset. The blue Shared wall and
    the capitals go. "Calculated" is left as it is (a mark on every form's calculated fields).
  - Point 5 (a): "Form default" shows on an empty field too: it tells the value is inherited,
    even empty.
  - The words, and shorter translations where the literal ones run long ("anything else related
    to wording and shorter translations is ok"):

    | English | fr | it | es |
    |---|---|---|---|
    | Room side | Côté pièce | Lato locale | Lado de la habitación |
    | Exterior side | Côté extérieur | Lato esterno | Lado exterior |
    | This side / Other side (a free wall, all three platforms) | Ce côté / Autre côté | Questo lato / Altro lato | Este lado / Otro lado |
    | Whole wall / Shared wall | Mur entier / Mur partagé | Parete intera / Parete condivisa | Muro entero / Muro compartido |
    | Floor default | Valeur du niveau | Valore del piano | Valor de la planta |
    | Room default | Valeur de la pièce | Valore del locale | Valor de la habitación |
    | Wall default (new: a value following its wall's default) | Valeur du mur | Valore della parete | Valor del muro |
    | Form default | Valeur du formulaire | Valore del modulo | Valor del formulario |
    | Reset (all three; accessible name "Reset to inheritance") | Réinitialiser | Ripristina | Restablecer |

    The sources take the "X's value" form in fr, it and es (the link icon says it is inherited):
    "Predeterminado de la habitación" was 31 characters. "Opposite face" goes (mobile and the
    CLI take the web's free-wall words); a free wall's own fields carry no tag on all three. The
    Shared wall note ("Shared with {rooms}", its two sentences) is translated the same way.
  - Where they live (the user, 2026-12-15, the refactor confirmed): in core. A `field-tag.js`
    chooses the tag, the source label or Reset, and the Shared wall note from the field state; a
    `presentation-tag-texts.js` holds their fr, it and es words, merged into `presentation.t`;
    the presentation gives `fieldTag`, `fieldSource` and `fieldNote`; the field state gains
    `freeWall`. The web's `field-tag.js` and `isFreeWallRow`, mobile's `PLAN_SOURCE_LABELS` and
    tag code, and the CLI's `building-plan-field-tag.js` go. Mobile shows Shared wall as plain
    text until its note comes with step 5; the CLI preview keeps its line above the field.

  Implemented 2026-12-15, hand-tested, committed (below). Core: `field-tag.js`,
  `presentation-tag-texts.js`, `freeWall` on the field state (and on band rows' states), test
  `building-plan-field-tags.test.js`. Web: `field-tag.js` and `isFreeWallRow` gone, the entry form
  and the validation lists ask the presentation, `sourceMode` is `inherit` or `reset` (the
  field's `data-source` too), the input keeps room for the chip by its label's length
  (`--source-chars`), the tag plain text and Shared wall without its tint; test
  `building-plan-field-pills.test.jsx`. Mobile: the same, its padding by the label's length.
  CLI: `building-plan-field-tag.js` gone, Reset worded by core. Checks: core 1110 of 1110 (`npm
  run check`), web 674, mobile 197 and its renderer fixtures 74 of 75 (the known "Rooms 2"), CLI
  339, template 25, IFC 5. On the test page (harness `g35-pills/after.mjs`): W3.1 and W1 in
  English, French and Spanish, every chip with room, no page errors. Not seen on a page: a free
  wall's This side / Other side (core's and the CLI's tests cover it). The CLI preview words them
  in the CLI's language (`/api/locale`, `this.locale`).

  Hand test (the user, 2026-12-15): web and mobile work. The CLI preview's WebSocket error came
  from the harness script (no WebSocket server; fixed). The user also saw "Whole wall" on mobile
  against "Shared wall" on web, and asked that web, mobile and the CLI be aligned. Core decides
  the tag the same way for all three; a mobile test on a shared wall now checks it. Still
  different by plan: the Shared wall note (web only), and the CLI's tag and source line above
  the field.

  Decided (the user, 2026-12-15): align both in G35, then commit. Mobile: Shared wall with its
  icon and a dotted underline opens its note in the sheet field help uses (a phone's popover);
  the inherited chip and Reset have their icons, as on web. CLI preview
  (`building-plan-field-marks.js`): the tag after the label, Shared wall a button with its note
  (a click elsewhere or Esc closes it), the source or Reset inside a text or number field, in a
  dropdown's frame or on a row below other controls, the inherited field dashed, no Reset on a
  read-only field; marked once the field's label row and control exist. Checked: mobile 197 and
  fixtures 75 of 76 ("Rooms 2"), CLI 344, and the CLI's own pointer harness on its shared-wall
  seed (harness `g35-pills/cli-marks.mjs`): every wall's tags and chips, the note opening and
  Esc closing it. Committed: core `768958f`, web `d832ee1`, mobile `172f974`, CLI `960fac6`,
  docs `27f9908` (Containers, four languages, with each language's words).

  Found at the same hand test: adding a room on the CLI preview failed ("the target must be an
  input field", HTTP 400) on the survey, whose rooms have a field calculated from their area.
  The preview's floor stager took the calculated value the canvas sent back for an answer; it
  skipped calculated fields only while empty. Fixed, CLI `cd85974`: it leaves calculated, label
  and title fields to the engine, as core's row updates do.

- The path collapses by width, the same for every list (an observation's: "Floors › … ›
  Observations › this entry" at 1400 px); the user's retest was fine. At 700 px it keeps the
  first part, cut, against Cancel, instead of dropping to the last two.
- The mobile template has the survey's example record, unwired (step 5); its review doc,
  synced word for word, already describes the example start.

Then: door swing, column placement, diagonals, sill bands clear of openings.
