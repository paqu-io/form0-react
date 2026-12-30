import { describe, expect, it } from 'vitest';
import { planText, updateLengthTip } from 'form0-core/building-plan/canvas/internals';
import { PLAN_PAGE } from '../src/building-plan/plan-page.js';
import { tellPage } from './fixtures/tell-page.js';

// 4d-4, asked at its hand test (2026-12-01): a length that can't be typed, drawn without its pill,
// says so in the plan's tooltip when the pointer is on its value, with the Select tool on a
// canvas that types lengths. Why it can't be typed (2026-12-29) is in core's
// `building-plan-length-reasons` test; here, the words for every reason. As a pinned wall's badge,
// the canvas raises `plan-tooltip` with the text and the value's box in client coordinates.

const pill = (id, centre, { key = null, angle = 0 } = {}) => ({
  centre,
  angle,
  width: 40,
  height: 18,
  dimension: { id, key, ends: key ? {} : null, from: centre, to: centre },
});

function setup(extra = {}) {
  const element = new EventTarget();
  element.getBoundingClientRect = () => ({ left: 10, top: 20 });
  const tips = [];
  element.addEventListener('plan-tooltip', (event) => tips.push(event.detail));
  const canvas = {
    ...PLAN_PAGE,
    tell: tellPage,
    canvas: element,
    mode: 'select',
    readOnly: false,
    controller: { previewLength() {}, scope: { roomId: 'a' }, canEdit: () => true },
    // At 2x zoom, panned by (5, 5).
    px: (value) => value / 2,
    worldToScreen: (point) => ({ x: point.x * 2 + 5, y: point.y * 2 + 5 }),
    lengthPills: [
      pill('fixed', { x: 100, y: 100 }),
      pill('turned', { x: 300, y: 100 }, { angle: -Math.PI / 2 }),
      pill('open', { x: 200, y: 100 }, { key: 'k' }),
    ],
    hoverState: null,
    ...extra,
  };
  return { canvas, tips };
}

describe("a read-only length's tooltip (4d-4)", () => {
  it('on its value: the plan tooltip, once, round the value', () => {
    const { canvas, tips } = setup();
    updateLengthTip(canvas, { x: 105, y: 102 });
    expect(tips).toHaveLength(1);
    expect(tips[0].text).toBe(planText('plan.length.readOnly'));
    // The value at (205, 205) on the canvas, 40 × 18 on screen; the canvas at (10, 20).
    expect(tips[0].box).toEqual({
      left: 195,
      top: 216,
      right: 235,
      bottom: 234,
      width: 40,
      height: 18,
    });
    // Moving on it, or a redraw (new pills, the same lengths): nothing new.
    updateLengthTip(canvas, { x: 95, y: 99 });
    canvas.lengthPills = canvas.lengthPills.map((entry) => ({ ...entry }));
    updateLengthTip(canvas, { x: 100, y: 100 });
    expect(tips).toHaveLength(1);
  });

  it('turned with a vertical length; gone off it, on one you can type, or when the pointer leaves', () => {
    const { canvas, tips } = setup();
    updateLengthTip(canvas, { x: 302, y: 108 });
    expect(tips[0].box).toMatchObject({ width: 18, height: 40 });
    updateLengthTip(canvas, { x: 200, y: 100 });
    expect(tips.at(-1)).toBeNull();
    updateLengthTip(canvas, { x: 100, y: 100 });
    updateLengthTip(canvas, null);
    expect(tips).toHaveLength(4);
    expect(tips.at(-1)).toBeNull();
  });

  it('only with the Select tool where lengths can be typed; a pinned badge keeps its own', () => {
    for (const extra of [
      { mode: 'wall' },
      { readOnly: true },
      { controller: { previewLength() {}, scope: {}, canEdit: () => true } },
    ]) {
      const { canvas, tips } = setup(extra);
      updateLengthTip(canvas, { x: 100, y: 100 });
      expect(tips).toEqual([]);
    }
    // Off the value onto a pinned wall's badge: its tooltip isn't hidden.
    const { canvas, tips } = setup();
    updateLengthTip(canvas, { x: 100, y: 100 });
    canvas.hoverState = { type: 'pin' };
    updateLengthTip(canvas, { x: 160, y: 160 });
    expect(tips).toHaveLength(1);
    expect(canvas.lengthTip).toBeNull();
  });
});
