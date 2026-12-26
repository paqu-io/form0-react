import { expect, it } from 'vitest';
import { currentMark } from 'form0-core/building-plan/canvas/internals';

// The insertion mark (3b) stands for a place on its wall, or in its room. 4e hand test
// (2026-12-01): a wall typed shorter left the mark floating where the wall's end had been, until
// the next click. It shows, and "Add door" uses it, only while it still lies on its wall (in its
// room): whatever moved the wall (a typed length, its preview, undo, the form).

// A 3 m wall (canvas units at 100 a metre) down the left of a 5 × 3 m room, drawn bottom to top.
const room = (height = 300) => ({
  id: 'a',
  vertices: [
    { x: 0, y: 300 - height },
    { x: 500, y: 300 - height },
    { x: 500, y: 300 },
    { x: 0, y: 300 },
  ],
});
const plan = (mark, points) => ({
  insertionMark: mark,
  selection: { collection: 'walls', id: 'w' },
  rooms: [room()],
  walls: [{ id: 'w', roomId: 'a', points }],
  getRenderedWallPoints: (wall) => wall.previewPoints || wall.points,
});
const onWall = (point) => ({ kind: 'wall', wallId: 'w', roomId: 'a', point });
const left = (top) => [
  { x: 0, y: 300 },
  { x: 0, y: top },
];

it('a mark on its wall stays while it lies on it; a wall moved from under it hides it', () => {
  // Near the top, the top end typed 60 cm lower: no longer on the wall.
  const nearTop = onWall({ x: 0, y: 30 });
  expect(currentMark(plan(nearTop, left(0)))).toBe(nearTop);
  expect(currentMark(plan(nearTop, left(60)))).toBeNull();
  // Near the bottom, the end that stayed: still where it was put.
  const nearBottom = onWall({ x: 0, y: 270 });
  expect(currentMark(plan(nearBottom, left(60)))).toBe(nearBottom);
  // The wall moved across (the room typed narrower), or only its preview.
  expect(
    currentMark(
      plan(nearBottom, [
        { x: 40, y: 300 },
        { x: 40, y: 0 },
      ])
    )
  ).toBeNull();
  const previewed = plan(nearBottom, left(0));
  previewed.walls[0].previewPoints = left(0).map((p) => ({ x: p.x + 40, y: p.y }));
  expect(currentMark(previewed)).toBeNull();
});

it('on a slanted wall, a mark put on it is found on it', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 300, y: 170 },
  ];
  const t = 0.37;
  const mark = onWall({ x: 300 * t, y: 170 * t });
  expect(currentMark(plan(mark, points))).toBe(mark);
});

it('a mark in the room hides when the room no longer holds it', () => {
  const mark = { kind: 'room', roomId: 'a', point: { x: 250, y: 40 } };
  const p = plan(mark, left(0));
  expect(currentMark(p)).toBe(mark);
  p.rooms = [room(240)];
  expect(currentMark(p)).toBeNull();
});
