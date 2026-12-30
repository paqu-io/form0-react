import { expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// 3b (decided 2026-12-11): the canvas draws the names core's snapshot gives, shortening nothing
// itself (it turned an English "Room 2" into R#2 and "Wall 7" into W#7, but not "Stanza 2"); a
// room's full name, cut with "…" rather than shrunk below 0.7.

/** A bare canvas whose text is 6 px a character; the text it draws. */
function canvas(extra) {
  const texts = [];
  const ctx = new Proxy(
    {},
    {
      get: (target, name) => {
        if (name in target) return target[name];
        if (name === 'measureText')
          return (text) => ({
            width: String(text).length * 6,
            actualBoundingBoxAscent: 8,
            actualBoundingBoxDescent: 3,
          });
        if (name === 'fillText') return (text) => texts.push(text);
        return () => {};
      },
      set: (target, name, value) => ((target[name] = value), true),
    }
  );
  const c = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    ctx,
    zoomLevel: 1,
    labelSettings: { rooms: true, walls: false },
    walls: [],
    ...extra,
  });
  return { c, texts };
}

const square = (size) => [
  { x: 0, y: 0 },
  { x: size, y: 0 },
  { x: size, y: size },
  { x: 0, y: size },
];
const room = (size, displayLabel) => ({
  id: 'r',
  displayLabel,
  vertices: square(size),
  rect: { x: 0, y: 0, width: size, height: size },
});
const drawnRoom = (size, name) => {
  const subject = room(size, name);
  const { c, texts } = canvas({ rooms: [subject] });
  c.drawRoom(subject);
  return texts;
};

it("draws a room's name as core gives it, in any language: Room 2, not R#2", () => {
  expect(drawnRoom(400, 'Room 2')).toEqual(['Room 2']);
  expect(drawnRoom(400, 'Stanza 2')).toEqual(['Stanza 2']);
  expect(drawnRoom(400, '')).toEqual([]);
});

it("cuts a room's name with … rather than shrink it below 0.7", () => {
  // At 60 it would fit in full only at 0.4 (the 3b hand test: it shrank and never cut).
  const name = 'Living and dining room';
  const [text] = drawnRoom(60, name);
  expect(text.endsWith('…')).toBe(true);
  expect(name.startsWith(text.slice(0, -1))).toBe(true);
  expect(text.length).toBeLessThan(name.length);
});

it("names a selected wall by the label core gives, not the canvas's own code", () => {
  const subject = { id: 'r', vertices: square(100), rect: { x: 0, y: 0, width: 100, height: 100 } };
  const wall = {
    id: 'w',
    roomId: 'r',
    displayLabel: 'Wall 7',
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ],
  };
  const { c, texts } = canvas({
    rooms: [subject],
    walls: [wall],
    selection: { collection: 'walls', id: 'w' },
  });
  c.drawWall(wall);
  expect(texts).toEqual(['Wall 7']);
});

it('paints every name over the elements: a door does not cover the name of the wall beside it', () => {
  // The hand test of 2026-12-24: a selected wall's name was painted with its wall, then the door
  // of the next wall over it.
  const subject = { ...room(400, 'Bedroom'), wallIds: [] };
  const wall = {
    id: 'w',
    roomId: 'r',
    displayLabel: 'W8.1',
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ],
  };
  const { c, texts } = canvas({
    canvas: { width: 800, height: 600 },
    panOffset: { x: 0, y: 0 },
    gridSize: 100,
    hasFloors: true,
    rooms: [subject],
    walls: [wall],
    columns: [],
    beams: [],
    doors: [],
    windows: [],
    selection: { collection: 'walls', id: 'w' },
  });
  const after = (name) => () => void texts.push(name);
  Object.assign(c, {
    drawColumn: after('column'),
    drawBeam: after('beam'),
    roomBeamShown: () => true,
    drawOpenings: after('door'),
    drawWallBeams: after('wall beam'),
    columns: [{}],
    beams: [{}],
    front: { on: false },
    in3d: { on: false },
    planLengths: () => ({}),
    layLengths: () => null,
    drawLengths: after('lengths'),
  });
  for (const name of [
    'updateStatusLine',
    'reportSelection',
    'drawGrid',
    'drawPhysicalWalls',
    'drawAlignmentGuides',
    'drawEditingCuts',
    'drawCornerControls',
    'drawWallGrip',
    'drawFindings',
    'drawRefusal',
  ])
    c[name] = () => {};
  c.render();
  expect(texts).toEqual(['column', 'beam', 'door', 'wall beam', 'Bedroom', 'W8.1', 'lengths']);
  // The room and the wall still know where their names are, for a click on them.
  expect(subject._labelRect && wall._labelRect).toBeTruthy();
});
