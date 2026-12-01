import { expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';

// 4e hand test (2026-12-01): Split acts on the wall a click finds, so a wall left selected
// suggests otherwise. Choosing Split, Rejoin or Pin (the tools that act on a clicked wall) takes
// the selected element and the insertion mark away, the room kept (the entry's); Select keeps it.

function canvas() {
  return Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    rooms: [{ id: 'a', vertices: [] }],
    walls: [{ id: 'w', roomId: 'a', points: [] }],
    doors: [],
    windows: [],
    columns: [],
    beams: [],
    mode: 'select',
    zoomLevel: 1,
    gridSize: 100,
    selectedRoomId: 'a',
    selectedWallId: 'w',
    selectedDoorId: 'd',
    insertionMark: { kind: 'wall', wallId: 'w', roomId: 'a', point: { x: 0, y: 0 } },
    controller: {
      scope: { roomId: 'a' },
      toolbarState: { canResize: true },
      canEdit: () => true,
    },
    render() {},
    updateButtonStates() {},
    updateCursor() {},
    updateStatusLine() {},
  });
}

it('Split, Rejoin and Pin take the selected element away, not the room; Select keeps it', () => {
  for (const mode of ['split', 'rejoin', 'pin']) {
    const c = canvas();
    c.setMode(mode);
    expect(c.mode).toBe(mode);
    expect(c.selectedWallId).toBeNull();
    expect(c.selectedDoorId).toBeNull();
    expect(c.insertionMark).toBeNull();
    expect(c.selectedRoomId).toBe('a');
  }
  const c = canvas();
  c.setMode('select');
  expect(c.selectedWallId).toBe('w');
});
