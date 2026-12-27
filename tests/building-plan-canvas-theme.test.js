import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAN_THEME,
  drawDoorSymbol,
  drawGrid,
  drawWindowSymbol,
  gridLevels,
} from 'form0-core/building-plan/canvas/internals';
import { resolvePlanTheme } from '../src/building-plan/resolve-plan-theme.js';

/** A 2D context that records what is drawn. */
function recordingContext() {
  const calls = { fillRect: 0, moveTo: 0, stroke: 0, strokeStyles: [] };
  return {
    calls,
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    setLineDash() {},
    fillRect() {
      calls.fillRect += 1;
    },
    moveTo() {
      calls.moveTo += 1;
    },
    lineTo() {},
    stroke() {
      calls.stroke += 1;
      calls.strokeStyles.push(this.strokeStyle);
    },
  };
}

/** The middles of what the grid's dashed lines show, by their colour: `{ [colour]: ['x,y', …] }`. */
function dashesShown(draw) {
  const shown = {};
  const round = (value) => Math.round(value * 100) / 100 + 0;
  let dash = [];
  let lines = [];
  draw({
    save() {},
    restore() {},
    beginPath: () => (lines = []),
    setLineDash: (lengths) => (dash = lengths),
    moveTo: (x, y) => lines.push([x, y]),
    lineTo: (x, y) => lines.at(-1).push(x, y),
    stroke() {
      const list = (shown[this.strokeStyle] ||= []);
      for (const [x0, y0, x1, y1] of lines) {
        const length = Math.hypot(x1 - x0, y1 - y0);
        const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
        for (let at = 0, index = 0; at < length - 1e-6; at += dash[index++ % dash.length])
          if (index % 2 === 0) {
            const middle = at + dash[index % dash.length] / 2;
            list.push(`${round(x0 + ux * middle)},${round(y0 + uy * middle)}`);
          }
      }
    },
  });
  return shown;
}

describe('grid', () => {
  it('keeps a cross on every metre and adds dots only when they are far enough apart', () => {
    // 20 px per metre: crosses only.
    expect(gridLevels(20)).toEqual({ crossStep: 1, dotStep: null, crossAlpha: 1 });
    // 40 px per metre: dots every 50 cm (20 px).
    expect(gridLevels(40)).toEqual({ crossStep: 1, dotStep: 0.5, crossAlpha: 1 });
    // 150 px per metre: dots every 10 cm (15 px).
    expect(gridLevels(150)).toEqual({ crossStep: 1, dotStep: 0.1, crossAlpha: 1 });
    // 12 px per metre: no dots, crosses fading.
    const far = gridLevels(12);
    expect(far.dotStep).toBeNull();
    expect(far.crossAlpha).toBeGreaterThan(0);
    expect(far.crossAlpha).toBeLessThan(1);
    // 5 px per metre: nothing.
    expect(gridLevels(5)).toEqual({ crossStep: 1, dotStep: null, crossAlpha: 0 });
  });

  it('in imperial: a cross every foot when 18 px apart, else every 5 ft; dots 1", 6" or 1 ft (4c)', () => {
    const FOOT = 0.3048;
    const levels = (px) => gridLevels(px, 'imperial');
    // Web at 25% (25 px per metre): a foot is 7.6 px, too close: crosses every 5 ft (38 px).
    expect(levels(25)).toEqual({ crossStep: 5 * FOOT, dotStep: null, crossAlpha: 1 });
    // 50%: a foot is 15 px: dots on the feet between the 5 ft crosses.
    expect(levels(50)).toEqual({ crossStep: 5 * FOOT, dotStep: FOOT, crossAlpha: 1 });
    // 60%: a cross every foot (18.3 px); 6" (9 px) too close.
    expect(levels(60)).toEqual({ crossStep: FOOT, dotStep: null, crossAlpha: 1 });
    // 100%: dots every 6" (15 px).
    expect(levels(100)).toEqual({ crossStep: FOOT, dotStep: FOOT / 2, crossAlpha: 1 });
    // 600%: dots every inch (15 px).
    expect(levels(600)).toEqual({ crossStep: FOOT, dotStep: FOOT / 12, crossAlpha: 1 });
    // Further out than web goes, the 5 ft crosses fade, then go.
    expect(levels(5).crossAlpha).toBeGreaterThan(0);
    expect(levels(5).crossAlpha).toBeLessThan(1);
    expect(levels(3).crossAlpha).toBe(0);
  });

  // Every point of `step` from 0 to `right` and to `bottom`, but those `without`.
  const points = (step, right, bottom, without = []) => {
    const list = [];
    for (let i = 0; i * step <= right + 1e-6; i += 1)
      for (let j = 0; j * step <= bottom + 1e-6; j += 1)
        list.push([i, j].map((n) => Math.round(n * step * 100) / 100).join());
    return list.filter((point) => !without.includes(point)).sort();
  };

  it('draws one cross per metre and no dot where a cross is', () => {
    // 200 x 120 canvas units at 40 units per metre and zoom 1: 5 x 3 metres.
    const ctx = {};
    const shown = dashesShown((recorder) =>
      drawGrid(Object.assign(ctx, recorder), {
        bounds: { minX: 0, minY: 0, maxX: 200, maxY: 120 },
        metre: 40,
        zoom: 1,
        pixelRatio: 2,
        theme: { cross: 'cross', dot: 'dot' },
      })
    );
    // Crosses: x from 0 to 240, y from 0 to 160 (one metre of margin), two arms each.
    const crosses = points(40, 240, 160);
    expect(crosses).toHaveLength(7 * 5);
    expect(shown.cross.sort()).toEqual([...crosses, ...crosses].sort());
    // Crosses are one device pixel wide.
    expect(ctx.lineWidth).toBe(0.5);
    // Dots every 20 units (50 cm): 11 x 7 points, minus the 6 x 4 that carry a cross.
    expect(shown.dot.sort()).toEqual(points(20, 200, 120, crosses));
  });

  it('in imperial: one cross per foot, dots every 6" off the crosses', () => {
    // 100 units a metre at zoom 1 (100 px a metre): a foot is 30.48 units; 10 x 5 ft shown.
    const shown = dashesShown((ctx) =>
      drawGrid(ctx, {
        bounds: { minX: 0, minY: 0, maxX: 304.8, maxY: 152.4 },
        metre: 100,
        zoom: 1,
        theme: { cross: 'cross', dot: 'dot' },
        measurementSystem: 'imperial',
      })
    );
    // Crosses: 0 to 11 ft across, 0 to 6 ft down (a foot of margin).
    const crosses = points(30.48, 335.28, 182.88);
    expect(shown.cross).toHaveLength(12 * 7 * 2);
    // Dots every 6": 21 x 11 points, minus the 11 x 6 on a foot.
    expect(shown.dot).toHaveLength(21 * 11 - 11 * 6);
    expect(shown.dot.sort()).toEqual(points(15.24, 304.8, 152.4, crosses));
  });
});

describe('symbols', () => {
  const geometry = {
    startPoint: { x: 0, y: 0 },
    endPoint: { x: 18, y: 0 },
    perpendicular: { x: 0, y: 1 },
  };

  it('cuts the wall for a door and draws it in the accent when selected', () => {
    const ctx = recordingContext();
    drawDoorSymbol(ctx, geometry, {
      thickness: 6,
      theme: DEFAULT_PLAN_THEME,
      selected: true,
      pixel: 1,
    });
    // The cut (room colour), two jambs and the threshold line.
    expect(ctx.calls.strokeStyles).toEqual([
      DEFAULT_PLAN_THEME.room,
      DEFAULT_PLAN_THEME.accent,
      DEFAULT_PLAN_THEME.accent,
      DEFAULT_PLAN_THEME.accent,
    ]);
  });

  it('draws a window as a cut with two glass lines and a middle line', () => {
    const ctx = recordingContext();
    drawWindowSymbol(ctx, geometry, { thickness: 6, theme: DEFAULT_PLAN_THEME, pixel: 1 });
    expect(ctx.calls.stroke).toBe(1 + 2 + 2 + 1);
    expect(ctx.calls.strokeStyles[0]).toBe(DEFAULT_PLAN_THEME.room);
  });
});

describe('theme', () => {
  it('falls back to the light defaults without an element', () => {
    expect(resolvePlanTheme(null, { wall: 'var(--x)' })).toBe(DEFAULT_PLAN_THEME);
  });
});
