import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanPresentation,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { roomLengths } from '../src/building-plan/room-lengths.js';
import { linearRestLengths } from '../src/building-plan/element-lengths.js';
import {
  elementSlopeFor,
  roomSlopeFor,
  slopePillSpots,
  slopeShownKey,
} from '../src/building-plan/slope-lengths.js';
import {
  LENGTH_EDIT_EVENT,
  LENGTH_PREVIEW_DELAY,
  afterLengthsDrawn,
  applyLengthEdit,
  cancelLengthEdit,
  lengthHover,
  lengthEditMarks,
  lengthPress,
  typeLength,
} from '../src/building-plan/length-typing.js';

// D11 (2026-12-21): a diagonal's run, rise and angle typed on the plan, through core's canvas
// controller (`set_length` with `run`, `rise` or `angle`), with a stand-in for the legacy canvas
// (it draws the room's lengths and, while a diagonal's length or one of its values is open, its
// triangle's pills, 40 × 18 px, at 100%; decided 2026-12-21 after the hand test).
// A 5 × 3.6 m room whose top-right corner is lowered 0.6 m: its top side slants from (0, 0) to
// (5, 0.6), run 5, rise 0.6; the room is selected, no wall row.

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

function setup({ beam = null } = {}) {
  const meta = expandBuildingPlanSchema(SCHEMA).buildingPlanMeta[0];
  const session = createBuildingPlanSession();
  const floorId = session.apply({
    type: 'create_floor',
    values: {
      floor_name: { choice: [{ value: 'ground_floor', label: 'Ground floor' }], other: [] },
      floor_elevation: 0,
      floor_structural_clear_height: 3,
      floor_interior_wall_thickness: 0.2,
      floor_exterior_wall_thickness: 0.2,
    },
    defaults: { wall_height: 3 },
  }).created.id;
  session.apply({ type: 'create_room', floorId, rectangle: { x: 0, y: 0, width: 5, height: 3.6 } });
  const room = () => session.getSnapshot().floors[0].rooms[0];
  const corner = room().vertices.find((vertex) => vertex.x === 5 && vertex.y === 0);
  session.apply({
    type: 'move_corner',
    floorId,
    roomId: room().id,
    vertexId: corner.id,
    point: { x: 5, y: 0.6 },
  });
  // A diagonal beam (D11): its free end moves.
  const beamId =
    beam &&
    session.apply({
      type: 'create_element',
      floorId,
      roomId: room().id,
      collection: 'beams',
      element: { ...beam, width: 0.25, height: 0.3 },
    }).created.id;
  let record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  const controller = new BuildingPlanCanvasController({
    meta,
    readRecord: () => record,
    writeRecord: (next) => ((record = next), true),
  });
  controller.setGridSize(100);
  controller.scope = { floorId, roomId: room().id };
  const element = new EventTarget();
  const events = [];
  element.addEventListener(LENGTH_EDIT_EVENT, (event) => events.push(event.detail));
  const noop = () => {};
  const canvas = {
    controller,
    presentation: createBuildingPlanPresentation({}),
    gridSize: 100,
    mode: 'select',
    readOnly: false,
    canvas: element,
    ctx: new Proxy({}, { get: () => noop }),
    planTheme: {},
    px: (value) => value,
    worldToScreen: (point) => point,
    setHoverState: noop,
    updateStatusLine: noop,
    render: () => draw(),
  };
  const beamNow = () => controller.getSnapshot().beams.find((entry) => entry.id === beamId);
  function draw() {
    const shown = controller.getSnapshot().rooms[0];
    const dimensions = beamId
      ? linearRestLengths(beamNow(), { pixel: 1 })
      : roomLengths(shown, { minLength: 0.5 }).dimensions;
    const pills = dimensions.map((dimension) => ({
      centre: {
        x: (dimension.from.x + dimension.to.x) / 2 + dimension.normal.x * dimension.offset,
        y: (dimension.from.y + dimension.to.y) / 2 + dimension.normal.y * dimension.offset,
      },
      angle: 0,
      width: 40,
      height: 18,
      dimension,
    }));
    const key = slopeShownKey(canvas);
    const options = { gridSize: 100, keep: canvas.lengthEdit?.keep };
    const slope = beamId
      ? elementSlopeFor(beamNow(), key, options)
      : roomSlopeFor(shown, key, options);
    if (slope) {
      const spots = slopePillSpots(slope, { pixel: 1, widths: { run: 40, rise: 40, angle: 40 } });
      for (const dimension of slope.dimensions)
        pills.push({
          centre: spots[dimension.measure],
          angle: 0,
          width: 40,
          height: 18,
          dimension,
        });
    }
    canvas.lengthPills = pills;
    canvas.lengthPillsRoomId = shown.id;
    afterLengthsDrawn(canvas);
  }
  draw();
  const pillOf = (measure) => canvas.lengthPills.find((pill) => pill.dimension.measure === measure);
  // The diagonal's own length: the slanted side's, or the beam's.
  const size = (d) => Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y);
  const lengthPill = () =>
    canvas.lengthPills
      .filter(
        ({ dimension: d }) =>
          !d.measure && d.ends && Math.abs(d.from.x - d.to.x) > 1 && Math.abs(d.from.y - d.to.y) > 1
      )
      .sort((a, b) => size(b.dimension) - size(a.dimension))[0];
  return { canvas, controller, events, pillOf, lengthPill };
}

// A press that applies runs on: what it starts settles.
const settle = async () => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};
// The diagonal's length opened, then one of its values pressed (nothing typed: none applied).
const open = async (t, measure) => {
  lengthPress(t.canvas, t.lengthPill().centre);
  if (!measure) return;
  lengthPress(t.canvas, t.pillOf(measure).centre);
  await settle();
};

const type = (t, text) => {
  typeLength(t.canvas, text);
  vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
};
// The room's corners in the record written last, rounded to the millimetre.
const corners = (t) => {
  const plan = t.controller.getSnapshot();
  return plan.rooms[0].vertices.map((p) => [
    Math.round(p.x * 10) / 1000,
    Math.round(p.y * 10) / 1000,
  ]);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('typing a diagonal’s run, rise and angle (D11)', () => {
  it('none at rest; the diagonal’s length opened, the room selected: its run, rise and angle', () => {
    const t = setup();
    expect(t.pillOf('run')).toBeUndefined();
    expect(lengthPress(t.canvas, t.lengthPill().centre)).toBe(true);
    expect(t.events.at(-1)).toMatchObject({ text: '5.036', measure: 'length' });
    expect(['run', 'rise', 'angle'].map((m) => Boolean(t.pillOf(m)))).toEqual([true, true, true]);
    // Its values hovered while its length is open (they can be clicked); other lengths not, as
    // while any length is typed.
    expect(lengthHover(t.canvas, t.pillOf('rise').centre)).toEqual({
      type: 'length',
      key: `length:${t.pillOf('rise').dimension.key}`,
    });
    const other = t.canvas.lengthPills.find(
      (pill) => !pill.dimension.measure && pill.dimension.ends && pill !== t.lengthPill()
    );
    expect(lengthHover(t.canvas, other.centre)).toBeNull();
    cancelLengthEdit(t.canvas);
    t.canvas.render();
    expect(t.pillOf('run')).toBeUndefined();
  });

  it('the run pill opens a run edit, tagged; typed and applied, the far corner moves along x', async () => {
    const t = setup();
    lengthPress(t.canvas, t.lengthPill().centre);
    const run = t.pillOf('run');
    expect(lengthPress(t.canvas, run.centre)).toBe(true);
    await settle();
    expect(t.events.at(-1)).toMatchObject({ text: '5.00', status: 'ready', measure: 'run' });
    // The marks: the kept end's square at the side's start, the arrow at its end.
    expect(lengthEditMarks(t.canvas)).toMatchObject({
      kept: { x: 0, y: 0 },
      moving: { x: 500, y: 60 },
    });
    type(t, '4.5');
    expect(t.canvas.lengthEdit.command()).toMatchObject({ run: 4.5, keep: 'from' });
    expect(t.canvas.lengthEdit.command().length).toBeUndefined();
    await applyLengthEdit(t.canvas);
    expect(t.canvas.lengthEdit).toBeNull();
    // Closed with its field: the triangle too.
    expect(t.pillOf('run')).toBeUndefined();
    expect(corners(t)).toContainEqual([4.5, 0.6]);
    expect(corners(t)).toContainEqual([4.5, 3.6]);
  });

  it('a rise keeps the run; an angle keeps the length, typed in degrees', async () => {
    let t = setup();
    await open(t, 'rise');
    type(t, '1');
    await applyLengthEdit(t.canvas);
    expect(corners(t)).toContainEqual([5, 1]);
    t = setup();
    await open(t, 'angle');
    expect(t.events.at(-1)).toMatchObject({ text: '6.8°', measure: 'angle' });
    type(t, '10°');
    expect(t.canvas.lengthEdit.status).toBe('ready');
    await applyLengthEdit(t.canvas);
    const length = Math.hypot(5, 0.6);
    const x = Math.round(length * Math.cos(Math.PI / 18) * 1000) / 1000;
    const y = Math.round(length * Math.sin(Math.PI / 18) * 1000) / 1000;
    expect(corners(t)).toContainEqual([x, y]);
  });

  it('not an angle: the field says so with an example', async () => {
    const t = setup();
    await open(t, 'angle');
    type(t, 'abc');
    expect(t.events.at(-1)).toMatchObject({ status: 'invalid', measure: 'angle' });
    expect(t.canvas.lengthEdit.example).toBe('30.0°');
  });

  it('Tab from the run opens the rise once the plan shows the change', async () => {
    const t = setup();
    await open(t, 'run');
    type(t, '4.5');
    await applyLengthEdit(t.canvas, 1);
    for (let i = 0; i < 5; i += 1) t.canvas.render();
    expect(t.canvas.lengthEdit?.dimension.measure).toBe('rise');
    expect(t.events.at(-1)).toMatchObject({ text: '0.60', measure: 'rise' });
  });

  it('a diagonal beam: its rise typed, its free end moves', async () => {
    const t = setup({ beam: { start: { x: 1, y: 1 }, end: { x: 4, y: 2.5 } } });
    expect(t.pillOf('rise')).toBeUndefined();
    await open(t, 'rise');
    expect(t.events.at(-1)).toMatchObject({ text: '1.50', measure: 'rise' });
    type(t, '1');
    await applyLengthEdit(t.canvas);
    const beam = t.controller.getSnapshot().beams[0];
    // The snapshot's beams are in metres.
    const metres = (p) => [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000];
    expect([metres(beam.start), metres(beam.end)]).toEqual([
      [1, 1],
      [4, 2],
    ]);
  });
});
