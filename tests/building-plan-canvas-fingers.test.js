// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/plan-canvas.js';

// A browser says a finger is lost after each release, too: core hears which, since the other one of
// a pinch may still be down.
it('tells which finger the browser lost', () => {
  const plan = Object.create(BuildingPlanCanvas.prototype);
  plan.canvas = document.createElement('canvas');
  plan.pointerDown = vi.fn(() => 'press');
  plan.pointerCancel = vi.fn();
  plan.attachEvents();
  const tell = (type, pointerId) =>
    plan.canvas.dispatchEvent(
      Object.assign(new Event(type), { pointerId, pointerType: 'touch', clientX: 5, clientY: 7 })
    );

  tell('pointerdown', 1);
  tell('pointerdown', 2);
  tell('lostpointercapture', 1);
  tell('pointercancel', 2);

  const finger = (pointerId) => expect.objectContaining({ pointerId, pointerType: 'touch', x: 5 });
  expect(plan.pointerDown.mock.calls).toEqual([[finger(1)], [finger(2)]]);
  expect(plan.pointerCancel.mock.calls).toEqual([[finger(1)], [finger(2)]]);
});
