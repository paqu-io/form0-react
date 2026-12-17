/**
 * Door swing, control (a) (chosen 2026-12-17): two buttons on one selected door, ⇄ flipping its
 * hinge side and ⇅ the side it opens to (Alt+Shift+H, Alt+Shift+F). ⇄ stands at the door's middle
 * on the side without the leaf, ⇅ just past the drawn door's end on the wall line, as in the
 * mockup; both a fixed size at any zoom. The canvas tells the overlay (`door-flip-buttons.jsx`)
 * where, through `DOOR_FLIPS_EVENT` on its element, when that changed; core flips
 * (`flipDoor`, stored terms, the same from either room).
 */

export const DOOR_FLIPS_EVENT = 'plan-door-flips';

/** Screen pixels from the wall's face (⇄) or the door's end (⇅) to a button's centre. */
const GAP = 26;

const round = (value) => Math.round(value * 10) / 10 || 0;

/**
 * Whether this canvas flips doors now: it edits doors (a room's canvas, not view-only or read
 * only), the Select tool is on and no door is being dragged.
 * @param {object} canvas the legacy canvas
 */
export function canFlipDoors(canvas) {
  const controller = canvas?.controller;
  return Boolean(
    typeof controller?.flipDoor === 'function' &&
    controller.canEdit?.() &&
    controller.toolbarState?.canMove &&
    !canvas.readOnly &&
    canvas.mode === 'select' &&
    !canvas.openingDragState?.moved
  );
}

/** The selected door, when its buttons show. */
function flippable(canvas) {
  if (!canFlipDoors(canvas) || !canvas.selectedDoorId) return null;
  const door = (canvas.doors || []).find((entry) => entry.id === canvas.selectedDoorId);
  return door?.swing && !door.isDimmed ? door : null;
}

/**
 * Where the selected door's buttons stand, in screen pixels from the canvas's top left, and the
 * wall's angle on screen (degrees, never upside down); null when they don't show.
 * @param {object} canvas the legacy canvas
 * @returns {{ id: string, hinge: {x:number,y:number}, swing: {x:number,y:number},
 *   angle: number } | null}
 */
export function doorFlipPlaces(canvas) {
  const door = flippable(canvas);
  const geometry = door && canvas.getOpeningGeometry(door);
  if (!geometry?.segmentLength) return null;
  const { centerPoint, endPoint, unit, perpendicular } = geometry;
  const out = GAP / (canvas.zoomLevel || 1);
  // As the door is drawn: its wall's band, half each side of the axis.
  const half = door.physical?.thickness > 0 ? (door.physical.thickness * canvas.gridSize) / 2 : 0;
  const away = -door.swing.side * (half + out);
  const screen = (point) => {
    const at = canvas.worldToScreen(point);
    return { x: round(at.x), y: round(at.y) };
  };
  let angle = (Math.atan2(unit.y, unit.x) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle <= -90) angle += 180;
  return {
    id: door.id,
    hinge: screen({
      x: centerPoint.x + perpendicular.x * away,
      y: centerPoint.y + perpendicular.y * away,
    }),
    swing: screen({ x: endPoint.x + unit.x * out, y: endPoint.y + unit.y * out }),
    angle: round(angle),
  };
}

/**
 * Tells the overlay where the buttons stand (or that they went), when that changed; the canvas
 * calls it after each drawing.
 * @param {object} canvas the legacy canvas
 */
export function reportDoorFlips(canvas) {
  const detail = doorFlipPlaces(canvas);
  const signature = JSON.stringify(detail);
  if (signature === canvas.doorFlipsReported) return;
  canvas.doorFlipsReported = signature;
  canvas.canvas?.dispatchEvent?.(new CustomEvent(DOOR_FLIPS_EVENT, { bubbles: true, detail }));
}

/**
 * Flips the selected door's hinge side (`hinge`) or the side it opens to (`swing`), where its
 * buttons show; null elsewhere.
 * @param {object} canvas the legacy canvas
 * @param {'hinge' | 'swing'} which
 */
export async function flipSelectedDoor(canvas, which) {
  const door = flippable(canvas);
  if (!door) return null;
  return canvas.controller.flipDoor(door.id, which);
}
