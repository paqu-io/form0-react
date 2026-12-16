# The switch, S1: triage of the old engine's tests

Status: **2026-12-01, approved:** groups R1 and W1 to W8 as proposed; G5 and G14 accepted as
rewrites (the derived behaviour stands); sibling suites triaged in S4. The rule for what follows:
the derived engine's manually tested behaviour does not change; a change comes only where a test
found something the manual rounds missed (a gap), each discussed first. Part of "The switch: SW1
to SW6" in `building-plan-ui.md`. Measured in a throwaway worktree of form0-core at `e3d0e09`.

**2026-12-02: S1 committed** (core `91084e8`, hand-tested). What changed against this triage
while building it: "S1 as built", below.

**2026-12-07: S2 committed** (core `7b21cea`, `d7c8d0e`). Of the tests that imported the old
engine's modules directly, only three were left: `boundaries` "an unrelated floor edit cannot
offer removal for a pre-existing partial opening elsewhere" and `reconciliation` "contact isolation
retains the reference owner after an uncovered leading extension" removed; `v2` "automatic
retirement preserves independent physical and surface provider intent" rewritten on the derived
engine (`building-plan-derived-return-answers`). No record was published with the building plan,
so SW5's old-record checks dropped. Details in `building-plan-ui.md`, "S2".

**2026-12-07: S3 decided, no core change.** A3 grid rounding taken out of the switch (SW4
revised): a prototype rounding every point an edit moves failed 104 of 994 tests on slanted plans
(the 1 µm checks, the wall clearance first, refuse rooms rounded up to 0.14 mm off a shared wall's
thickness). A3 is held in the queue until something needs coordinates on a common grid. G17 and
G19 were not floating-point ties. Details in `building-plan-ui.md`, "S3".

## How it was measured

S1 was simulated in the worktree, then the core suite was run (928 tests):

1. `derivedCommands` ignored: every session and canvas controller runs the derived engine, whatever
   a caller passes (`session.js`, `canvas-controller.js`, `transactions.js`).
2. The four I2 operations refuse (`split_wall`, `separate_wall`, `join_walls`, `bind_faces`).
3. The example (`examples/building-plan/create-example.js`) and the core fixtures that used
   `bind_faces` (reconciliation, model, records) rebuilt on derived commands, as decided
   2026-12-01 (a). Rooms 0.2 m apart join on `create_room` (D2); the door goes on the shared wall,
   at the same place (4.5 → 3.6 on y 3.1).

| Run | Core failures |
| --- | --- |
| Default flipped (as measured 2026-12-01) | 303 |
| Option ignored | 310 (7 tests build the old engine on purpose) |
| Option ignored, example rebuilt on derived commands | 264 |
| **S1 simulated (all of the above, I2 refused, fixtures rebuilt)** | **272: the population classified below** |

The 303 included noise: with only the default flipped, `create_room` ran derived and `bind_faces`
still ran old, a mixed state no host will have.

The derived example's names (W7: "the shared stretch is new"):

| | Shared wall (Shared door) | Bedroom's remainder | Room 2's remainder |
| --- | --- | --- | --- |
| Today | W3 | W3.2 | W3.1 |
| Derived | W3.1 | W3 | W5 |

The Bedroom's faces also come in another order (remainder at index 2, shared wall at 3), and every
face id of the example changes. To separate names from behaviour, the worktree mapped the old
names, ids and face indexes in the failing tests, made the test helper `originalFaces` take faces in
outline order (it deduplicated by the old engine's lineage, which derived faces don't carry), and
ran the suite again with `sharedWallDrag: 'move_wall'` for F5. What passed after each step is
classified by that step; what still failed was read test by test, with probes of the derived result
against today's engine. The probe edits are a draft for S1's rewrites (43 files, kept as a patch
outside the repositories).

## Summary by group

| Group | Class | Tests (sites) | What the rewrite or removal does |
| --- | --- | --- | --- |
| R1 Old engine only | remove | 7 (4) | `normalizePhysicalPieces` after `bind_faces` (v2-pieces 2); the old engine's version of the four R1 scenarios (reconciliation 4, asserted on the derived core by derived-face-contacts); "no bend corners on today's engine" |
| W1 F5 | rewrite | 21 (9) | Legacy drag tests pass `sharedWallDrag: 'move_wall'` (F5: "legacy tests that encode today's behaviour pass `move_wall` at the switch"). All 21 pass so |
| W2 I2 | rewrite | 9 (9) | `split_wall` becomes `split_face`; contacts made by `create_room` (D2) instead of `bind_faces`; the door-cut confirmation asked by the room's `create_room` |
| W3 Comparisons and the option | rewrite | 6 (6) | Drop the "today's engine" half of six tests; `derived-hosts` asserts the derived core without the option (SW2) |
| W4 F4 | rewrite | 12 (6) | A notch or setback step is a wall (one more wall while notched); the old "profile, not a wall" assertions go; the normalization of an old captured state gives 21 walls, not 15 (to check against F4 when rewriting) |
| W5 D2 | rewrite | 5 (5) | Floors with rooms one wall apart but unbound can't be made by commands any more (`create_room` joins them); build them as data. These test the derived write-back itself |
| W6 Identity and answers | rewrite | 12 (11) | W5/W7 identity (a moved-away room's shared stretch goes back to the stationary room's wall, the door keeping its place; a shared stretch is a new wall; the retained Split piece keeps the id); joins and Rejoin ask which values to keep (2026-11-16) instead of refusing; one refusal changes code (`cut_not_aligned`) |
| W7 Other agreed rules | rewrite | 9 (5) | J5 (a partition portion and its return stay joined); a tail past Room 2 is an exterior wall at the exterior width; W3 orientation (no unshared side runs against its wall) |
| W8 Names | rewrite | 108 (86) | The example's new names, ids and face order; helpers and fixtures that read the old engine's lineage, station markers or row indexes. All 108 pass once mapped |
| G Gaps | gap | 83 (32) | 19 gaps, below |

Total: 272 (7 remove, 182 rewrite, 83 gap).

Also in S1's scope, not failing: 11 engine comparisons that pass once both halves run derived
(`derived-split-points` 2, `derived-corner-commands` 2, `derived-thickness`, `derived-openings`,
`derived-partitions`, `derived-data`, `derived-cut-commands`, `derived-corner-junctions`,
`free-wall-lines`): drop their old half (rewrite, with W3). Tests that import the old engine's
modules directly (repair passes, reconcile and rebind, today's geometry) pass in S1 and go with S2
(three were left at S2: see the status above).

## Gaps

Fixed: G7 (2026-12-02, core `47cce3c`), G13 (2026-12-02, core `34f431e`), G16 (2026-12-02, core `dcd6577`), G4a (2026-12-02, core `079cc2d`), G4b (2026-12-02, core `d89f946`), G2 (2026-12-02, core `f285f99`), G1 (2026-12-02, core `bade8c6`), G10 (2026-12-02, core `046a0f1`), G21 (2026-12-02, core `beb13f4`), G9 (2026-12-03, core `76bab72`), G12 (2026-12-03, core `eadacb7`), G6 (2026-12-03, core `fae1906`), G23 (2026-12-03, core `bba62ac`), G22 (2026-12-03, core `1ccee30`), G20 (2026-12-07, core `1356f84`), G24 (2026-12-07, core `aa3b7e3`), G26 (2026-12-08, core `3336927`), G25 (2026-12-09, core `2a654de`), G29 (2026-12-09, CLI `d29a1a5`), G30 (2026-12-09, core `6cabaeb`), G27 (2026-12-10, core `cd17c06`, after the move `13b9b39`), G31 (2026-12-10, core `58ef612`), G32 (2026-12-10, core `c0984f8`). Not a gap: G8 (R1, rewritten 2026-12-02, core `fee66d0`), G28 (N3, pinned 2026-12-08, core `7195e4d`). Done: G34 (2026-12-16, core `7de1c3d`). Fixed: G36 (2026-12-16, core `cd659ff`). Queued: G33 (2026-12-10: plan questions in the plan's language and units, before the release). Rewrites: G17 and G19 (2026-12-02, core `6599049`), G3 (2026-12-02, core `fa4b5a3`), G11 (2026-12-03, core `194b6b5`). Not a gap, rewritten: G18 (2026-12-03, core `e629ac3`), G15 (2026-12-03, core `f496534`). "To diagnose" means the symptom is measured but the cause is not traced.

| Gap | Tests | What the derived engine does | Today / the rule |
| --- | --- | --- | --- |
| G1 | 2 | A Split portion that collapses onto a corner leaves its cut on that corner ((9, 6.2) keeps `editingCutId`). **Diagnosed 2026-12-02** ("G1 and G10, diagnosed" in `building-plan-ui.md`): a jog's step joining the line beyond it dropped the cut's vertex without its cut; and the old corner left in line was no boundary. **Fixed** (`bade8c6`): the cut retires unless the jog between the portions closed (A1); a corner left in line is a boundary (B2) | Today retires the cut (`56cd5e5`); I3 (b) |
| G2 | 15 | Walls created by some derived edits (corner moves, Rejoin, split jogs) lacked the empty `providerOverrides` and `repeatable` the record reader adds: the plan read back from its record was not exactly the plan as edited (the record itself was the same). **Fixed 2026-12-02** (`f285f99`): the write-back writes every wall in the reader's shape (`stored-walls.js`). 12 of the 15 already passed after G4a (the walls they created were stubs that became caps). Rooms a command creates still lack the reader's empty fields and `null` answers (the session has no form metadata); no effect on records, recorded | SW5: records round-trip |
| G3 | 4 | With `move_wall`, dragging the Bedroom's remaining piece into line with the moved shared portion returns "applied" with nothing changed (revision unchanged). **Rewrite (2026-12-02, `fa4b5a3`)**: a test artefact; under `widen` Room 2 detaches (F7), and the helper `sharedFaceId` followed the rows' lineage and sent the drag to the shared stretch divided from W3 (a zero-distance drag); with `move_wall` and W3 by its own id the test passes | Today makes the rectangle |
| G4 | 24 | A diagonal shared wall moved, two causes (2026-12-02, "G4, diagnosed" in `building-plan-ui.md`). **G4a, fixed** (8, `079cc2d`): with `move_wall` the Bedroom's far end doubled back ((3.024, 2.704) → (2.988, 2.699) → (3.024, 2.401)): the cap test measured rectangles, whose square ends cross the room at a slanted corner, so stretches along a neighbour's corner stayed walls; now caps, the corner slides along x = 2.8. **G4b, fixed** (16, `d89f946`): the growing room's jog where the shared stretch ends was square to the slanted line ((4.976, 2.535) → (5.012, 2.539) → (4.976, 2.837)), not on the Bedroom's wall line x = 5; A2: the return along the other room's wall both ways, a growing room's on its room face, with the contact's end following that room's corner and such a return closing as a step does | Today's jog lies on x = 5; item 3 left the slanted returns for review at the switch |
| G5 | 10 | With `inheritedChangePolicy: 'ask'`, these face drags no longer ask (applied, today pending). By F1/F3/R1 the new jogs copy the adjacent part and land at the resolved width, so nothing inherited changes. **Accepted 2026-12-01: rewrite** | Today asked "Keep previous values?" |
| G6 | 1 | The face-collapse refusal reads "This edit would collapse a wall." with no way out. **Fixed 2026-12-03** (`fae1906`): the collapses and the outline refusals (walls that would cross, a room that would collapse or turn inside out, an outline broken) end "Try a smaller move."; `resize_room`'s refusal carries the door's id, so the session asks to remove it; G7's names the wall and the way out | Today's and the derived corner's say what to do ("Try a smaller move.") |
| G7 | 2 | **Data loss.** Closing a jog whose wall has its own answer (height 2.6) applies, and the answer is gone. **Fixed 2026-12-02** (`47cce3c`): only a height was lost (a value already refused); `retirementSurvivor` ignored an automatic piece's height as well as its thickness. The height now counts; the thickness still doesn't (F3, F7 write it). `reconciliation:260` moved to the rewrites (its answer is a value; it only failed on finding the return) | Today refuses; I3 (b): a retiring row with answers refuses (`wall_retirement_conflict`) |
| G8 | 1 | Dragging the Bedroom's unshared south piece 0.6 down beside Room 2's 500 mm interior wall reshapes Room 2 (its top moves from 3.2 to 3.5 for x 3 to 5.2), under `widen` and `move_wall`. **Not a gap (2026-12-02):** Room 2's top moves in the fixture's setup (the floor's interior walls set to 0.5), on both engines; the drag follows R1 (Room 2 holds, the Bedroom's jog lands 0.5 m from Room 2's west face, 0.1 m shared), the mirror of `derived-face-contacts:151`. Rewritten (`fee66d0`) | Today refuses (`wall_clearance_conflict`); R1: existing faces hold |
| G9 | 1 | A Split portion of the shared wall pushed 0.6 into Room 2 can't be dragged back with `move_wall`: M7 refuses ("a slit against Room 2's own wall"). Also (found at G21, item 3's replay 79 and 171): where that drag back applies, the rooms' Split points stay 0.2 m apart (the Bedroom's at x 3.5, Room 2's at 3.3; today brings them to one place). **Diagnosed 2026-12-02**: the 0.2 m corner wall between Room 2's jog and its Split (W3.4) doesn't go back with the portion; also inside an unsaved entry under `widen` (the entry return). **Fixed** (2026-12-03, `76bab72`): a junction's corner block moves with the stretch, as caps do, unless answers of its own keep it a wall | Today returns; with `widen` Room 2 stays pushed (F7, agreed) |
| G10 | 1 | After the Bedroom moves away, both rooms keep one cut id, so a Rejoin in one room rejoins the other's (Room 2's walls merge). **Diagnosed 2026-12-02**: the write-back divides the wall when the rooms part, not the cut on it; **Fixed** (`046a0f1`): the cut divides with its wall, the stationary room keeping the id (C1) | Today gives the moved room's copy its own id |
| G11 | 5 | Straightening a partition return that holds a window refuses with `partition_alignment` ("Keep this return parallel"), so the opening-removal flow can't resolve it. Also `cuts:781` (×4) after its J5 rewrite (S1). **Rewrite (2026-12-03, `194b6b5`)**: a test artefact; the return is centred on its split point (4a-4), so the moved portion's stored face ends half a width past it, and the tests sent the face as split; sent as the canvas sends it (the stored face moved), the portion straightens keeping its cut and the window on the return asks the confirmation | 4d: the confirmation flow removes it (`opening_cut_requires_confirmation`) |
| G12 | 2 | Resetting a Split piece's thickness (0.4 back to inherited) refuses (`wall_retirement_conflict`): the notch step the thickening made (a wall, F4) holds copied answers (F1) and can't retire. Also `cuts:378` after its W6 rewrite (S1). **Diagnosed 2026-12-03** ("G12" in `building-plan-ui.md`): the step carries the cut at both ends, so the write-back marks it `explicitPhysicalSeparation` and retirement counted its copied thickness. **Fixed** (`eadacb7`): retirement reads a jog the Split spans as automatic (option 2); the marker stays, so G1 holds | Today applies |
| G13 | 9 | Rooms 0.4 m apart with 0.4 m exterior walls (interior default 0.2) stay two exterior walls in one 0.4 m band: no shared wall, validation passes, no question. **Fixed 2026-12-02** (`34f431e`): only `create_room` without `attach: true` (the canvas sends it; drags and moves already join); it now seats unless `attach: false`, as `move_room`. "outside surface identity" moved to the rewrites (its rooms already joined; it read the old bind operation's `referenceFaceId`) | Today `bind_faces` made the shared wall and asked about its thickness; with I2 gone nothing does |
| G14 | 1 | A return continuing W2, whose thickness is explicitly unknown, is placed instead of refusing, at the wall's last width (4b). **Accepted 2026-12-01: rewrite** | Item 3 rule 3: `unknown_wall_thickness` |
| G15 | 1 | `create_wall` accepts a free wall partly outside its room; the next edit of the floor then refuses (`free_wall_outside_room`). **Not a gap (2026-12-03, rewritten `f496534`)**: `create_wall` already refuses it (D8), as the derived engine did before S1; the test authored such a wall and now authors one inside Room 2 | D8: refuse at creation |
| G16 | 1 | `resize_room` on an unshared room moves a door proportionally (offset 1 → 1.29, its centre scaled). **Fixed 2026-12-02** (`dcd6577`): `scaleRoom` keeps the distance from the end that stays; when both ends move, the proportional place (the old engine kept the stored offset from the wall's 0 end there) | Item 3 rule 4: openings keep width and distance from the unchanged end (today 2) |
| G17 | 4 | Repeated outward and return drags of W2 (4, −2, −2, 5, −5) shift the Shared door in 4 of 16 variants. **Accepted 2026-12-02: rewrite** (`6599049`): no door moves; the wall is written in W3's direction, the other way round, the door's offset counted from the other end; the test compares the door's two ends in either order | Today keeps it |
| G18 | 1 | `resize_face` with `pinnedFaceIds` asks a question instead of refusing (`pinned_wall_conflict`): pinned faces may not be enforced. **Not a gap (2026-12-03, rewritten `e629ac3`)**: the old engine's reshape changed W6, the derived drag leaves it as it is (R1), so no pinned face moves and `ask` reviews the new contact; a drag that moves or divides a pinned face refuses, before any question | Today refuses |
| G19 | 2 | On the reflected plan (−0.61, −1) a 0.5 m jog drag moves the Shared door; the other three orientations keep it. Also `reconciliation:139` 0.2/0.5 with `move_wall` (S1): after the drag out and back the area returns but a corner's vertex id is renewed. **Accepted 2026-12-02: rewrite** (`6599049`): the door, as G17 (W3's direction); the corner: a notch the drag removed and the drag back made again has new ids, the same label, the reflection playing no part; the test checks positions and labels | Today keeps it |
| G20 | 0 (found at G13) | Two rooms' facing walls can overlap in material at a gap matching neither the interior width nor the facing wall's current width (exterior 0.2, interior 0.4, a room 0.3 m away: two walls overlapping 0.1), with or without `attach` (the canvas's 0.25 m tolerance seats it). Validation and the clearance check pass (the clearance check only keeps walls out of rooms). The old engine accepted it too. To decide after the other gaps: a check that facing walls of two rooms don't overlap, corners and caps left alone. **Diagnosed 2026-12-07** ("G20" in `building-plan-ui.md`): the 0.3 m example seats with the canvas's tolerance; it crosses through a room created or moved without seating, any face drag, a thickness, and the canvas's rooms at thick exterior walls; two kinds, crossing (the gap between the thicker wall and both) and one band (the gap equal to the thicker wall, seating's family); no real derived plan in the corpus crosses. **Fixed** (`1356f84`, option A): an edit that makes walls cross, or cross deeper, refuses (`facing_walls_overlap`) | None before; now: refused, one band left to seating |
| G21 | 0 (found at G10) | A room joining a wall with a Split on the other room's side only (no Split facing it) refuses with `invalid_binding`: the write-back gives the Split portion a zero-length binding on the joining room's longer edge (W5.1, [0.5, 0.5] on a 1.5 m edge). On HEAD reached by moving the Bedroom away, Splitting Room 2's former shared wall, moving it back; with G10 also by moving away, Rejoining the moved room's Split, moving back. Same on the derived engine before S1. **Diagnosed 2026-12-02**: `mergeParts` (`pieces.js`) merged a shared piece across a cut on the other room's line; **Fixed** (`beb13f4`): a cut on either line divides the shared wall (A) | Today applies: the joining room gets a station facing the Split |
| G22 | 0 (found at G6) | On `state-g7-jog-height.json` (the shared wall dragged 0.6, W3.2's own height), W7 dragged up 2.5 applies and Room 2 loses its part from x 3 to 5.2; `undo()` then throws (`TypeError` in `session.js`), both drag modes. Also at `eadacb7`. **Diagnosed and fixed 2026-12-03** (`1ccee30`): the drag follows the derived slide rule (kept); the history's order change put removed entries back as undefined when undone (3 of Room 2's 8 edges removed, the rest reordered); it now reorders the entries that are there | Today refuses the drag |
| G23 | 0 (found at G6) | A corner move pushing a door off its wall (the Bedroom's (5, 3) to (3, 3)) gives the general "The opening does not fit. Move it or change the wall edit.": `respanRoom`'s refusal carries no opening id, as `resize_room`'s did before G6; `removeStation` (`corner-stations.js`) gave no id either (the corner onto the station). **Fixed 2026-12-03** (`bba62ac`): both name the opening, and the session asks | As face drags and `resize_room`: ask to remove the opening |
| G24 | 0 (found at G20; 4 `automatic-boundaries` variants reach it, passing) | At the example with interior 0.5 (`automatic-boundaries`' fixture), the Bedroom's W2 dragged out along Room 2's top joins the new stretch with Room 2's W5 at 0.2; dragged back and out again, the two 0.2 walls stay in one band, for every return tried and both answers; validation passes (the suite checked only doors and corners). Same on the derived engine before S1. **Diagnosed 2026-12-07** ("G24" in `building-plan-ui.md`): F3 read the facing wall's width at the middle of the facing, the derivation reads each stretch from the wall of the room whose id sorts first; with Room 2's wall at its own 0.2 (the join's, left on the returned stretch, or typed) they disagreed. **Fixed** (`aa3b7e3`, option A): F3 reads what the derivation reads, stretch by stretch. To look at with it: `reconciliation`'s shoulder at 0.5/0.2 (one band over 0.1 m) | Today joins every time |
| G25 | 0 (found at G20) | The shoulder: `reconciliation`'s fixture at exterior 0.5, interior 0.2, the shared wall dragged 0.3 m into the Bedroom with `move_wall`: the run starts at the corner block's outer edge (G9), Room 2's W8's outer face, so the Bedroom's new 0.3 m jog wall and W8 fill one 0.5 band over 0.1 m (y 2.9 to 3). Not F3. **Agreed 2026-12-07: after S4**, looked at on the page first (it may be how the corner draws). **Diagnosed 2026-12-09** ("G25" in `building-plan-ui.md`): invisible on the page (both walls draw alike); only with `move_wall` (the CLI), dragged from the room the wall moves into, past the shared width (the band = the drag less 0.2); from the other room the step lands one interior wall from W8 and shares it. Not G9: the dragged room's run was edited first, so its step was seated (R1) before W8 lengthened. **Fixed** (`2a654de`, option B): the growing room is edited first, one plan from either side | Not compared (the old engine's helper is missing at `e3d0e09`) |
| G26 | 0 (found at the old verify scripts) | In an open floor entry, with 500 mm interior walls typed (the bottom-right Bedroom gives way, its top 3.2 → 3.5), W3.1 dragged 1 m up and back stops 0.3 m short: the top-left Bedroom keeps a 0.3 m notch. Already the drag away put the bottom-right Bedroom's top back to 3.2. **Diagnosed 2026-12-08** (harness `g26/`): the entry return (option 2) found the neighbour's face where the entry first saw it, before the typed thickness, so it undid the give-way too. **Fixed** (`3336927`, option 1, the restart rule): only drags count; a face anything else moved counts from the plan after it. Accepted cost: a push made before a typed thickness or an Undo is no longer returned | Option 2: a drag back returns what the entry's drags pushed |
| G27 | 0 (found at the old verify scripts) | Dragging W2 far right and releasing asks "Review wall changes"; while it is open the CLI canvas shows the plan's old shape, so the change is confirmed unseen. **Queued 2026-12-08** (2026-12-09: addressed when needed). **Diagnosed 2026-12-09** (harness `g27/`): core's canvas controller cleared the drag preview before the host's write, and the CLI and React ask inside it; web too. **Fixed** (core `13b9b39` move, `cd17c06`): the proposal's view stays while the host asks | Not compared |
| G28 | 0 (found at the old verify scripts) | A shared wall widened by a drag away, then dragged back towards the neighbour, moves whole at its widened width instead of narrowing back. **Not a gap (2026-12-08)**: N3, left out on purpose at option 2 (2026-11-22), F5/F7; pinned by a test in an entry and outside one (`7195e4d`); the script's out-and-back check was dropped | F5/F7: towards the neighbour moves the whole wall |
| G29 | 0 (found at the old verify scripts) | The CLI's room wall editor labels skip the plan's presentation: "Thickness (m)" over a value in millimetres (200), "Height (m)" for "Height [m]"; a value typed by the label (0.2) makes a 0.2 mm wall. The floor's fields show their units. **Diagnosed 2026-12-09** (harness `g29/`): core presents the labels; the CLI's `updateFieldRequired` rewrote them from the raw schema field on every required-state update (also dropping fr, it and es translations). **Fixed** (CLI `d29a1a5`, option A): it writes the presented label | The floor's fields: presented labels ([mm], [m]) |
| G30 | 0 (found at G25) | With `inheritedChangePolicy: 'ask'` (CLI Settings, not the default) and `move_wall`, answering "Keep previous values" to the question a shared wall moved past its width asks leaves the top-left Bedroom's step outside W8, both 0.5 walls in one band (as G25 before its fix), from either room; on HEAD already from the bottom-right Bedroom. Web and mobile never ask. **Queued 2026-12-09** (addressed when needed). **Diagnosed 2026-12-09** (harness `g30/`): with move_wall both rooms are edited, and `explicitContactWidths` matched the kept contact only against rooms the edit left alone, so its width was dropped. **Fixed** (core `6cabaeb`): kept contacts match every other room | Not compared |
| G31 | 0 (found at G30's hand test) | With magnets on, dragging a moved stretch of a shared wall back stops it 0.15 m short of its old line, leaving a step. Core's magnets line up centrelines and capture across a parallel wall's whole band, even one touching the stretch only end to end (the bottom-right Bedroom's 500 mm top wall puts the stretch's face at 2.85); nothing pulls it back to 3.0. Since 2026-11-05; core code, so web too where a dragged wall meets a thicker one end to end. **Queued 2026-12-10** (options a, b, c in `building-plan-ui.md`, "The CLI copies custom answers automatically by default"). **Fixed 2026-12-10** (core `58ef612`, harness `g31/`): the dragged room's in-line walls line up face to face; facing walls first, then a close target over a band's capture, the closest, the held one on ties (option a's band rule set aside: end-to-end capture is pinned) | Not compared |
| G32 | 0 (found at G27's hand test) | "Review wall changes" says only "1 inherited physical value(s) would change", so "Keep previous values" reads as "keep the plan as it was". **Queued 2026-12-10**, option a agreed: name the wall and its values in the message and, when one value changes, on the buttons | Not compared |
| G34 | 0 (found at step 6's buried wall, 2026-12-14) | A plan question names walls and elements the user can't find: "W7.1 inside W2" names two walls, but the canvas behind the question highlights neither and shows no labels, so the person answering can't tell which walls are meant. The same for every question that names an element (Review wall changes, the join and band questions, the door cut). **Queued 2026-12-14** (the user): a question highlights on the canvas the walls and elements it names, while it is open. To schedule with G33 (questions in the plan's language). **Aligned 2026-12-15** (`building-plan-system-fields.md`, "G34 with G33"): core names what each question is about (ids, a removed wall's old outline); the canvas highlights them alike on the three surfaces; plan questions docked at the bottom of the canvas, after a mockup; the door cut a core question; G34 first, then G33 (question texts; refusals after) **Done 2026-12-16** (core `7de1c3d`, web `3cb3546`, mobile `043d701`, CLI `4b0c486`, docs `60fdf0e`): each plan question's `focus` names its floor and elements (outline, label, kept or removed); the three canvases dock it at their bottom with those elements marked, ease them clear of it and back; the door cut is a core question. A door a wall is dragged past stays on the stretch now facing outside, without a question, as walls do (the user went ahead with that; asking then is an option, not queued) | Not compared |
| G35 | 0 (asked at the survey's hand test, 2026-12-14) | The pills: a plan field's tag after its label ("Room side", "Whole wall", "Exterior") and the chip inside it ("This side", "This wall", "Floor default", Reset) don't read as one approach: "This side" means two things, the own-answer chip repeats the tag, "Exterior" and "Opposite face" (and the source labels) are English only, and the styles differ ("Shared wall" blue, tags in capitals, sources in sentence case). **Decided 2026-12-14** (the user): only the inherited source or Reset inside a field, no chip for an own answer, parallel wording ("Room side" / "Exterior side"), on web, mobile and the CLI preview. Agreed after the side answers' reset; it fell off the queue and was restored that evening. **Aligned 2026-12-15** after a mockup: style C (tags as plain muted text, sentence case; Shared wall the same with its icon and a dotted underline; pills only inside the field), "Form default" kept on empty fields too, "Exterior side", "Wall default" for a value following its wall, "Opposite face" dropped (it was mobile's and the CLI's word for a free wall's other side), fr/it/es words with short source labels ("Valor de la planta"). The tag choice and its words move into core (confirmed 2026-12-15). **Fixed 2026-12-15** (core `768958f`, web `d832ee1`, mobile `172f974`, CLI `960fac6`, docs `27f9908`, harness `g35-pills/`): core words the tag, source and note (`fieldTag`, `fieldSource`, `fieldNote`); the three renderers place them alike, Shared wall opening its note on each (the user asked at the hand test that web, mobile and the CLI stay aligned). Details: `building-plan-system-fields.md`, "From the hand test (2026-12-14)", "Alignment, 2026-12-15". | Not compared |
| G36 | 0 (found at G34's hand test, 2026-12-16) | A band over a whole wall refuses an edit that shortens that wall by more than half from one end, "Lintel band would be too short." (`state-g34-band-clash.json`: W6 dragged more than 1.5 m left shortens W5, 3 m, with the floor's lintel band). **Diagnosed 2026-12-16** (harness `g34-focus/band-short-probe.mjs`): `holdWallBeamEnds` (`derive/wall-beam-ends.js`) holds a beam touching both ends of its stretch at its middle; once the moving end passes that point the command refuses the held point as cut, and `heldBeamRefusal` words it as too short. Every floor-provided band on a wall shortened past half is refused. To fix as its own unit (a derive/ change: corpus, item 3's replay and the sweep). **Measured 2026-12-16** (harness `g36/`): item 3's 351 distinct edits with the floor's lintel band on: 103 refused that apply without it (all at `remapOpenings`); 5 more move W3.1's band to a new wall (release rebuilds a whole beam on its face's first row, not the row holding it; op 14); the corpus, replay and sweep never turn bands on, so `g36/band-replay.mjs` is the measure. **Aligned 2026-12-16 (the user):** A, a beam over the whole wall is carried at its full length and trimmed where an edit would cut it (the five command-stage sites), then stretched to its row's ends, the row found by where the beam is (op 14 fixed too); a beam touching one end keeps WB8's refusal. When its row goes (aligned 2026-12-16, the user: "let's go with what you recommend"): the wall leaving the plan, its floor bands go with it (silently, or with the wall's question); a band row's own values are listed in that question; a hand-added beam (whole or one end) is asked as a door; a room leaving a shared wall, the wall's beam moves to the room that stays, whole; columns and room beams blocked as today. **Fixed 2026-12-16** (core `cd659ff`, hand-tested, harness `g36/`): 15 new core tests; the band replay 103 refused → 0 and 5 renewed → 1 (op 199, a 0.1 m stub turned by the edit, the same before); corpus, replay and sweep unchanged. A beam named in a question is marked over its stretch; an element named with its wall puts its label on the wall's other face (G34's doors too). Seen at the hand test: a room leaving a shared wall, W3.1 rejoins W5 and the beam keeps its place, a part of W5 (WB8). Not changed (as before): a room leaving part of a shared wall shrinks a beam over all of it to the shared part, so a hand beam's length depends on how far the room moved until the rooms part | WB8: a beam over the whole wall stays over the whole wall as it gets longer or shorter |

Most serious first: G7 (answers lost), G8 (a stationary room reshaped), G13 (a contact that can't
form), G16 (a door moved by a resize), G4 (diagonal shared walls), G2 (round trip).

The rest, agreed 2026-12-02, diagnosed in groups by symptom (each fix its own unit unless they
share a cause): G1 + G10 (a cut id where it shouldn't be), G17 + G19 (the Shared door moving in
some variants; if floating-point ties, possibly with S3), G3 + G9 (`move_wall` drags back into
line), G12, G11, G18, G15, then G6 with the refusal wording (the opening named in `resize_room`'s
refusal, G7's message, any refusal G15 or G18 add), then G20 (a decision). G21 (found at G10)
goes right after G10, ahead of G17 + G19. G22 and G23 (found at G6) go next, before G20 (agreed 2026-12-03); both done 2026-12-03. G20 and G24 (found at G20) done 2026-12-07; S2 done 2026-12-07; S3 decided 2026-12-07 (A3 out of the switch); next S4; G25 (found at G20) after S4 (agreed 2026-12-07). G26 to G29 found at the old verify scripts (2026-12-08): G26 fixed, G28 not a gap (N3), G27 and G29 queued (2026-12-09: addressed when needed); next G25. G25 fixed 2026-12-09; G30 (found at G25) queued; next the IFC exporter suite (SW5). After the switch (2026-12-09): G29 fixed; next G27 and G30 diagnosed together, before step 6. G30 fixed 2026-12-09; G27 fixed 2026-12-10 (after a pure move); G31 (found at G30's hand test) and G32 (found at G27's) queued; next G31, then G32, before step 6. G31 fixed 2026-12-10; next G32. G34 (found at step 6, 2026-12-14) queued: questions highlight what they name, with G33.

## Sibling suites

Run against the same worktree, each also on HEAD for a baseline:

| Suite | With the option ignored | With I2 refused |
| --- | --- | --- |
| CLI (327) | 11 new: derived-engine 2, drawing 4, managed-canvas 4, pending-properties 1 (2 "Add beams" fail on HEAD too) | 43: its fixture (`tests/fixtures/building-plan-v2.js`) uses `bind_faces` |
| React Native, node (196) | 4 new, `building-plan-touch` | 14: the touch fixture uses `bind_faces` |
| React Native, jsdom fixtures (69) | 1 new (the engine option test); "Rooms 2" fails on HEAD too | not rerun |
| React (648) | none new (the 6 known worker tests) | not rerun; `worker-record-path` uses `bind_faces` |
| IFC exporter | doesn't import form0-core | |

Proposed: these are triaged in S4, per repository, after their fixtures are rebuilt like core's,
and brought here before anything is removed. React Native's touch tests are reworked in step 5
anyway; S4 only keeps them consistent with one engine.

**At S4 (2026-12-08):** with the fixtures rebuilt (rooms one thickness apart share their wall when
created) and each engine test cut to the boundary-row refusal (React's deleted), the failures were
the "option ignored" column: CLI 11 (drawing 4, managed-canvas 4, pending-properties 1, "Add
beams" 2), React Native 4 (touch), React none new. All rewritten, none removed, no gap; a
wall-beam case added. Details in `building-plan-ui.md`, "S4".

**At SW6 (2026-12-08):** the hand tests found no test to change (the CLI preview's Settings fix is
in its browser files, which no test loads). Still left from S4: the old real-pointer verify
scripts (form0-react's one, the CLI's five), to triage like these suites before G25.

## S1 as built (2026-12-02)

- **Routing**, `derive/plan-data-commands.js`: `create_floor`, `remove_floor` and an empty batch
  are data edits, with the same results as HEAD with the derived engine on (54 of 54 checks, over
  the example and 13 captured plans). A batch mixing data and geometry refuses with
  `invalid_batch` (the old engine's code for bad batches); the four I2 operations refuse with
  `unknown_operation`.
- **Gap tests** are `todo` with their gap id and keep today's expected results; a gap's fix turns
  its tests back on. 78 in all: the 83 above less G5 and G14 (11, rewritten), plus 6 found while
  rewriting:
  - `cuts:378` (W6): after the name fix, resetting the thicker Split piece refuses (G12).
  - `cuts:781` (W7, ×4): the J5 rewrite holds, then straightening refuses (G11).
  - `reconciliation:139` 0.2/0.5: not among the 272, as it passed with the default `widen`. The
    W1 rewrite passes `move_wall` to the test, which 0.5/0.2 needs; 0.2/0.5 then renews a corner's
    vertex id after the drag out and back, though the area returns (G19). No drag mode
    reproduces today for both pairs.
- `boundaries:77` asserts the door's world position (its ids changed with the example).
- `fixtures/building-plan-corner-junctions-today.json`: the outlines today's engine gave after each
  step, recorded on HEAD, so `derived-corner-junctions` still compares against them.
- `v2-pieces` deleted (R1). The example and `tests/helpers/building-plan-v2.js` built without
  `bind_faces` (`originalFaces` in outline order; `sharedFacePair`).
- Core 921 tests: 843 pass, 78 todo, 0 fail; lint and format clean. React: only the 6 known worker
  failures. CLI and React Native fail on their fixtures' `bind_faces` (43 and 14), as expected:
  S4 rebuilds them.

## Tests

### R1: Tests of the old engine only (7)

| Test | Class | Reason |
| --- | --- | --- |
| `free-wall-bend:163` no bend corners on today’s engine | remove | the old engine's half only ("no bend corners on today's engine") |
| `reconciliation:298` an exterior portion returns across an interior-500 junction (2.9) (×4) | remove | the old engine's version of the four R1 scenarios; derived-face-contacts:152 asserts them on the derived core (decided in item 3: "the four R1 tests change") |
| `v2-pieces:33` partial sharing divides into straight owners with consistent adjacency even when values match | remove | tests the old engine's normalizePhysicalPieces after bind_faces (I2, S2 module); partial contacts are covered by derive-identity |
| `v2-pieces:62` adjacency division is independent of orientation | remove | as above (orientation) |

### W1: F5: legacy drag tests pass `move_wall` (21)

| Test | Class | Reason |
| --- | --- | --- |
| `axes:279` a reversed split diagonal cannot cross stationary construction at its held cut (false) (×2) | rewrite | F5: with move_wall the drag still refuses, as invalid_room_geometry ("would collapse a wall", see G6), not wall_clearance_conflict; with widen Room 2 detaches (F7) and the result is valid |
| `boundaries:508` local physical pieces reconcile automatic contacts during return movement (-0.6) | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `footprints:334` jog alignment uses the adjacent physical wall thickness and keeps the active face fixed | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `jogs:87` straight realignment removes automatic returns and retains adjacency boundaries (false) (×2) | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `junctions:149` a shared diagonal can move after corner 1, distance=-0.3, angle=0, grouped=false (×8) | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `reconciliation:90` shared-wall return reconciles automatic shoulders (0.2/0.2) (×3) | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `reconciliation:139` a reflected diagonal shared wall returns without moving far corners (0.5/0.2) | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `reconciliation:176` changing the floor thickness after a jog uses the same reconciliation as a provider-first edit | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |
| `reversals:53` shared-face reversal keeps a single material band (down=true, grouped=false) (×2) | rewrite | F5: today's shared-wall drag; pass sharedWallDrag 'move_wall' (passes so) |

### W2: I2: `bind_faces` and `split_wall` replaced (9)

| Test | Class | Reason |
| --- | --- | --- |
| `cuts:690` an editing cut can revisit a previously joined straight wall position | rewrite | I2: split_wall becomes split_face (same scenario) |
| `model:368` construction split and join preserve distinct facing extents, questions and opening identities | rewrite | I2: split_wall becomes split_face (same scenario) |
| `model:410` bounded size preservation propagates only through the explicitly supplied room group | rewrite | I2: three rooms 0.2 m apart join on create_room (D2); drop the binds |
| `model:461` physical owners preserve distinct overrides and reject a lossy Rejoin | rewrite | I2: split_wall becomes split_face |
| `v2:223` equal physical defaults do not ask when only adjacency or sources change | rewrite | I2: the contact is made by the second room's create_room (D2), not bind_faces (passes so) |
| `v2:232` a physical edit from either room addresses the complete shared piece | rewrite | as v2:223 |
| `v2:388` splitting a previously detached piece compares defaults with its immediate physical parent | rewrite | as v2:223 |
| `v2:550` incompatible room providers require a canonical shared resolution | rewrite | as v2:223 |
| `v2:676` a required adjacency division through an opening preserves accepted data pending recovery | rewrite | I2: the second room's create_room itself asks to confirm the door cut (opening_cut_requires_confirmation), then applies with removeOpeningIds |

### W3: The old engine’s half of a comparison, and the option (SW2) (6)

| Test | Class | Reason |
| --- | --- | --- |
| `attached-follow:61` a free wall’s end on a face follows it, out and in; too short, or touching nothing: refused | rewrite | drop the "today's engine: it stays" half |
| `beam-follow:159` touching nothing it keeps its place; resting on a column it does not follow it | rewrite | drop the "today's engine: nothing follows" half |
| `derived-hosts:17` the record session runs geometry commands on the derived core when hosts ask | rewrite | SW2: the option goes; assert the record session runs the derived core (carvedRoomIds), no loop over the option |
| `derived-hosts:31` the canvas controller runs geometry commands on the derived core when hosts ask | rewrite | SW2: as above, for the canvas controller |
| `derived-split-points:93` a corner sliding past a cut on the adjoining wall retires that cut (I3; today refuses) | rewrite | I3 comparison: drop the "today refuses" half |
| `room-contents:278` today’s engine, and an entry’s empty batch: no free wall rule | rewrite | drop the old-engine half; keep "an entry's empty batch has no issues" |

### W4: F4: a whole room line is a wall, not a cap (12)

| Test | Class | Reason |
| --- | --- | --- |
| `drag-regressions:103` thickness setbacks have a material profile without another physical owner (0) (×2) | rewrite | F4: the setback's step and the 0.5 m shoulder are walls on the derived core; the old "profile, not a wall" assertions go |
| `drag-regressions:210` material profiles keep nested inspection rows on the retained physical source only | rewrite | F4: wall count 10 while notched; the inspection rows stay on the source only (passes without the count) |
| `drag-regressions:282` a genuine short jog return stays physical even inside the incident material bands (0) (×2) | rewrite | F4: the 5 cm jog is a whole room line, so a wall; assert that wall, not the old segment.junction marker |
| `junction-profiles:241` thickening completes the outer corner and reconciles the clear room (0, 1) (×4) | rewrite | F4: the notch step of the thicker shared wall is a wall (count +1 while notched); "no new physical owner" is the old cap rule |
| `normalization:169` the portable canvas exposes real corners and owners after normalization | rewrite | F4/D2 on an old captured state: any derived edit derives the floor, every whole room line is a wall (21, today's normalization pass leaves 15); check the 21 against F4 when rewriting |
| `normalization:237` shared ownership and cap normalization are independent of world axes (-1) (×2) | rewrite | as normalization:169 (rotated) |

### W5: D2: “unbound” floors built as data (5)

| Test | Class | Reason |
| --- | --- | --- |
| `derive-identity:41` a partial contact keeps both walls on their remainders; the shared stretch is new | rewrite | D2: unboundFloor() relies on create_room leaving rooms one wall apart unbound; on the derived core they join at once. Build the unbound floor as data (these test the derived write-back itself) |
| `derive-identity:72` a join keeps every answer or asks; the stationary room keeps its wall | rewrite | as derive-identity:41 |
| `derive-identity:106` a wall wholly in contact becomes the shared wall; the longer wall keeps a remainder | rewrite | as derive-identity:41 |
| `derive-identity:158` a wall divides when its rooms change: copies keep answers and custom rows | rewrite | as derive-identity:41 (and names) |
| `derive:111` rooms exactly a thickness apart are one shared wall, even before they are bound | rewrite | D2: create_room already joins rooms one wall apart, so "stored walls stay apart" can't be set up by commands; build the unbound floor as data |

### W6: Identity and answers by W5/W7, joins and Rejoin that ask (12)

| Test | Class | Reason |
| --- | --- | --- |
| `boundaries:286` new contact conflicts preserve both physical answers until an explicit common resolution | rewrite | the faces' ids change when Room 2 moves away (derived write-back); find the walls by geometry. On rejoin the derived join asks ("a join keeps every answer or asks"); check the resolution flow when rewriting |
| `cuts:30` an editing cut divides physical ownership and copies accepted surface answers | rewrite | W7: the Bedroom's remainder is its own wall, not a lineage child of faceA, so faceA and its Split piece are 2 faces, not 3 |
| `cuts:131` Rejoin rejects a jog and differing room-side answers without dropping either cut or answer | rewrite | Rejoin with differing side answers asks which values to keep (decided 2026-11-16, derived-cut-commands) instead of cut_answer_conflict |
| `cuts:319` the existing Thickness field edits only a split unshared span and child Cancel restores it | rewrite | W7: the exterior remainder is not a lineage child of faceB, so a Split of faceB has no "unshared span"; set the scenario up on a face that has one |
| `cuts:378` shared portion thickness anchors the active face, updates both room sides and resets without a micro-jog | rewrite | W7: the retained Split piece keeps the shared wall's id (f.wallId), so it is the one that gets 0.4; assert the other piece stays 0.2 |
| `cuts:567` partition Rejoin retains incompatible local thickness and its explicit cut | rewrite | the Rejoin still refuses, as cut_not_aligned (checked before the answers) instead of cut_construction_conflict |
| `drag-regressions:305` a retained automatic answer boundary is selectable and Rejoin explains its conflict | rewrite | W7: the division copies the note to both pieces, so the Rejoin applies (answers equal) |
| `footprints:184` detaching room 1 trims the stationary tail and preserves opening positions and source evidence (×2) | rewrite | W5/W7: when a room moves away the shared stretch's id goes; the stationary room's wall takes it back and the door keeps its world position (checked both ways); assert positions, not the shared wall's id |
| `model:119` moving a shared room keeps the original opening on the stationary owner | rewrite | as footprints:184 (the opening stays on the stationary room's wall, same place) |
| `model:452` room snapping reattaches a moved room to the stationary subject without duplicating its evidence | rewrite | W7: after the room moves away and back the shared stretch is a new wall (not the stationary room's); assert answers and labels, not the id |
| `normalization:220` incompatible accepted construction rejects normalization atomically | rewrite | derived joins ask instead of refusing (derive-identity "a join keeps every answer or asks"): pending, not conflict |

### W7: Other agreed rules: J5, exposure, W3 orientation, R1 (9)

| Test | Class | Reason |
| --- | --- | --- |
| `automatic-boundaries:152` reversal retains deliberate cuts and rejects removal of their physical portions | rewrite | the tail past Room 2 is an exterior wall at the exterior width on the derived core (today it kept the shared wall's 0.2 axis at y 3.1); find it by position |
| `automatic-boundaries:179` automatic contraction preserves distinct custom material (×2) | rewrite | as automatic-boundaries:152 |
| `automatic-boundaries:221` a door on disappearing automatic coverage uses the existing explicit removal recovery | rewrite | as automatic-boundaries:152 |
| `cuts:781` a split internal partition moves locally, keeps its cut after straightening, and Rejoins (grouped=false, right=false) (×4) | rewrite | J5 (4d): a moved partition portion and its return stay joined at the crossing of their lines (today leaves them apart), so there is material where the test expects none |
| `measures:115` an opening placed or moved on the canvas is stored to the millimetre | rewrite | W3 canonical orientation: no unshared side runs against its wall any more; use the shared wall's other row (the test's "reversed side") |

### W8: Names, ids and face order of the derived example (W7), and helpers that read the old lineage (108)

| Test | Class | Reason |
| --- | --- | --- |
| `attached-follow:167` a shared wall moved from the other room carries the bedroom’s free wall (D7) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `axes:208` ordinary wall row editing uses midline, with complete nested cancellation | rewrite | names: the Walls row at index 2 is no longer the shared wall (W7 order); open the shared wall's row |
| `band-clash-question:30` the floor lowering its lintel band into a door asks; Fit lowers the door, one Undo | rewrite | names, through the bands helper (passes so) |
| `band-clash-question:51` Keep applies the edit and leaves the problem; Cancel changes nothing | rewrite | names, through the bands helper (passes so) |
| `band-clash-question:92` a sill band raised into a window: Fit raises the sill, the head staying | rewrite | names, through the bands helper (passes so) |
| `band-clash-question:125` an opening that would keep no height is named and left as it is | rewrite | names, through the bands helper (passes so) |
| `boundaries:120` partial door cuts require a precise confirmation and remove atomically (×2) | rewrite | originalFaces(rooms[1])[3] was Room 2's west face; the derived core has no old lineage, so it is the bottom face. With the west face by geometry these pass (door and window confirmations) |
| `boundaries:176` canvas opening confirmation preserves the layout on cancel (×2) | rewrite | as boundaries:120 (canvas confirmation, cancel and accept) |
| `boundaries:206` a stale opening confirmation cannot accept into a disposed or changed host | rewrite | as boundaries:120 (stale confirmation) |
| `boundaries:236` opening removal needs no removed observation cascade and Undo restores the opening | rewrite | as boundaries:120 (Undo restores the opening) |
| `boundaries:321` confirmation cannot overwrite an answer changed while the prompt was open | rewrite | as boundaries:120 (answer changed while the prompt was open) |
| `boundaries:352` one precise confirmation can remove both affected openings and restore them together | rewrite | as boundaries:120 (two openings) |
| `boundaries:429` child cancellation restores confirmed geometry/removal while keeping an earlier floor default | rewrite | as boundaries:120 (child cancellation) |
| `boundaries:463` confirmed removal cannot discard a separately open opening editor | rewrite | names: the Walls row at index 2 is no longer the shared wall, so the door's editor is not the one open; open the shared wall's row |
| `canvas-wall-beams:86` a beam on a shared wall: both rooms list it, counted from their own ends, the same outline | rewrite | names, through the bands helper (passes so) |
| `contact-holds:8` a dragged face adapts to a new 200 mm contact instead of pushing the neighbour | rewrite | ids or face order: the example's ids, or originalFaces by the old lineage (passes so) |
| `cuts:753` Rejoin cannot retire a wall row with an open editor, and succeeds after that editor closes | rewrite | names: the Walls row at index 3 is not the Split piece any more; open the piece's row by id |
| `derive-identity:135` a copy whose row is in the other room keeps each surface on its room | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derive-identity:187` an opening keeps its place when its wall divides, and may not cross a boundary | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derive-identity:205` automatic divisions join their neighbours again and stations follow the pieces | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derived-corner-commands:48` a shared corner turns the wall: the neighbour follows on the parallel line (F8) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derived-cut-commands:120` Rejoin asks once which values the rejoined wall keeps (2026-11-16) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derived-face-commands:50` a shared face drag moves the wall; jogs copy the adjacent part with their exposure (F1) | rewrite | names: the new jog walls are labelled after the derived example's walls (W3.2 for W3.4); same outline |
| `derived-face-contacts:49` R1: a dragged face lands at a new contact width; the neighbour keeps its face | rewrite | ids or face order: the example's ids, or originalFaces by the old lineage (passes so) |
| `derived-face-contacts:65` Keep previous values: the face lands at the wall current width, stored on the piece | rewrite | ids or face order: the example's ids, or originalFaces by the old lineage (passes so) |
| `derived-face-contacts:126` the "Keep previous values" answer prepares the face drag again at the current widths | rewrite | ids or face order: the example's ids, or originalFaces by the old lineage (passes so) |
| `derived-face-contacts:152` R1: an exterior portion returns across an interior-500 junction (2.9) (×4) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derived-lengthened-seats:51` a lengthened stretch that would stand in the neighbour wall lands at the contact width | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `derived-shared-wall-drag:138` a neighbour wrapping round the dragged corner stays put when the wall widens or detaches | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `drag-regressions:68` a fitted jog preserves the existing facing row on its surviving physical piece (W3.2) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `drag-regressions:398` downward exterior-piece jog fits the stationary neighbour band (0, 1) (×3) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `drag-regressions:546` new shared coverage preserves existing surface answers, openings and nested cancellation | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `drag-regressions:681` the new shared return uses the stationary wall's accepted thickness (0.12) (×2) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `export:23` both public exports decode canonical records in either key mode | rewrite | the same two collinear junctions (x 3 and x 5) come in the other order; pick the one at x=5 by position |
| `export:197` an unknown thickness retains the wall axis and door with no inferred material contacts | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `footprints:42` shared corner edits preserve a straight outer wall with no material spike (grouped=false) (×2) | rewrite | originalFaces by old lineage: [1] is W5, not Room 2's east wall; with faces taken in outline order these pass |
| `footprints:106` a new jog return uses the existing opposite wall without doubling its thickness (b, grouped=false) (×2) | rewrite | as footprints:42 (the b side's west wall) |
| `footprints:425` an exterior opening follows its physical owner when its room detaches | rewrite | finds the remainder by the old lineage (editingOriginFaceId of faceA); pick it by geometry |
| `footprints:528` thickness-spaced return alignment confirms a partially cut opening and removes it in the same operation | rewrite | as footprints:425 |
| `front-view-free-walls:36` a free wall meeting W1 is drawn in W1’s Front, end on; not in W3’s | rewrite | names, through the bands helper (passes so) |
| `front-view-invariants:294` every wall row has a front view that keeps the invariants | rewrite | names, through the bands helper (passes so) |
| `front-view-map:49` W3 shares its side with W3.2: W3 shown, W3.2 the other row, half W3 in; from Room 2 | rewrite | names, through the bands helper (passes so) |
| `front-view-rows:50` the controller lists the room's rows around it, free walls last | rewrite | names and face order: the derived Bedroom lists its new shared face after the remainder; the rows still step in outline order (what the test is for) |
| `front-view-rows:102` a jog's new row is stepped where it stands, not where the list put it | rewrite | as front-view-rows:50 |
| `front-view:57` a side of two rows is drawn whole, the shown row marked; the Shared door from each room | rewrite | names, through the bands helper (passes so) |
| `front-view:198` the room's columns and beams against the side, not those standing free | rewrite | names, through the bands helper (passes so) |
| `front-view:318` the canvas controller gives the front view of a wall row, each part with its element | rewrite | names, through the bands helper (passes so) |
| `junction-profiles:97` an intentional division across a supplied junction retains its cut and owners | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `junction-profiles:147` nested cancellation restores cap geometry and preserves earlier parent answers | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `junction-profiles:182` a three-room attachment has no physical owner across the divider cap (0, 1) (×4) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `junctions:221` diagonal body movement holds adjoining supporting lines, angle=0, reflected=false (×4) | rewrite | same geometry as today; originalFaces dedups by the old engine's lineage, so faces[1] is W5 instead of the east wall: select the face by geometry |
| `named-refusals:38` a beam typed past its wall's end is named | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `opening-offsets:10` a typed distance is stored as typed, for doors and wall beams, through later edits | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `plan-problems:23` an opening reaching into a band is a problem; touching or clear of it is not | rewrite | names, through the bands helper (passes so) |
| `plaster-surfaces:140` a cap continues the row in line with it; a leftover row keeps its own plaster | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `plaster-surfaces:159` a wall's exposed end takes the outside face round its corner | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `plaster-surfaces:205` a preview snapshot has its own surfaces, covered as the plan | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `reconciliation:744` a west junction return moves with its material cap (0.2/0.2, -0.3) (×7) | rewrite | names (the example's geometry: W3.2 is now W3); 6 pass with the names. The 0.5/0.2 split-jog +0.3 case: today refuses, the derived core moves the return 0.3 with clearance and validation clean (R1: new geometry adapts): expect applied |
| `records:138` canonical records own physical walls once and omit projected field/child copies | rewrite | originalFaces(...)[2] was the shared wall; select it by its two room sides (passes) |
| `room-sides:162` the example: the sides cover each room once; a side with two rows and a door | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `room-sides:192` a side lists its rows' wall beams and bands by their ends along it (D1c) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `room-sides:230` a cap goes to the row it continues: W3's after W3.2's drag down, the return's below it | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `room-sides:272` a leftover row is a piece of its own; down and up keep the invariants | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `room-sides:325` a preview snapshot has its own sides, covered as the plan | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `room-sides:348` more plans keep the invariants: a free wall, a room wrapping a corner, an L with a step | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length-sides:80` a row dragged alone makes a jog; the same row moved whole does not | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length-sides:102` the gap from the corner to the door, the door kept: the right side moves | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length-sides:125` a pinned side refuses; a row stretch keeps its corner (T4) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:56` an opening slides to a typed gap from the corner; its width grows from the kept edge | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:70` seen from the other room, the side runs the other way | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:77` an opening named without its edge measures from its nearer edge | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:85` ends that cannot move, lengths that are no lengths, ends apart: refused by core | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:104` a typed edge within half a millimetre of what it meets lands on it (T10) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:129` an eighth-inch value is stored as typed, to the micron | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `set-length:135` one typed length is one undo step | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `side-stations:68` the Bedroom's bottom side: its corners, the door's edges and the split point, in order | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `side-stations:94` a door flush with the split point shares its station | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `side-stations:116` a corner's station names the rows that move with it: the side beyond it (4b) | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `side-stations:130` which end stays: the start, unless the far end cannot move; a width is its edges | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `side-stations:180` a shared station gives the length the end that bounds it: the door's, not the split's | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `split-preview:12` a split previewed: refused inside a door, ready beside it, nothing written | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `wall-beam-copies:46` each room's copy counts from its own left end; typed there, converted back | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `wall-beam-follow:83` heights pushed: a lintel by the door's head, a top beam by the wall's top, a room beam by the ceiling | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `wall-beams:134` a beam added from a wall entry: the whole wall, as wide as it, 30 cm deep, on top; B\#n | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `wall-beams:225` a wall beam is carried by every edit, in place | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |
| `wall-beams:254` a beam that would not fit its wall is refused | rewrite | names: the example built on the derived core (W7: W3 -> W3.1, W3.2 -> W3, W3.1 -> W5; faces[2] <-> faces[3]) (passes so) |

### G: Gaps (83)

| Test | Class | Reason |
| --- | --- | --- |
| `automatic-boundaries:94` automatic boundaries support repeated outward and return drags (interior, apply, 0.37, -1) (×4) | gap | G17 (to diagnose): repeated outward and return drags of W2 (4, -2, -2, 5, -5) shift the Shared door in 4 of 16 variants (interior 0.37/-1; exterior 0/1) |
| `automatic-boundaries:258` a stationary pinned wall remains a constraint when an automatic shoulder reaches its corner | gap | G18 (to diagnose): resize_face with pinnedFaceIds raises a question (pending) instead of refusing with pinned_wall_conflict; pinned faces may not be enforced on the derived core |
| `axes:306` split jogs and short thickness-profile shoulders do not intrude into room clearance (false) (×2) | gap | G2 (round trip) |
| `corners:190` reshaping a jog's shared corner holds the stationary neighbour wall and can return (unpinned, grouped=false, y=1.4) (×4) | gap | G2: walls the derived corner move creates lack the empty providerOverrides/repeatable the record reader adds: the record round trip is not exact (y=1.4 cases; data otherwise the same) |
| `cuts:81` moving a split portion creates an orthogonal local jog and keeps the explicit cut after realignment | gap | G9 (to diagnose): a Split portion of the shared wall pushed 0.6 into Room 2 can't be dragged back with move_wall: M7 refuses ("would leave a slit against Room 2's own wall"). With widen Room 2 stays pushed (F7, agreed) |
| `cuts:110` Rejoin removes a compatible shared cut atomically and Undo restores its rows and identity | gap | G2 family: the walls after Rejoin carry providerOverrides/repeatable that the derived example's walls lack |
| `cuts:228` detaching a room gives its copied cuts independent identities and Rejoin leaves the stationary cuts intact | gap | G10 (to diagnose): after the Bedroom moves away, both rooms keep one cut id (today the moved room's copy gets its own), so a Rejoin in one room may also rejoin the other's |
| `cuts:589` thickness profiles do not own rows or retire another open split-piece editor | gap | G12 (to diagnose): resetting a Split piece's thickness (0.4 back to inherited) refuses with wall_retirement_conflict: the notch step the thickening made (a wall by F4) holds copied answers (F1) and can't retire |
| `cuts:888` straightening a partition return offers the existing explicit opening-removal resolution | gap | G11 (to diagnose): straightening a partition return that holds a window refuses with partition_alignment ("Keep this return parallel") instead of opening_cut_requires_confirmation, so the opening-removal flow can't resolve it (4d says the confirmation flow removes it) |
| `drag-regressions:398` downward exterior-piece jog fits the stationary neighbour band (-0.61, -1) | gap | G19 (to diagnose): on the reflected plan (-0.61, -1) a 0.5 m jog drag moves the Shared door; the other three orientations keep it |
| `floors:228` mixed-thickness resize_face retains one managed apply decision and atomic history (×3) | gap | G5 (your call; likely rule R1/F3): a mixed-thickness resize_face no longer asks under inheritedChangePolicy 'ask' (applied, today pending). The lengthened stretch is new geometry and lands at the contact width (0.2 = the interior default), so there is no previous value to keep. create_room still asks |
| `footprints:357` a return cannot invent a thickness when the adjacent construction is explicitly unknown | gap | G14 (your call): a return continuing W2 whose thickness is explicitly unknown is placed instead of refusing unknown_wall_thickness (item 3 rule 3). 4b's "an unknown thickness keeps the wall's last width" may be the rule that now applies |
| `footprints:398` detachment preserves an intentionally authored free-standing wall outside the remaining room | gap | G15 (small): create_wall accepts a free wall partly outside its room ((1,4)-(6,4) in Room 2, x 3..8), and the next edit of the floor then refuses with free_wall_outside_room (D8). Refuse at creation; the test's "authored wall outside the room" no longer exists |
| `jogs:97` rejected shared-face collapse remains atomic and explains how to recover | gap | G6 (small): the derived face-collapse refusal reads "This edit would collapse a wall." with no way out; today's and the derived corner's say what to do ("Try a smaller move.") |
| `jogs:155` realignment retains distinct construction answers (false) (×2) | gap | G7 (data loss): closing a jog whose wall has its own answer (wall_height 2.6 on W3.2) applies and the answer is gone; today refuses. I3 (b) says a retiring row with answers refuses (wall_retirement_conflict). Also the test finds the jog by the old segment.junction marker |
| `junctions:132` existing return can reverse after a corner edit, angle=0, grouped=false (×8) | gap | G2 (round trip): the record read back adds providerOverrides/repeatable the derived session's walls lack |
| `junctions:149` a shared diagonal can move after corner 0, distance=-0.3, angle=0, grouped=false (×24) | gap | G4: a diagonal shared wall moved. G4a (×8, corner 0 at -0.3, fixed): with move_wall the Bedroom's far end doubled back (3.024,2.704 -> 2.988,2.699 -> 3.024,2.401); rewritten with Room 2's corners by id (the originalVertices helper read old station markers) and the Bedroom's outline. G4b (×16, +0.3, fixed): the jog where the shared stretch ends ran along the drag (4.976,2.535 -> 5.012,2.539 -> 4.976,2.837), not on the Bedroom's wall line x=5 as today; the test asserts the jog on x = 5. 8 more variants pass with move_wall (F5) |
| `model:335` ordinary stretches keep opening width and distance from the unchanged end | gap | G16: resize_room on an unshared room moves a door proportionally (offset 1 -> 1.29, its centre scaled) instead of keeping its distance from the unchanged end (item 3 rule 4; today 2) |
| `reconciliation:193` shared-wall reconciliation stays atomic through a managed apply decision (×3) | gap | G5 family (your call): inheritedChangePolicy 'ask' no longer asks on this shared-face drag (applied, today pending); by F1/R1 the new jogs copy the adjacent part and land at the resolved width, so there is no inherited change to ask about. The derived core still asks where R1 seats a contact at a width other than the current one (derived-face-contacts) |
| `reconciliation:229` Keep previous values protects distinct thickness answers on return (0.5/0.2) (×2) | gap | G5 family (as reconciliation:193): "Keep previous values" on a return |
| `reconciliation:260` automatic return cleanup preserves distinct answers by rejecting their retirement | gap | G7 (as jogs:155): the return the drag makes is exterior on the derived core (it faces open ground), so the test's "interior return" is not found; its scenario (a return with its own answer closed by the drag back) is G7 |
| `reconciliation:350` an invalid new selection retires the preceding managed geometry question | gap | G5 family (as reconciliation:193): the question to retire is never raised |
| `reconciliation:606` south-junction contact protects physical inspection records (false) | gap | G5 family (as reconciliation:193; the conflicting=false case) |
| `reconciliation:684` an interior-500 return rejects genuine material overlap independently of gesture history | gap | G8: dragging the Bedroom's unshared south piece 0.6 down beside Room 2's 500 mm interior wall reshapes Room 2 (its top moves from 3.2 to 3.5 for x 3..5.2) instead of refusing; R1 says existing faces hold and contradictory contacts refuse (same under widen and move_wall) |
| `reversals:112` an exterior piece snaps to physical contact when the pointer reaches the other room face (zoom=1) (×4) | gap | G3 (to diagnose): with move_wall (F5), dragging the Bedroom's remaining piece into line with the moved shared portion returns applied but changes nothing (revision unchanged). With widen the sequence detaches Room 2 (F7), so the rectangle is not expected |
| `split-collapse:47` a Split whose portion collapses onto a corner retires instead of moving there (0.2) (×2) | gap | G1: a Split portion collapsing onto a corner leaves its cut on the corner (derived keeps (9,6.2) as a cut vertex); today retires it (56cd5e5, I3 b) |
| `v2:150` one managed topology question can apply inherited thickness (×3) | gap | G13: rooms 0.4 m apart with 0.4 m exterior walls (interior default 0.2) stay two exterior walls in one 0.4 m band: no shared wall, validation passes, no topology question. Today bind_faces (I2) made the shared wall and asked about its thickness; nothing does on the derived core |
| `v2:176` apply preference affects future operations and preserves explicit physical overrides | gap | G13 (no interior wall forms, so "apply" has nothing to apply to) |
| `v2:206` a newer candidate or closed editor invalidates the old decision | gap | G13 (no question raised to invalidate) |
| `v2:249` outside surface identity and explicit answers survive becoming room-facing | gap | G13 (the outside surface never becomes room-facing) |
| `v2:378` automatic custom copying leaves inherited reviews and genuine conflicts active | gap | G13 (expected a pending review) |
| `v2:751` standalone canvas resolves apply before writing a topology candidate (×3) | gap | G13 (the canvas never gets the question) |
