// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findQuestionDock, registerQuestionDock } from '../src/building-plan/question-dock.js';
import {
  closeQuestion,
  frameQuestion,
  openQuestion,
  questionPointer,
} from '../src/building-plan/legacy/question-mode.js';
import { questionPillBox } from '../src/building-plan/draw/question-marks.js';
import { VIEW_MOTION_MS, stopViewMotion } from '../src/building-plan/legacy/view-motion.js';
import { holdPlanKeyboard, ownsPlanKeyboard } from '../src/building-plan/plan-keyboard.js';

// G34 (2026-12-15): a plan question docks at the bottom of the canvas showing the floor it is
// about, the canvas showing what it names and only panning and zooming; with no such canvas on
// screen, the centred dialog as before (the dialog itself: building-plan-docked-question.test.jsx).

const registered = [];
afterEach(() => {
  while (registered.length) registered.pop().unregister();
});

// The canvas's view moves over frames (hand test 2026-12-16): the browser's frames, run by hand.
let frames;
beforeEach(() => {
  frames = new Map();
  let next = 0;
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.set(++next, callback);
    return next;
  });
  vi.stubGlobal('cancelAnimationFrame', (id) => frames.delete(id));
});
afterEach(() => vi.unstubAllGlobals());
const runFrame = (time) => {
  const due = [...frames.values()];
  frames.clear();
  for (const callback of due) callback(time);
};
/** Runs a move to its end. */
const settle = () => {
  runFrame(0);
  runFrame(VIEW_MOTION_MS);
};

/** A drawing area on screen at `box` (jsdom lays nothing out). */
function area(box = { left: 100, top: 50, width: 600, height: 400 }) {
  const element = document.createElement('div');
  document.body.appendChild(element);
  element.getBoundingClientRect = () => ({
    ...box,
    right: box.left + box.width,
    bottom: box.top + box.height,
    x: box.left,
    y: box.top,
  });
  return element;
}

function dock(floorId, element = area()) {
  const entry = {
    floorId: () => floorId,
    element: () => element,
    open: vi.fn(),
    frame: vi.fn(),
    close: vi.fn(),
  };
  const handle = registerQuestionDock(entry);
  registered.push(handle);
  return { ...entry, id: handle.id };
}

const focus = (floorId = 'f1') => ({
  floorId,
  marks: [
    {
      kind: 'wall',
      id: 'w3',
      label: 'W3',
      state: 'removed',
      floorId,
      polygons: [
        [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 0.2 },
          { x: 0, y: 0.2 },
        ],
      ],
      tag: { at: { x: 0.5, y: 0.2 }, normal: { x: 0, y: 1 } },
    },
  ],
});

describe('where a plan question is asked', () => {
  it('on the last canvas mounted that shows its floor and is on screen', () => {
    const page = dock('f1');
    const entry = dock('f1');
    dock('f2');
    expect(findQuestionDock(focus('f1'))?.id).toBe(entry.id);
    // The canvas that asked first, when it shows the floor.
    expect(findQuestionDock(focus('f1'), page.id)?.id).toBe(page.id);
  });

  it('nowhere when no canvas shows its floor, none is on screen, or it is about no floor', () => {
    dock('f1', area({ left: 0, top: 0, width: 0, height: 0 }));
    // Front shows: the plan isn't there.
    dock(null);
    expect(findQuestionDock(focus('f1'))).toBeNull();
    expect(findQuestionDock(focus('f3'))).toBeNull();
    expect(findQuestionDock({ floorId: null, marks: [] })).toBeNull();
    expect(findQuestionDock(null)).toBeNull();
  });
});

/** A canvas as question mode reads it: 1 canvas unit a pixel, zoom 1, panned by `pan`. */
function planCanvas(marks, pan = { x: 0, y: 0 }) {
  const element = document.createElement('canvas');
  return {
    canvas: element,
    ctx: { measureText: (text) => ({ width: text.length * 7 }), save() {}, restore() {} },
    zoomLevel: 1,
    panOffset: { ...pan },
    question: { marks },
    walls: [{ id: 'w1' }],
    rooms: [{ id: 'r1' }],
    selectedWallId: 'w1',
    selectedRoomId: 'r1',
    getViewSize: () => ({ width: 600, height: 400 }),
    px(value) {
      return value / this.zoomLevel;
    },
    render: vi.fn(),
    notifyZoomChange: vi.fn(),
    updateCursor: vi.fn(),
  };
}

const wallMark = (y) => ({
  kind: 'wall',
  id: 'w1',
  label: 'W1',
  state: 'kept',
  polygons: [
    [
      { x: 100, y },
      { x: 300, y },
      { x: 300, y: y + 10 },
      { x: 100, y: y + 10 },
    ],
  ],
  tag: { at: { x: 200, y: y + 10 }, normal: { x: 0, y: 1 } },
});

describe('the canvas while a question is open', () => {
  it('sets the selection aside and pans what it names above the card, then goes back', () => {
    // W1 at y 300..310, its name below: under a 150 px card on a 400 px canvas.
    const canvas = planCanvas([wallMark(300)], { x: 5, y: 7 });
    openQuestion(canvas);
    expect(canvas.selectedWallId).toBeNull();
    expect(canvas.selectedRoomId).toBeNull();
    frameQuestion(canvas, 150);
    settle();
    // Its name's pill reaches 310 + 6 + 20 = 336 at y; the area above the card ends at
    // 400 - 150 - 16 = 234: up by 336 + 7 - 234.
    expect(canvas.panOffset).toEqual({ x: 5, y: 7 - (336 + 7 - 234) });
    expect(canvas.zoomLevel).toBe(1);

    closeQuestion(canvas);
    settle();
    expect(canvas.panOffset).toEqual({ x: 5, y: 7 });
    expect(canvas.selectedWallId).toBe('w1');
    expect(canvas.selectedRoomId).toBe('r1');
  });

  it('leaves the view alone when what it names already shows above the card', () => {
    const canvas = planCanvas([wallMark(50)]);
    openQuestion(canvas);
    frameQuestion(canvas, 150);
    expect(frames.size).toBe(0);
    expect(canvas.panOffset).toEqual({ x: 0, y: 0 });
  });

  it('zooms out only when what it names does not fit above the card', () => {
    const wide = wallMark(100);
    wide.polygons[0][1].x = 2000;
    wide.polygons[0][2].x = 2000;
    const canvas = planCanvas([wide]);
    openQuestion(canvas);
    frameQuestion(canvas, 150);
    settle();
    expect(canvas.zoomLevel).toBeLessThan(0.3);
  });

  it('eases there and back rather than jumping; a press stops it where it is', () => {
    const canvas = planCanvas([wallMark(300)], { x: 5, y: 7 });
    openQuestion(canvas);
    frameQuestion(canvas, 150);
    const end = 7 - (336 + 7 - 234);
    // Nothing moves until the first frame, then a part of the way at a time.
    expect(canvas.panOffset).toEqual({ x: 5, y: 7 });
    runFrame(1000);
    runFrame(1000 + VIEW_MOTION_MS / 2);
    expect(canvas.panOffset.y).toBeLessThan(7);
    expect(canvas.panOffset.y).toBeGreaterThan(end);
    runFrame(1000 + VIEW_MOTION_MS);
    expect(canvas.panOffset).toEqual({ x: 5, y: end });
    expect(frames.size).toBe(0);

    // Going back, stopped halfway: it stays there, and nothing more runs.
    closeQuestion(canvas);
    runFrame(0);
    runFrame(VIEW_MOTION_MS / 2);
    const stopped = { ...canvas.panOffset };
    stopViewMotion(canvas);
    runFrame(VIEW_MOTION_MS);
    expect(canvas.panOffset).toEqual(stopped);
    expect(frames.size).toBe(0);
  });

  it('zooms out and in as one glide: the zoom changes by the same ratio each step', () => {
    const wide = wallMark(100);
    wide.polygons[0][1].x = 2000;
    wide.polygons[0][2].x = 2000;
    const canvas = planCanvas([wide]);
    openQuestion(canvas);
    frameQuestion(canvas, 150);
    runFrame(0);
    runFrame(VIEW_MOTION_MS / 2);
    const halfway = canvas.zoomLevel;
    runFrame(VIEW_MOTION_MS);
    // Halfway in time is halfway in ratio (ease-in-out is symmetric): zoom = sqrt(1 × end).
    expect(halfway).toBeCloseTo(Math.sqrt(canvas.zoomLevel), 6);
  });

  it('a question opened while going back keeps the view the move was going to', () => {
    const canvas = planCanvas([wallMark(300)], { x: 5, y: 7 });
    openQuestion(canvas);
    frameQuestion(canvas, 150);
    settle();
    closeQuestion(canvas);
    runFrame(0);
    runFrame(VIEW_MOTION_MS / 2);
    openQuestion(canvas);
    expect(frames.size).toBe(0);
    closeQuestion(canvas);
    settle();
    expect(canvas.panOffset).toEqual({ x: 5, y: 7 });
  });

  it('a drag pans and selects nothing', () => {
    const canvas = planCanvas([wallMark(50)]);
    openQuestion(canvas);
    const at = (x, y) => ({ button: 0, pointerId: 1, clientX: x, clientY: y, preventDefault() {} });
    expect(questionPointer(canvas, 'down', at(10, 10))).toBe(true);
    expect(questionPointer(canvas, 'move', at(40, 30))).toBe(true);
    expect(questionPointer(canvas, 'up', at(40, 30))).toBe(true);
    expect(canvas.panOffset).toEqual({ x: 30, y: 20 });
    expect(canvas.selectedWallId).toBeNull();
    closeQuestion(canvas);
    // Closed: the canvas has the pointer again.
    expect(questionPointer(canvas, 'down', at(10, 10))).toBe(false);
  });

  it("a name's pill stands off the edge along its normal", () => {
    const ctx = { measureText: (text) => ({ width: text.length * 7 }), save() {}, restore() {} };
    // W1: 14 + 16 = 30 wide, 20 tall; below the edge at y 10: centre 10 + 6 + 10.
    const box = questionPillBox(ctx, wallMark(0), 1);
    expect(box.centre).toEqual({ x: 200, y: 26 });
    expect([box.width, box.height]).toEqual([30, 20]);
  });

  it('no plan takes the keyboard while one is open', () => {
    expect(ownsPlanKeyboard(null)).toBe(true);
    const release = holdPlanKeyboard();
    expect(ownsPlanKeyboard(null)).toBe(false);
    release();
    release();
    expect(ownsPlanKeyboard(null)).toBe(true);
  });
});
