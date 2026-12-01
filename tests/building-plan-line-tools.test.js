import { expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';
import { beamDragLengths } from '../src/building-plan/beam-placement.js';
import { wallDraftLengths } from '../src/building-plan/draw-targets.js';
import { planText } from '../src/building-plan/plan-text.js';

// Step 4, 4g-2 (TD2, 2026-12-01): a free wall or a room beam is drawn by dragging, as before, or
// by a click on its first end and its length typed. The Wall and Beam tools' status line says
// both (it said nothing before); a free wall being drawn shows its length, as a beam does, and
// both lengths carry the key the field opens on.

function canvas(mode) {
  return Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    mode,
    hintOverride: null,
    lengthsShown: false,
    controller: { canEdit: () => true, toolbarState: {} },
  });
}

it('the Wall and Beam tools say how to draw: drag, or click the first end and type', () => {
  expect(canvas('draw-wall').statusTextKey()).toBe('plan.status.wall');
  expect(canvas('draw-beam').statusTextKey()).toBe('plan.status.beam');
  for (const key of ['plan.status.wall', 'plan.status.beam', 'plan.status.lineTyping'])
    expect(planText(key)).not.toBe(key);
});

it("a free wall being drawn shows its length, clear of its face, with the field's key", () => {
  const plan = {
    gridSize: 100,
    rooms: [{ id: 'r', freeWallWidth: 0.1 }],
    wallDraft: { roomId: 'r', start: { x: 100, y: 120 }, end: { x: 350, y: 120 } },
  };
  const [length] = wallDraftLengths(plan, { minLength: 0.5, pixel: 1 });
  expect(length).toMatchObject({ from: { x: 100, y: 120 }, to: { x: 350, y: 120 } });
  expect(length.key).toBe('draw:wall:length');
  // Half its width (5 cm) and 12 px clear of the centreline.
  expect(length.offset).toBe(17);
  expect(wallDraftLengths({ ...plan, wallDraft: null }, { minLength: 0.5, pixel: 1 })).toBeNull();
});

it("a beam being drawn: its length carries the field's key", () => {
  const plan = {
    gridSize: 100,
    beams: [],
    beamDraft: {
      roomId: 'r',
      preview: { startPoint: { x: 100, y: 150 }, endPoint: { x: 300, y: 150 } },
    },
  };
  const [length] = beamDragLengths(plan, { minLength: 0.5, pixel: 1, newWidth: 0.15 });
  expect(length.key).toBe('draw:beam:length');
});
