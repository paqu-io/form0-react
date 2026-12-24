import { describe, expect, it } from 'vitest';
import { fadedTo, linePaint, surfacePaint } from '../src/building-plan/view-3d/view-3d-paint.js';
import { view3dNote } from '../src/building-plan/view-3d/view-3d-note.js';

// The 3D view's colours, mixed from the plan's four (2026-12-24), and its one line for what isn't
// drawn.

const base = {
  ink: [0, 0, 0],
  card: [255, 255, 255],
  ground: [200, 200, 200],
  accent: [0, 0, 255],
};
const paint = (tone, more = {}) => surfacePaint({ tone, own: false, shade: 0, ...more }, base);
const light = ({ rgb }) => rgb.reduce((sum, value) => sum + value, 0);

describe('surfaces', () => {
  it('floor the lightest, then walls, bands, beams; tops the darkest', () => {
    const tones = ['floor', 'wall', 'reveal', 'band', 'beam', 'beam_top', 'wall_top'];
    const lights = tones.map((tone) => light(paint(tone)));
    expect([...lights].sort((a, b) => b - a)).toEqual(lights);
    expect(new Set(lights).size).toBe(tones.length);
  });
  it('a face turned away is darker, one of unknown height paler', () => {
    expect(light(paint('wall', { shade: 1 }))).toBeLessThan(light(paint('wall')));
    expect(light(paint('wall', { unknown: true }))).toBeGreaterThan(light(paint('wall')));
  });
  it("the entry's own in the accent, its top whole; glass see-through", () => {
    const [r, , b] = paint('wall', { own: true }).rgb;
    expect(b).toBeGreaterThan(r);
    expect(paint('wall_top', { own: true }).rgb).toEqual(base.accent);
    expect(paint('glass')).toEqual({ rgb: base.accent, opacity: 0.16 });
    expect(paint('glass', { own: true }).opacity).toBeGreaterThan(0.16);
  });
  it('what stands around lies on the ground, darker than it', () => {
    expect(light(paint('around'))).toBeLessThan(600);
    expect(light(paint('footprint'))).toBeLessThan(light(paint('around')));
  });
});

it('lines: edges darker than the thin ones; own in the accent', () => {
  const line = (tone, own = false) => linePaint({ tone, own }, base);
  expect(line('edge')[0]).toBeLessThan(line('thin')[0]);
  expect(line('thin', true)).toEqual(base.accent);
});

it('a faded wall: its lines hold longest, then its top, then its faces', () => {
  expect([fadedTo(1, 'wall'), fadedTo(1, 'wall_top'), fadedTo(1, null)]).toEqual([1, 1, 1]);
  expect(fadedTo(0.1, 'wall')).toBeCloseTo(0.1);
  expect(fadedTo(0.1, 'wall_top')).toBeGreaterThan(fadedTo(0.1, 'wall'));
  expect(fadedTo(0.1, null)).toBeGreaterThan(fadedTo(0.1, 'wall_top'));
});

it('what has no height is said once, by name up to three', () => {
  const things = (...names) => ({ floorId: 'f1', notDrawn: names.map((name) => ({ name })) });
  expect(view3dNote(things())).toBeNull();
  expect(view3dNote(things('D1'))).toBe("D1 isn't drawn until its height is known");
  expect(view3dNote(things('D1', 'W2'))).toBe("D1, W2 aren't drawn until their heights are known");
  expect(view3dNote(things('a', 'b', 'c', 'd'))).toBe(
    "4 doors, windows or beams aren't drawn until their heights are known"
  );
});

it('floors without a story elevation: named, or the one shown for all', () => {
  const note = (noLevel, notDrawn = []) => view3dNote({ floorId: 'f1', notDrawn, noLevel });
  const [own, attic] = [
    { id: 'f1', name: 'Upper floor 1' },
    { id: 'f2', name: 'Attic' },
  ];
  expect(note([attic])).toBe("Attic isn't shown until its story elevation is known");
  expect(note([attic, { id: 'f3', name: 'Roof' }])).toBe(
    "Attic, Roof aren't shown until their story elevations are known"
  );
  expect(note([own])).toBe('Floors below show once this floor has its story elevation');
  expect(note([attic], [{ name: 'D1' }])).toBe(
    "D1 isn't drawn until its height is known · Attic isn't shown until its story elevation is known"
  );
});
