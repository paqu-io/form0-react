import { describe, expect, it } from 'vitest';
import { buildingPlanLinearLengths } from 'form0-core';
import {
  freeWallChainLengths,
  freeWallOpeningDragChain,
  linearRestLengths,
} from 'form0-core/building-plan/canvas/internals';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// Step 4, 4d-3 (F1 to F7, 2026-11-30): openings on free walls. Core gives a free wall's chain (its
// ends and its openings' edges, tier 0) before its whole length (tier 1), on the side away from
// the nearer face across (F4). At rest the chain stands off the wall as its length did, the whole
// length a step further out; a selected door on a free wall shows the room's sides and that chain;
// a door dragged along a free wall shows the chain, the lengths it changes marked (F7). A 5 × 3.6 m
// room at 100 canvas units a metre; each side one row.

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
  openings: [],
  pieces: [{ from, to: vertices[(index + 1) % vertices.length], faceId: `f${index}`, cap: false }],
}));
// A free wall at y 120 from x 100 to 300 (nearer the top face), a door from x 150 to 230.
const start = { x: 100, y: 120 };
const end = { x: 300, y: 120 };
const door = { id: 'd', from: { x: 150, y: 120 }, to: { x: 230, y: 120 } };
const wall = {
  id: 'w',
  roomId: 'a',
  physicalWallId: 'p',
  points: [start, end],
  sidePoints: [
    { x: 100, y: 130 },
    { x: 300, y: 130 },
  ],
  doors: ['w:d'],
  windows: [],
  lengths: buildingPlanLinearLengths(
    sides,
    { kind: 'free_wall', id: 'w', start, end, half: 10, openings: [door] },
    { minLength: 0.5 }
  ),
};
const size = (d) => Math.round(Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y));

describe("a free wall's chain (4d-3)", () => {
  it('at rest: the chain off its side, the whole length a step further, typeable', () => {
    const dims = linearRestLengths(wall, { pixel: 1 });
    expect(dims.map(size)).toEqual([50, 80, 70, 200, 110, 100]);
    expect(dims.map((d) => d.offset)).toEqual([22, 22, 22, 52, 0, 0]);
    expect(dims.slice(0, 3).map((d) => d.key)).toEqual([
      'free_wall:w:start>opening:d:start',
      'opening:d:start>opening:d:end',
      'opening:d:end>free_wall:w:end',
    ]);
    // Below it, away from the top face (F4).
    expect(dims.slice(0, 4).every((d) => d.normal.y > 0)).toBe(true);
  });

  it('for a door on it: the chain and the whole length, not its clearances', () => {
    const dims = freeWallChainLengths(wall, { pixel: 1 });
    expect(dims.map(size)).toEqual([50, 80, 70, 200]);
  });

  it('a selected door on a free wall: the room’s sides and the free wall’s chain', () => {
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      rooms: [{ id: 'a', vertices, sides }],
      walls: [wall],
      doors: [{ id: 'w:d', subjectId: 'd', wallId: 'w', roomId: 'a' }],
      windows: [],
      wallBeams: [],
      beams: [],
      columns: [],
      zoomLevel: 1,
      gridSize: 100,
      selection: { collection: 'doors', id: 'w:d' },
      controller: { scope: { roomId: 'a' } },
    });
    const keys = canvas.planLengths(null).room.map((d) => d.key);
    expect(keys.filter((key) => key?.includes('opening:d'))).toHaveLength(3);
    // The room's four sides, as without a selection.
    expect(keys.filter((key) => key?.startsWith('corner')).length).toBe(0);
    expect(canvas.planLengths(null).room).toHaveLength(4 + 4);
  });

  it('a door dragged along it: the chain, the lengths the drag changes marked', () => {
    const drawn = { x: 100, y: 120 };
    const run = { id: 'w', points: [drawn, end], half: 10 };
    const moved = [{ id: 'd', start: { x: 180, y: 120 }, end: { x: 260, y: 120 } }];
    const slide = freeWallOpeningDragChain(
      { sides },
      run,
      moved,
      { id: 'd', handle: 'move' },
      {
        pixel: 1,
        minLength: 0.5,
      }
    );
    expect(slide.map(size)).toEqual([80, 80, 40, 200]);
    expect(slide.map((d) => d.changing)).toEqual([true, false, true, false]);
    expect(slide.map((d) => d.offset)).toEqual([22, 22, 22, 52]);
    // Its end dragged: its width and the gap after it.
    const widen = freeWallOpeningDragChain(
      { sides },
      run,
      moved,
      { id: 'd', handle: 'end' },
      {
        pixel: 1,
        minLength: 0.5,
      }
    );
    expect(widen.map((d) => d.changing)).toEqual([false, true, true, false]);
    // Drawn the other way round (its start nearer the free wall's end): its start is the high edge.
    const reversed = [{ id: 'd', start: { x: 260, y: 120 }, end: { x: 180, y: 120 } }];
    const turned = freeWallOpeningDragChain(
      { sides },
      run,
      reversed,
      { id: 'd', handle: 'start' },
      {
        pixel: 1,
        minLength: 0.5,
      }
    );
    expect(turned.map((d) => d.changing)).toEqual([false, true, true, false]);
  });

  it('a selected free wall: its name stands past its lengths, on their side', () => {
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      rooms: [{ id: 'a', vertices, sides }],
      walls: [wall],
      doors: [],
      windows: [],
      wallBeams: [],
      beams: [],
      columns: [],
      zoomLevel: 1,
      gridSize: 100,
      selection: { collection: 'walls', id: 'w' },
      controller: { scope: { roomId: 'a' } },
    });
    const lengths = canvas.planLengths(null);
    // The whole length 52 px out, and half a pill.
    expect(lengths.reach).toBeGreaterThan(52);
    expect(lengths.side.y).toBeGreaterThan(0);
  });
});
