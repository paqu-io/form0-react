# Building plan: hand tests waiting for the user

What is built but not yet tried by hand, committed or not (each unit says which). The user asked for this list on 2026-12-26, when they couldn't test. A unit leaves it once the user says it passes (its section in
`building-plan-ui.md` then says "hand-tested"); if it fails, the commit named here is the one to fix or revert. Nothing here is pushed.

The phone's and the web's touch work has a list of its own, kept by its chat: harness `form0-building-plan-20261102/mobile/to-test-by-hand.md`.

## The page

From `.local-test-harnesses/form0-ui-refresh-20261116/`, then open the links below:

```bash
FORM0_UI_PREVIEW_PORT=4180 bash ../form0-building-plan-20261102/leftover/checks/when-quiet.sh taskset -c 0-3 nice -n 10 node preview.mjs
```

It takes form0-core as it is when it starts: start it again after a change there. A report is easiest with "Save state" (top right).

## Waiting

The phone's and the touch work's list is the one named above. Nothing waits from the geometry work.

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
