/**
 * The plan canvas while a plan question is open on it (G34, 2026-12-15): the question docks at the
 * bottom of the canvas (`docked-question.jsx`), the canvas draws what it names
 * (`draw/question-marks.js`), sets the selection aside, and only pans (a drag) and zooms (the
 * wheel); it pans so what the question names sits above the card, and goes back to where it was
 * once the question is answered; both moves ease (`view-motion.js`).
 */
import { BUILDING_PLAN_ZOOM_LIMITS } from 'form0-core';
import { drawQuestionMarks, questionPillBox } from 'form0-core/building-plan/canvas';
import { moveView, restingView, stopViewMotion } from './view-motion.js';

const SELECTION_KEYS = [
  'selectedRoomId',
  'selectedWallId',
  'selectedDoorId',
  'selectedWindowId',
  'selectedColumnId',
  'selectedBeamId',
  'selectedWallBeamId',
];
const COLLECTION_OF = {
  selectedRoomId: 'rooms',
  selectedWallId: 'walls',
  selectedDoorId: 'doors',
  selectedWindowId: 'windows',
  selectedColumnId: 'columns',
  selectedBeamId: 'beams',
  selectedWallBeamId: 'wallBeams',
};
// What framing keeps clear around the marks and their names, in screen pixels.
const FRAME_MARGIN = 16;

/** Opens question mode: the view and the selection kept to go back to. */
export function openQuestion(canvas) {
  if (canvas.questionView) return;
  // Still going back after a question: the view to keep is where that move ends.
  const resting = restingView(canvas);
  stopViewMotion(canvas);
  canvas.questionView = {
    zoom: resting.zoom,
    pan: { ...resting.pan },
    selection: SELECTION_KEYS.map((key) => [key, canvas[key]]),
  };
  for (const key of SELECTION_KEYS) canvas[key] = null;
  canvas.insertionMark = null;
  canvas.hoverState = null;
  if (canvas.canvas) canvas.canvas.style.cursor = 'grab';
  canvas.render();
}

/** Closes question mode: the view as it was, the selection back where its elements remain. */
export function closeQuestion(canvas) {
  const kept = canvas.questionView;
  if (!kept) return;
  canvas.questionView = null;
  canvas.questionPan = null;
  for (const [key, id] of kept.selection) {
    const collection = canvas[COLLECTION_OF[key]] || [];
    if (id && !canvas[key] && collection.some((entry) => entry.id === id)) canvas[key] = id;
  }
  canvas.notifyZoomChange();
  canvas.updateCursor();
  canvas.updateButtonStates?.();
  canvas.render();
  moveView(canvas, { zoom: kept.zoom, pan: kept.pan });
}

/** The marks' extent on screen at `zoom`, their names included, or null. */
function marksBounds(canvas, zoom) {
  const marks = canvas.question?.marks || [];
  if (!marks.length || !canvas.ctx) return null;
  const pixel = 1 / zoom;
  const points = marks.flatMap((mark) => {
    const box = mark.label ? questionPillBox(canvas.ctx, mark, pixel) : null;
    return [
      ...mark.polygons.flat(),
      ...(box
        ? [
            { x: box.x, y: box.y },
            { x: box.x + box.width, y: box.y + box.height },
          ]
        : []),
    ];
  });
  const xs = points.map((point) => point.x * zoom);
  const ys = points.map((point) => point.y * zoom);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

/**
 * Pans so what the question names sits above the card (`inset`: the card's height and its gap,
 * in screen pixels), the least it can; zooms out only when it doesn't fit there.
 */
export function frameQuestion(canvas, inset) {
  if (!canvas.questionView) return;
  const { width, height } = canvas.getViewSize();
  const area = {
    left: FRAME_MARGIN,
    top: FRAME_MARGIN,
    right: width - FRAME_MARGIN,
    bottom: height - inset - FRAME_MARGIN,
  };
  if (!(area.right - area.left > 40) || !(area.bottom - area.top > 40)) return;
  // From where a move already under way ends (framing again as the card settles).
  const base = restingView(canvas);
  let zoom = base.zoom;
  let bounds = marksBounds(canvas, zoom);
  if (!bounds) return;
  const fit = Math.min(
    (area.right - area.left) / Math.max(bounds.right - bounds.left, 1),
    (area.bottom - area.top) / Math.max(bounds.bottom - bounds.top, 1)
  );
  const pan = { ...base.pan };
  if (fit < 1) {
    // Too large to show above the card: zoomed out to fit, centred there.
    const { min } = BUILDING_PLAN_ZOOM_LIMITS;
    zoom = Math.max(min, zoom * fit * 0.98);
    bounds = marksBounds(canvas, zoom);
    pan.x = (area.left + area.right) / 2 - (bounds.left + bounds.right) / 2;
    pan.y = (area.top + area.bottom) / 2 - (bounds.top + bounds.bottom) / 2;
  } else {
    const shift = (low, high, from, to) =>
      low + from < to.low
        ? to.low - (low + from)
        : high + from > to.high
          ? to.high - (high + from)
          : 0;
    pan.x += shift(bounds.left, bounds.right, pan.x, { low: area.left, high: area.right });
    pan.y += shift(bounds.top, bounds.bottom, pan.y, { low: area.top, high: area.bottom });
  }
  moveView(canvas, { zoom, pan });
}

/**
 * The pointer while a question is open: a drag pans, nothing else. Returns true when it took the
 * event.
 * @param {'down' | 'move' | 'up'} phase
 */
export function questionPointer(canvas, phase, event) {
  if (phase === 'down') {
    if (!canvas.questionView || canvas.questionPan) return Boolean(canvas.questionView);
    if (event.button !== 0 && event.button !== 1) return true;
    event.preventDefault();
    canvas.questionPan = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      offset: { ...canvas.panOffset },
    };
    canvas.canvas.setPointerCapture?.(event.pointerId);
    canvas.canvas.style.cursor = 'grabbing';
    return true;
  }
  const pan = canvas.questionPan;
  if (phase === 'move') {
    if (!pan) return Boolean(canvas.questionView);
    if (event.pointerId !== pan.pointerId) return true;
    canvas.panOffset = {
      x: pan.offset.x + event.clientX - pan.start.x,
      y: pan.offset.y + event.clientY - pan.start.y,
    };
    canvas.render();
    return true;
  }
  if (!pan) return Boolean(canvas.questionView);
  if (event.pointerId !== pan.pointerId) return true;
  canvas.questionPan = null;
  canvas.canvas.releasePointerCapture?.(event.pointerId);
  if (canvas.questionView) canvas.canvas.style.cursor = 'grab';
  else canvas.updateCursor();
  return true;
}

/** Draws the open question's marks, over the plan. */
export function drawQuestion(canvas) {
  drawQuestionMarks(canvas.ctx, canvas.question?.marks, {
    theme: canvas.planTheme,
    pixel: canvas.px(1),
  });
}
