import { expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// 4e hand test (2026-12-01): Split acts on the wall a click finds, so a wall left selected
// suggests otherwise. Choosing Split, Rejoin or Pin (the tools that act on a clicked wall) takes
// the selected element and the insertion mark away, the room kept (the entry's); Select keeps it.

function canvas() {
  return Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    rooms: [{ id: 'a', vertices: [] }],
    walls: [{ id: 'w', roomId: 'a', points: [] }],
    doors: [{ id: 'd', roomId: 'a', wallId: 'w' }],
    windows: [],
    columns: [],
    beams: [],
    mode: 'select',
    zoomLevel: 1,
    gridSize: 100,
    selection: { collection: 'doors', id: 'd' },
    front: { on: false },
    in3d: { on: false },
    insertionMark: { kind: 'wall', wallId: 'w', roomId: 'a', point: { x: 0, y: 0 } },
    controller: {
      scope: { roomId: 'a' },
      edits: { canResize: true },
      canEdit: () => true,
    },
    render() {},
    updateCursor() {},
    updateStatusLine() {},
  });
}

it('Split, Rejoin and Pin take the selected element away, not the room; Select keeps it', () => {
  for (const mode of ['split', 'rejoin', 'pin']) {
    const c = canvas();
    c.setTool(mode);
    expect(c.mode).toBe(mode);
    expect(c.insertionMark).toBeNull();
    expect(c.selection).toEqual({ collection: 'rooms', id: 'a' });
  }
  const c = canvas();
  c.setTool('select');
  expect(c.selection).toEqual({ collection: 'doors', id: 'd' });
});
