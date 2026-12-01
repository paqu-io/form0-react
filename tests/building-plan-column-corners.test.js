import { describe, expect, it } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import {
  columnCornerAt,
  columnCornerHandles,
  columnCornerKeys,
  columnCornerLengths,
  dragColumnCorner,
  endColumnCorner,
  startColumnCorner,
} from '../src/building-plan/column-corners.js';
import { hoverCursor } from '../src/building-plan/canvas-cursors.js';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';
import { planText } from '../src/building-plan/plan-text.js';

// Step 4, 4f (T7, C1 to C6; 2026-12-01): a selected column's corner handles. Shown at its four
// corners from 40 px on screen, not on a turned column, only where the canvas resizes; a drag
// keeps the corner across: core places the dragged corner, the column previews its new size with
// its lengths (the sizes changing), and the release applies `resize_column`, one edit; with Shift
// (4f-2) only the way the pointer moved more since the press. A 5 × 3.6 m
// room at 100 canvas units a metre; column C at (1.2, 0.8), 0.3 × 0.4 (x 105..135, y 60..100).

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
  const snapshotRoom = () => controller.snapshot.rooms.find((room) => room.id === roomId);
  const column = { ...controller.snapshot.columns.find((entry) => entry.id === columnId) };
  column._renderRect = { x: 105, y: 60, width: 30, height: 40 };
  const canvas = {
    controller,
    mode: 'select',
    // At 1.5x zoom: the column 45 × 60 px on screen.
    zoomLevel: 1.5,
    gridSize: 100,
    selectedColumnId: columnId,
    columns: [column],
    rooms: [snapshotRoom()],
    px: (value) => value / 1.5,
    showsHandles: () => true,
    getRoomRect: () => snapshotRoom().rect,
  };
  const stored = () => controller.snapshot.columns.find((entry) => entry.id === columnId);
  return { canvas, column, stored };
}

describe("a column's corner handles (4f)", () => {
  it('the selected column’s four corners, each keeping the one across', () => {
    const { canvas } = setup();
    const handles = columnCornerHandles(canvas);
    expect(handles.map((handle) => [handle.handle, handle.point])).toEqual([
      ['top-left', { x: 105, y: 60 }],
      ['top-right', { x: 135, y: 60 }],
      ['bottom-right', { x: 135, y: 100 }],
      ['bottom-left', { x: 105, y: 100 }],
    ]);
    expect(handles[2].keep).toEqual({ x: 'left', y: 'top' });
    expect(columnCornerAt(canvas, { x: 137, y: 102 })?.handle).toBe('bottom-right');
    expect(columnCornerAt(canvas, { x: 120, y: 80 })).toBeNull();
  });

  it('none under 40 px on screen, on a turned column, or where the canvas doesn’t resize', () => {
    // 30 × 40 units at 1x zoom: 30 px wide.
    const small = setup().canvas;
    small.px = (value) => value;
    expect(columnCornerHandles(small)).toEqual([]);
    const turned = setup().canvas;
    turned.columns[0].rotation = 30;
    expect(columnCornerHandles(turned)).toEqual([]);
    const locked = setup().canvas;
    locked.showsHandles = () => false;
    expect(columnCornerHandles(locked)).toEqual([]);
  });

  it('a corner dragged: placed by core, previewed with its lengths; released, resized', async () => {
    const { canvas, column, stored } = setup();
    const handle = columnCornerHandles(canvas)[2];
    // Pressed 2 units off the corner: the corner keeps that offset from the pointer.
    startColumnCorner(canvas, handle, { x: 137, y: 102 });
    // A wobble is still a click.
    expect(dragColumnCorner(canvas, { x: 138, y: 103 })).toBe(false);
    expect(dragColumnCorner(canvas, { x: 157.3, y: 122.6 })).toBe(true);
    // x 105..155, y 60..121 in a 500 × 360 room.
    expect(column.preview.centerU).toBeCloseTo(130 / 500, 9);
    expect(column.preview.centerV).toBeCloseTo(90.5 / 360, 9);
    expect(column.preview.width).toBeCloseTo(0.5, 9);
    expect(column.preview.height).toBeCloseTo(0.61, 9);
    const lengths = columnCornerLengths(canvas, { minLength: 0.5 });
    const size = (d) => Math.round(Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y));
    // Clearances from the kept sides (left, top), then the width and the depth, changing.
    expect(lengths.map(size)).toEqual([105, 60, 50, 61]);
    expect(lengths.map((d) => d.changing)).toEqual([false, false, true, true]);
    await endColumnCorner(canvas);
    expect(canvas.columnCornerState).toBeNull();
    expect(column.preview).toBeUndefined();
    expect(stored().width).toBeCloseTo(0.5, 9);
    expect(stored().height).toBeCloseTo(0.61, 9);
    expect(stored().position.x).toBeCloseTo(1.3, 9);
    expect(stored().position.y).toBeCloseTo(0.905, 9);
  });

  it('a press released without moving changes nothing', async () => {
    const { canvas, stored } = setup();
    const handle = columnCornerHandles(canvas)[0];
    startColumnCorner(canvas, handle, handle.point);
    await endColumnCorner(canvas);
    expect(stored().width).toBeCloseTo(0.3, 9);
    expect(stored().position.x).toBeCloseTo(1.2, 9);
  });

  it('the cursor: the diagonal through the corner, where the canvas resizes', () => {
    const can = { canResize: true, canMoveStructural: true };
    expect(hoverCursor({ type: 'column-corner', handle: 'bottom-right' }, can)).toBe('nwse-resize');
    expect(hoverCursor({ type: 'column-corner', handle: 'top-right' }, can)).toBe('nesw-resize');
    expect(
      hoverCursor({ type: 'column-corner', handle: 'top-left' }, { canMoveStructural: true })
    ).toBe('default');
  });

  it('Shift: the way the pointer moved more since the press; released, both ways again', () => {
    const { canvas, column } = setup();
    // The bottom-right corner (135, 100), the top-left kept.
    const handle = columnCornerHandles(canvas)[2];
    startColumnCorner(canvas, handle, handle.point);
    // Mostly sideways: the width only, the depth as it was.
    dragColumnCorner(canvas, { x: 157.3, y: 105 }, { oneWay: true });
    expect(column.preview.width).toBeCloseTo(0.52, 9);
    expect(column.preview.height).toBeCloseTo(0.4, 9);
    // Shift released, the pointer still: both ways at once.
    expect(columnCornerKeys(canvas, { oneWay: false })).toBe(true);
    expect(column.preview.height).toBeCloseTo(0.45, 9);
    // Mostly down with Shift: the depth only, the width back as it was.
    dragColumnCorner(canvas, { x: 140, y: 130 }, { oneWay: true });
    expect(column.preview.width).toBeCloseTo(0.3, 9);
    expect(column.preview.height).toBeCloseTo(0.7, 9);
  });

  it('while a corner is dragged, the status line names its keys', () => {
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      lengthsShown: true,
      columnCornerState: { moved: true },
      presentation: { unitFor: () => 'm' },
    });
    expect(canvas.statusTextKey()).toBe('plan.status.columnCorner.m');
    expect(planText('plan.status.columnCorner.m')).toContain('{shift}');
    canvas.presentation = { unitFor: () => 'ft' };
    expect(canvas.statusTextKey()).toBe('plan.status.columnCorner.ft');
    canvas.columnCornerState = null;
    expect(canvas.statusTextKey()).toBe('plan.status.lengths.ft');
  });
});
