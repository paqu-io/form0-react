import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanPresentation,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { LENGTH_EDIT_EVENT, LENGTH_PREVIEW_DELAY } from '../src/building-plan/length-typing.js';
import { beamDragLengths } from '../src/building-plan/beam-placement.js';
import { wallDraftLengths } from '../src/building-plan/draw-targets.js';
import { fieldKey, fieldTyped } from '../src/building-plan/field-typing.js';
import {
  afterDrawDrawn,
  cancelDraw,
  finishDraw,
  pointDraw,
  startLineDraw,
} from '../src/building-plan/draw-typing.js';

// Step 4, 4g-2 (T14, TD2 to TD7; 2026-12-01): a free wall and a room beam drawn by typing their
// length after the first end, in a room entry, through core's canvas controller, with a stand-in
// for the legacy canvas. The room is 0..5 × 0..3 m; canvas units at 100 a metre. Core works out
// the end (`checkFreeWall`, `checkBeam`) and draws it (`create_free_wall`, `create_beam`).

const SCHEMA = {
  form: {
    name: 'B',
    elements: [
      {
        type: 'BuildingPlanSection',
        key: 'plan',
        data_name: 'plan',
        label: 'Plan',
        description: null,
        description_mode: null,
        visible: true,
        visible_conditions: null,
        read_only: false,
        read_only_conditions: null,
        node_overrides: null,
      },
    ],
  },
};

function setup() {
  const meta = expandBuildingPlanSchema(SCHEMA).buildingPlanMeta[0];
  const session = createBuildingPlanSession({ derivedCommands: true });
  const floorId = session.apply({
    type: 'create_floor',
    values: {
      floor_name: { choice: [{ value: 'ground_floor', label: 'Ground floor' }], other: [] },
      floor_elevation: 0,
      floor_height: 3,
      floor_interior_wall_thickness: 0.2,
      floor_exterior_wall_thickness: 0.2,
    },
    defaults: { wall_height: 3 },
  }).created.id;
  session.apply({ type: 'create_room', floorId, rectangle: { x: 0, y: 0, width: 5, height: 3 } });
  const roomId = session.getSnapshot().floors[0].rooms[0].id;
  let record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  const reported = [];
  const controller = new BuildingPlanCanvasController({
    meta,
    derivedCommands: true,
    readRecord: () => record,
    writeRecord: (next) => ((record = next), true),
    reportIssues: (issues) => reported.push(issues),
  });
  controller.setGridSize(100);
  controller.scope = { floorId, roomId };
  const element = new EventTarget();
  const events = [];
  element.addEventListener(LENGTH_EDIT_EVENT, (event) => events.push(event.detail));
  const noop = () => {};
  const canvas = {
    controller,
    presentation: createBuildingPlanPresentation({}),
    gridSize: 100,
    mode: 'draw-wall',
    canvas: element,
    walls: [],
    beams: [],
    get rooms() {
      return controller.getSnapshot().rooms;
    },
    getRoomRect: (id) => controller.getSnapshot().rooms.find((room) => room.id === id)?.rect,
    px: (value) => value,
    worldToScreen: (point) => point,
    updateStatusLine: noop,
    updateCursor: noop,
    updateButtonStates: noop,
    render: () => {
      // What the canvas draws: the draft's length, a pill on its middle.
      const limits = { minLength: 0.5, pixel: 1 };
      const dimensions =
        wallDraftLengths(canvas, limits) ||
        beamDragLengths(canvas, { ...limits, newWidth: 0.15 }) ||
        [];
      const pills = dimensions.map((d) => ({
        centre: { x: (d.from.x + d.to.x) / 2, y: (d.from.y + d.to.y) / 2 - 20 },
      }));
      afterDrawDrawn(canvas, pills, dimensions);
    },
  };
  // The free walls drawn: their centrelines, canvas units, rounded.
  const freeWalls = () =>
    controller
      .getSnapshot()
      .walls.filter((wall) => wall.sidePoints)
      .map((wall) =>
        wall.points.map((p) => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100])
      );
  const beams = () => controller.session.getSnapshot().floors[0].rooms[0].beams;
  return { canvas, controller, events, reported, roomId, freeWalls, beams };
}

const type = (t, text) => {
  fieldTyped(t.canvas, text);
  vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
};
const wall = (t, start, pointer = start) =>
  startLineDraw(t.canvas, { kind: 'wall', roomId: t.roomId, start, pointer });
const beam = (t, start, pointer = start) =>
  startLineDraw(t.canvas, {
    kind: 'beam',
    roomId: t.roomId,
    start,
    pointer,
    width: 0.15,
    height: 0.3,
  });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('a free wall drawn by typing (4g-2)', () => {
  it('a click places its first end; its length typed, Enter draws it towards the pointer, selected', async () => {
    const t = setup();
    wall(t, { x: 100, y: 120 });
    expect(t.events.at(-1)).toMatchObject({ key: 'draw:wall:length', text: '0.00', live: true });
    expect(t.canvas.hintOverride).toBe('plan.status.lineTyping');
    pointDraw(t.canvas, { x: 400, y: 120 });
    expect(t.events.at(-1)).toMatchObject({ text: '3.00', live: true });
    type(t, '2.5');
    expect(t.events.at(-1)).toMatchObject({ text: '2.5', live: false, status: 'ready' });
    expect(t.canvas.wallDraft.end).toEqual({ x: 350, y: 120 });
    await fieldKey(t.canvas, 'Enter', false);
    expect(t.freeWalls()).toEqual([
      [
        [100, 120],
        [350, 120],
      ],
    ]);
    const drawn = t.controller.getSnapshot().walls.find((entry) => entry.sidePoints);
    expect(t.canvas.selectedWallId).toBe(drawn.id);
    expect(t.canvas.drawEdit).toBeNull();
    expect(t.canvas.wallDraft).toBeNull();
    expect(t.events.at(-1)).toBeNull();
  });

  it('typed past the room: refused by core, Enter draws nothing; a shorter one draws', async () => {
    const t = setup();
    wall(t, { x: 100, y: 120 }, { x: 400, y: 120 });
    type(t, '4.5');
    expect(t.events.at(-1)).toMatchObject({ status: 'refused' });
    expect(t.reported.at(-1)[0].code).toBe('free_wall_outside_room');
    await fieldKey(t.canvas, 'Enter', false);
    expect(t.freeWalls()).toEqual([]);
    type(t, '3.5');
    await fieldKey(t.canvas, 'Enter', false);
    expect(t.freeWalls()).toEqual([
      [
        [100, 120],
        [450, 120],
      ],
    ]);
  });

  it('keyboard only: the pointer left on its first end, the length goes to the right', async () => {
    const t = setup();
    wall(t, { x: 100, y: 120 });
    fieldTyped(t.canvas, '2');
    await fieldKey(t.canvas, 'Enter', false);
    expect(t.freeWalls()).toEqual([
      [
        [100, 120],
        [300, 120],
      ],
    ]);
  });

  it('the second click draws what is shown: the typed length towards the click', async () => {
    const t = setup();
    wall(t, { x: 100, y: 50 });
    type(t, '2');
    await finishDraw(t.canvas, { x: 100, y: 120 });
    expect(t.freeWalls()).toEqual([
      [
        [100, 50],
        [100, 250],
      ],
    ]);
  });
});

describe('a room beam drawn by typing (4g-2)', () => {
  it('its length typed, Enter draws it, 15 × 30 cm, selected; Esc draws nothing', async () => {
    const t = setup();
    t.canvas.mode = 'draw-beam';
    beam(t, { x: 100, y: 150 });
    expect(t.events.at(-1)).toMatchObject({ key: 'draw:beam:length', live: true });
    pointDraw(t.canvas, { x: 400, y: 150 });
    type(t, '2');
    expect(t.canvas.beamDraft.preview.endPoint).toEqual({ x: 300, y: 150 });
    await fieldKey(t.canvas, 'Enter', false);
    const drawn = t.beams().at(-1);
    expect(drawn.start).toEqual({ x: 1, y: 1.5 });
    expect(drawn.end).toEqual({ x: 3, y: 1.5 });
    expect([drawn.width, drawn.height]).toEqual([0.15, 0.3]);
    expect(t.canvas.selectedBeamId).toBe(drawn.id);
    expect(t.canvas.beamDraft).toBeNull();
    beam(t, { x: 100, y: 250 }, { x: 300, y: 250 });
    type(t, '1');
    cancelDraw(t.canvas);
    expect(t.beams()).toHaveLength(1);
    expect(t.canvas.drawEdit).toBeNull();
  });
});
