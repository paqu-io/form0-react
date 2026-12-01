import { describe, expect, it } from 'vitest';
import { drawDimensions } from '../src/building-plan/draw/dimensions.js';
import { canTypeLengths, editsLengths, shownReadOnly } from '../src/building-plan/length-pills.js';
import { DEFAULT_PLAN_THEME } from '../src/building-plan/draw/plan-theme.js';

// 4d-4 (R4, asked at the 4d-3 hand test, 2026-11-30): on a canvas where lengths can be typed, a
// length that can't be is drawn without its pill: its value muted, in a gap of its line, so it
// reads as a label and doesn't invite a click. Elsewhere (the plan page, a Floor canvas, a
// view-only one) every length keeps its pill; a gesture's lengths too.

// A 2D context that records what is drawn: each stroked segment and each text with its colour.
function recorder() {
  const segments = [];
  const texts = [];
  let fills = 0;
  let at = null;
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
    moveTo(x, y) {
      at = { x, y };
    },
    lineTo(x, y) {
      segments.push([at, { x, y }]);
      at = { x, y };
    },
    arcTo() {},
    stroke() {},
    fill() {
      fills += 1;
    },
    measureText: (text) => ({ width: 7 * text.length }),
    fillText(text) {
      texts.push({ text, colour: ctx.fillStyle });
    },
  };
  return { ctx, segments, texts, fills: () => fills };
}

const length = (text, extra = {}) => ({
  from: { x: 0, y: 0 },
  to: { x: 300, y: 0 },
  normal: { x: 0, y: 1 },
  offset: 20,
  text,
  ...extra,
});

describe('a read-only length on a canvas that types lengths (4d-4)', () => {
  it('has no pill: its value muted, in a gap of its line', () => {
    const plain = recorder();
    drawDimensions(plain.ctx, [length('3.00')], { theme: DEFAULT_PLAN_THEME, pixel: 1 });
    const readOnly = recorder();
    drawDimensions(readOnly.ctx, [length('3.00', { readOnly: true })], {
      theme: DEFAULT_PLAN_THEME,
      pixel: 1,
    });
    expect(plain.fills()).toBe(1);
    expect(readOnly.fills()).toBe(0);
    expect(plain.texts[0].colour).toBe(DEFAULT_PLAN_THEME.label);
    expect(readOnly.texts[0].colour).toBe(DEFAULT_PLAN_THEME.labelMuted);
    // The line along y 20: whole under a pill, broken round the value without one.
    const along = (list) =>
      list.filter(([p, q]) => p.y === 20 && q.y === 20).map(([p, q]) => [p.x, q.x]);
    expect(along(plain.segments)).toContainEqual([0, 300]);
    const pieces = along(readOnly.segments).filter(([p, q]) => Math.abs(q - p) > 20);
    expect(pieces).toHaveLength(2);
    const [left, right] = pieces.sort((a, b) => a[0] - b[0]);
    // The value is 28 px wide (4 × 7), its gap 4 px more each side: 150 ± 18.
    expect(left).toEqual([0, 132]);
    expect(right).toEqual([168, 300]);
  });

  it('only where lengths can be typed, whatever the tool; never a gesture’s', () => {
    const entry = {
      readOnly: false,
      mode: 'wall',
      controller: { previewLength() {}, scope: { roomId: 'a' }, canEdit: () => true },
    };
    expect(editsLengths(entry)).toBe(true);
    expect(canTypeLengths(entry)).toBe(false);
    expect(canTypeLengths({ ...entry, mode: 'select' })).toBe(true);
    // The plan page or a Floor canvas (no room in scope), a view-only canvas.
    expect(editsLengths({ ...entry, controller: { ...entry.controller, scope: {} } })).toBe(false);
    expect(editsLengths({ ...entry, readOnly: true })).toBe(false);
    const typeable = { key: 'k', ends: {} };
    const fixed = { key: null, ends: null };
    expect(shownReadOnly(entry, fixed, { gesture: false })).toBe(true);
    expect(shownReadOnly(entry, typeable, { gesture: false })).toBe(false);
    expect(shownReadOnly(entry, fixed, { gesture: true })).toBe(false);
    expect(shownReadOnly({ ...entry, readOnly: true }, fixed, { gesture: false })).toBe(false);
  });
});
