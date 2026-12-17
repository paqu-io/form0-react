import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAN_THEME } from '../src/building-plan/draw/plan-theme.js';
import { drawWindowSymbol } from '../src/building-plan/draw/symbols.js';

// Windows (aligned 2026-12-17): the window keeps its own solid lines (the cut, its two glass
// lines and the thin middle line; no dashed line, unlike a door's threshold), and with a swing
// adds the sash open square to the wall from the hinge jamb on the face of the side it opens to,
// the window's width long, and a thin quarter arc to the other jamb; a double casement, two
// sashes half the width from both jambs, their arcs meeting in the middle. Core gives the swing
// in the drawn window's frame (`hinge`: its start or end point, null on a double; `side`: along
// `perpendicular` or not; `sashes`). Before the CLI unit (aligned 2026-12-17): a double casement
// also gets a solid line square to the wall at its middle, across the band face to face, where its
// arcs meet, so it reads apart from a single; and the sashes and arcs only show with
// `showSwing` (`FormRenderer`'s `buildingPlanWindowSwing`, off by default), the double's line
// either way.

/** Records solid and dashed lines, arcs, and each solid line's width. */
function recordingContext() {
  const lines = [];
  const widths = [];
  const dashed = [];
  const arcs = [];
  let path = [];
  let dash = [];
  return {
    lines,
    widths,
    dashed,
    arcs,
    lineWidth: 1,
    save() {},
    restore() {},
    beginPath() {
      path = [];
    },
    setLineDash(value) {
      dash = value;
    },
    moveTo(x, y) {
      path.push({ x, y });
    },
    lineTo(x, y) {
      path.push({ x, y });
    },
    arc(x, y, radius, from, to, anticlockwise) {
      arcs.push({ x, y, radius, from, to, anticlockwise, width: this.lineWidth });
    },
    stroke() {
      if (path.length !== 2) return;
      if (dash.length) dashed.push(path);
      else {
        lines.push(path);
        widths.push(this.lineWidth);
      }
    },
  };
}

const geometry = {
  startPoint: { x: 0, y: 0 },
  endPoint: { x: 120, y: 0 },
  perpendicular: { x: 0, y: 1 },
};
const draw = (swing, { showSwing = true, selected = false } = {}) => {
  const ctx = recordingContext();
  drawWindowSymbol(ctx, geometry, {
    thickness: 20,
    theme: DEFAULT_PLAN_THEME,
    pixel: 1,
    swing,
    showSwing,
    selected,
  });
  return ctx;
};
const round = (point) => ({
  x: Math.round(point.x * 1e6) / 1e6,
  y: Math.round(point.y * 1e6) / 1e6,
});
const arcOf = ({ x, y, radius, from, to, anticlockwise }) => {
  const turn =
    (((anticlockwise ? from - to : to - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return {
    centre: round({ x, y }),
    radius,
    start: round({ x: x + radius * Math.cos(from), y: y + radius * Math.sin(from) }),
    end: round({ x: x + radius * Math.cos(to), y: y + radius * Math.sin(to) }),
    turn: Math.round((turn / Math.PI) * 1e6) / 1e6,
  };
};
// Today's window: the cut (the band cleared, two jambs), two glass lines, the middle line.
const TODAY = 6;
const sashes = (ctx) => ctx.lines.slice(TODAY).map((path) => path.map(round));
// A double casement's line where its sashes meet: across the band at the middle, face to face.
const MEETING = [
  { x: 60, y: -10 },
  { x: 60, y: 10 },
];

describe('the window symbol', () => {
  it('without a swing, today’s solid lines only', () => {
    const ctx = draw(null);
    expect(ctx.lines).toHaveLength(TODAY);
    expect(ctx.arcs).toEqual([]);
    expect(ctx.dashed).toEqual([]);
  });

  it('a single casement hinged at its start, opening along the perpendicular', () => {
    const ctx = draw({ hinge: 'start', side: 1, sashes: 1 });
    // Today's lines stay, solid: the glass lines 0.22 of the thickness either side.
    expect(ctx.lines.slice(3, 5).map((path) => path.map(round))).toEqual([
      [
        { x: 0, y: -4.4 },
        { x: 120, y: -4.4 },
      ],
      [
        { x: 0, y: 4.4 },
        { x: 120, y: 4.4 },
      ],
    ]);
    expect(ctx.dashed).toEqual([]);
    expect(sashes(ctx)).toEqual([
      [
        { x: 0, y: 10 },
        { x: 0, y: 130 },
      ],
    ]);
    expect(ctx.arcs.map(arcOf)).toEqual([
      {
        centre: { x: 0, y: 10 },
        radius: 120,
        start: { x: 0, y: 130 },
        end: { x: 120, y: 10 },
        turn: 0.5,
      },
    ]);
    // The sash at a door leaf's weight, the arc thinner.
    expect(ctx.widths.at(-1)).toBe(1.25);
    expect(ctx.arcs[0].width).toBe(0.75);
  });

  it('a single casement hinged at its end, opening the other way', () => {
    const ctx = draw({ hinge: 'end', side: -1, sashes: 1 });
    expect(sashes(ctx)).toEqual([
      [
        { x: 120, y: -10 },
        { x: 120, y: -130 },
      ],
    ]);
    expect(ctx.arcs.map(arcOf)).toEqual([
      {
        centre: { x: 120, y: -10 },
        radius: 120,
        start: { x: 120, y: -130 },
        end: { x: 0, y: -10 },
        turn: 0.5,
      },
    ]);
  });

  it('a double casement: two half sashes from both jambs, their arcs meeting in the middle', () => {
    const ctx = draw({ hinge: null, side: 1, sashes: 2 });
    expect(sashes(ctx)).toEqual([
      MEETING,
      [
        { x: 0, y: 10 },
        { x: 0, y: 70 },
      ],
      [
        { x: 120, y: 10 },
        { x: 120, y: 70 },
      ],
    ]);
    expect(ctx.arcs.map(arcOf)).toEqual([
      {
        centre: { x: 0, y: 10 },
        radius: 60,
        start: { x: 0, y: 70 },
        end: { x: 60, y: 10 },
        turn: 0.5,
      },
      {
        centre: { x: 120, y: 10 },
        radius: 60,
        start: { x: 120, y: 70 },
        end: { x: 60, y: 10 },
        turn: 0.5,
      },
    ]);
  });

  it('every single casement and both double sides turn a quarter, never the long way round', () => {
    const swings = [
      ...['start', 'end'].flatMap((hinge) => [1, -1].map((side) => ({ hinge, side, sashes: 1 }))),
      { hinge: null, side: 1, sashes: 2 },
      { hinge: null, side: -1, sashes: 2 },
    ];
    for (const swing of swings)
      for (const arc of draw(swing).arcs.map(arcOf))
        expect(arc.turn, JSON.stringify(swing)).toBe(0.5);
  });

  it("a double casement's line at the glass lines' weight, the accent's when selected", () => {
    const ctx = draw({ hinge: null, side: -1, sashes: 2 });
    expect(ctx.lines[TODAY].map(round)).toEqual(MEETING);
    expect(ctx.widths[TODAY]).toBe(1.25);
    expect(draw({ hinge: null, side: 1, sashes: 2 }, { selected: true }).widths[TODAY]).toBe(2);
    // A single casement has none: after today's lines, only its sash.
    expect(sashes(draw({ hinge: 'start', side: 1, sashes: 1 }))).toHaveLength(1);
  });

  it('with the swing not shown: no sash nor arc; a double casement keeps its line', () => {
    const single = draw({ hinge: 'start', side: 1, sashes: 1 }, { showSwing: false });
    expect(single.lines).toHaveLength(TODAY);
    expect(single.arcs).toEqual([]);
    const double = draw({ hinge: null, side: 1, sashes: 2 }, { showSwing: false });
    expect(sashes(double)).toEqual([MEETING]);
    expect(double.arcs).toEqual([]);
  });
});
