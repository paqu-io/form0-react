import { describe, expect, it } from 'vitest';
import { drawDimensions } from '../src/building-plan/draw/dimensions.js';
import { DEFAULT_PLAN_THEME } from '../src/building-plan/draw/plan-theme.js';

// D11, decided 2026-12-21 after the hand test: while a diagonal's run, rise and angle show (its
// length or one of them open), the room's other lengths fade, pill and line together, to about
// 30%; one the typed value changes (in the accent) stays at full strength.

function recorder() {
  const strokes = [];
  const fills = [];
  const texts = [];
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    textAlign: '',
    textBaseline: '',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arcTo() {},
    stroke() {
      strokes.push(ctx.globalAlpha);
    },
    fill() {
      fills.push(ctx.globalAlpha);
    },
    measureText: (text) => ({ width: 7 * text.length }),
    fillText(text) {
      texts.push({ text, alpha: ctx.globalAlpha });
    },
  };
  return { ctx, strokes, fills, texts };
}

const length = (text, extra = {}) => ({
  from: { x: 0, y: 0 },
  to: { x: 300, y: 0 },
  normal: { x: 0, y: 1 },
  offset: 20,
  text,
  ...extra,
});
const draw = (dimension) => {
  const record = recorder();
  drawDimensions(record.ctx, [dimension], { theme: DEFAULT_PLAN_THEME, pixel: 1 });
  return record;
};

describe('the other lengths faded behind a diagonal’s triangle (D11)', () => {
  it('faded: its line, pill and value drawn at about 30%', () => {
    const plain = draw(length('3.00'));
    const faded = draw(length('3.00', { faded: true }));
    expect(plain.texts[0].alpha).toBe(1);
    expect(faded.texts[0].alpha).toBeCloseTo(0.3);
    expect(Math.max(...faded.fills)).toBeCloseTo(0.3);
    expect(Math.max(...faded.strokes)).toBeLessThanOrEqual(0.3);
  });

  it('one the typed value changes stays at full strength', () => {
    expect(draw(length('3.00', { faded: true, changing: true })).texts[0].alpha).toBe(1);
  });

  it('a read-only value fades too', () => {
    expect(draw(length('3.00', { faded: true, readOnly: true })).texts[0].alpha).toBeCloseTo(0.3);
  });
});
