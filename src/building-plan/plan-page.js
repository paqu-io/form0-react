/**
 * What core's plan code asks of the page (`form0-core/building-plan/canvas` has no DOM), as methods
 * of the canvas object it is given, whose `canvas` is the element: it tells what a frontend shows
 * beside the drawing, sets the cursor, keeps a drag's pointer and counts frames.
 */

import { cursorStyle } from './cursor-images.js';

/** Raised when a length's typing opens, changes or ends (detail null): `length-field.jsx`. */
export const LENGTH_EDIT_EVENT = 'plan-length-edit';
/** Raised when a door's or window's flip buttons move or go (null): `opening-flip-buttons.jsx`. */
export const OPENING_FLIPS_EVENT = 'plan-opening-flips';
/** Raised when the drawing has a tooltip to show, or no longer (null): `plan-tooltip.jsx`. */
export const PLAN_TOOLTIP_EVENT = 'plan-tooltip';

const EVENTS = {
  lengthEdit: LENGTH_EDIT_EVENT,
  openingFlips: OPENING_FLIPS_EVENT,
  tooltip: PLAN_TOOLTIP_EVENT,
};

/** A tooltip's box in client coordinates; core gives it from the canvas's top left. */
function tipOnPage(element, { text, box }) {
  const { left, top } = element.getBoundingClientRect();
  return {
    text,
    box: {
      ...box,
      left: box.left + left,
      right: box.right + left,
      top: box.top + top,
      bottom: box.bottom + top,
    },
  };
}

export const PLAN_PAGE = {
  /** What the plan tells its frontend, as an event on the canvas element. */
  tell(name, detail) {
    const element = this.canvas;
    if (!element?.dispatchEvent || typeof CustomEvent !== 'function') return;
    const shown = name === 'tooltip' && detail ? tipOnPage(element, detail) : detail;
    element.dispatchEvent(new CustomEvent(EVENTS[name], { bubbles: true, detail: shown }));
  },
  /** A cursor by its CSS name; `grab` and `grabbing` as our own hands (G1). */
  setCursor(name) {
    if (this.canvas) this.canvas.style.cursor = cursorStyle(name);
  },
  /** The pointer's moves and release come to the canvas wherever it goes. */
  holdPointer(pointerId) {
    this.canvas.setPointerCapture?.(pointerId);
  },
  releasePointer(pointerId) {
    if (this.canvas.hasPointerCapture?.(pointerId)) this.canvas.releasePointerCapture(pointerId);
  },
  nextFrame(callback) {
    return globalThis.requestAnimationFrame(callback);
  },
  cancelFrame(frame) {
    globalThis.cancelAnimationFrame?.(frame);
  },
  /** Whether the view moves at once: the system asks for less motion, or there are no frames. */
  lessMotion() {
    return (
      typeof globalThis.requestAnimationFrame !== 'function' ||
      Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
    );
  },
};
