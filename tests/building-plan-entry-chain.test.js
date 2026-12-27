import assert from 'node:assert/strict';
import { it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// On a Floor canvas columns, beams and handles can't be dragged, and on the plan page nothing can
// move; a double-click still opens them (their room, once the host cuts the path).
function floorCanvas(hits) {
  const opened = [];
  const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    mode: 'select',
    readOnly: false,
    rooms: [],
    walls: [],
    controller: {
      edits: {
        canMove: false,
        canMoveRoom: false,
        canMoveStructural: false,
        canResize: false,
      },
      focusColumn: (id) => opened.push(['column', id]),
      focusBeam: (id) => opened.push(['beam', id]),
      focusRoom: (id) => opened.push(['room', id]),
      focusWall: (id) => opened.push(['wall', id]),
      focusDoor: (id) => opened.push(['door', id]),
    },
    getCanvasPoint: (point) => point,
    cornerAt: () => null,
    findWallHandle: () => hits.wallHandle || null,
    findWallGrip: () => null,
    findColumnHit: () => hits.column || null,
    findBeamHandle: () => hits.beamHandle || null,
    findBeamHit: () => hits.beam || null,
    findOpeningHandle: () => null,
    findOpeningNearPoint: () => hits.opening || null,
    render() {},
  });
  return { canvas, opened };
}

it('a press on a Floor canvas or the plan page records what a double-click opens, even what it cannot drag', async () => {
  for (const [hits, expected] of [
    [{ column: { column: { id: 'C1' } } }, ['column', 'C1']],
    [{ beamHandle: { beam: { id: 'B1' }, handle: 'start' } }, ['beam', 'B1']],
    [{ beam: { beam: { id: 'B2' } } }, ['beam', 'B2']],
    [{ wallHandle: { wall: { id: 'W1' }, index: 0 } }, ['wall', 'W1']],
    [{ opening: { type: 'door', openingId: 'D1', geometry: {} } }, ['door', 'D1']],
  ]) {
    const { canvas, opened } = floorCanvas(hits);
    await canvas.handleMouseDown({ x: 10, y: 10, button: 0 });
    canvas.pendingFocus?.();
    assert.deepEqual(opened, [expected]);
  }
});

it('a press on a locked canvas (a view-only entry, a read-only record) records the door it hits', async () => {
  const opened = [];
  const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    readOnly: true,
    controller: {
      focusDoor: (id) => opened.push(['door', id]),
      focusWindow: (id) => opened.push(['window', id]),
    },
    getCanvasPoint: (point) => point,
    findOpeningNearPoint: () => ({ type: 'door', openingId: 'D1', geometry: {} }),
    findColumnHit: () => null,
    findBeamHit: () => null,
    findWallNearPoint: () => null,
    findRoomAtPoint: () => null,
  });
  await canvas.handleMouseDown({ x: 10, y: 10, button: 0 });
  canvas.pendingFocus?.();
  assert.deepEqual(opened, [['door', 'D1']]);
});
