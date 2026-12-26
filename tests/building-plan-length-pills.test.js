import { expect, it } from 'vitest';
import {
  changedSince,
  lengthBaseline,
  lengthLineEnds,
  nextTypeablePill,
  typeablePillAt,
} from 'form0-core/building-plan/canvas/internals';

// Step 4, 4a (2026-11-30): the pill under the pointer, upright or turned with a vertical length,
// at any zoom; the next one Tab opens, wrapping; where a length's line ends.

const pill = (key, centre, angle = 0, typeable = true) => ({
  centre,
  angle,
  width: 40,
  height: 18,
  dimension: {
    key,
    ends: typeable ? {} : null,
    from: { x: 0, y: 0 },
    to: { x: 100, y: 0 },
    normal: { x: 0, y: 1 },
    offset: 26,
  },
});

it('finds a pill by its box, turned with its line, the pointer allowed 3 px round it', () => {
  const flat = pill('a', { x: 100, y: 100 });
  expect(typeablePillAt([flat], { x: 122, y: 111 }, 1)).toBe(flat);
  expect(typeablePillAt([flat], { x: 124, y: 100 }, 1)).toBeNull();
  // Turned a quarter: 18 px wide across, 40 px along y.
  const upright = pill('b', { x: 100, y: 100 }, -Math.PI / 2);
  expect(typeablePillAt([upright], { x: 100, y: 122 }, 1)).toBe(upright);
  expect(typeablePillAt([upright], { x: 113, y: 100 }, 1)).toBeNull();
  // Zoomed in twice: a screen pixel is half a canvas unit.
  expect(typeablePillAt([flat], { x: 111, y: 100 }, 0.5)).toBe(flat);
  expect(typeablePillAt([flat], { x: 112, y: 100 }, 0.5)).toBeNull();
});

it('skips pills that cannot be typed; the last drawn wins', () => {
  const below = pill('a', { x: 100, y: 100 });
  const above = pill('b', { x: 110, y: 100 });
  const plain = pill(null, { x: 100, y: 100 }, 0, false);
  expect(typeablePillAt([below, above], { x: 105, y: 100 }, 1)).toBe(above);
  expect(typeablePillAt([plain], { x: 100, y: 100 }, 1)).toBeNull();
});

it('Tab goes to the next typeable pill, wrapping; a lost key starts from the first', () => {
  const pills = [
    pill('a', { x: 0, y: 0 }),
    pill(null, { x: 1, y: 0 }, 0, false),
    pill('c', { x: 2, y: 0 }),
  ];
  expect(nextTypeablePill(pills, 'a', 1).dimension.key).toBe('c');
  expect(nextTypeablePill(pills, 'c', 1).dimension.key).toBe('a');
  expect(nextTypeablePill(pills, 'a', -1).dimension.key).toBe('c');
  expect(nextTypeablePill(pills, 'gone', 1).dimension.key).toBe('a');
  expect(nextTypeablePill([], 'a', 1)).toBeNull();
});

it("a length's line ends stand off what it measures by its offset in screen pixels", () => {
  const { dimension } = pill('a', { x: 0, y: 0 });
  expect(lengthLineEnds(dimension, 0.5)).toEqual({ from: { x: 0, y: 13 }, to: { x: 100, y: 13 } });
});

it('while a length is typed, the others it changes are marked (4e-0)', () => {
  // 100 canvas units a metre: what the pills showed when the field opened.
  const shown = (id, length) => ({
    dimension: { id, from: { x: 0, y: 0 }, to: { x: length, y: 0 } },
  });
  const baseline = lengthBaseline([shown('a', 300), shown('b', 50), shown(null, 70)], 100);
  expect([...baseline.entries()]).toEqual([
    ['a', 3],
    ['b', 0.5],
  ]);
  const now = (id, length) => ({ id, from: { x: 0, y: 0 }, to: { x: length, y: 0 } });
  expect(changedSince(baseline, now('a', 300), 100)).toBe(false);
  expect(changedSince(baseline, now('a', 350), 100)).toBe(true);
  // Not shown before, or no id: not marked.
  expect(changedSince(baseline, now('c', 10), 100)).toBe(false);
  expect(changedSince(baseline, now(null, 10), 100)).toBe(false);
  expect(changedSince(null, now('a', 350), 100)).toBe(false);
});
