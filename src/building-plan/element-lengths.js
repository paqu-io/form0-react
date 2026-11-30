import { buildingPlanColumnLengths, buildingPlanLinearLengths } from 'form0-core';
import { lengthKey } from './room-lengths.js';

/**
 * A selected room content's lengths at rest (step 4, 4d, T6, E1 to E8; 2026-11-30), as dimensions
 * for `draw/dimensions.js` (canvas units): what core gives on the canvas snapshot, so they can be
 * typed like a room's (`length-typing.js`). 4d-1: a column's clearances, along the gap, and its
 * sizes, stood off its sides. 4d-2: a free wall's or a room beam's length, beside it clear of its
 * side, and its clearances. A dragged column's, free wall's or beam's clearances come from core
 * too (`buildingPlanColumnLengths`, `buildingPlanLinearLengths`). Pure, no canvas.
 */

// How far a column's size line stands off its side, and a free wall's or beam's length off its
// side, in screen pixels.
const SIZE_OFFSET = 12;
const RUN_GAP = 12;

const typeable = (length, offset) => ({
  from: length.from,
  to: length.to,
  normal: length.normal,
  changing: false,
  offset,
  ends: length.ends,
  key: length.ends ? lengthKey(length.ends) : null,
});

/**
 * @param {{ lengths?: Array<{ kind: string, from: object, to: object, normal: object,
 *   ends: object | null }> } | null | undefined} column a column of the canvas snapshot
 * @returns {Array<object>} dimensions with `ends` and `key` (null when not typeable)
 */
export function columnRestLengths(column) {
  return (column?.lengths || []).map((length) =>
    typeable(length, length.kind === 'size' ? SIZE_OFFSET : 0)
  );
}

/**
 * A free wall's run or a room beam at rest (4d-2): its length beside it, clear of its side (as
 * its drag shows it), its clearances along the gap; a bent free wall's run its length only,
 * read-only (core's).
 * @param {{ lengths?: Array<object> } | null | undefined} entry a free wall row or a beam of the
 *   canvas snapshot
 * @param {{ pixel: number }} options one screen pixel in canvas units
 */
export function linearRestLengths(entry, { pixel }) {
  return (entry?.lengths || []).map((length) =>
    typeable(length, length.kind === 'length' ? (length.half || 0) / pixel + RUN_GAP : 0)
  );
}

/**
 * A dragged free wall's or beam's clearances (3c-4, 3a), from core: across from its sides and
 * along from its ends, the nearer of each, along the gap.
 * @param {{ sides?: Array<object> } | null | undefined} room the canvas snapshot's room
 * @param {{ start: object, end: object, half: number }} element its centreline as drawn, and half
 *   its width (canvas units)
 * @param {{ minLength: number }} options canvas units
 */
export function linearDragClearances(room, element, { minLength }) {
  return buildingPlanLinearLengths(
    room?.sides || [],
    { kind: 'free_wall', id: null, ...element },
    { minLength }
  )
    .filter((length) => length.kind === 'clearance')
    .map(({ from, to, normal }) => ({ from, to, normal, changing: true, offset: 0 }));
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
