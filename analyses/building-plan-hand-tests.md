# Building plan: hand tests waiting for the user

What is built and committed but not yet tried by hand. The user asked for this list on 2026-12-26, when they couldn't test. A unit leaves it once the user says it passes (its section in
`building-plan-ui.md` then says "hand-tested"); if it fails, the commit named here is the one to fix or revert. Nothing here is pushed.

## The page

From `.local-test-harnesses/form0-ui-refresh-20261116/`, then open the links below:

```bash
FORM0_UI_PREVIEW_PORT=4180 bash ../form0-building-plan-20261102/leftover/checks/when-quiet.sh taskset -c 0-3 nice -n 10 node preview.mjs
```

It takes form0-core as it is when it starts: start it again after a change there. A report is easiest with "Save state" (top right).

## Waiting

### 1. The crash with answers (core `ae594c1`, 2026-12-26)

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

## Passed

Nothing yet: units before 2026-12-26 were tested before their commits.
