# Building plan: the big chunks of work left

One short list of what is left, kept current (started 2026-12-17, at the user's request). Each
handoff keeps the near-term queue and points here; the details stay where they are decided
(`building-plan-ui.md`, `building-plan-system-fields.md`, the harness READMEs). Update a row the
same turn a chunk starts, is decided or is done.

Release rule (2026-12-09): nothing is published, and the web template stays off main, until
everything before step 5 (mobile) is done. Before the release a new plan field costs nothing (no
record was published with the plan); after it, every addition bumps the plan's version (unit 7's
rule, `building-plan-system-fields.md`).

## Direction, 2026-12-30

The user, still away from the laptop: hand tests stay on hold, Reform and the release wait until they are back. Meanwhile they want the
full docs review (in a chat of its own), the phone app's size if there are safe ways, the localization ("maybe after docs") and the
small geometry flaw. The same day they put the size first ("let's do the size cuts first"), then the docs; the rest of the order is
Claude's proposal.

| # | What | Status |
|---|---|---|
| 1 | The phone app's size (chunk 14) | Built 2026-12-30, not tried on a phone yet |
| 2 | The full docs review (chunk 13) | **Done 2026-12-31**, local and not pushed; row 13 has the commits. Before that: reviewed and the page map agreed 2026-12-30; Core's part is in the docs in four languages (docs `57716d1`, local, not pushed): eight pages on plans, agreed by the user, with tables, callouts and diagrams. The plan's page in React is agreed and in too, with the buttons' icons (docs `e473a17`). Found while writing it and fixed, not hand-tested yet: the keys during a plan question (web `6a2e286`) and a typed length's field over it (core `8cf539e`). What it found in the code and isn't fixed: harness `docs-review-findings-2026-12-30.md`, "Found on the way, not fixed" |
| 3 | The small geometry flaw (chunk 15) | Built 2027-01-01, not hand-tested yet: core `5f80d0a`, `b8bde4f` |
| 4 | Event code that shares functions (chunk 16) | Surveyed 2027-01-01, proposal waiting for the user's answer (section 16). Its place, before the localization, is Claude's proposal |
| 5 | The localization (chunk 12) | After 1 to 4 |
| 6 | When the user is back | The hand tests (`building-plan-hand-tests.md`), Reform's native build, versions and the release |

## In order (confirmed by the user, 2026-12-17)

| # | Chunk | Size | Status |
|---|---|---|---|
| 0 | One sentence once (a refusal's sentence once, not per wall) | S | Done 2026-12-17: core `9cc32d2`, web `7198abb`, mobile `ee57b43`, CLI `20b83c2` |
| 1 | Door swing | M–L | Done 2026-12-17: symbol B, web flip buttons, CLI basic; core `6da7e47`, `6e6e4bd`; web `b73bbd8`; CLI `6b81cbf`; handles found there: CLI `6e6b16d`, web `309e038`; IFC exporter `908d223`; docs `80baa9e` (with a new Exporters section and its IFC page), exporter README `cbd8974` (harness `door-swing/`) |
| 2 | Windows: how a window opens, single or double sash | M–L | Done 2026-12-20: surveyed and aligned 2026-12-17 (no mockup; Single casement / Double casement; the door's lines); core `86325af`; web `cf99e25`, `d2ead34` (a double's centre line; window swings behind `buildingPlanWindowSwing`, off by default); CLI `1afe3c5` (Settings "Window swings", off by default); IFC exporter `f9609d1` (a shared IfcWindowType / IfcWindowStyle per kind); docs `d1f0aec`, exporter README `9f54716` (harness `windows/`); mobile's canvas swings and its switch come with mobile's canvas work |
| 3 | Column placement against a wall | S–M | Done 2026-12-20: surveyed and decided 2026-12-20 (option B: core records the column's wall and placement, hidden like doors' wall fields, nothing to edit; no mockup); core `7ff02b1` (the six fields, and a midline's guide while a column is centred on it); CLI `7d23855` (columns through core's snapping); docs `5ceaff2` (harness `columns/`); the web needed no change (it draws core's guides); mobile has no canvas yet |
| 4 | Diagonals: the slanted round (G4), then run, rise and angles | L | Done 2026-12-21. G4 done 2026-12-21 (option B: the bend where a shared wall ends acts as its end; with it the squared corner, the closed step, drag stops and the shared face's snap): core `fac50b2`, `30f046e` (harness `diagonals/`). G37 (a G4 regression D11's survey found) done 2026-12-21: core `0960817`. Run, rise and angles (D11) done 2026-12-21: core `76a3b54`, web `32ec5ee`, `895b302` (only while a diagonal's length is open), `3140dfa` (the other lengths fade meanwhile), docs `fabd43c` (harness `d11/`) |
| 5 | Sill bands clear of openings | S–M | Built 2026-12-29, not hand-tested yet: core `9c14141`, web `c0e703b` (harness `sill-bands/`) |
| 6 | A drag's leftover (caps) | M–L | All built 2026-12-29, the last ones (list "Before the release", 4 to 8) not hand-tested yet. Agreed 2026-12-21 in units A to D (harness `leftover/`); unit A (the stub, names, corners) done, core `2119420`; unit B (the false question, a step that stays) done, core `ebe4e59`; a wall with a Split that never rejoined: done, core `df7c668`; names after a drag: done, core `cc4dfc7`; unit A's regression (the shared wall's side 0.5 m or more into its room and back left 0.2 m, or another name): done, core `668b69e`; unit C (a click on a covered stretch picks its wall; web and CLI) done, web `8ad77c1`, CLI `32e2d5c`; plaster on slanted walls and covered stretches done, core `d5bc2c0`; unit D (a wall dragged back past its start ends as if dragged there) with W3 sliding along the slanted wall: done, core `1357060`; W3's step in line with the next room's wall, done, core `e573e0a`; a short step dragged outwards, done, core `03d4b89`; the pull to the corner where a step closes, done, core `ccce075`; the slanted shared wall dragged past W3, done, core `3c06803`; the short wall W9 that appeared with W3 on that corner, done, core `9bad51d`; a widened shared wall dragged back (N3, option B; with it, rooms parted and joined in several drags): done, core `6391e8c`; next the slanted drags that still don't come back with the corner drags: unit 1 (drags of the same wall or corner in a row are one) done, core `3d6424e`; the pull back to a drag's start done, core `325d4df`; unit 2, the four pieces one drag leaves, done, core `9a98c1b`; four notes from its hand test (`building-plan-ui.md`, "Four notes from unit 2's hand test"): note 2 (a slight slant blocked the floor; a corner refused for a fraction of a millimetre) done, core `e798ff6`, `8389603`; W8 pushed left beside a slant, with a step where two shared walls meet at a bend, done, core `33db49f`; the corner at a slanted shared wall's other end, done, core `a3dd23d`; the wider check on more plans (mirrored, rotated, three rooms, a corridor, unequal thicknesses, an L-shaped room), run 2026-12-24: eight families (`building-plan-ui.md`, "The wider check, run"); of them 1, 2, 3, the step of 5 and commands that name their element wrongly done 2026-12-25, core `92af97c`, `5360cbb`, `5ab3222`, `e450a83`, `141b382`; next (the user, 2026-12-25) the geometry test suite in form0-core, below; then 4 with 6; then a rise or angle typed on a slanted W3 beside the bend, refused in 24 of 288 cases (older than the last unit; `building-plan-ui.md`, "The corner at a slanted shared wall's other end, built"), then notes 3, 4 and 1; the crash with answers (core `ae594c1`) and a corner dragged, saved and dragged back (core `3f017a9`): done and hand-tested 2026-12-28; a door slides with a turned corner: done 2026-12-28, core `3404458`; next: the list "Before the release" below |
| 7 | The small web items | S each | Agreed 2026-12-29, six of them, built and committed the same day, waiting for the hand test ("7. The small web items" below) |
| 8 | A3 (grid rounding): discuss, or stay held | S | Held since 2026-12-07 |
| 9 | 3D view (Plan, Front, 3D) | L | Approach agreed (2026-12-13); what it waited for is done; in a chat of its own beside chunk 6 (the user, 2026-12-24), probably in the release. 3D-1 to 3D-4 done 2026-12-24 on the local branches `feat/building-plan-3d`: core `d2f04a4`, web `f8e822c` (`building-plan-3d.md`); several storeys (3D-6) done, merged back 2026-12-24 (local); mobile's (3D-5) with chunk 11; not in the CLI preview, as Front |
| 10 | The release | M | After 1 to 8 (and 9, if before mobile); form0-exporter-ifc is published once the geometry engine work is done (the user, 2026-12-17) |
| 11 | Step 5, mobile | XL | Built before the release, 2026-12-25 to 2026-12-29, beside chunk 6 (`building-plan-mobile.md`), hand-tested on Android but for the last fixes (`building-plan-hand-tests.md` and the harness's `mobile/to-test-by-hand.md`). Left: the size of the app's bundle, Reform's native build, an iPhone |
| 12 | The localization phase | M | Not started; the user, 2026-12-30: "definitely something I'd like to address maybe after docs". The plan and the still-English list are in `localization.md` |
| 13 | The full docs review | M–L | Started 2026-12-30 in a chat of its own (harness `handoff-2026-12-30-docs-review.md`): the English pages read against the code (harness `docs-review-findings-2026-12-30.md`), the page map answered by the user the same day (the answers at the end of that file): the plan's pages split across Core, React and React Native, since each main section matches a package; a house on two floors for the screenshots and the templates' example, built (harness `docs-house/`) and in both templates since the same day (web `a74301e`, Expo `e12269d`, which now opens on it); React Native 0.79 as the minimum; what isn't hand-tested goes in too; the first two Core pages agreed by the user in their second draft, in a plainer voice and with how to start first (harness `docs-drafts/`), the other six the same day, and all eight committed in the docs in four languages (docs `57716d1`); React's page on plans in too (docs `e473a17`), and React Native's (docs `beb6eab`); then the measurement units, si and imperial (the user, 2026-12-30: harness findings, last section): the plan's fields take feet and inches since the same day (core `1a9d28f`, web `8dcf917`, waiting for a hand test); the terminal too (core `8ba207f`, CLI `126af0e`), and their own docs page is in (docs `a970f73`); the events page is in (docs `8ce0295`, 2026-12-31), React Native's minimum is 0.79, the three shared pages in Bindings are in (docs `bc4fb76`) and the page of `FORM()` is gone (docs `b0fa0de`, 2026-12-31); what's left is in the harness's `handoff-2026-12-31-docs-fixes.md`: its part 1 (what was wrong) is in (docs `ef5d951`), parts 2 and 3 (the functions, what was missing) are in (docs `175d9b5`, `03a5eb4`), part 4 (what's repeated) is in (docs `ad0f873`) with shorter READMEs (core `48c2a86`, web `2bafe23`, React Native `66f02ca`), `OFF` works as in Fulcrum (core `6170bbc`, docs `5c13d07`, the user, 2026-12-31), parts 5 and 6 (the BOT page, two pictures, the guide "Survey a house with a building plan") are in too (docs `c263de9`, `1cc6749`), so the whole map is done, in four languages, local and not pushed, and the two problems found on the way are fixed (`overrideValues` written in place, web `acc4414`, form0-react-native `8f1fcf1`; pages that scrolled sideways, docs `f57eb37`; 2026-12-31) (harness `prompt-2026-12-31-docs-events.md`, `handoff-2026-12-30-docs-writing.md`); the event functions keep a page each and all 19 events go in one table on their overview (the user, 2026-12-30); `form0 validate` checks the plan's own fields (cli `b7baf40`); what it covers is below (the user, 2026-12-17) |
| 14 | The phone app's size | S–M | Built 2026-12-30, not tried on a phone yet, below |
| 15 | A short piece of wall that can't be pushed out, on a slight slant | M | Built 2027-01-01 on the user's OK, not hand-tested yet: core `5f80d0a`, `b8bde4f`, below |
| 16 | Event code that shares functions | S–M? | Agreed 2026-12-31, not surveyed; form0-core, below |

## Before the release (the user, 2026-12-28: everything on this list, mobile apart, which has its own chat)

In the order agreed with the user on 2026-12-29 (the spike, 3, was found that day and comes first):

1. The sliding door: done 2026-12-28, core `3404458`.
2. The rare corner crash (`anchorNewEdges`): done 2026-12-29, core `ff64775`.
3. The spike that crash hid (the user, at its hand test): the point between two walls with different answers, dragged after its room was made wider, leaves a wall W9 at the bend on the other room's side, 3.9 cm at 0.2 m and 33 cm at 0.76 m. The two slanted sides should meet in one corner. Harness `corner-crash/spike.mjs`, `meet.mjs`. Done 2026-12-29, core `4be5d95`: the point has its counterpart in the other room, as a Split point does.
4. Edits that say "applied" and change nothing: note 3's Rejoin, the top part of a divided wall pushed out. Built 2026-12-29, core `fa66441`, `894295a`, not hand-tested yet.
5. The typed rise or angle refused in 24 of 288 cases. Built 2026-12-29, core `2320bf1`, not hand-tested yet.
6. A split free wall with one part removed can't be lengthened or turned (core `analyses/building-plan-commands.md`, "Known gaps"). Built 2026-12-29, core `0657c84`, not hand-tested yet.
7. No dot where W5.1 meets W5. Built 2026-12-29, core `a47d020`, not hand-tested yet.
8. Note 4's step on slants. Built 2026-12-29, core `e0009c9`, not hand-tested yet.
9. Sill bands (chunk 5). **Decided 2026-12-29 (the user):** one rule for doors and windows, the band stays one row over the wall and is cut at the opening, as the IFC export does; so the record keeps its shape. Surveyed the same day (`building-plan-ui.md`, "Keep sill-band material clear of doors and windows"); the user's answer the same day: a window still pushes its band, the question stays, the rest is cut. Built 2026-12-29, core `9c14141`, web `c0e703b`, not hand-tested yet. Note 1: **decided 2026-12-29 (the user), kept as it is**: W3.1 moved parallel slides along W3 and shortens it; back restores it.
10. A3, grid rounding (chunk 8): to discuss first, maybe after the release; it made slanted plans refuse edits when tried (2026-12-07, "S3"). **On hold, decided 2026-12-29 (the user)**, off the list before the release, until something needs exactly equal coordinates. A length typed as 2.63 is stored as 2.63 on a plan drawn square, and within 0.0005 mm of it where the plan has a slanted wall (`s3/typed-length-stored.mjs`). Measured that day on the suite's 800 saved floors (harness `s3/off-grid-saved-floors.mjs`): 6 % of the coordinates of rooms drawn square are off the grid, 77 % of rooms with a slanted wall.
11. The small web items (chunk 7), and the rest of mobile. The user, 2026-12-29: the small web items come right after the three questions (9 and 10), before the phone's test and the docs.
12. The docs: 3D view, canvas gestures, upgrade notes; the full review (chunk 13). Then versions and the release.
    The first three, and React Native with Skia, written 2026-12-29 (form0-docs-zudoku `9c0917b`, `0e77277`, four languages, local); the full review is left.

**2026-12-29, the user can't test for two or three days:** the work goes on on a local branch, `feat/building-plan-to-test`, in form0-core and form0-react, one commit per unit, not pushed. `experiment/building-plan-model` and `feat/ui-refresh` stay at the last state the user tried. When they are back they test in the order of the commits (`building-plan-hand-tests.md`); what fails is fixed or taken out, then the two branches move forward.

Checks for each: selected tests and suite parts, then the hand test; the full geometry suite only on specific occasions (the user, 2026-12-28).

## 1. Door swing

- **Decided** (`building-plan-ui.md`, "Data proposals"): two system fields on Door,
  `door_hinge_side` (left, right) and `door_swing` (inward, outward), both as seen from the room
  that holds the row; a missing value reads as right and inward. A door on a shared wall has a row
  in each room; core keeps the twin mirrored. Until then doors are drawn as a plain cut.
- **To align, with a canvas mockup first:** the symbol (leaf and arc, at what weight); how to
  flip each side on the canvas (Revit's two flip arrows, or a handle dragged along or across the
  wall, as Chief Architect; research in `ui-refresh.md`); the fields' labels and choices; Front
  and the 3D view; the IFC exporter (a door's operation type); whether a swing that hits a wall,
  a column or another door is a plan problem; double and sliding doors in or out of scope.
- **Why before the release:** adding the fields now changes no saved record.
- **Aligned 2026-12-17:** the fields as "Hinge side" and "Opens" (into or away from this room),
  defaults written, one swinging leaf now (kinds later), Front's elevation mark, IFC left/right,
  clashes later. Web refined and the CLI basic now; mobile's canvas later (its fields come with
  core).

## 2. Windows: how a window opens

- **Decided** (the user, 2026-12-17): windows get what doors got, almost the same way: the side
  it hinges on and the side it opens to, seen from the row's room, stored once and converted per
  room; drawn and flipped on the canvas; marked in Front; exported to IFC. Plus a third system
  field, the type: single sash or double sash.
- **To settle at its survey, with a mockup:** a double sash's hinge field (hidden, or kept and
  ignored); the defaults (type, side it opens to); the plan symbol and Front's mark for two
  sashes; what the hinge flip button does on a double sash; IFC (IfcWindow's partitioning, and
  the hand, which IFC keeps on a window type's or style's panel properties rather than on the
  window: to check against the spec, as for doors); other kinds (tilt-and-turn, sliding, fixed)
  later, as more type choices.
- **Why before the release:** as for doors, adding the fields now changes no saved record.
- **Surveyed 2026-12-17** (harness `windows/README.md`): IFC keeps the opening side in the
  placement, as for doors, but the hand only on a window type's (IFC4) or style's (IFC2x3) panel
  properties, never on the window; a double's hinge field can hide as the floor's conditional
  fields do (one contract exception). Nine points proposed, to align, then the mockup.
- **Aligned 2026-12-17:** no mockup (the user: very similar to doors); the door's lines for the
  sash and arc; Type "Single casement" / "Double casement"; the hinge field hidden on a double;
  defaults Single casement, Right, Into this room; IFC with the hand on a shared window type or
  style per kind.

## 3. Column placement against a wall

- **Proposed** (`building-plan-ui.md`, "Data proposals"): a single-choice system field on the
  column: flush inside, centred on the wall's midline, flush with the far face, or free. Core
  keeps the placement when the wall's thickness or the column's size changes (4b does part of
  this today).
- **Settled:** a corner column saves both walls, in the wall list's order (`column_second_*`);
  "centred" on a wall narrower than the column was settled at 4a-1 (it stands out of the wall on
  both sides); a canvas command to change the placement is not built (option B), and can come
  later without changing data.
- **Surveyed 2026-12-20** (harness `columns/README.md`): dragging into each placement and core
  keeping it (4b-2) are built; the field, the column's wall, changing it without a drag and IFC
  are not. Gaps: centring on a midline is caught only within ± a quarter of (column − wall); the
  CLI places and drags columns without core's snapping.
- **Decided 2026-12-20 (the user): option B.** Core writes the column's wall and placement into
  its row, hidden like doors' and windows' wall fields; nothing to edit, no canvas command, no
  mockup; plus the two gaps. An editable choice can come later without changing data.
- **Done 2026-12-20:** core `7ff02b1` (the six reference fields; gap A, a midline's guide while
  a column is centred on it); CLI `7d23855` (gap B, columns through core's snapping: placement,
  midline guides, standing in a wall, Alt); docs `5ceaff2` (the row in "What a saved record
  holds"). All hand-tested by the user.

## 4. Diagonals

- **Started 2026-12-20** with the slanted round, surveyed first, then proposed and aligned
  before code (harness `handoff-2026-12-20-diagonals.md`).
- **Surveyed 2026-12-20** (harness `diagonals/README.md`): reproduced on HEAD. Only the plan whose
  shared wall leans down towards the Bedroom's own wall fails: the Bedroom's bottom side bends
  6.8° exactly where the shared wall ends, so a push slides that bend 2.5 m along the Bedroom's
  W3 (a new W3.3 with the shared wall's answers) and the drag back steps instead (a 0.3 m W3.2,
  W3 left 0.47 m). The drags the other way refuse there (the slide would cut the Shared door or
  pass the Bedroom's right wall). Proposed: "returns" as outline, corners, rows and answers; the
  bend acts as the shared wall's end (a return, as on a square plan), recommended over making
  the drag back slide too. Chunk 6 is a different cause; the sweep found three of its cap
  leftovers (square plans too), recorded there.
- **Aligned 2026-12-20 (the user):** the seven points as recommended, option B; W3's own drags
  step at the bend too; core only.
- **Implemented 2026-12-20, waiting for the hand test:** pushed into the Bedroom, its end returns
  along Room 2's west wall (x 2.8) and W3 stays; the drags the other way apply, with a 12 mm notch
  on Room 2's west wall line (x 3); W3 steps at the bend; every wall of the three plans dragged
  out and back returns, with answers too. Two kinds of leftover remain, both on HEAD and both
  chunk 6: the cap leftovers, and, with answers, a 12 mm piece at the shared wall's other end
  after a 0.1 m push. Corpus and item 3's replay unchanged. A short drag (2 cm) slides the bend
  along W3 as before, until the slide would pass Room 2's wall. Hand-tested 2026-12-20: works.
  The user decided the second and third findings below are fixed inside G4 before the commit. Two
  more are fixed with them (aligned 2026-12-20): the 12 mm W3.3 left when the Bedroom grows (its
  corner squares up), and W3 dragged up then down past its start, which slides along W3.1 (the step
  closes at the bend). The Alt hold gets its own commit. All implemented 2026-12-20; hand-tested
  again 2026-12-21: works. **Done 2026-12-21:** core `fac50b2` (G4 with the squared corner, the
  closed step and the drag stops), `30f046e` (the shared face's snap: no Alt needed). The public
  docs need no change ("Alt bypasses snapping" still holds). Findings from the page, all fixed:
  - The Bedroom's own shared wall into Room 2 needs Alt, because the snap holds it (on the square
    plan too).
  - A drag back that misses its start by under 0.15 mm is refused (on the square plan and HEAD
    too). The web's point rounding can cause it.
  - On the slanted plan, a drag back that leaves the notch's return 0.15 to 4.5 mm long is
    refused (only reachable with Alt).
- **First, the slanted round (G4, `building-plan-ui.md` "G4, diagnosed"; done 2026-12-21):** a
  slid corner dragged out and back didn't return. Typed run and rise drive the same corner moves, so this
  comes first; the drag's leftover (6) is diagnosed alongside.
- **Next (2026-12-21), typed on the canvas (D11):** a diagonal's run and rise (its two right-angle
  projections) and its angle, for room walls, free walls and beams. Today only a diagonal's true
  length can be typed. One combined core command (a corner move and a parallel move today).
- **Decided (2026-12-21):** run and rise are along the plan's x and y, for all three kinds.
- **Survey:** done 2026-12-21 (harness `d11/README.md`; `building-plan-ui.md` "D11"). Found G37,
  a G4 regression: on the c1 plan the Bedroom's slanted W3.1, typed with its default end kept,
  keeps its length and steps W3 instead. Decided 2026-12-21: G37 first, as its own unit (the bend
  never moves for a typed length; a guard refuses a typed value not reached), then D11's mockup.
  G37 built, hand-tested and committed 2026-12-21: core `0960817`.
- **To align, with a mockup:** where the run, rise and angle pills sit and how the projections
  show, which end stays (T3's kept-end rule, from the earlier survey, belongs here), how a typed
  angle is measured (from which wall, which way). Mockup made 2026-12-21
  (https://claude.ai/artifact/DeMswAHfwn8159GZHGn13v; `building-plan-ui.md` "D11" lists the 14
  points and the recommendations). **Aligned 2026-12-21:** the user agreed to all 14
  recommendations (A1 triangle from the kept end; T3 ends; a typed run keeps the rise and the
  reverse; the angle from the run, 0° to 90°, keeping the length; 0 straightens; whole sides only;
  room sides, free walls and beams, a wall-to-wall beam read-only; web only, the CLI preview
  without typed lengths and the docs saying so, mobile with step 5; one core command by ids).
- **Build plan, decided 2026-12-21:** `set_length` takes one of `length`, `run`, `rise`, `angle`;
  core runs a typed run, rise or angle as today's two edits (`set_length` along the side, then
  `move_corner`) in one preview, with no `derive/` change. Units: core's command (tests first),
  then the web's triangle and pills, one hand test, separate commits, then the docs.
- **Built, hand-tested and committed 2026-12-21 (core `76a3b54`, web `32ec5ee`):** the core unit (`slope.js`,
  `slope-commands.js`, the session's chain, turn first else slide first; a free wall's whole
  length, not its chain's, decides) and the web unit (`slope-lengths.js`, `draw/slope-triangle.js`,
  `LengthEdit`'s measure, the field's tag; the pills slide clear of the side's own lengths).
  Core 1247 (1245 pass, 2 todo), web 742, CLI 375, mobile 205. `building-plan-ui.md` "D11".
- **Done 2026-12-21.** After the hand test (a selected diagonal with a door read packed): the
  triangle shows only while the diagonal's length or one of its values is open, the room or a row
  selected (web `895b302`), and the other lengths fade to 30% meanwhile, the ones the typed value
  changes at full (web `3140dfa`). Docs: the CLI live-preview page says the preview draws no
  lengths, so none can be typed there (form0-docs-zudoku `fabd43c`, four languages). Found: the
  Italian live-preview page was behind by two paragraphs (refusals and problems; doors and
  windows), from earlier units; backfilled (form0-docs-zudoku `1f9e647`). Next: chunk 5 (sill bands), or chunk 6 (a drag's leftover).

## 5. Sill bands clear of openings

- **Proposed** (`building-plan-ui.md`, "Data proposals"): one rule for doors and windows (today
  doors have an exception); the clear opening stays open, contact at the sill or jamb allowed;
  one full-span band whose solid is cut at the opening (as the IFC export does) or separate band
  extents; the same rule in validation, the editor's preview and the export.
- **Built 2026-12-29** as one full-span row, cut (`building-plan-ui.md`, the same section, "Built").

## 6. A drag's leftover

- `building-plan-ui.md`, queue of 2026-12-01, item 3: a drag's leftover that ends as caps can't
  be clicked (caps have no row); caps should follow their source wall's drags; candidate: a click
  on a cap selects its source wall. A core design round.
- Reproductions found by the G4 survey's sweep (2026-12-20, harness `diagonals/README.md`,
  `probe-g4-sweep.mjs`), each a wall dragged out and back that leaves a cap where a wall was: the
  example's top-left Bedroom's right wall W2 +0.1 m and back (the bottom-right room's top wall W5
  comes back 2.9 m, a 0.1 m cap at its left end; square plan); its W3 +0.1 and back the same; on
  the G4 c0 plan the bottom-right room's left wall W8 +0.3 and back (W8 0.2 m short).
- With answers (G4's implementation, 2026-12-20, `probe-g4-sweep-answers.mjs`: W3 brick, W3.1
  concrete), more leftovers come back as walls of their own instead of caps, all on HEAD too. On
  the c1 plan, the shared wall pushed 0.1 m into the Bedroom and back leaves a 12 mm W5.1 at
  its other end (the Bedroom's corner with W2; a `todo` in core's
  `building-plan-derived-oblique-rounds` test). On the square plan, the Bedroom's W2 −0.3 m and
  back leaves a W3.2 with W3.1's answer in both rooms. The sweep's full list:
  `sweep-answers-change.log`.
- **Surveyed 2026-12-21** on core `76a3b54` (harness `leftover/README.md`; `building-plan-ui.md`,
  "A drag's leftover, surveyed"): all of the above reproduced, five causes, a proposal of seven
  points. Agreed the same day in units A to D, keeping the diagonal work as it is.
- **Unit A done 2026-12-21** (hand-tested): core `2119420`.
- **Unit B done 2026-12-21** (hand-tested), core `ebe4e59`: no false question (38 to 0 in the
  sweep), and a step stays when the shared wall moves. Next: a wall with a Split
  that never rejoins a neighbour (found there, its own small item), C, D, the corner drags.

**The geometry test suite (agreed as the next unit 2026-12-25; to survey and plan).** Today form0-core has 1483 plan tests, run by `npm test` and in CI. The wider check (ten plans in eight turns, 8,968 single drags and 37,966 pairs), the older sweeps, 560 recorded drags and the
773 distinct existing floors live only in the local harness, which is not under git, and a change shows only when someone compares two logs. Proposed: a selection inside `npm test`; the whole in `npm run test:geometry` (about 25 minutes today, on one lane), with the drags refused today kept in a
list, failing on a new refusal or a changed result; the floors cut from 518 MB to the distinct ones (22 MB before compressing). To decide: how large the quick part is, whether the full one also runs in CI, where 22 MB go, and what counts as a changed result.
**Done 2026-12-26, in five units: 1 (single drags, the quick part, the command; core `af6c1a0`), 2 (pairs; core `07f3499`), 3 (Splits, walls with different answers, long drags; core `99feb0c`), 4 (saved floors, recorded drags; core `10b31f9`) and 5 (GitHub runs it, the suite's docs; core `5c3c9fe`)** (`building-plan-ui.md`, "The geometry test suite, surveyed"): quick part 978 drags, about 32 s; the full run about 35 minutes on one lane; the floors are 0.23 MB compressed. On GitHub it runs after a merge into `main` and by hand, never on pull requests (the user, 2026-12-26); not seen there yet, as nothing is pushed. Next in chunk 6: the crash with answers.

## 7. The small web items (before mobile copies them)

A read-only length's tooltip per reason; Split starting on the selected wall; pills avoiding
other pills and the room's name; arrow-key nudges; "Room 2 changes too" in the status line;
Shift on a beam's or free wall's end; `interaction.js` split; the 700 px dialog path keeping its
first part against Cancel (`dialog-path.jsx`); a loading state for the template modal (later,
the user).

**Agreed 2026-12-29 (the user), one commit each, in this order:** the read-only length's tooltip per reason; "Room 2
changes too"; Split starting on the selected wall; the room's name clear of the lengths (pills avoid each other
already); Shift on a beam's or free wall's end, level or plumb; the dialog path at 700 px. Left out: arrow-key nudges,
the template modal's loading state, the `interaction.js` split ("no need to split for now"). None may slow a drag
(the user; the search for a room's name did, core `9ec2b37`, `479994f`): the name looks for a place clear of the
lengths at rest only, "Room 2 changes too" is worked out for a typed value and at the release, a length's reason on
hover. Measure with the harness's `mobile/drag-survey/in-a-row.mjs` before and after.

**Built 2026-12-29**, all six, on `feat/building-plan-to-test`: core `680194a`, `cb7da91`, `b4a0647`, `8ecdf78`,
`0f31fbd`; web `a93d4ac`, `9400009`. A drag's step costs what it did. How each is made: `building-plan-ui.md`, "The
small web items"; the steps to try them: `building-plan-hand-tests.md`.

## 9. 3D view

Agreed (`building-plan-ui.md`, "3D view: approach and units"): view only, a room and a floor,
from core's live geometry, Three.js on the web loaded on first use, triangles made in core so
mobile draws the same. Units 3D-0 (alignment with a mockup) to 3D-5 (mobile). Door swing and the
diagonals, which it waited for, are done; probably in the release before step 5. In a chat of its
own from 2026-12-24, logged in `building-plan-3d.md`. 3D-5 is done with all of mobile (chunk 11);
the CLI preview shows no 3D, as it shows no Front (the user, 2026-12-24).

## 10. The release

Three long-lived branches merged (core and CLI `experiment/building-plan-model`; React, mobile
and both templates `feat/ui-refresh`; IFC exporter and docs `development`), packages published,
the web template on main, the commands an AI can call documented. Each outward step confirmed.

## 11. Step 5, mobile

Everything web-only since the bands, on mobile: the bands' drawing, Front, the click option,
"View only", the header path, typed lengths (step 4), Shift moves, select-then-add (3b), the
canvas's message stepping, the plan's problems with the floor's Save held, door swing and
diagonals once done; "+ Add" settled (open question 4).

In a chat of its own for all of mobile (the user, 2026-12-24), which also takes:
- **3D on mobile** (3D-5): done 2026-12-28, `building-plan-3d.md`. What is left on the phone: the end of
  `building-plan-mobile.md`.
- **Not the web canvas at a phone's width** (the user, 2026-12-28: "since we have form0-react-native I don't think we
  want to make form0-react mobile responsive for now"): the web's plan editor is for computer and tablet screens, and
  form0-react's README says so. A plain form opened in a phone's browser goes on working as it does. Known there, and
  left: the status line in a narrow column over the plan, Front and 3D (`plan-status.css.js`,
  `maxWidth: calc(100% - 220px)`); a name near the 3D view's edge cut off.

## 13. The full docs review

At the end of the geometry work. Noted by the user (2026-12-17):
- **Restructure the plan's docs.** `core/fields/containers.mdx`'s BuildingPlanSection is a wall of
  text, out of balance with the short summaries of the other containers. Keep a summary there and
  move the rest to dedicated sections in Core, Bindings / React and Bindings / React Native,
  including how the canvas works, with screenshots.
- **Starter apps:** check whether their section needs anything on the plan too.
- Also found along the way: the Italian CLI live preview page (`it/cli/local-development/live-preview.mdx`)
  has lagged since 2026-10-31 (no refusals paragraph, no doors or windows sentence); FormRenderer's
  `buildingPlanLockedSelection` prop is documented nowhere (windows' `buildingPlanWindowSwing` is,
  2026-12-20); the canvas gestures
  (opening handles: the middle moves, an end resizes, a click edits nothing) are documented
  nowhere; the IFC exporter README's line on the CLI's migration is out of date.
- Exporters: a BOT page (`form0-exporter-bot`, `form0 export bot`) later, at the user's word.

**Written before it, 2026-12-29** (form0-docs-zudoku `9c0917b`, `0e77277` on `development`, not pushed), where the
plan's docs are now, so nothing is moved yet: in `core/fields/containers.mdx` "Plan, Front and 3D" and "Work on the
canvas" (what each entry edits, mouse and fingers, typed lengths, shortcuts); `buildingPlanLockedSelection` and
`buildingPlanGLView` in the two FormRenderer tables; Skia and `expo-gl` in React Native's install and troubleshooting
pages; an upgrade note for React 19, React Native 0.78 and Skia 2.6. Only what was hand-tested is in. Left for the review:
- The small web items and sill bands, now without waiting for their hand test (the user, 2026-12-30): why a length can't be typed, "changes too", Split on the
  selected wall, Shift on a beam's or free wall's end.
- The upgrade note's date and version, at the release, with the two that wait already.
- The Italian, French and Spanish upgrade notes link to the English `/core/form-commands` (from `51d4b0e`).
- Skia 2.6 comes with Expo SDK 56 and later (Expo's list, 2026-12-29: SDK 55 has 2.4.18, 56 and 57 have 2.6.2, 58 has
  2.14.0). An app on an older SDK, Reform's included if it is, has to go up first.

## 14. The phone app's size

Measured 2026-12-30 on the Expo template's own app, exported for Android as it ships (harness `mobile/bundle-size/`, its README has the
table): 8.13 MB compiled, 3.21 MB gzipped. The 13.4 to 14 MB noted before was the test page, with its test plans and tools. The native
part (Skia, `expo-gl`) isn't measured: it needs a native build.

- **The icons:** `lucide-react-native` brings all of its 1,600 files for the 35 or so icons form0-react-native uses. Without the others:
  6.28 MB, 2.87 gzipped. No path to a single icon works in every version our peer range allows (`>=0.300.0`), so form0-react-native keeps its
  own 40 (`src/icons.js`), drawn the same, and no longer asks for the package. Another one is a line or two there.
- **A smaller entry of form0-core for frontends:** the main one also exports the form's commands and session, the AI's authoring and the
  calculation editor. With the icons: 5.74 MB, 2.63 gzipped.
- **Built 2026-12-30** (the user: "let's do the size cuts first"): form0-react-native `3d98ba2` (icons), `c5ef0f7`; form0-core `4fbf7f5`
  (`form0-core/runtime`); the Expo template `29c1182` (its two icons from their own files), each on `feat/building-plan-to-test`. The
  template's app: 8.13 to 5.77 MB compiled, 3.21 to 2.64 gzipped.
- **Nothing left form0-core:** the form commands and the AI's authoring stay in the main entry with every name it had, for web and
  mobile. The user plans to use them in Reform: importing them from `form0-core` is enough, and they need nothing of Node's. Two things
  aren't there: the talk with a model (prompts, providers), which is form0-cli's (`src/ai/`), and commands on the form open on the screen
  (form0-core `analyses/building-plan-commands.md`, "Left for later"), which need a small connection in form0-react and
  form0-react-native.
- **The web needs no cut:** Vite leaves the unused out by itself. In the web template's app Lucide is 54 small files, 26 kB before
  minifying, and the commands and the authoring aren't there.
- **Later, by the user** (2026-12-30): the talk with a model and commands on an open form, for Reform; its mobile app goes up to Expo, probably
  SDK 59, before its release; its web's Vite and React are still to see.
- **Reform's mobile app** (read, not changed): on Expo SDK 55, so it goes to 56 first, for Skia 2.6; and it imports its own icons from
  `lucide-react-native` in 16 files, which ships them all until each comes from its own file.
- **Found:** React Native 0.78's Metro reads a package's `exports` only with `resolver.unstable_enablePackageExports: true`; from 0.79 it
  does by itself (metrobundler.dev). form0-react-native imports form0-core's entries that way since the plan's canvas, so on 0.78 it needs
  that line, or the minimum goes to 0.79: the user's decision.
- **Not proposed:** Expo's tree shaking gets nearly the same (5.63, 2.60) with no change of ours, but Expo calls it experimental and each
  app has to turn it on.

## 15. A short piece of wall that can't be pushed out

Found 2026-12-29 beside "The edits that go wrong" (`building-plan-ui.md`, "Found with it, not surveyed"): on a slight slant (the shared
wall's right end 0.1 up, or 0.6), a room's corner dragged 0.1 along it leaves a 10 cm piece of wall that can't be pushed out at any
distance, "The wall would run into Bedroom (room 2)". Older than that unit. Harness `edits-go-wrong/other-reason.mjs`. A change here can
move walls: the whole geometry suite before its commit, the user told first.

Surveyed 2026-12-31 (`building-plan-ui.md`, "A piece of wall beside another room's that can't be pushed out"; harness `short-piece/`): any
length, not only short. Proposed: a push refused today is tried again with the other room giving way.

Built 2027-01-01: the user agreed to it, worried about adding exceptions, and allowed the full geometry suite. It is one more way in the list
of ways a refused edit is tried again; a push that goes never gets there. Two older faults found on the way are fixed at their source
(core `5f80d0a`). What would need special rules of its own is left refused: `building-plan-ui.md` has the count.

## 16. Event code that shares functions

Agreed by the user 2026-12-31, as a piece of work of its own in form0-core; came up with `OFF` (core `6170bbc`). In Fulcrum the whole
script runs once, so a handler can call a function written at the top, and read a `const` there. form0 compiles each handler alone:
such a function can be given to `ON`, `OFF` and `MESSAGEBOX`, and calling it throws "can't be called here" (`src/engine/event-source.js`,
`standInFor`). To survey, then a proposal: what a handler sees from the top, in the three security modes and on Hermes. Rows stay as
they are (an open row has its own copy of the code, as it can only write its own answers): the user agreed to that too. Harness
`prompt-2026-12-31-shared-event-functions.md`.

Surveyed 2027-01-01 (harness `shared-functions/`, with a trial on a copy of core; no code changed yet):

- **Today.** The code runs once, when the form opens, and keeps each handler's source. An event compiles that source alone, with the
  fields as they are then. The same in the three security modes, which check the whole code when the form opens.
- **Fulcrum** (`runtime.coffee` in their public `fulcrum-expressions`): the script runs once per open record and its handlers are the real
  functions, so they share everything; `$field` stays current through `with` and `eval`. Hermes refuses `with`, and its `eval` can't
  see the code around it, so form0 can't do it that way.
- **Proposed.** The same result another way: when the code is read, `$field`, `event`, `SETVALUE` and the like are rewritten to look up the
  event being run, and the handler itself is called. Functions and constants at the top, a handler made by another function and
  a question's function then see what is around them, as in JavaScript. The stand-ins of `6170bbc` go away.
- **A variable at the top** keeps its value while the form is open, as in Fulcrum. Not saved with the record; an open row has its own; an
  event that fails doesn't take its change back. On Save the record and its rows are checked by a fresh copy of the code, so there it
  has its first value (today an `OFF` in a handler is lost there too). To say in the docs, with a warning for a validation that reads
  a variable changed elsewhere.
- **Mistakes.** At the top: no handler runs and each event says why, as today. In a function: only the events that call it fail. A const
  that is changed: "Assignment to constant variable." A row's field read from the main form by a shared function: refused when it is
  read, as `$amount is not defined`; to be given the same words as in a handler.
- **Changes for an existing form.** A function at the top wins over one of the same name in `helpers`, where today the helper wins
  inside a handler. Every event of the starter forms answers the same (3,408, of which 688 do something).
- **Found on the way**, to fix with it: a function named in capitals (`function VAT(x)`) stops all the form's events ("Unknown
  builtin function: VAT"), in the trusted and safe modes; event code with several statements on one line doesn't run.
- **Not checked**: on a phone. Hermes' compiler takes the rewritten code.

## Later, not placed

- Objects in a room (a boiler): to rework, then a command that adds one (the user, 2026-12-30: "I want to
  specify the coordinates where to add them"). Today they are rows in a room's list, with a place in
  `object_x`, `object_y`, and no command adds one, so an AI can't either.
- A Bluetooth laser meter feeding the length pill (typed lengths stay source-agnostic).
- Small, any time: see `building-plan-ui.md`, "Next (queue, updated 2026-12-01)", the
  "Small, any time" and "Deferred" lines.
