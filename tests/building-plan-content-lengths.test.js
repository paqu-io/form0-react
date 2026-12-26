import { describe, expect, it } from 'vitest';
import {
  freeWallHalfWidth,
  runLength,
  splitPointLengths,
} from 'form0-core/building-plan/canvas/internals';

// A 5 × 3.6 m room (100 canvas units a metre).
const room = [
  { x: 0, y: 0 },
  { x: 500, y: 0 },
  { x: 500, y: 360 },
  { x: 0, y: 360 },
];
const limits = { minLength: 0.5 };
const length = (d) => Math.round(Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y) * 100) / 100;
const round = (p) => ({ x: Math.round(p.x * 100) / 100 + 0, y: Math.round(p.y * 100) / 100 + 0 });

describe('a free wall’s runs (3c-4)', () => {
  it('half its width from its centreline and its row’s face', () => {
    const wall = {
      points: [
        { x: 100, y: 200 },
        { x: 300, y: 200 },
      ],
      sidePoints: [
        { x: 100, y: 195 },
        { x: 300, y: 195 },
      ],
    };
    expect(freeWallHalfWidth(wall)).toBe(5);
    expect(freeWallHalfWidth({ points: wall.points })).toBe(0);
  });

  it('an end dragged: the run along its centreline, above it or left of it, clear of its face', () => {
    const options = { halfWidth: 5, pixel: 0.5, minLength: 0.5 };
    const across = runLength(
      [
        { x: 300, y: 200 },
        { x: 100, y: 200 },
      ],
      options
    );
    expect(length(across)).toBe(200);
    expect(round(across.normal)).toEqual({ x: 0, y: -1 });
    expect(across.offset).toBe(5 / 0.5 + 12);
    expect(across.changing).toBe(true);
    const upright = runLength(
      [
        { x: 100, y: 50 },
        { x: 100, y: 250 },
      ],
      options
    );
    expect(round(upright.normal)).toEqual({ x: -1, y: 0 });
    expect(
      runLength(
        [
          { x: 1, y: 1 },
          { x: 1.2, y: 1 },
        ],
        options
      )
    ).toBeNull();
  });

  it('a split point dragged: both runs, each on the outside of the bend', () => {
    const point = { x: 250, y: 100 };
    const [first, second] = splitPointLengths(
      [
        [
          { x: 100, y: 200 },
          { x: 250, y: 100 },
        ],
        [
          { x: 250, y: 100 },
          { x: 400, y: 200 },
        ],
      ],
      point,
      { halfWidth: 5, pixel: 1, minLength: 0.5 }
    );
    expect(length(first)).toBe(180.28);
    expect(length(second)).toBe(180.28);
    // Away from the other run's far end: up and to the left, up and to the right.
    expect(first.normal.x < 0 && first.normal.y < 0).toBe(true);
    expect(second.normal.x > 0 && second.normal.y < 0).toBe(true);
  });

  it('a straight split point keeps the default side', () => {
    const [first, second] = splitPointLengths(
      [
        [
          { x: 100, y: 200 },
          { x: 250, y: 200 },
        ],
        [
          { x: 250, y: 200 },
          { x: 400, y: 200 },
        ],
      ],
      { x: 250, y: 200 },
      { halfWidth: 5, pixel: 1, minLength: 0.5 }
    );
    expect(round(first.normal)).toEqual({ x: 0, y: -1 });
    expect(round(second.normal)).toEqual({ x: 0, y: -1 });
  });
});
