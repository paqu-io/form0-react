import { RoomDrawEdit } from './room-draw-edit.js';
import { LENGTH_EDIT_EVENT, LENGTH_PREVIEW_DELAY } from './length-typing.js';
import { DIMENSION_OFFSET } from './draw/dimensions.js';

/**
 * Drawing by typing (step 4, 4g-1, T14, TD1 to TD9), wired into the legacy canvas. A drag draws
 * as before; a click places the first corner instead and the room follows the pointer, the field
 * open on its width (`room-draw-edit.js`), following the pointer until typed. A typed length is
 * held, the pointer still giving which way the room grows; Tab goes to the depth; Enter, or a
 * second click, draws what is shown and selects it (with no depth to draw yet, Enter goes to the
 * depth); Esc goes back to pointing (a second Esc leaves the tool); a press outside the plan
 * drops it. The field is the lengths' (`length-field.jsx`, through `field-typing.js`), told what
 * to show through `LENGTH_EDIT_EVENT`. The canvas holds `drawEdit`.
 */

/** @typedef {{ x: number, y: number }} Point */

/**
 * A click with the room tool: the first corner placed, the field open on the width.
 * @param {object} canvas
 * @param {Point} corner the first corner, snapped
 * @param {Point} pointer where the far corner would be, snapped
 */
export function startRoomDraw(canvas, corner, pointer) {
  canvas.drawEdit?.cancel();
  clearTimeout(canvas.drawPreviewTimer);
  canvas.drawEdit = new RoomDrawEdit({
    controller: canvas.controller,
    presentation: canvas.presentation,
    gridSize: canvas.gridSize,
    corner,
    pointer,
  });
  refresh(canvas);
}

/** The pointer moved (snapped): the room follows it as far as nothing typed holds it. */
export function pointRoomDraw(canvas, pointer) {
  const edit = canvas.drawEdit;
  if (!edit) return;
  edit.point(pointer);
  refresh(canvas);
}

/** A second click (TD2): draws what is shown, the pointer where it was clicked. */
export function finishRoomDraw(canvas, pointer) {
  const edit = canvas.drawEdit;
  if (!edit) return undefined;
  previewTyped(canvas, { draw: false });
  edit.point(pointer);
  return applyDraw(canvas);
}

/** What was typed: shown at once (the length no longer follows the pointer), read on a pause. */
export function typeDraw(canvas, text) {
  const edit = canvas.drawEdit;
  if (!edit) return;
  edit.edit(text);
  clearTimeout(canvas.drawPreviewTimer);
  canvas.drawPreviewTimer = setTimeout(() => previewTyped(canvas), LENGTH_PREVIEW_DELAY);
  report(canvas);
}

/** Tab or Shift+Tab: the other length (not while what is typed isn't a length). */
export function swapDraw(canvas) {
  const edit = canvas.drawEdit;
  if (!edit) return;
  previewTyped(canvas, { draw: false });
  edit.swap();
  refresh(canvas);
}

/**
 * Enter (TD5): draws what is shown, one undo step, and selects it; with a length that has nothing
 * to draw yet, the field goes there instead; refused or not a length, it stays.
 */
export async function applyDraw(canvas) {
  const edit = canvas.drawEdit;
  if (!edit) return;
  previewTyped(canvas, { draw: false });
  if (edit.status === 'ready' && edit.missing) {
    if (edit.missing !== edit.axis) edit.swap(edit.missing);
    return refresh(canvas);
  }
  const created = await edit.apply();
  if (canvas.drawEdit !== edit) return;
  if (!created) return refresh(canvas);
  if (created.id) canvas.selectedRoomId = created.id;
  endDraw(canvas);
  canvas.updateCursor?.();
  canvas.updateButtonStates?.();
}

/** Esc, a press outside the plan, another tool: back to pointing, nothing drawn. */
export function cancelDraw(canvas) {
  canvas.drawEdit?.cancel();
  endDraw(canvas);
}

/**
 * After the canvas drew the lengths: the field stands where the typed length's pill would (at
 * the corner while that length is still nothing, as a pill of no length would).
 * @param {object} canvas
 * @param {Array<{ centre: Point }>} pills as `drawDimensions` placed them
 * @param {Array<{ key?: string | null }>} dimensions the lengths drawn
 */
export function afterDrawDrawn(canvas, pills, dimensions) {
  const edit = canvas.drawEdit;
  if (!edit) return;
  const index = dimensions.findIndex((dimension) => dimension.key === edit.key);
  const { corner } = edit;
  const reach = canvas.px(DIMENSION_OFFSET);
  canvas.drawAnchor =
    index >= 0
      ? pills[index].centre
      : edit.axis === 'width'
        ? { x: corner.x, y: corner.y - reach }
        : { x: corner.x - reach, y: corner.y };
  report(canvas);
}

function previewTyped(canvas, { draw = true } = {}) {
  const pending = canvas.drawPreviewTimer;
  clearTimeout(pending);
  canvas.drawPreviewTimer = null;
  const edit = canvas.drawEdit;
  if (!edit || pending == null || !edit.typing) return;
  edit.type(edit.text);
  if (draw) refresh(canvas);
}

// The draft the canvas draws, the status line and the plan, after a change.
function refresh(canvas) {
  const edit = canvas.drawEdit;
  if (edit) {
    canvas.roomDraft = { start: { ...edit.corner }, current: edit.far };
    const invalid = edit.status === 'invalid';
    canvas.hintOverride = invalid
      ? 'plan.status.lengthInvalid'
      : edit.axis === 'width'
        ? 'plan.status.roomTypingWidth'
        : 'plan.status.roomTypingDepth';
    canvas.hintParams = invalid ? { example: edit.example } : null;
  }
  canvas.updateStatusLine();
  canvas.render();
  report(canvas);
}

function endDraw(canvas) {
  clearTimeout(canvas.drawPreviewTimer);
  canvas.drawPreviewTimer = null;
  canvas.drawEdit = null;
  canvas.drawAnchor = null;
  canvas.roomDraft = null;
  const hint = String(canvas.hintOverride || '');
  if (hint.startsWith('plan.status.roomTyping') || hint === 'plan.status.lengthInvalid') {
    canvas.hintOverride = null;
    canvas.hintParams = null;
  }
  canvas.updateStatusLine();
  canvas.render();
  report(canvas);
}

// Tells the field what to show and where, when that changed (as a typed length's); `live`: it
// follows the pointer, its text kept selected.
function report(canvas) {
  const edit = canvas.drawEdit;
  const at = edit && canvas.drawAnchor && canvas.worldToScreen(canvas.drawAnchor);
  const detail = at
    ? {
        key: edit.key,
        text: edit.text,
        status: edit.status,
        live: edit.live,
        imperial: canvas.presentation?.measurementSystem === 'imperial',
        x: Math.round(at.x * 10) / 10,
        y: Math.round(at.y * 10) / 10,
      }
    : null;
  const signature = JSON.stringify(detail);
  if (signature === canvas.lengthEditReported) return;
  canvas.lengthEditReported = signature;
  canvas.canvas?.dispatchEvent(new CustomEvent(LENGTH_EDIT_EVENT, { bubbles: true, detail }));
}
