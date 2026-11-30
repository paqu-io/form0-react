import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanPresentation,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { columnRestLengths } from '../src/building-plan/element-lengths.js';
import {
  LENGTH_EDIT_EVENT,
  LENGTH_PREVIEW_DELAY,
  afterLengthsDrawn,
  applyLengthEdit,
  lengthPress,
  swapLengthEnd,
  typeLength,
} from '../src/building-plan/length-typing.js';

// Step 4, 4d-1 (2026-11-30): a selected column's lengths typed, through core's canvas controller
// (`set_length` with the column's ends), with a stand-in for the legacy canvas that draws the
// column's pills where its lengths put them. A 5 × 3.6 m room; column C at (1.2, 0.8), 0.3 wide
// and 0.4 deep (x 1.05..1.35, y 0.6..1.0).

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
  session.apply({ type: 'create_room', floorId, rectangle: { x: 0, y: 0, width: 5, height: 3.6 } });
  const roomId = session.getSnapshot().floors[0].rooms[0].id;
  const columnId = session.apply({
    type: 'create_element',
    floorId,
    roomId,
    collection: 'columns',
    element: { position: { x: 1.2, y: 0.8 }, width: 0.3, height: 0.4 },
  }).created.id;
  let record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  const controller = new BuildingPlanCanvasController({
    meta,
    derivedCommands: true,
    readRecord: () => record,
    writeRecord: (next) => ((record = next), true),
  });
  controller.setGridSize(100);
  controller.scope = { floorId, roomId };
  const element = new EventTarget();
  const events = [];
  element.addEventListener(LENGTH_EDIT_EVENT, (event) => events.push(event.detail));
  const noop = () => {};
  const canvas = {
    controller,
    presentation: createBuildingPlanPresentation(),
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
  const column = () => controller.getSnapshot().columns.find((entry) => entry.id === columnId);
  // What the canvas draws for the selected column: its lengths' pills, 40 × 18 px.
  function draw() {
    canvas.lengthPills = columnRestLengths(column()).map((dimension) => ({
      centre: {
        x: (dimension.from.x + dimension.to.x) / 2 + dimension.normal.x * dimension.offset,
        y: (dimension.from.y + dimension.to.y) / 2 + dimension.normal.y * dimension.offset,
      },
      angle: 0,
      width: 40,
      height: 18,
      dimension,
    }));
    canvas.lengthPillsRoomId = roomId;
    afterLengthsDrawn(canvas);
  }
  draw();
  const pill = (key) => canvas.lengthPills.find((entry) => entry.dimension.key === key);
  // The column's box in metres.
  const box = () => {
    const c = column();
    const lengths = c.lengths;
    const size = lengths.filter((entry) => entry.kind === 'size');
    const [width, depth] = size.map(
      (entry) => Math.round(Math.hypot(entry.to.x - entry.from.x, entry.to.y - entry.from.y)) / 100
    );
    const x = Math.min(...size.flatMap((entry) => [entry.from.x, entry.to.x])) / 100;
    return { x: Math.round(x * 1000) / 1000, width, depth };
  };
  return { canvas, controller, events, pill, box, columnId };
}

const type = (t, text) => {
  typeLength(t.canvas, text);
  vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("typing a column's lengths (4d-1)", () => {
  it('its clearance moves it; the wall stays', async () => {
    const t = setup();
    const clearance = t.canvas.lengthPills.find((entry) =>
      entry.dimension.key.startsWith(`column:${t.columnId}:left>face:`)
    );
    expect(lengthPress(t.canvas, clearance.centre)).toBe(true);
    expect(t.events.at(-1)).toMatchObject({ text: '1.05', status: 'ready' });
    type(t, '1.5');
    await applyLengthEdit(t.canvas);
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.box()).toEqual({ x: 1.5, width: 0.3, depth: 0.4 });
  });

  it('its width keeps the side towards the clearance; the arrow keeps the other', async () => {
    const t = setup();
    const width = t.pill(`column:${t.columnId}:left>column:${t.columnId}:right`);
    lengthPress(t.canvas, width.centre);
    expect(t.events.at(-1)).toMatchObject({ text: '0.30' });
    type(t, '0.5');
    await applyLengthEdit(t.canvas);
    expect(t.box()).toEqual({ x: 1.05, width: 0.5, depth: 0.4 });
    lengthPress(t.canvas, t.pill(`column:${t.columnId}:left>column:${t.columnId}:right`).centre);
    swapLengthEnd(t.canvas);
    type(t, '0.4');
    await applyLengthEdit(t.canvas);
    // Its right side (1.55) kept.
    expect(t.box()).toEqual({ x: 1.15, width: 0.4, depth: 0.4 });
  });
});
