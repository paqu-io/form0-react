import {
  applyLengthEdit,
  cancelLengthEdit,
  commitLengthEdit,
  typeLength,
} from './length-typing.js';
import { applySplit, cancelSplit, swapSplit, typeSplit } from './split-typing.js';

/**
 * What the field over a pill does with what it is given (`length-field.jsx`): a typed length's
 * edit (4a: Tab applies and opens the next length; a press outside the plan applies), or Split's
 * distance (4e: Tab measures from the other end; a press outside drops it, nothing split).
 */

/** Text typed in the field. */
export function fieldTyped(canvas, text) {
  if (canvas?.splitEdit) typeSplit(canvas, text);
  else typeLength(canvas, text);
}

/**
 * Enter, Esc, Tab or Shift+Tab in the field.
 * @param {object} canvas
 * @param {'Enter' | 'Escape' | 'Tab'} key
 * @param {boolean} shift
 */
export function fieldKey(canvas, key, shift) {
  if (canvas?.splitEdit) {
    if (key === 'Escape') return cancelSplit(canvas);
    return key === 'Tab' ? swapSplit(canvas) : applySplit(canvas);
  }
  if (key === 'Escape') return cancelLengthEdit(canvas);
  return applyLengthEdit(canvas, key === 'Tab' ? (shift ? -1 : 1) : 0);
}

/** A press outside the plan. */
export function fieldLeft(canvas) {
  if (canvas?.splitEdit) return cancelSplit(canvas);
  return commitLengthEdit(canvas);
}
