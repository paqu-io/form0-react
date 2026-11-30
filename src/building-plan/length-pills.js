/**
 * The lengths on the plan you can type (step 4, 4a, T2): which canvases take typing, the pill
 * under the pointer, and the next one for Tab. A pill is what `draw/dimensions.js` drew (its
 * centre in canvas units, its size in screen pixels, its angle) with the length it shows
 * (`room-lengths.js`: typeable when it carries `ends`). Pure, no canvas.
 */

/** @typedef {{ x: number, y: number }} Point */
/**
 * @typedef {{ centre: Point, angle: number, width: number, height: number,
 *   dimension: { from: Point, to: Point, normal: Point, offset: number, ends: object | null,
 *   key: string | null } }} Pill
 */

// A pill takes the pointer this far round it, in screen pixels.
const HIT_PAD = 3;

/**
 * Whether lengths can be typed on a canvas (T2): a room or element entry's canvas that edits
 * (not the plan page, a Floor canvas or a view-only one), core's controller, the Select tool.
 * @param {{ readOnly?: boolean, mode?: string, controller?: object | null }} canvas
 */
export function canTypeLengths(canvas) {
  const controller = canvas?.controller;
  return Boolean(
    !canvas.readOnly &&
    canvas.mode === 'select' &&
    typeof controller?.previewLength === 'function' &&
    controller.scope?.roomId &&
    (controller.canEdit?.() ?? true)
  );
}

/**
 * The typeable pill under a point, the last drawn first.
 * @param {Pill[]} pills
 * @param {Point} point canvas units
 * @param {number} pixel one screen pixel in canvas units
 * @returns {Pill | null}
 */
export function typeablePillAt(pills, point, pixel) {
  for (let index = (pills?.length || 0) - 1; index >= 0; index -= 1) {
    const pill = pills[index];
    if (!pill.dimension?.ends) continue;
    const dx = (point.x - pill.centre.x) / pixel;
    const dy = (point.y - pill.centre.y) / pixel;
    const cos = Math.cos(pill.angle);
    const sin = Math.sin(pill.angle);
    const x = dx * cos + dy * sin;
    const y = -dx * sin + dy * cos;
    if (Math.abs(x) <= pill.width / 2 + HIT_PAD && Math.abs(y) <= pill.height / 2 + HIT_PAD)
      return pill;
  }
  return null;
}

/**
 * The typeable pill `step` after the one with `key` (Tab, Shift+Tab; T12), in drawing order,
 * wrapping; the first when `key` is gone.
 * @param {Pill[]} pills
 * @param {string} key
 * @param {1 | -1} step
 * @returns {Pill | null}
 */
export function nextTypeablePill(pills, key, step) {
  const typeable = (pills || []).filter((pill) => pill.dimension?.ends);
  if (!typeable.length) return null;
  const index = typeable.findIndex((pill) => pill.dimension.key === key);
  if (index < 0) return typeable[0];
  return typeable[(index + step + typeable.length) % typeable.length];
}

/**
 * Where a length's line ends, standing off what it measures (as `draw/dimensions.js` draws it):
 * the places for its end marks.
 * @param {Pill['dimension']} dimension
 * @param {number} pixel
 * @returns {{ from: Point, to: Point }}
 */
export function lengthLineEnds(dimension, pixel) {
  const by = (dimension.offset ?? 0) * pixel;
  const shift = (point) => ({
    x: point.x + dimension.normal.x * by,
    y: point.y + dimension.normal.y * by,
  });
  return { from: shift(dimension.from), to: shift(dimension.to) };
}
