import { describe, expect, it, vi } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// The canvas fills the inside of its container's border: its bitmap has the size of the canvas as
// shown, or the drawing is squeezed and the pointer is off at the far edges.
describe('the plan canvas on the page', () => {
  it('has a bitmap of its own size, not of its container with the border', () => {
    const canvas = Object.create(BuildingPlanCanvas.prototype);
    const box = (width, height) => ({ getBoundingClientRect: () => ({ width, height }) });
    canvas.canvasContainer = box(582, 652);
    canvas.canvas = box(580, 650);
    canvas.setSize = vi.fn();

    canvas.resizeCanvas();

    expect(canvas.setSize).toHaveBeenCalledWith(580, 650, 1);
  });
});
