# Building plan: the 3D view

Plan | Front | 3D, chunk 9 of `building-plan-roadmap.md`. The approach (3D1 to 3D5, 2026-12-13) and the units are in
`building-plan-ui.md`, "3D view: approach and units"; this file logs the work from 3D-0 on.

## 3D-0: alignment and mockup (2026-12-24, agreed)

**In one sentence.** A working mockup of the 3D view, drawn from the survey template's plan through core's own
geometry, with the points settled below; no code in the repositories.

Mockup: harness `form0-building-plan-20261102/3d-view/` (`node serve.mjs`, http://127.0.0.1:4181), and as a private
artifact: https://claude.ai/artifact/7xcX6i9yf5cwfhdahxZVHy.

### Decided (the user, 2026-12-24: all as recommended)

1. *Triangles in core*, plain arrays grouped by element, no dependency. The camera's maths too (turn, tilt, pan, zoom,
   fit, a point's place on screen): Three.js's OrbitControls listens to DOM events, which React Native doesn't have.
   Hosts keep the renderer, the gestures, the colours and the names (drawn over the view, not in it).
2. *What is drawn*: walls with holes, bands as stripes in the wall's faces, wall and room beams, columns, free walls,
   floors, door leaves open as on the plan, a pane in each window. Not plaster, objects or slabs.
3. *Walls in the way* (new, not in the 2026-12-13 list; since the hand test they fade, see below): a wall seen from outside the shown rooms isn't drawn; its
   footprint and its openings' outlines stay. Alternatives in the mockup: solid, cut at 1.2 m.
4. *Unknown heights*: Front's rule and look (highest level plus 0.5 m, dashed top, "Height unknown"; no ring beam). A
   door, window or beam of unknown height isn't drawn, said once in the status line.
5. *The room's view*: the other rooms as a footprint on the ground. A room with its own elevation: its floor, columns
   and room beams at it, walls from the storey's level (as the IFC export); a lower floor's walls reach down to it.
6. *The switch*: 3D wherever the canvas shows a room, element entries included (the element in the accent, the view
   opening with its wall across the room); disabled with a tooltip on a floor without rooms and without WebGL. Each
   option disabled on its own (today the pair is). Every entry still opens as it does now.
7. *The camera*: drag turns, Shift-drag or the middle button pans, the wheel zooms; one finger, two fingers. "Fit view"
   returns to the opening angle. Alt+Shift+arrows turn and tilt. Show disabled, as in Front.
8. *Three.js*: a regular dependency of form0-react, imported on first use. The CLI preview without 3D (it has no Front
   either), the docs saying so.
9. *Tests*: node tests on core's solids and camera; jsdom for the switch; a headless drawing check is possible.
10. *Timing*: in parallel with the geometry work, probably in the release before mobile.

### Measured

- Core's footprints for the flat (4 rooms, 14 walls), both cuts: about 3 ms; the mockup's solids 3 ms more, 620 wall
  and reveal triangles. Each room's faces plus its doors add up to its outline exactly (`check-solids.mjs`).
- Three.js 0.187.0, the parts a view needs with OrbitControls, bundled and minified: 563 KB, 139 KB gzipped. form0-react's
  `dist/index.js` today: 1162 KB, 252 KB gzipped (not minified).
- WebGL draws headless here, in software: `--disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader`.
- Nothing was tried on a phone.

### Found while making it

- Two pieces of wall can share one edge (a cap over its neighbour's corner), which would draw that face twice.
- A door on a near wall opened hidden in its own entry; hence the opening angle in point 6.

### Working beside the other chat (the user, 2026-12-24: agreed)

Local only, no interference with the chat on the geometry engine, merged back once the implementation is final.

- Branch `feat/building-plan-3d` in form0-core (from `experiment/building-plan-model`, 9a98c1b) and in form0-react
  (from `feat/ui-refresh`, 2b1778e), each in a worktree under `_paqu-io/.worktrees/building-plan-3d/`, never pushed.
- Packages installed in each worktree, not linked to the main checkouts: Three.js is added to form0-react's, and Vitest
  keeps its cache there.
- The harness's `preview.mjs` and `vitest.local-core.config.mjs` take `CORE=` and `REACT=`, the main checkouts as the
  default. The test page for the worktrees runs on port 4181.
- No `git stash` (shared by every worktree of a repository). This file and chunk 9's row in the roadmap change on the
  3D branch only.
- The other chat's commits are merged into the 3D branch before each unit's checks. Merging back runs in the main
  checkouts, so at a moment the user picks, with the other chat between units.

## 3D-1 and 3D-2: core's solids and camera (2026-12-24, core `d2f04a4`)

**In one sentence.** Core gives any host the 3D view of a room or a floor as plain triangles, lines, names and a camera.

- `src/building-plan/view-3d/`: `controller.view3d({ roomId, element })` (`element`: an entry's, as the canvas names it)
  gives `parts` (each with what it is, when it shows, its surfaces and lines in named tones), `labels`, `notDrawn`,
  `bounds` and `start`, the opening angle. `[x, up, y]` in metres, triangles turned outwards.
- `buildingPlan3dCamera` (turn, tilt, pan, zoom about a point, fit, a point's place on screen) and
  `buildingPlan3dShownParts` (which parts show from where the eye stands), exported from form0-core.
- A wall is a solid from every side: its faces towards the rooms shown, its ends at an outer corner, and its faces
  against other walls, drawn only while that other wall is left out. An outside face along a room's wall stays an
  outline: solid, it would hide the room behind it.
- Tests: node, invariants over nine plans (walls and holes once round every room at every height; the faces of every
  wall close round it; solids closed; nothing out of bounds), then case by case.
- Corpus (`3d-view/corpus-3d.mjs`, 800 distinct floors, 1492 rooms): nothing throws, 2 ms a floor (32 at most). 4 rooms
  are off by over 1 cm (at most 1.4 cm in 38.5 m, very fragmented plans, or free walls). 27 of 7724 walls don't
  close by over 1 cm, at most 8 cm: a sliver open at a wall's end.

## 3D-3 and 3D-4: the web (2026-12-24, web `f8e822c`)

**In one sentence.** Plan | Front | 3D on the plan page and in every entry with a room; one unit in place of two, since
core gives a floor and a room the same way.

- The switch always shows three options, each disabled on its own with why (Front's reason used to cover the pair).
- `src/building-plan/view-3d/`: `use-view-3d.js` (state, camera), `use-view-3d-gestures.js`, `view-3d.jsx` (names over
  the view), `view-3d-paint.js` (tones to colours, from the plan's own four, so it follows the form theme; in core
  since 2026-12-28),
  `view-3d-scene.js`, the only file that imports Three.js.
- Three.js 0.187 is a dependency, loaded on first use: its own chunk in the ESM build (4.5 KB of ours), a `require`
  run then in the CJS one.
- The view follows unsaved values; the camera stays the dialog's own; leaving 3D gives the WebGL context back.
- An issue picked from the list goes to the plan, where it is marked (3D marks no selection).

### Decided on the way

- *Names of several rooms hang as high as the walls*, not on the floor: a back room's name showed on the wall of the room
  before it ("Kitchen" on the Bathroom's). A single room's name stays on its floor.
- *Wall ends are drawn* (above): the mockup left them open, and tops hung over nothing.

### Checks

Core 1422 plan tests and 37 other scripts, format, lint; web 771; mobile 205; CLI: see the end for its one
failure, fixed. Headless on the test
page: the plan page, a floor's, room's, wall's, door's and column's entry, light and dark, unknown heights.

### Found, not changed

- At a phone's width the status line is a narrow column, in Plan and Front too (`maxWidth: calc(100% - 220px)`): with
  the mobile work (the user, 2026-12-24; roadmap, 11).
- A wall higher than one it meets, that one faded: a thin line stays on its end at the lower wall's height.
- A name near the view's edge can be cut off ("W5 · height unknown" at a phone's width).

### Left

- The docs site (four languages): the switch, and that the CLI preview has no 3D. Not started: its checkout isn't one
  of the two worktrees.
- 3D-5, mobile: in the chat that takes all of mobile (the user, 2026-12-24; roadmap, 11).
- Nothing for the CLI preview: no 3D there, as no Front (the user, 2026-12-24).

## From the hand test (2026-12-24): done, hand-tested again, in the same two commits

"Everything seems to work very well", with two points on walls and one new wish.

- **Walls in the way fade instead of disappearing** (the user chose "smooth" of two tried in a throwaway copy). A wall seen from
  outside the rooms shown fades as it turns away, to 10% once it is about 17 degrees past edge-on, with its doors, windows, top
  and ends; its footprint comes up as it goes. From above it fades less, as it hides less. Core decides
  (`buildingPlan3dShownParts` gives 0 to 1 for each part), so mobile gets it as well; the web only paints it (`fadedTo`). The
  separate outlines of outside faces are gone: the faded wall shows them.
- **The free wall looked empty inside through D3.** Real, two causes, both fixed with tests: a wall's end against another wall
  isn't drawn, as nothing sees it, but a door or window there does (now drawn as far as the opening bares it); and that door was
  cut out of the free wall's end as if it were its own.
- **Found on the way:** a wall between two rooms, or a free wall, seen exactly along its length counted as in the way and
  vanished for that moment. A face with another of its wall behind it, towards a room shown too, is now always whole.
- Checks on it: core 1425 plan tests and 37 other scripts, format, lint; web 772; CLI 387; mobile 205; the 800 saved floors as before.
- **Several storeys on the plan page:** left out on 2026-12-13; possible, as each floor has a required story elevation and all share
  one frame. Proposed as its own unit (3D-6) after this one, a trial first: the floor in the tab as now, those below stacked under
  it at their elevations, none above; "Floors below" in Show, on by default; the gap where a slab would be left open; a
  floor without elevation named in the status line. The trial agreed on 2026-12-24.

## Found through it: the CLI's plan preview under pnpm (2026-12-24, form0-cli `6e78c78`)

The CLI's plan preview (the 2D canvas) didn't load in a project installed with pnpm: Express refuses to send a file whose
path has a folder starting with a dot, and pnpm keeps packages in `node_modules/.pnpm/`. Tried with pnpm 10: all 267 plan
modules answered 404; with the fix, all load. Fix: `building-plan-assets.js` names each file from its own folder, as
`express-server.js` does for its other two. Merged into form0-cli's local `experiment/building-plan-model` (not pushed), its branch and worktree removed; found because
the 3D worktrees are under `.worktrees`. The CLI's whole suite passes with it, on the 3D worktree's core. Our own repositories use npm and weren't affected.

## 3D-6: several storeys on the plan page (2026-12-24, hand-tested, core `f2660fe`, web `3d7aaea`)

Agreed on 2026-12-24 after a trial of two looks (closed or faded floors below, on a building of three floors), as recommended:

- On the plan page the floor in the tab is as in 3D-4; the floors below stand under it at their story elevations, *closed*: whole from
  every side, with their outside walls, so the open one is the one shown. Those above aren't drawn. The slab's gap stays open.
- *Show* works in 3D on the plan page for one switch, the plan's own "Floor below" (there "Floors below", one setting for both); the
  others stay in their places, disabled, saying "Always shown in 3D" or "Not shown in 3D". With nothing below, Show is disabled as before.
- A floor without a story elevation isn't placed, and the status line says so once; on that floor itself, that the floors below
  show once it has one. A floor without rooms isn't named.
- Names, heights unknown and what isn't drawn: the shown floor's only.
- The camera, once moved, stays from tab to tab (levels are the building's); before that, each floor fits.
- Entries (a floor's, a room's, an element's) are as before, without other floors.

Core: `view-3d/storeys.js` (`controller.view3d({ floorsBelow })`), `buildingPlanFloorsBelow` in `floor-below.js`, now also what the plan's
floor below comes from. Web: `plan-show-items.js` (moved out of `floor-tabs.jsx`), `view-3d-note.js` (in core since 2026-12-28). Tests: core
`building-plan-3d-storeys` (5), web `building-plan-view-3d-storeys` (2) and the status line's words. Headless on the test page: three
floors, turned, Show, off and on, the basement without an elevation.

The other chat's commits up to core `8389603` and web `34aff48` are merged into the 3D branches (local).

Checks: core 1448 plan tests and 37 other scripts, web 775, CLI 387, React Native 205, all passing.

## Merged back (2026-12-24)

The 3D branches, with the other chat's commits up to core `33db49f` and web `1b8b3de`, are merged into core `experiment/building-plan-model`
and form0-react `feat/ui-refresh` (local, not pushed). form0-react now needs `three`: `npm install` after updating. Checks on the merged code: core 1461 plan
tests and 37 other scripts, web 775, CLI 387, React Native 205, all passing; the 800 saved floors as before.

A room pushed wider beside a slanted shared wall (W8, core `33db49f`) makes a bend the saved floors don't have. `bend-3d.mjs` draws 40 of them: none
throws, every room's walls go once round it. In 22 one wall's outline is off by 1 to 5 cm: mostly its end hidden against the next wall, counted twice over
slivers 2 mm apart (3 to 5 mm missing at its tip in three); in two, at a slant of 1 m, a strip of 1 to 1.5 cm at the joint. Left as they are.

Still to do: the docs site (Plan, Front, 3D; four languages), and 3D on mobile, in the chat for all mobile work.

## 3D-5: the phone (2026-12-28, done, hand-tested on a Pixel 8a)

**In one sentence.** Plan | Front | 3D on the phone too, in every entry the web has it in: the plan tilts up into 3D, one
finger turns it, two move and zoom it.

Agreed with the user (2026-12-27 and 28):

- Our own renderer, in core. On a Pixel 8a it held 59 to 60 frames a second with 4 rooms, 12 rooms and 5 floors of 12;
  Three.js 30, 20 and 12. The web stays on Three.js.
- form0-react-native names no Expo package: the app hands in a view with a WebGL 2 context (`buildingPlanGLView`,
  `expo-gl`'s `GLView`). Without one the switch has no "3D". The Expo template has both.
- The tilt is a trial ("let's try this and see how it looks"): `rises` in `view-3d-motion.js` is all there is to take out.
- A flick goes on turning a little. An entry opened from 3D opens on Plan.

How it is made:

- Core, `canvas/view-3d/`: `plan-scene.js` (`planScene(gl)`, the renderer: the shapes sent once, then only the camera),
  the motion, the names; `canvas/view/view-3d.js` and `view-3d-touch.js`, what `PlanView` does with them. 3D is something
  the plan's view shows, as Front is, so `fit()`, `cover()` and the fingers are the same calls. The web's colours and its
  note moved there, so both follow one rule.
- The GL view lies right under the plan's drawing, which then shows only the names. The plan's drawing is not opaque, so
  what 3D left under it is cleared once the plan is back.
- Android takes the context away with its surface and gives another: `setScene` goes on from the same camera.
- The GL view is made when 3D is first pressed, kept while its screen is on top, and gone on screens under another one.
- Of two rooms' names one over the other, only the nearer room's is drawn (12 rooms on a phone). The web still draws all.
- In 3D "Show" offers the floors below; where there are none, and in a room, it is grey.
