import { buildingPlanColumnLengths } from 'form0-core';
import { lengthKey } from './room-lengths.js';

/**
 * A selected room content's lengths at rest (step 4, 4d, T6, E1 to E8; 2026-11-30), as dimensions
 * for `draw/dimensions.js` (canvas units): what core gives on the canvas snapshot, so they can be
 * typed like a room's (`length-typing.js`). 4d-1: a column's clearances, along the gap, and its
 * sizes, stood off its sides. A dragged column's clearances come from core too
 * (`buildingPlanColumnLengths`). Pure, no canvas.
 */

// How far a column's size line stands off its side, in screen pixels.
const SIZE_OFFSET = 12;

/**
 * @param {{ lengths?: Array<{ kind: string, from: object, to: object, normal: object,
 *   ends: object | null }> } | null | undefined} column a column of the canvas snapshot
 * @returns {Array<object>} dimensions with `ends` and `key` (null when not typeable)
 */
export function columnRestLengths(column) {
  return (column?.lengths || []).map((length) => ({
    from: length.from,
    to: length.to,
    normal: length.normal,
    changing: false,
    offset: length.kind === 'size' ? SIZE_OFFSET : 0,
    ends: length.ends,
    key: length.ends ? lengthKey(length.ends) : null,
  }));
}

/**
 * A dragged column's clearances (3c-4), from core: one per axis, the nearer side, along the gap.
 * @param {{ sides?: Array<object> } | null | undefined} room the canvas snapshot's room
 * @param {{ x: number, y: number, width: number, height: number }} rect the column as drawn
 * @param {{ minLength: number }} options canvas units
 */
export function columnDragClearances(room, rect, { minLength }) {
  return buildingPlanColumnLengths(room?.sides || [], { id: null, rect }, { minLength })
    .filter((length) => length.kind === 'clearance')
    .map(({ from, to, normal }) => ({ from, to, normal, changing: true, offset: 0 }));
}
