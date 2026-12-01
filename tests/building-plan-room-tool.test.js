import { expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';
import { draftRoomLengths } from '../src/building-plan/drag-lengths.js';
import { planText } from '../src/building-plan/plan-text.js';

// Step 4, 4g-1 (TD2, 2026-12-01): a room is drawn by dragging, as before, or by a click on its
// first corner and its width and depth typed. The room tool's status line says both (it said
// nothing before); a room being drawn names its width and depth, so the field opens on them.

function canvas(fields = {}) {
  return Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    mode: 'draw-room',
    hintOverride: null,
    lengthsShown: false,
    controller: { canEdit: () => true, toolbarState: {} },
    ...fields,
  });
}

it('the room tool says how to draw: drag, or click a corner and type', () => {
  expect(canvas().statusTextKey()).toBe('plan.status.room');
  expect(planText('plan.status.room')).not.toBe('plan.status.room');
  // While a room is dragged, its lengths' unit, as before.
  expect(canvas({ lengthsShown: true, presentation: null }).statusTextKey()).toBe(
    'plan.status.lengths.m'
  );
});

it("a room being drawn: its width and depth carry the field's keys", () => {
  const lengths = draftRoomLengths({ x: 0, y: 0, width: 300, height: 200 });
  expect(lengths.map((length) => length.key)).toEqual(['draw:room:width', 'draw:room:depth']);
});
