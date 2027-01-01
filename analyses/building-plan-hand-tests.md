# Building plan: hand tests waiting for the user

What is built but not yet tried by hand, committed or not (each unit says which). The user asked for this list on 2026-12-26, when they couldn't test. A unit leaves it once the user says it passes (its section in
`building-plan-ui.md` then says "hand-tested"); if it fails, the commit named here is the one to fix or revert. Nothing here is pushed.

From 2026-12-29 what waits is on the local branch `feat/building-plan-to-test` in form0-core and form0-react (the user can't test for two or three days). The branches they tested, `experiment/building-plan-model` and `feat/ui-refresh`, stay as they were. Test from the top: the order is that of the commits.

The phone's and the web's touch work has a list of its own, kept by its chat: harness `form0-building-plan-20261102/mobile/to-test-by-hand.md`.

## The page

From `.local-test-harnesses/form0-ui-refresh-20261116/`, then open the links below:

```bash
FORM0_UI_PREVIEW_PORT=4180 bash ../form0-building-plan-20261102/leftover/checks/when-quiet.sh taskset -c 0-3 nice -n 10 node preview.mjs
```

It takes form0-core as it is when it starts: start it again after a change there. A report is easiest with "Save state" (top right).

## Waiting

The phone's and the touch work's list is the one named above.

### The edits that go wrong, 1 to 3 (core `fa66441`, `894295a`, `2320bf1`, `0657c84`; committed 2026-12-29, not tried)

In one sentence: four edits that were refused, or said nothing and changed nothing, now do what was asked.

The page: <http://127.0.0.1:4181/?form=plan&locale=en> (to start again first: "The page", with port 4181). Press View, then double-click the room on the plan, and zoom out twice. Reload before each part.

**A. Rejoin** (`fa66441`). Open the page with `&state=state-corner-crash.json`, the top-left Bedroom.

1. Drag its right wall about 0.3 m to the right. The bottom wall now has a point where W3.1 ends and W5.1 begins.
2. Rejoin (J), click that point: it asks which material to keep. Before: nothing happened, and nothing said so.
3. Choose "W3.1: concrete": W5.1 is gone, W3.1 reaches the corner. Undo: as after step 1.

**B. A short part pushed out** (`894295a`). The page without a state, the bottom-right Bedroom.

1. Split (P): double-click its top wall about 0.5 m right of where the other room's right wall meets it.
2. Select (S), drag that short part (W5.1) up about 0.5 m. Before: "The wall would run into Bedroom (room 1)".
3. Drag it back down: as after step 1. (Up to about 0.3 m it stays where it is: the pull of its own line, as for the whole wall.)

**C. A typed rise** (`2320bf1`). `&state=state-slanted-c1-w5.json`, the top-left Bedroom.

1. Drag its bottom-left corner down about 0.4 m.
2. Click the length of the slanted wall that starts there (W3, about 3.00), Tab twice to the rise, type 0.1, Enter. Before: "This length can't be reached by moving this end".
3. The same with 0: that wall is level again.

**D. A free wall split, one part removed** (`0657c84`). The page without a state, the top-left Bedroom.

1. Wall (W): click left of the room's middle, then right of it. Split (P): double-click the new wall's middle.
2. In the Walls list, remove W9.1. Then drag the free end of W9 to the right and down. Before: "Keep this split portion parallel while moving it".

### The edits that go wrong, 4 and 5 (core `a47d020`, `e0009c9`; committed 2026-12-29, not tried)

In one sentence: a wall that ends beside another has its dot, and a corner at the end of a slanted wall slides along that wall, so the room beside gets no step.

**E. The dot** (`a47d020`). `&state=state-three-rooms.json`, the Kitchen (bottom left).

1. Drag its top-right corner up about 0.5 m. On its right wall a dot stands where the short W5.1 ends, in line with the top of the wall that comes in from the right. Before: no dot.
2. Rejoin (J), click it: "Another wall ends between these portions, so they can't be rejoined." Before: "These portions no longer meet".

**F. The corner** (`e0009c9`). `&state=state-slanted-c0-w5.json`, the top-left Bedroom.

1. Drag its bottom-right corner to the right, along the slanted wall, about 0.6 m: it stays on that wall's line, and the wall below has no step.
2. Undo. Drag it level to the right, about 0.9 m: it follows the wall at first, then goes level and stays level.
3. Drag it back: it lands where it was, and the plan is as at the start.

On the Pixel, E and F again on plans drawn there: the steps come with the phone's test.

### Sill bands cut at windows (core `9c14141`, web `c0e703b`; committed 2026-12-29, not tried)

In one sentence: a sill band is cut at a window that reaches into it, as at a door, and no longer blocks Save.

The page: <http://127.0.0.1:4181/?form=plan&locale=en&state=state-sill-bands.json> (every wall has a sill band from 0.75 to 0.90; W1 has two windows with their sills at 0.90). Press View, then Ground floor. Reload before each part.

**A. The band raised into the windows.**

1. In the floor's "Ring beam and bands", type 0.85 in "Sill band underside". It asks: "Openings in the way". The buttons are "Fit the openings", "Cut the band" and "Cancel". Before, the second one was "Keep them, I'll fix them".
2. Press "Cut the band". The band is at 0.85 and Validation stays at 0. Before: two problems, and Save blocked.
3. Open Rooms, the top-left Bedroom, Walls, W1, Beams, Sill band, and look at Front: the blue band has a notch under each window.
4. Reload, step 1 again, "Fit the openings": both windows' sills go up to 1.00.

**B. A window lowered.** Rooms, the top-left Bedroom, Walls, W1, Windows, Window 1.

1. Type 0.6 in "Sill height". W1's band goes down with it, to 0.45, under Window 2 too: as before.
2. Reload. Type 0 instead: the band stays at 0.75 and is cut at Window 1, with no problem. Before, it went under the floor and blocked Save.

**C. The plan.** On the floor's plan open Show and turn Bands on. The white dashes stop at both sides of the door; before, they went across it. The thin dashed line in the middle of the door is its threshold. Under the windows the dashes go on: the band passes below them.

### The small web items (committed 2026-12-29, not tried)

In one sentence: six small things on the plan, each on its own.

The page: <http://127.0.0.1:4181/?form=plan&locale=en>. Press View, then Ground floor, then View, and open the top-left Bedroom. Reload before each part.

**A. Why a length can't be typed** (core `680194a`).

1. Split (P), double-click the top wall about 2 m from its left end, then Select (S).
2. Click the left part of that wall and put the pointer on its value, 2.00 or near it: "Can't be typed: it ends at a split point, which stays where it is". Before, every such length said the same sentence, "this length follows from the rest of the plan".

**B. Another room changes** (core `cb7da91`, web `a93d4ac`).

1. Drag the bottom wall down about 0.4 m from its part on the right, the one shared with the room below. While dragging the status line is as usual; let go: "… · another Bedroom changes too". Press anywhere: it is gone.
2. Undo. Click the 3.00 on the right side, type 3.5: it is said already while you type. Before: nothing said so.

**C. Split on the selected wall** (core `b4a0647`).

1. Click the top wall, then Split: the mark is in its middle and the field open on 2.50.
2. Type 1.2, Enter: split there. Before: Split only waited for a click.
3. The same on the bottom wall's part with the door: the mark starts beside the door.

**D. The room's name** (core `8ecdf78`).

1. Zoom out four times, to about 40%. Click the bottom wall's left part: the name "Bedroom" goes to the top left, a little smaller. Before: "5.00" stood on it.
2. Drag that wall: the name stays where it is until you let go. Press on nothing: it is in the middle again.
3. On the Pixel, in a small room, select its walls one by one: the name is readable, and a drag is as quick as before.

**E. Shift on an end** (core `0f31fbd`).

1. Beam: drag from left to right and a little down, then hold Shift: it goes level at once, and lets go with the key. The status line says "Shift horizontal or vertical".
2. Select it, drag its right end down with Shift: it stays level. The same with a free wall (W).

**F. The dialog's path** (web `9400009`). Open Walls, W1.

1. Make the window narrower slowly: the path goes from whole to "Floors › … › Walls › this entry", then "… › Walls › this entry", and no part is cut on the way (only below about 480 px).
2. If Windows is scaled to 125% or 150%: in a wide window the path is whole. Before, it could stay at "… › Walls › this entry".

### On the phone: what Front says (form0-react-native `4932d1f`, committed 2026-12-29, not tried)

In one sentence: tapping Front on a floor always says where Front works.

On the Pixel, the page as for the other phone tests.

1. Open a floor and tap Front at once, as soon as the switch is there: "Front: open a room's or a wall's entry, or one of its doors, windows or beams" stays for about four seconds. Before, tapped in the first instant, it could vanish at once.
2. Say it again, then tap Plan or 3D: it goes.

### On the phone: the icons (form0-react-native `3d98ba2`, `c5ef0f7`, form0-core `4fbf7f5`, committed 2026-12-30, not tried)

In one sentence: the app is smaller, and nothing looks different.

On the Pixel, the page as for the other phone tests: open a form and a plan, and look at the icons (Cancel and Save, a list's arrows, the plan's tools, Show, undo and redo, the bin). All are there, as before.

### The example house in the templates (web template `a74301e`, Expo template `e12269d`, committed 2026-12-30, not tried)

In one sentence: the Building Condition Survey opens on a house of two floors, on the phone too, where it opened empty.

1. The web template: open Building Condition Survey, then Building layout. Two floors, Ground floor and Upper floor 1. Look at both in Plan and in 3D. (The longer list is in the template's `docs/starter-schema-review.md`; its steps for the plan were walked by a script on 2026-12-30.)
2. The phone: the same. Is it quick to open, and to go from one floor to the other?
3. The phone: fill in the required answers and submit. Then open the survey again: it starts from the house, not from what you saved.
4. Is the house too much for someone who sees a plan for the first time? The column, the beam and the short wall in the kitchen can go.

### The keys while the plan asks something (core `8cf539e`, web `6a2e286`, committed 2026-12-30, not tried)

In one sentence: while the plan asks something, Esc keeps the plan as it was and nothing under the question can be saved; a length you typed is no longer drawn over the question.

The page: <http://127.0.0.1:4181/?form=plan&locale=en> (start it again first). Press View, then double-click the top-left Bedroom.

1. Click the 5.00 at the top of the room, type 3, Enter. The plan asks: "Shared door no longer in the plan". The room is drawn 3 m wide with its lengths on it. Before: the field with your 3 stayed on top of the drawing.
2. Alt+S, then Alt+Q: nothing happens. Before: Alt+S saved the room with the question still open, and Alt+Q asked about unsaved changes on top of it.
3. Esc: the question goes, the room is 5 m wide again and still open, and the field is back with your 3, to change it. Before: Esc did nothing. Esc again closes the field.
4. Once more with 3, and "Shared door removed": the room is 3 m wide, and no field flashes. Undo.

### A plan's fields in feet and inches, and typing in them (core `5d21934`, `1a9d28f`, `8ba207f`, `6f2d083`, web `8dcf917`, form0-react-native `bd22dfa`, CLI `998d272`, `126af0e`; committed 2026-12-30 and 31, not tried)

In one sentence: a number typed in a plan's field is no longer rewritten under your fingers, and in a form in feet and inches the fields take and show `8' 10"` and `4 7/8"`, as the drawing does.

Start the test page again first. The CLI's commit is on a local `feat/building-plan-to-test` of its own.

**A. In feet and inches.** <http://127.0.0.1:4181/?form=building-condition-survey&state=state-house.json&units=imperial&locale=en>. Press View, double-click the Living Room, then double-click its top wall (W1), to the right of its middle.

1. Height is `8' 10 5/16"` and Thickness `11 13/16"`. Before: 8.86 and 11.8.
2. Height: type `8' 10"`, Tab: it stays `8' 10"`. Before: 810.
3. Thickness: type `4 7/8`, Tab: `4 7/8"`. `4.875` gives the same. Before: 5.
4. Thickness: type `abc`, Tab: "Not a length: type it like 4 1/2"" under the field, and the wall doesn't change. Type `12"`, Tab: the message goes.

**B. In metres.** The same page with `&units=si`, the same wall. Thickness: type `62.55`, Tab: each digit stays as you type it, then `62.5`. Before: 635. Then 300 again.

**C. On the phone**, a form with `measurement_system: 'imperial'`: the same texts in a floor's fields, on the whole keyboard; the iPhone's curly quotes are read too.

**D. Any other number field** of the form is as it was.

**E. In the terminal.** From form0-cli, on a form with a plan and `measurement_system: 'imperial'`:
`NODE_OPTIONS="--import <harness>/s4/local-core.mjs" node bin/form0.js form fill <form>`. Then `add floor floor_name=ground_floor`,
`add room --rectangle 0 0 12' 6" 10' 0"`, `inspect #2`: `12' 6" × 10' 0", 125 ft²`. `set #3 wall_thickness 4 7/8`:
`7 7/8" → 4 7/8"`. Before: 12.5 × 10 ft, and 4 7/8 refused. In a form in metres `set #3 wall_thickness 12.5` is 12.5 mm, before 13.
`set #3 wall_thickness 12.5mm` and `1.25cm` give the same.

### Override values written in place (web `acc4414`, form0-react-native `8f1fcf1`; committed 2026-12-31, not tried)

In one sentence: an application that writes `overrideValues={{ … }}` in its JSX no longer makes the form forget what people changed.

The test page has no override values, so this needs an application, such as the web template. The automated tests cover all of it; by hand, the one worth a look is the lost row:

1. Give `FormRenderer` `overrideValues={{ some_field: 'x' }}`, written in place, and have the application render again after a change, for instance with a counter set in `onSnapshotChange`.
2. Add a row to a repeatable section, then close the form.
3. Before: it closed and the row was gone. Now: it asks first.

### A wall beside another room's gives way (core `5f80d0a`, `b8bde4f`; committed 2027-01-01, not tried)

In one sentence: a wall that runs along another room's, a few degrees off, can be pushed out: the other room steps back.

The page: <http://127.0.0.1:4180/?form=plan&locale=en&state=state-slanted-c1-w5.json> (start it again first: "The page"). Press View, then double-click the bottom-right Bedroom, and zoom out twice.

1. Drag its left wall (W8) about 1 m to the left. Its top side is now W3.1, the shared slanted wall, and W9, 1 m, on the same line, beside the other Bedroom's level wall W3.
2. Drag W9 up about 0.5 m. Before: "The rooms would overlap." Now: W9 goes up, and the top Bedroom gets a notch of the same depth, a wall's thickness away. The line at the bottom says "another Bedroom changes too".
3. Drag W9 back down to where it was: everything returns.
4. Hold Alt and drag W9 up about 0.1 m: it goes too. Without Alt, up to about 0.4 m it stays where it is: the pull of the shared wall's line, as before.
5. Undo, then step 2 again, and Save. Open the same Bedroom again and drag W9 back down: W9 returns, the top Bedroom keeps its notch. To close it, open the top Bedroom and drag the notch's top (W3.3) down: it lands in line, and the plan is as after step 1.

Worth your judgement: step 5. Once saved they are two rooms' walls, not one shared wall, so pulling one in leaves the other.

### The docs, to read (form0-docs-zudoku `9c0917b`, `0e77277`, committed 2026-12-29; `57716d1`, `e473a17`, 2026-12-30)

In that folder `npm run dev`, then in any of the four languages: Core, Fields, Containers ("Plan, Front and 3D", "Work on the canvas"); React Native, Install and render ("Draw building plans"); Getting started, Upgrade notes (its first entry); Core, Building plans (eight pages); React, Building plans.

## Passed

Units before 2026-12-26 were tested before their commits. The steps are kept, to repeat them after a change nearby.

### The spike at the bend (core `4be5d95`; passed 2026-12-29)

In one sentence: when the point where two walls with different answers meet is dragged, the room on the other side bends in one clean corner; before, a short wall W9 stood there, a spike on longer drags.

Open <http://127.0.0.1:4181/?form=plan&locale=en&state=state-corner-crash.json> (the page started on 2026-12-29 after the change). Press View, then double-click the room on the plan, and zoom out twice.

**A. The top-left Bedroom.**

1. Drag its right wall about 0.3 m to the right. The bottom wall now has a point where W3.1 ends and W5.1 begins.
2. Drag that point down about 0.75 m, as in the spike's picture. Look at the bend from below: the two slanted walls meet in one corner, with no gray triangle and no W9.
3. Drag the point back up until it catches: everything as after step 1.
4. Drag it up about 0.3 m, then back down: one corner again, then as after step 1.
5. Drag it down again, press Save, open the Bedroom again and drag it back up: as after step 1.

**B. The bottom-right Bedroom** (reload first).

1. Drag its left wall about 0.3 m to the left, then the point left behind on its top wall up about 0.75 m: one clean corner on the top-left room's side.
2. Drag it back down: as before.

### The corner crash (core `ff64775`; passed 2026-12-29)

In one sentence: the point where two walls with different answers meet can be dragged again after its room was made wider; before, the drag was refused with "Cannot read properties of undefined (reading 'edges')".

Open <http://127.0.0.1:4181/?form=plan&locale=en&state=state-corner-crash.json> (the example, its shared wall W3.1 in concrete; the capture and the port are the test page's of that day). Press View, then double-click the room on the plan, and zoom out twice.

**A. The top-left Bedroom.**

1. Drag its right wall about 0.3 m to the right. The bottom wall now has a point 0.3 m before its new corner, where W3.1 ends and W5.1 begins.
2. Drag that point down: it catches 0.2 m lower. The bottom wall tilts and the door stays on it. Before: the message above, and nothing moved.
3. Look at the bend from below, on the other room's side: a short wall W9 of about 4 cm stands there, with no material. The user: it shouldn't be there, and dragged further it is a spike. Gone since core `4be5d95` (above).
4. Drag the point back up until it catches: everything as after step 1, and no W9.

**B. The bottom-right Bedroom** (reload first).

1. Drag its left wall about 0.3 m to the left, then the point left behind on its top wall up until it catches: the same the other way round, W9 on the top-left room's side.
2. Drag it back down: as before, no W9.

### The sliding door (core `3404458`; passed 2026-12-28)

In one sentence: a corner dragged sideways and a little up or down no longer takes the door on its wall along.

Open <http://127.0.0.1:4180/?form=plan&locale=en>. To open a room: press View, then double-click the room on the plan. In each room zoom out twice first. Reload the page before each set. **Hold Alt while dragging in A, C and D**: without it the page keeps a corner drag level or plumb.

**A. The Bedroom's corner.** Open the top-left Bedroom.

1. Hold Alt and drag its bottom-right corner about 0.5 m right and 0.3 m up. The bottom wall tilts; the door stays where it was along it. Before: it went about 0.4 m to the right.
2. Save, open the same Bedroom again, and with Alt drag the corner back. The door is back where it began.

**B. The end of the shared wall (no Alt).** The set A of the last test, whose door ended 5 cm to the right.

1. In the top-left Bedroom drag the point 3 m from the left on its bottom wall down about 0.5 m. Save, open it again, drag the point back up until it catches.
2. The door is back exactly.

**C. From Room 2** (bottom right, also named "Bedroom").

1. Hold Alt and drag its top-left corner about 0.4 m left and 0.4 m down: the door stays.
2. Save, open Room 2 again, drag it back with Alt: the door is back.

**D. No room for the door.** Open the top-left Bedroom.

1. Hold Alt and drag its bottom-right corner about 0.6 m left and 0.4 m up. The plan asks: "Shared door no longer in the plan". Before: the door slid about 0.5 m to the left to fit (from about 0.75 m on it asked, as now). Cancel puts everything back.

Not part of this test: 0.3 m or more to the right and a little *down* is refused ("The wall would run into Bedroom"), as before.

### The crash with answers (core `ae594c1`; passed 2026-12-28)

In one sentence: when the wall two rooms share has become two walls because of an answer, the corner at its end can be dragged again, and the door, the short wall and the plaster stay where they are.

Open <http://127.0.0.1:4180/?form=plan&locale=en&state=state-square-w5.json>: the example with 25 mm plaster on W5, Room 2's top wall (Room 2 is the bottom-right room, also named "Bedroom").

**A. The crash**

1. Double-click the top-left Bedroom: its entry opens.
2. Drag its right wall (W2) about 0.3 m to the right. W5.1, 0.30 m long, appears at the right end of its bottom wall.
3. Save, then open the same Bedroom again.
4. Drag its bottom-right corner up about 0.3 m. Before: nothing moved, and "Cannot read properties of undefined (reading 'edges')". Now: the bottom wall tilts and the door goes with it.
5. Drag the corner back down to where it was: everything returns.
6. Drag it down about 0.5 m, then back up: the same. At about 0.2 m it catches in line with W5, the usual snap.

**B. The door that moved without a message**

1. Reload the page and repeat A1 and A2, without saving.
2. Hold Alt and drag the bottom-right corner about 0.18 m to the left: W5.1 reads about 0.12.
3. The door stays, W5.1 is still there, W3.1 has no plaster. Before: the door moved 12 cm, W5.1 was gone and its plaster was on W3.1.

Not part of this test: a corner dragged sideways **and** up or down takes the door along, with and without answers. It is older, see "A door slides with a turned corner" in `building-plan-ui.md`.

### A corner dragged, saved and dragged back (core `3f017a9`; passed 2026-12-28)

The user's one remark, on C, step 1: W5.1 has no dot at its lower end (logged in `building-plan-ui.md`, "No dot where W5.1 meets W5").

In one sentence: a corner, or the end of the wall two rooms share, dragged and saved can now be dragged back; and a shared wall made level again leaves no small walls.

To open a room: press View, then double-click the room on the plan. Save goes back to the list of rooms with the plan beside it: double-click the room there to open it again. In every set, zoom out twice in the room first, so that the drag stays away from the canvas edge.

"Before" is what the same drags do in form0-core without this unit; it was not run on the page.

**A. The end of the shared wall, there and back.** Open <http://127.0.0.1:4180/?form=plan&locale=en>.

1. Double-click the top-left Bedroom. On its bottom wall, W3 ends and W3.1 (the wall shared with Room 2) begins 3 m from the left: that point is the end of the shared wall.
2. Drag that point down about 0.5 m: W3.1 tilts, with its door. (At about 0.2 m it catches in line with Room 2's top wall.)
3. Save, then open the same Bedroom again.
4. Drag the point back up to where it was; it catches when the wall is level. Before: refused, nothing moved. Now: W3 3.00, W3.1 2.00, both level.
   The door ends about 5 cm to the right of where it was. That is the sliding door, the next unit, not this one.

**B. The shared wall made level again.** Reload the page.

1. In the top-left Bedroom drag the same point down about 0.5 m, as in A, and save.
2. Open Room 2 (bottom right, also named "Bedroom"). Its top wall is W3.1, tilted, then W5. Drag the point between them down about 0.5 m, until W3.1 is level again.
3. Before: two extra walls, 5 and 9 cm long, beside W3.1's left end. Now: no new wall, only W3.1 and W5 along the top.
4. Save, open Room 2 again and drag the point back up about 0.5 m: W3.1 tilts as it did after step 1.

**C. Three rooms at a corner.** Open <http://127.0.0.1:4180/?form=plan&locale=en&state=state-three-rooms.json>: the Bedroom on top, the Kitchen bottom left, the Living room bottom right.

1. Double-click the Kitchen and drag its top-right corner up about 0.5 m: its top wall W3.1 tilts, and W5.1, 0.30 m, appears on the right.
2. Save, then open the Kitchen again.
3. Drag the corner back down to where it was. Before: refused, nothing moved. Now: all three rooms are as at the start, and W5.1 is gone.

Known and not part of this test: where a thicker wall meets a thinner one, a few drags of the shared wall's end leave a very short wall (up to 4 cm). Before it was about 10 cm.
