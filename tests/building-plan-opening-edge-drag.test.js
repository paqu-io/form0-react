import { expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';

// 2026-12-14, the survey template: a click by a door's edge, with no drag, made the door 8 cm
// narrower (the edge went to the pointer), and closing the untouched room then asked to discard
// changes. An edge, like a whole opening, changes only once dragged, and by how far the pointer
// moved from where it grabbed it.

// A room side 10 m long at 100 canvas units a metre, from (0, 0) to (1000, 0), with a door from
// 4 to 4.8 m (ratios 0.4 to 0.48).
const wall = {
  id: 'w',
  roomId: 'a',
  points: [
    { x: 0, y: 0 },
    { x: 1000, y: 0 },
  ],
  bindings: [{ interval: [0, 10], direction: 1 }],
};
const door = { id: 'd', wallId: 'w', segmentIndex: 0, startRatio: 0.4, endRatio: 0.48, width: 0.8 };

function grabbedAt(x) {
  const c = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    rooms: [{ id: 'a', vertices: [] }],
    walls: [wall],
    doors: [door],
    windows: [],
    columns: [],
    beams: [],
    mode: 'select',
    zoomLevel: 1,
    gridSize: 100,
    lengthStep: 0.01,
    render() {},
    updateButtonStates() {},
    updateCursor() {},
    setHoverState() {},
    getCanvasPoint: (event) => ({ x: event.x, y: event.y }),
  });
  const geometry = c.getOpeningGeometry(door);
  c.grabOpening({ type: 'door', openingId: 'd', geometry }, 'start', { x, y: 0 });
  return c;
}

it('a click by an opening’s edge leaves it as it was', () => {
  // Grabbed 5 cm inside its start edge; the pointer doesn't move.
  const c = grabbedAt(405);
  c.handleMouseMove({ x: 405, y: 0 });
  expect(c.openingDragState.moved).toBe(false);
  expect(c.openingDragUpdates(c.openingDragState)).toBe(null);
});

it('a dragged edge moves as far as the pointer, from where it was grabbed', () => {
  const c = grabbedAt(405);
  // 20 cm to the right: the start edge goes from 4 m to 4.2 m (not to the pointer's 4.25 m).
  c.handleMouseMove({ x: 425, y: 0 });
  expect(c.openingDragState.moved).toBe(true);
  expect(c.openingDragState.preview.startRatio).toBeCloseTo(0.42, 9);
  expect(c.openingDragState.preview.endRatio).toBeCloseTo(0.48, 9);
});
