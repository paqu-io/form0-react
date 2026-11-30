import { describe, expect, it } from 'vitest';
import { buildingPlanColumnLengths } from 'form0-core';
import { columnDragClearances, columnRestLengths } from '../src/building-plan/element-lengths.js';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';

// Step 4, 4d-1 (T6, E1 to E8, 2026-11-30): a selected column shows at rest the lengths its drag
// shows, and its size, from core (`buildingPlanColumnLengths`), so they can be typed; its drag's
// clearances come from core too. A 5 × 3.6 m room at 100 canvas units a metre; each side one row.

const vertices = [
  { x: 0, y: 0 },
  { x: 500, y: 0 },
  { x: 500, y: 360 },
  { x: 0, y: 360 },
];
const sides = vertices.map((from, index) => ({
  start: from,
  end: vertices[(index + 1) % vertices.length],
  normal: { x: 0, y: 0 },
  stations: [],
  pieces: [{ from, to: vertices[(index + 1) % vertices.length], faceId: `f${index}`, cap: false }],
}));
const rect = { x: 105, y: 60, width: 30, height: 40 };
const column = {
  id: 'c',
  roomId: 'a',
  lengths: buildingPlanColumnLengths(sides, { id: 'c', rect }, { minLength: 0.5 }),
};

describe("a column's lengths at rest (4d-1)", () => {
  it('its clearances along the gap, its sizes stood off its sides; typeable, with keys', () => {
    const dims = columnRestLengths(column);
    expect(dims.map((d) => d.offset)).toEqual([0, 0, 12, 12]);
    expect(dims.every((d) => d.changing === false && d.ends && d.key)).toBe(true);
    expect(dims[0].key).toBe('column:c:left>face:f3:');
    expect(dims[2].key).toBe('column:c:left>column:c:right');
    expect(new Set(dims.map((d) => d.key)).size).toBe(4);
  });

  it('while dragged: its clearances only, changing, from core', () => {
    const dims = columnDragClearances({ sides }, rect, { minLength: 0.5 });
    expect(dims).toHaveLength(2);
    expect(dims.every((d) => d.changing && d.offset === 0 && !d.ends)).toBe(true);
    expect(dims[0].to).toEqual({ x: 0, y: 80 });
    // On the left wall: that axis shows nothing.
    const flush = columnDragClearances({ sides }, { ...rect, x: 0 }, { minLength: 0.5 });
    expect(flush).toHaveLength(1);
  });

  it('a selected column shows only its own lengths; the room’s come back (4d-1b, E1 changed)', () => {
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      rooms: [{ id: 'a', vertices, sides }],
      walls: [],
      doors: [],
      windows: [],
      wallBeams: [],
      beams: [],
      columns: [column],
      zoomLevel: 1,
      gridSize: 100,
      selectedColumnId: 'c',
      controller: { scope: { roomId: 'a' } },
    });
    const own = canvas.planLengths(null).room;
    expect(own.map((d) => d.key)).toEqual(columnRestLengths(column).map((d) => d.key));
    canvas.selectedColumnId = null;
    const room = canvas.planLengths(null).room;
    expect(room.length).toBeGreaterThan(0);
    expect(room.some((d) => d.key?.startsWith('column'))).toBe(false);
  });
});
