import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanPresentation,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import {
  afterSplitDrawn,
  applySplit,
  cancelSplit,
  LENGTH_PREVIEW_DELAY,
  placeSplit,
  splitAtOnce,
  splitLengths,
  steppedPlacement,
  swapSplit,
  typeSplit,
} from 'form0-core/building-plan/canvas/internals';
import { LENGTH_EDIT_EVENT, PLAN_PAGE } from '../src/building-plan/plan-page.js';
import { tellPage } from './fixtures/tell-page.js';

// Step 4, 4e (T8, SP1 to SP7; 2026-11-30): Split, place then type, through core's canvas
// controller, with a stand-in for the plan canvas. A 5 × 3.6 m room, a door on its top wall
// 1 m from the left corner, 0.9 m wide; the top row runs left to right.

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
  const top = () =>
    session
      .getSnapshot()
      .floors[0].walls.find((wall) => wall.segments.every((s) => s.start.y < 0 && s.end.y < 0));
  const forward = top().segments[0].start.x < top().segments[0].end.x;
  session.apply({
    type: 'create_opening',
    floorId,
    wallId: top().id,
    kind: 'door',
    offset: forward ? 1 : 3.1,
    width: 0.9,
    height: 2.1,
  });
  const room = session.getSnapshot().floors[0].rooms[0];
  let record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  const controller = new BuildingPlanCanvasController({
    meta,
    readRecord: () => record,
    writeRecord: (next) => ((record = next), true),
  });
  controller.setGridSize(100);
  controller.scope = { floorId, roomId: room.id };
  const element = new EventTarget();
  const events = [];
  element.addEventListener(LENGTH_EDIT_EVENT, (event) => events.push(event.detail));
  const noop = () => {};
  const canvas = {
    controller,
    presentation: createBuildingPlanPresentation({}),
    gridSize: 100,
    lengthStep: 0.01,
    mode: 'split',
    ...PLAN_PAGE,
    tell: tellPage,
    canvas: element,
    px: (value) => value,
    worldToScreen: (point) => point,
    updateStatusLine: noop,
    render: () => {
      // What the canvas draws: the two distances, a pill on each one's middle.
      const dimensions = splitLengths(canvas, { isInside: (p) => p.y > 0 && p.y < 360 });
      const pills = dimensions.map((d) => ({
        centre: { x: (d.from.x + d.to.x) / 2, y: (d.from.y + d.to.y) / 2 + d.offset },
      }));
      afterSplitDrawn(canvas, pills, dimensions);
    },
  };
  // The top row's placement, `x` metres from its left end, as core gives it.
  const at = (x) =>
    steppedPlacement(
      controller.getCutPlacement({ x: x * 100, y: 0 }, { roomId: room.id, zoom: 1 }),
      canvas
    );
  // The top side's rows as committed (the preview shows a typed split before Enter).
  const rows = () =>
    controller.snapshot.walls.filter(
      (wall) => wall.roomId === room.id && wall.points.every((p) => p.y === 0)
    );
  return { canvas, controller, events, at, rows };
}

const type = (t, text) => {
  typeSplit(t.canvas, text);
  vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
};
const lengthsOf = (t) =>
  splitLengths(t.canvas, { isInside: (p) => p.y > 0 }).map((d) =>
    Math.round(Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y))
  );

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Split, place then type (4e)', () => {
  it('pointing: the mark on the step, its two distances, into the room', () => {
    const t = setup();
    const placement = t.at(2.537);
    expect(placement.offset).toBeCloseTo(2.54, 9);
    t.canvas.cutDraft = placement;
    expect(lengthsOf(t)).toEqual([254, 246]);
    const [from] = splitLengths(t.canvas, { isInside: (p) => p.y > 0 });
    expect(from.normal.y).toBe(1);
    expect(from.changing).toBe(true);
  });

  it('a click places it, the field on the distance from 0; typing moves it; Enter splits', async () => {
    const t = setup();
    placeSplit(t.canvas, t.at(2.5));
    expect(t.events.at(-1)).toMatchObject({ text: '2.50', status: 'ready' });
    expect(t.canvas.hintOverride).toBe('plan.status.splitTyping');
    type(t, '3.2');
    expect(lengthsOf(t)).toEqual([320, 180]);
    expect(t.rows()).toHaveLength(1);
    await applySplit(t.canvas);
    expect(t.canvas.splitEdit).toBeNull();
    expect(t.events.at(-1)).toBeNull();
    expect(t.rows()).toHaveLength(2);
  });

  it('Tab measures from the other end; the field reopens there', async () => {
    const t = setup();
    placeSplit(t.canvas, t.at(2.5));
    swapSplit(t.canvas);
    expect(t.events.at(-1)).toMatchObject({ text: '2.50', key: expect.stringContaining(':end') });
    type(t, '1');
    expect(lengthsOf(t)).toEqual([400, 100]);
    await applySplit(t.canvas);
    expect(t.rows()).toHaveLength(2);
  });

  it('inside the door: refused by core, red, Enter does nothing; Esc goes back to pointing', async () => {
    const t = setup();
    placeSplit(t.canvas, t.at(2.5));
    type(t, '1.5');
    expect(t.events.at(-1)).toMatchObject({ status: 'refused' });
    await applySplit(t.canvas);
    expect(t.canvas.splitEdit).not.toBeNull();
    expect(t.rows()).toHaveLength(1);
    cancelSplit(t.canvas);
    expect(t.canvas.splitEdit).toBeNull();
    expect(t.canvas.cutDraft).toBeNull();
    expect(t.events.at(-1)).toBeNull();
  });

  it('a double-click splits at once where it placed the mark', async () => {
    const t = setup();
    placeSplit(t.canvas, t.at(3));
    await splitAtOnce(t.canvas);
    expect(t.rows()).toHaveLength(2);
    expect(t.canvas.splitEdit).toBeNull();
  });
});
