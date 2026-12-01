import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanPresentation,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { LENGTH_EDIT_EVENT, LENGTH_PREVIEW_DELAY } from '../src/building-plan/length-typing.js';
import { draftRoomLengths } from '../src/building-plan/drag-lengths.js';
import { fieldKey, fieldLeft, fieldTyped } from '../src/building-plan/field-typing.js';
import {
  afterDrawDrawn,
  applyDraw,
  cancelDraw,
  finishRoomDraw,
  pointRoomDraw,
  startRoomDraw,
} from '../src/building-plan/draw-typing.js';

// Step 4, 4g-1 (T14, TD2 to TD6; 2026-12-01): a room drawn by typing on a Floor canvas, through
// core's canvas controller, with a stand-in for the legacy canvas. The floor has a room 0..5 ×
// 0..3 m (walls 0.2 m); canvas units at 100 a metre. A click places the first corner; the field
// types the width, Tab the depth, Enter draws the room (`create_room`) and selects it.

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
  controller.scope = { floorId };
  const element = new EventTarget();
  const events = [];
  element.addEventListener(LENGTH_EDIT_EVENT, (event) => events.push(event.detail));
  const noop = () => {};
  const canvas = {
    controller,
    presentation: createBuildingPlanPresentation({}),
    gridSize: 100,
    mode: 'draw-room',
    canvas: element,
    selectedRoomId: null,
    px: (value) => value,
    worldToScreen: (point) => point,
    updateStatusLine: noop,
    updateCursor: noop,
    updateButtonStates: noop,
    render: () => {
      // What the canvas draws: the draft's width and depth, a pill on each one's middle.
      const draft = canvas.roomDraft;
      const rect = draft && {
        x: Math.min(draft.start.x, draft.current.x),
        y: Math.min(draft.start.y, draft.current.y),
        width: Math.abs(draft.current.x - draft.start.x),
        height: Math.abs(draft.current.y - draft.start.y),
      };
      const dimensions = draftRoomLengths(rect);
      const pills = dimensions.map((d) => ({
        centre: {
          x: (d.from.x + d.to.x) / 2 + d.normal.x * 20,
          y: (d.from.y + d.to.y) / 2 + d.normal.y * 20,
        },
      }));
      afterDrawDrawn(canvas, pills, dimensions);
    },
  };
  // The floor's rooms as committed: each one's box in metres.
  const rooms = () =>
    controller.session.getSnapshot().floors[0].rooms.map((room) => {
      const xs = room.vertices.map((p) => p.x);
      const ys = room.vertices.map((p) => p.y);
      const r = (v) => Math.round(v * 1000) / 1000;
      return [r(Math.min(...xs)), r(Math.min(...ys)), r(Math.max(...xs)), r(Math.max(...ys))];
    });
  return { canvas, controller, events, rooms, reported };
}

const type = (t, text) => {
  fieldTyped(t.canvas, text);
  vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('a room drawn by typing (4g-1)', () => {
  it('a click places the corner; width, Tab, depth, Enter draws it and selects it', async () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 600, y: 0 }, { x: 600, y: 0 });
    expect(t.events.at(-1)).toMatchObject({ key: 'draw:room:width', text: '0.00', live: true });
    expect(t.canvas.hintOverride).toBe('plan.status.roomTypingWidth');
    pointRoomDraw(t.canvas, { x: 900, y: 250 });
    expect(t.events.at(-1)).toMatchObject({ text: '3.00', live: true });
    type(t, '4');
    expect(t.events.at(-1)).toMatchObject({ text: '4', live: false, status: 'ready' });
    expect(t.canvas.roomDraft.current).toEqual({ x: 1000, y: 250 });
    await fieldKey(t.canvas, 'Tab', false);
    expect(t.events.at(-1)).toMatchObject({ key: 'draw:room:depth', text: '2.50', live: true });
    expect(t.canvas.hintOverride).toBe('plan.status.roomTypingDepth');
    type(t, '3');
    await fieldKey(t.canvas, 'Enter', false);
    expect(t.rooms()).toHaveLength(2);
    expect(t.rooms()[1]).toEqual([6, 0, 10, 3]);
    expect(t.canvas.selectedRoomId).toBe(t.controller.session.getSnapshot().floors[0].rooms[1].id);
    expect(t.canvas.drawEdit).toBeNull();
    expect(t.canvas.roomDraft).toBeNull();
    expect(t.canvas.hintOverride).toBeNull();
    expect(t.events.at(-1)).toBeNull();
  });

  it('keyboard only: Enter with no depth to draw moves to the depth, then draws', async () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 600, y: 0 }, { x: 600, y: 0 });
    fieldTyped(t.canvas, '4');
    await applyDraw(t.canvas);
    expect(t.rooms()).toHaveLength(1);
    expect(t.events.at(-1)).toMatchObject({ key: 'draw:room:depth' });
    fieldTyped(t.canvas, '2.5');
    await applyDraw(t.canvas);
    expect(t.rooms()[1]).toEqual([6, 0, 10, 2.5]);
  });

  it('the second click draws what is shown: the typed width held, the depth from the click', async () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 800, y: 0 }, { x: 800, y: 0 });
    type(t, '2');
    await finishRoomDraw(t.canvas, { x: 700, y: 150 });
    expect(t.rooms()[1]).toEqual([6, 0, 8, 1.5]);
    expect(t.canvas.drawEdit).toBeNull();
  });

  it('over the room: refused by core, red, Enter draws nothing; Esc goes back to pointing', async () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 100, y: 100 }, { x: 100, y: 100 });
    pointRoomDraw(t.canvas, { x: 300, y: 200 });
    type(t, '2');
    expect(t.events.at(-1)).toMatchObject({ status: 'refused' });
    expect(t.reported.at(-1)[0].code).toBe('overlapping_rooms');
    await applyDraw(t.canvas);
    expect(t.canvas.drawEdit).not.toBeNull();
    expect(t.rooms()).toHaveLength(1);
    cancelDraw(t.canvas);
    expect(t.canvas.drawEdit).toBeNull();
    expect(t.canvas.roomDraft).toBeNull();
    expect(t.reported.at(-1)).toEqual([]);
    expect(t.events.at(-1)).toBeNull();
  });

  // 4g-1 hand test (2026-12-01): a second click over a room is refused; moved clear, the next
  // click drew nothing and the field stayed red.
  it('a second click refused over a room; moved clear, the red goes and the next click draws', async () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 600, y: 0 }, { x: 600, y: 0 });
    await finishRoomDraw(t.canvas, { x: 300, y: 200 });
    expect(t.events.at(-1)).toMatchObject({ status: 'refused' });
    expect(t.rooms()).toHaveLength(1);
    pointRoomDraw(t.canvas, { x: 900, y: 200 });
    expect(t.events.at(-1)).toMatchObject({ status: 'ready' });
    expect(t.reported.at(-1)).toEqual([]);
    await finishRoomDraw(t.canvas, { x: 900, y: 200 });
    expect(t.rooms()[1]).toEqual([6, 0, 9, 2]);
    expect(t.canvas.drawEdit).toBeNull();
  });

  it('a second click refused over a room; a width typed clear of it, Enter draws', async () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 600, y: 0 }, { x: 600, y: 0 });
    await finishRoomDraw(t.canvas, { x: 300, y: 200 });
    pointRoomDraw(t.canvas, { x: 700, y: 200 });
    type(t, '2.5');
    expect(t.events.at(-1)).toMatchObject({ status: 'ready' });
    await applyDraw(t.canvas);
    expect(t.rooms()[1]).toEqual([6, 0, 8.5, 2]);
  });

  it('a press outside the plan drops it, nothing drawn', () => {
    const t = setup();
    startRoomDraw(t.canvas, { x: 600, y: 0 }, { x: 900, y: 300 });
    type(t, '4');
    fieldLeft(t.canvas);
    expect(t.canvas.drawEdit).toBeNull();
    expect(t.rooms()).toHaveLength(1);
  });
});
