import { describe, expect, it } from 'vitest';
import { buildingPlanColumnLengths, buildingPlanLinearLengths } from 'form0-core';
import {
  columnDragClearances,
  columnRestLengths,
  linearDragClearances,
  linearRestLengths,
} from 'form0-core/building-plan/canvas/internals';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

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
      selection: { collection: 'columns', id: 'c' },
      controller: { scope: { roomId: 'a' } },
    });
    const own = canvas.planLengths(null).room;
    expect(own.map((d) => d.key)).toEqual(columnRestLengths(column).map((d) => d.key));
    canvas.selection = null;
    const room = canvas.planLengths(null).room;
    expect(room.length).toBeGreaterThan(0);
    expect(room.some((d) => d.key?.startsWith('column'))).toBe(false);
  });
});

// 4d-2 (E4, E5): a free wall's and a room beam's lengths, from core.
const run = (id, start, end, options = {}) => ({
  id,
  roomId: 'a',
  physicalWallId: options.physicalWallId || `p-${id}`,
  points: [start, end],
  sidePoints: [start, end],
  lengths: buildingPlanLinearLengths(
    sides,
    { kind: options.kind || 'free_wall', id, start, end, half: 10 },
    { minLength: 0.5, fixed: options.fixed }
  ),
});

describe("a free wall's and a room beam's lengths at rest (4d-2)", () => {
  it('its length stood off clear of its side, its clearances along the gap', () => {
    const wall = run('w', { x: 100, y: 200 }, { x: 300, y: 200 });
    const dims = linearRestLengths(wall, { pixel: 1 });
    expect(dims.map((d) => d.offset)).toEqual([22, 0, 0]);
    expect(dims[0].key).toBe('free_wall:w:start>free_wall:w:end');
    expect(dims.every((d) => d.ends && d.key && d.changing === false)).toBe(true);
    // At 200% a pixel is half a canvas unit: its side is 20 px out.
    expect(linearRestLengths(wall, { pixel: 0.5 })[0].offset).toBe(32);
  });

  it('while dragged: its clearances only, changing, from core', () => {
    const dims = linearDragClearances(
      { sides },
      { start: { x: 100, y: 200 }, end: { x: 300, y: 200 }, half: 5 },
      { minLength: 0.5 }
    );
    expect(dims).toHaveLength(2);
    expect(dims.every((d) => d.changing && d.offset === 0 && !d.ends)).toBe(true);
  });

  it('a selected free wall shows its runs’ lengths only; a selected beam its own', () => {
    const first = run(
      'w1',
      { x: 100, y: 200 },
      { x: 200, y: 200 },
      {
        physicalWallId: 'p',
        fixed: true,
      }
    );
    const second = run(
      'w2',
      { x: 200, y: 200 },
      { x: 200, y: 300 },
      {
        physicalWallId: 'p',
        fixed: true,
      }
    );
    const beam = run('b', { x: 100, y: 100 }, { x: 400, y: 100 }, { kind: 'beam' });
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      rooms: [{ id: 'a', vertices, sides }],
      walls: [first, second],
      doors: [],
      windows: [],
      wallBeams: [],
      beams: [beam],
      columns: [],
      zoomLevel: 1,
      gridSize: 100,
      selection: { collection: 'walls', id: 'w1' },
      controller: { scope: { roomId: 'a' } },
    });
    // A bent wall: each run's length, read-only.
    const bent = canvas.planLengths(null).room;
    expect(bent).toHaveLength(2);
    expect(bent.every((d) => d.ends === null)).toBe(true);
    canvas.selection = null;
    canvas.selection = { collection: 'beams', id: 'b' };
    expect(canvas.planLengths(null).room.map((d) => d.key)).toEqual(
      linearRestLengths(beam, { pixel: 1 }).map((d) => d.key)
    );
  });
});
