import { describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { freeMoveKey, freeMoveRunning, movePoint } from '../src/building-plan/move-one-way.js';
import { snapColumnCentre } from '../src/building-plan/column-placement.js';
import { snapBeamMove } from '../src/building-plan/beam-placement.js';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';
import { planText } from '../src/building-plan/plan-text.js';

// Shift for moves (SM1 to SM5, 2026-12-01): a column, a room beam, a free wall or a room moved
// with Shift keeps to the direction the pointer has moved more since the press, the other
// coordinate exactly where it was; core's snapping holds it (`only`). A 5 × 3.6 m room at 100
// canvas units a metre; column C at (1.2, 0.8), 0.3 × 0.4; beam B from (1, 2) to (3, 2).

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
  const room = session.getSnapshot().floors[0].rooms[0];
  const columnId = session.apply({
    type: 'create_element',
    floorId,
    roomId: room.id,
    collection: 'columns',
    element: { position: { x: 1.2, y: 0.8 }, width: 0.3, height: 0.4 },
  }).created.id;
  const beamId = session.apply({
    type: 'create_beam',
    floorId,
    roomId: room.id,
    start: { x: 1, y: 2 },
    end: { x: 3, y: 2 },
  }).created.id;
  let record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  const controller = new BuildingPlanCanvasController({
    meta,
    derivedCommands: true,
    readRecord: () => record,
    writeRecord: (next) => ((record = next), true),
  });
  controller.setGridSize(100);
  controller.scope = { floorId, roomId: room.id };
  const plan = {
    controller,
    zoomLevel: 1,
    lastPointerEvent: null,
    getRoomRect: () => controller.getSnapshot().rooms[0].rect,
  };
  return { plan, roomId: room.id, columnId, beamId };
}

describe('Shift for moves (SM1 to SM5)', () => {
  it('keeps to the way the pointer has moved more since the press, re-decided as it moves', () => {
    const start = { x: 100, y: 100 };
    expect(movePoint(start, { x: 160, y: 130 }, false)).toEqual({
      point: { x: 160, y: 130 },
      only: null,
    });
    expect(movePoint(start, { x: 160, y: 130 }, true)).toEqual({
      point: { x: 160, y: 100 },
      only: 'x',
    });
    expect(movePoint(start, { x: 120, y: 30 }, true)).toEqual({
      point: { x: 100, y: 30 },
      only: 'y',
    });
  });

  it("a column's centre: core keeps the other coordinate where the column stood", () => {
    const { plan, roomId, columnId } = setup();
    const column = { roomId, columnId, width: 0.3, height: 0.4, from: { x: 120, y: 80 } };
    // The pointer mostly right but 6.4 units down: with Shift, y stays 80 exactly.
    const free = snapColumnCentre(plan, { x: 210.3, y: 86.4 }, column, (p) => p);
    expect(free.y).not.toBe(80);
    const oneWay = snapColumnCentre(
      plan,
      { x: 210.3, y: 86.4 },
      { ...column, only: 'x' },
      (p) => p
    );
    expect(oneWay).toEqual({ x: 210, y: 80 });
  });

  it("a room beam's ends: core keeps the other coordinate where the beam lay", () => {
    const { plan, roomId, beamId } = setup();
    const original = [
      { x: 100, y: 200 },
      { x: 300, y: 200 },
    ];
    const moved = original.map((p) => ({ x: p.x + 4.6, y: p.y + 70.3 }));
    const beam = { roomId, beamId, width: 0.15, originalPoints: original };
    expect(snapBeamMove(plan, moved, beam)[0].x).not.toBe(100);
    const down = snapBeamMove(plan, moved, { ...beam, only: 'y' });
    expect(down.map((p) => p.x)).toEqual([100, 300]);
    expect(down[0].y).toBe(270);
  });

  it("a room's move: core keeps the other coordinate where the room stood", () => {
    const { plan, roomId } = setup();
    const room = plan.controller.getSnapshot().rooms[0];
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), plan, {
      gestureRooms: new Map([[roomId, { vertices: room.vertices, rect: room.rect }]]),
    });
    expect(canvas.snapRoomOrigin(room, { x: 3.6, y: 120.4 }).x).not.toBe(0);
    expect(canvas.snapRoomOrigin(room, { x: 3.6, y: 120.4 }, 'y')).toEqual({ x: 0, y: 120 });
  });

  it('Shift or Alt during a move redoes it where the pointer is, with the keys as they are', () => {
    const last = { clientX: 40, clientY: 50, pointerId: 1, shiftKey: false, altKey: false };
    const canvas = {
      columnDragState: { moved: true },
      lastPointerEvent: last,
      pendingMove: null,
    };
    const moves = [];
    canvas.flushPointerMove = vi.fn(() => moves.push(canvas.pendingMove));
    expect(freeMoveKey(canvas, { key: 'Shift', shiftKey: true, altKey: false })).toBe(true);
    expect(moves.at(-1)).toMatchObject({ clientX: 40, clientY: 50, shiftKey: true, altKey: false });
    expect(canvas.lastPointerEvent.shiftKey).toBe(true);
    expect(freeMoveKey(canvas, { key: 'Alt', shiftKey: true, altKey: true })).toBe(true);
    expect(canvas.lastPointerEvent).toMatchObject({ shiftKey: true, altKey: true });
    // Another key, or no move under way (a press not yet moved, a room wall's move): not its.
    expect(freeMoveKey(canvas, { key: 'a', shiftKey: true })).toBe(false);
    canvas.columnDragState = { moved: false };
    expect(freeMoveKey(canvas, { key: 'Shift', shiftKey: true })).toBe(false);
    expect(freeMoveRunning({ wallDragState: { type: 'move', moved: true, freeWall: false } })).toBe(
      false
    );
    expect(freeMoveRunning({ wallDragState: { type: 'move', moved: true, freeWall: true } })).toBe(
      true
    );
    expect(freeMoveRunning({ beamDragState: { mode: 'resize-end', moved: true } })).toBe(false);
    expect(freeMoveRunning({ dragState: { type: 'move', moved: true } })).toBe(true);
  });

  it('while such a move shows its lengths, the status line names its keys', () => {
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      lengthsShown: true,
      beamDragState: { mode: 'move', moved: true },
      presentation: { unitFor: () => 'm' },
    });
    expect(canvas.statusTextKey()).toBe('plan.status.dragKeys.m');
    expect(planText('plan.status.dragKeys.m')).toContain('{shift}');
    expect(planText('plan.status.dragKeys.m')).toContain('{alt}');
    canvas.beamDragState = null;
    expect(canvas.statusTextKey()).toBe('plan.status.lengths.m');
  });

  it('a move that shows no lengths (a room on its floor): the keys on their own', () => {
    const canvas = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
      lengthsShown: false,
      mode: 'select',
      dragState: { type: 'move', moved: true },
      presentation: { unitFor: () => 'm' },
    });
    expect(canvas.statusTextKey()).toBe('plan.status.moveKeys');
    expect(planText('plan.status.moveKeys')).toBe('{shift} one direction · {alt} no snapping');
  });
});
