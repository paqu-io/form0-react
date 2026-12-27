import { describe, expect, it } from 'vitest';
import {
  drawFindingMarkers,
  elementAtPath,
  findingMarkerAnchors,
} from 'form0-core/building-plan/canvas/internals';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// What a plan lists of its findings and problems is core's (`building-plan-canvas-issues.test.js`).
describe('markers', () => {
  const plan = {
    zoomLevel: 1,
    rooms: [
      {
        id: 'r1',
        path: [
          { key: 'floors', index: 0 },
          { key: 'rooms', index: 0 },
        ],
        rect: { x: 0, y: 0, width: 100, height: 80 },
        _labelRect: { x: 30, y: 30, width: 40, height: 20 },
      },
    ],
    walls: [
      {
        id: 'face',
        path: [
          { key: 'floors', index: 0 },
          { key: 'rooms', index: 0 },
          { key: 'walls', index: 0 },
        ],
        points: [
          { x: 0, y: 0 },
          { x: 60, y: 0 },
          { x: 60, y: 40 },
        ],
      },
    ],
  };

  it('finds the element of a row by its index path, none for a floor', () => {
    expect(elementAtPath(plan, plan.walls[0].path)).toMatchObject({ collection: 'walls' });
    expect(elementAtPath(plan, [{ key: 'floors', index: 0 }])).toBeNull();
  });

  it("hangs a wall's marker halfway along its face and a room's at its name", () => {
    expect(findingMarkerAnchors(plan, [plan.walls[0].path, plan.rooms[0].path])).toEqual([
      { x: 50, y: 0 },
      { x: 70, y: 30 },
    ]);
  });

  it('draws a disc per marker in the colour given', () => {
    const fills = [];
    const ctx = new Proxy(
      {},
      {
        get: (target, name) =>
          name in target
            ? target[name]
            : name === 'fill'
              ? () => fills.push(target.fillStyle)
              : () => {},
        set: (target, name, value) => ((target[name] = value), true),
      }
    );
    drawFindingMarkers(
      ctx,
      [
        { x: 0, y: 0 },
        { x: 10, y: 10 },
      ],
      { color: 'red', ground: 'white' }
    );
    expect(fills).toEqual(['red', 'red']);
  });
});

it('selects the element of a row from outside, as a click does', () => {
  const selections = [];
  const c = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    rooms: [{ id: 'r1', path: [{ key: 'rooms', index: 0 }] }],
    walls: [
      {
        id: 'face',
        roomId: 'r1',
        path: [
          { key: 'rooms', index: 0 },
          { key: 'walls', index: 0 },
        ],
      },
    ],
    doors: [],
    windows: [],
    columns: [],
    beams: [],
    selection: { collection: 'doors', id: 'd' },
    render() {
      this.reportSelection();
    },
  });
  c.on('selection', (selection) => selections.push(selection));
  expect(
    c.selectRow([
      { key: 'rooms', index: 0 },
      { key: 'walls', index: 0 },
    ])
  ).toBe(true);
  expect(c.selection).toEqual({ collection: 'walls', id: 'face' });
  expect(selections.at(-1)).toMatchObject({ collection: 'walls', id: 'face', roomId: 'r1' });
  expect(c.selectRow([{ key: 'rooms', index: 3 }])).toBe(false);
});
