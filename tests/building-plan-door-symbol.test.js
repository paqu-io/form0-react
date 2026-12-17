import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAN_THEME } from '../src/building-plan/draw/plan-theme.js';
import { drawDoorSymbol } from '../src/building-plan/draw/symbols.js';

// Door swing, symbol B (chosen 2026-12-17): the cut, the dashed threshold, the leaf open square
// to the wall from the hinge jamb on the face of the side it opens to, the door's width long, and
// a thin quarter arc from its tip to the other jamb. Core gives the swing in the drawn door's
// frame (`hinge`: its start or end point; `side`: along `perpendicular` or not).

/** Records solid lines (dashed ones apart) and arcs. */
function recordingContext() {
  const lines = [];
  const dashed = [];
  const arcs = [];
  let path = [];
  let dash = [];
  return {
    lines,
    dashed,
    arcs,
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
      arcs.push({ x, y, radius, from, to, anticlockwise });
    },
    stroke() {
      if (path.length === 2) (dash.length ? dashed : lines).push(path);
    },
  };
}

const geometry = {
  startPoint: { x: 0, y: 0 },
  endPoint: { x: 90, y: 0 },
  perpendicular: { x: 0, y: 1 },
};
const draw = (swing) => {
  const ctx = recordingContext();
  drawDoorSymbol(ctx, geometry, {
    thickness: 20,
    theme: DEFAULT_PLAN_THEME,
    pixel: 1,
    swing,
  });
  return ctx;
};
const round = (point) => ({
  x: Math.round(point.x * 1e6) / 1e6,
  y: Math.round(point.y * 1e6) / 1e6,
});
/** An arc's ends and how far it turns, the way it is drawn. */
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
// The jambs are the cut's last two solid lines; the leaf comes after them.
const leafOf = (ctx) => ctx.lines.at(-1).map(round);

describe('the door symbol (B)', () => {
  it('hinged at its start, opening along the perpendicular: leaf and quarter arc on that face', () => {
    const ctx = draw({ hinge: 'start', side: 1 });
    expect(leafOf(ctx)).toEqual([
      { x: 0, y: 10 },
      { x: 0, y: 100 },
    ]);
    expect(ctx.arcs.map(arcOf)).toEqual([
      {
        centre: { x: 0, y: 10 },
        radius: 90,
        start: { x: 0, y: 100 },
        end: { x: 90, y: 10 },
        turn: 0.5,
      },
    ]);
    // The threshold stays, dashed.
    expect(ctx.dashed.map((path) => path.map(round))).toEqual([
      [
        { x: 0, y: 0 },
        { x: 90, y: 0 },
      ],
    ]);
  });

  it('hinged at its end, opening the other way', () => {
    const ctx = draw({ hinge: 'end', side: -1 });
    expect(leafOf(ctx)).toEqual([
      { x: 90, y: -10 },
      { x: 90, y: -100 },
    ]);
    expect(ctx.arcs.map(arcOf)).toEqual([
      {
        centre: { x: 90, y: -10 },
        radius: 90,
        start: { x: 90, y: -100 },
        end: { x: 0, y: -10 },
        turn: 0.5,
      },
    ]);
  });

  it('every combination turns a quarter, never the long way round', () => {
    for (const hinge of ['start', 'end'])
      for (const side of [1, -1]) {
        const [arc] = draw({ hinge, side }).arcs.map(arcOf);
        expect(arc.turn, `${hinge} ${side}`).toBe(0.5);
      }
  });

  it('without a swing, the cut and the threshold only', () => {
    const ctx = draw(null);
    expect(ctx.arcs).toEqual([]);
    // The cut (the wall band cleared) and its two jambs.
    expect(ctx.lines).toHaveLength(3);
  });
});
