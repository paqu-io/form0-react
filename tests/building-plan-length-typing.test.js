import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BuildingPlanCanvasController,
  createBuildingPlanPresentation,
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import {
  afterLengthsDrawn,
  applyLengthEdit,
  cancelLengthEdit,
  LENGTH_PREVIEW_DELAY,
  lengthHover,
  lengthPress,
  roomLengths,
  typeLength,
} from 'form0-core/building-plan/canvas/internals';
import { LENGTH_EDIT_EVENT, PLAN_PAGE } from '../src/building-plan/plan-page.js';
import { tellPage } from './fixtures/tell-page.js';

// Step 4, 4a (2026-11-30): typing a length on the plan, from the click on its pill to Enter, Esc
// or Tab, through core's canvas controller (`set_length`), with a stand-in for the plan canvas
// (it draws the pills where `room-lengths.js` puts their lines, upright, 40 × 18 px, at 100%).
// A 5 × 3.6 m room, its top side (left to right) split at 3 m, a door 1 m from the left corner,
// 0.9 m wide; the door is selected, so its side shows its chain.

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

function setup({ scoped = true, measurementSystem = 'si' } = {}) {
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
  const face = room.faces.find((entry) => entry.wallId === top().id);
  session.apply({ type: 'split_face', floorId, faceId: face.id, offset: 3 });
  let record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  const controller = new BuildingPlanCanvasController({
    meta,
    readRecord: () => record,
    writeRecord: (next) => ((record = next), true),
  });
  controller.setGridSize(100);
  controller.scope = scoped ? { floorId, roomId: room.id } : { floorId, roomId: null };
  const element = new EventTarget();
  const events = [];
  element.addEventListener(LENGTH_EDIT_EVENT, (event) => events.push(event.detail));
  const noop = () => {};
  const canvas = {
    controller,
    presentation: createBuildingPlanPresentation({ measurementSystem }),
    gridSize: 100,
    mode: 'select',
    readOnly: false,
    ...PLAN_PAGE,
    tell: tellPage,
    canvas: element,
    ctx: new Proxy({}, { get: () => noop }),
    planTheme: {},
    px: (value) => value,
    worldToScreen: (point) => point,
    setHoverState: noop,
    updateStatusLine: noop,
    render: () => draw(),
  };
  // What the canvas draws: the room's lengths, the door's chain, from the controller's snapshot.
  function draw() {
    const snapshot = controller.getSnapshot();
    const shown = snapshot.rooms[0];
    const door = snapshot.doors[0];
    const { dimensions } = roomLengths(shown, { openingId: door.subjectId, minLength: 0.5 });
    canvas.lengthPills = dimensions.map((dimension) => ({
      centre: {
        x: (dimension.from.x + dimension.to.x) / 2 + dimension.normal.x * dimension.offset,
        y: (dimension.from.y + dimension.to.y) / 2 + dimension.normal.y * dimension.offset,
      },
      angle: 0,
      width: 40,
      height: 18,
      dimension,
    }));
    canvas.lengthPillsRoomId = shown.id;
    afterLengthsDrawn(canvas);
  }
  draw();
  // The pills of the top side's chain, left to right.
  const chain = () =>
    canvas.lengthPills
      .filter((pill) => pill.dimension.from.y === 0 && pill.dimension.offset === 26)
      .sort((a, b) => a.centre.x - b.centre.x);
  const doorAt = () => {
    const door = controller.getSnapshot().doors[0];
    return [door.startRatio, door.endRatio].map((ratio) => Math.round(ratio * 300) / 100);
  };
  return { canvas, controller, events, chain, doorAt, record: () => record, draw };
}

// Typed, then the pause the plan waits for before it previews.
const type = (t, text) => {
  typeLength(t.canvas, text);
  vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
};
// A press that applies runs on: what it starts settles.
const settle = async () => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const gapLength = (pill) =>
  Math.hypot(
    pill.dimension.to.x - pill.dimension.from.x,
    pill.dimension.to.y - pill.dimension.from.y
  );

describe('typing a length on the plan (step 4, 4a and 4b)', () => {
  it('a click on the gap before the door opens it; typing previews; Enter applies', async () => {
    const t = setup();
    const [gap] = t.chain();
    expect(lengthHover(t.canvas, gap.centre)).toEqual({
      type: 'length',
      key: `length:${gap.dimension.key}`,
    });
    expect(lengthPress(t.canvas, gap.centre)).toBe(true);
    expect(t.events.at(-1)).toMatchObject({ text: '1.00', status: 'ready' });
    // The door's ends along its 3 m row: 1.0 and 1.9.
    expect(t.doorAt()).toEqual([1, 1.9]);
    type(t, '1.2');
    expect(t.doorAt()).toEqual([1.2, 2.1]);
    const before = t.record();
    await applyLengthEdit(t.canvas);
    expect(t.record()).not.toBe(before);
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.events.at(-1)).toBeNull();
    expect(t.doorAt()).toEqual([1.2, 2.1]);
  });

  it('not a length: the field says so, the plan stays, Enter does nothing', async () => {
    const t = setup();
    lengthPress(t.canvas, t.chain()[0].centre);
    type(t, 'abc');
    expect(t.events.at(-1)).toMatchObject({ text: 'abc', status: 'invalid' });
    expect(t.canvas.hintOverride).toBe('plan.status.lengthInvalid');
    expect(t.canvas.hintParams).toEqual({ example: '4.20' });
    expect(t.doorAt()).toEqual([1, 1.9]);
    await applyLengthEdit(t.canvas);
    expect(t.canvas.lengthEdit).not.toBeNull();
  });

  it('refused by core: the field turns red and stays open; Esc puts the plan back', async () => {
    const t = setup();
    lengthPress(t.canvas, t.chain()[0].centre);
    type(t, '2.5');
    expect(t.events.at(-1)).toMatchObject({ status: 'refused' });
    await applyLengthEdit(t.canvas);
    expect(t.canvas.lengthEdit).not.toBeNull();
    cancelLengthEdit(t.canvas);
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.canvas.hintOverride).toBeNull();
    expect(t.doorAt()).toEqual([1, 1.9]);
  });

  it('Tab applies and opens the next length once the plan shows the change', async () => {
    const t = setup();
    lengthPress(t.canvas, t.chain()[0].centre);
    type(t, '0.8');
    await applyLengthEdit(t.canvas, 1);
    t.draw();
    // The door's width is next, its text the door's.
    expect(t.events.at(-1)).toMatchObject({ text: '0.90', status: 'ready' });
    expect(t.canvas.lengthEdit.key).toBe(t.chain()[1].dimension.key);
    type(t, '1');
    await applyLengthEdit(t.canvas, -1);
    t.draw();
    expect(t.doorAt()).toEqual([0.8, 1.8]);
    expect(t.canvas.lengthEdit.key).toBe(t.chain()[0].dimension.key);
  });

  it("the width's moving end's arrow, clicked, keeps that end instead; elsewhere applies", async () => {
    const t = setup();
    const width = t.chain()[1];
    lengthPress(t.canvas, width.centre);
    expect(t.canvas.lengthEdit.keep).toBe('from');
    const end = {
      x: width.dimension.to.x + width.dimension.normal.x * 26,
      y: width.dimension.to.y + width.dimension.normal.y * 26,
    };
    // The arrow past it takes the pointer (a pointer cursor), then the press.
    const arrow = { x: end.x + 7, y: end.y };
    expect(lengthHover(t.canvas, arrow)).toEqual({ type: 'length-end', key: 'length-end' });
    expect(lengthHover(t.canvas, width.centre)).toBeNull();
    expect(lengthPress(t.canvas, arrow)).toBe(true);
    expect(t.canvas.lengthEdit.keep).toBe('to');
    // Now the square is there: a press on it changes nothing.
    expect(lengthPress(t.canvas, end)).toBe(true);
    expect(t.canvas.lengthEdit.keep).toBe('to');
    expect(t.canvas.hintOverride).toBe('plan.status.lengthTypingSwap');
    type(t, '1.1');
    expect(t.doorAt()).toEqual([0.8, 1.9]);
    // A press on its own pill keeps the edit; anywhere else applies it.
    expect(lengthPress(t.canvas, width.centre)).toBe(true);
    expect(t.canvas.lengthEdit).not.toBeNull();
    const before = t.record();
    expect(lengthPress(t.canvas, { x: 250, y: 200 })).toBe(true);
    await settle();
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.record()).not.toBe(before);
    expect(t.doorAt()).toEqual([0.8, 1.9]);
  });

  it('the plan previews when typing pauses; Enter does not wait', async () => {
    const t = setup();
    lengthPress(t.canvas, t.chain()[0].centre);
    typeLength(t.canvas, '0');
    expect(t.events.at(-1)).toMatchObject({ text: '0' });
    vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY - 1);
    expect(t.doorAt()).toEqual([1, 1.9]);
    // "0." on the way to 0.85 is a length (0), not an error.
    typeLength(t.canvas, '0.');
    vi.advanceTimersByTime(LENGTH_PREVIEW_DELAY);
    expect(t.events.at(-1)).toMatchObject({ text: '0.', status: 'ready' });
    expect(t.doorAt()).toEqual([0, 0.9]);
    typeLength(t.canvas, '0.8');
    typeLength(t.canvas, '0.85');
    await applyLengthEdit(t.canvas);
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.doorAt()).toEqual([0.85, 1.75]);
  });

  it("a press on another length's pill applies this one, then opens that one", async () => {
    const t = setup();
    const [gap, width] = t.chain();
    lengthPress(t.canvas, gap.centre);
    typeLength(t.canvas, '0.6');
    expect(lengthPress(t.canvas, width.centre)).toBe(true);
    await settle();
    t.draw();
    expect(t.doorAt()).toEqual([0.6, 1.5]);
    expect(t.canvas.lengthEdit.key).toBe(width.dimension.key);
    expect(t.events.at(-1)).toMatchObject({ text: '0.90' });
  });

  it('a press elsewhere drops a value core refuses, or one that is not a length', async () => {
    const t = setup();
    lengthPress(t.canvas, t.chain()[0].centre);
    type(t, '2.5');
    const before = t.record();
    lengthPress(t.canvas, { x: 250, y: 200 });
    await settle();
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.record()).toBe(before);
    expect(t.doorAt()).toEqual([1, 1.9]);
    lengthPress(t.canvas, t.chain()[0].centre);
    typeLength(t.canvas, 'abc');
    lengthPress(t.canvas, { x: 250, y: 200 });
    await settle();
    expect(t.canvas.lengthEdit).toBeNull();
    expect(t.record()).toBe(before);
  });

  it('the gap to the split point keeps the split point; the row beyond is read-only', () => {
    const t = setup();
    const [, , after, row] = t.chain();
    lengthPress(t.canvas, after.centre);
    expect(t.canvas.lengthEdit.keep).toBe('to');
    expect(t.canvas.hintOverride).toBe('plan.status.lengthTyping');
    cancelLengthEdit(t.canvas);
    expect(lengthHover(t.canvas, row.centre)).toBeNull();
    expect(lengthPress(t.canvas, row.centre)).toBe(false);
  });

  it('the whole side typed: its start stays, the side beyond moves out (4b)', async () => {
    const t = setup();
    const whole = t.canvas.lengthPills.find(
      (pill) => pill.dimension.from.y === 0 && pill.dimension.offset === 56
    );
    lengthPress(t.canvas, whole.centre);
    expect(t.events.at(-1)).toMatchObject({ text: '5.00' });
    expect(t.canvas.hintOverride).toBe('plan.status.lengthTypingSwap');
    type(t, '5.5');
    await applyLengthEdit(t.canvas);
    const xs = t.controller.getSnapshot().rooms[0].vertices.map((v) => v.x / 100);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([0, 5.5]);
  });

  it('the gap from the corner, the door kept by its arrow: the wall moves (4b)', async () => {
    const t = setup();
    const [gap] = t.chain();
    lengthPress(t.canvas, gap.centre);
    expect(t.canvas.hintOverride).toBe('plan.status.lengthTypingSwap');
    // The arrow is at the door's end of the gap, past it to the right.
    const end = {
      x: gap.dimension.to.x + gap.dimension.normal.x * 26 + 7,
      y: gap.dimension.to.y + gap.dimension.normal.y * 26,
    };
    expect(lengthPress(t.canvas, end)).toBe(true);
    expect(t.canvas.lengthEdit.keep).toBe('to');
    type(t, '1.2');
    await applyLengthEdit(t.canvas);
    // The left wall moved out 0.2 m; the door stayed 1 m from x 0.
    const xs = t.controller.getSnapshot().rooms[0].vertices.map((v) => v.x / 100);
    expect(Math.min(...xs)).toBeCloseTo(-0.2, 9);
    t.draw();
    expect(Math.round(gapLength(t.chain()[0]))).toBe(120);
  });

  it('only an entry’s canvas that edits, in the Select tool, takes typing (T2)', () => {
    const pageCanvas = setup({ scoped: false });
    expect(lengthPress(pageCanvas.canvas, pageCanvas.chain()[0].centre)).toBe(false);
    const t = setup();
    t.canvas.readOnly = true;
    expect(lengthPress(t.canvas, t.chain()[0].centre)).toBe(false);
    t.canvas.readOnly = false;
    t.canvas.mode = 'split';
    expect(lengthPress(t.canvas, t.chain()[0].centre)).toBe(false);
  });

  it('feet and inches: typed as people write them', () => {
    const t = setup({ measurementSystem: 'imperial' });
    lengthPress(t.canvas, t.chain()[0].centre);
    // The field opens with the pill's text: 1 m is 39 3/8" to the sixteenth (4c, 4c-3).
    expect(t.events.at(-1)).toMatchObject({ imperial: true, text: `3' 3 3/8"` });
    type(t, `3' 7 3/8"`);
    // 43.375 in = 1.101725 m.
    expect(t.controller.getSnapshot().doors[0].startRatio * 3).toBeCloseTo(1.101725, 6);
  });
});
