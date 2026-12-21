import { describe, expect, it } from 'vitest';
import { createBuildingPlanPresentation } from 'form0-core';
import {
  elementSlopeFor,
  formatAngle,
  parseTypedAngle,
  roomSlopeFor,
  slopeFades,
  slopeLengths,
  slopePillSpots,
  slopeShownKey,
} from '../src/building-plan/slope-lengths.js';
import { nextTypeablePill } from '../src/building-plan/length-pills.js';

// D11 (2026-12-21, mockup A1): a selected diagonal's run (along the plan's x), rise (along y) and
// angle (from the run, 0° to 90°), on a dashed right triangle: in a room, on the room's inside;
// on a free wall or beam, its run leg from the kept end. Each value a typeable pill (dashed), its
// ends the whole side's (core's, T3, G37); Tab goes length → run → rise → angle and round.
// Canvas units at 100 per metre.

const ends = {
  from: { kind: 'corner', vertexId: 'a' },
  to: { kind: 'corner', vertexId: 'b' },
  keep: 'from',
  movable: { from: true, to: true },
};
// Room 2's top side in c1, scaled: (3, 3.2) to (8, 2.6), the room below it.
const side = {
  from: { x: 300, y: 320 },
  to: { x: 800, y: 260 },
  ends,
  inside: { x: 0.12, y: 0.99 },
};
const near = (value, expected) => expect(Math.abs(value - expected)).toBeLessThan(1e-9);

describe('a diagonal’s triangle and values (D11)', () => {
  it('in a room: the corner inside it, the arc where the run leg meets the side', () => {
    const slope = slopeLengths(side, { gridSize: 100 });
    expect(slope.corner).toEqual({ x: 800, y: 320 });
    expect(slope.run).toEqual([
      { x: 300, y: 320 },
      { x: 800, y: 320 },
    ]);
    expect(slope.rise).toEqual([
      { x: 800, y: 320 },
      { x: 800, y: 260 },
    ]);
    expect(slope.arc).toEqual({ x: 300, y: 320 });
    const [run, rise, angle] = slope.dimensions;
    expect(run.measure).toBe('run');
    near(run.value, 5);
    near(rise.value, 0.6);
    near(angle.value, (Math.atan2(0.6, 5) * 180) / Math.PI);
    expect(run.key).toBe('corner:a:>corner:b:#run');
    expect(angle.group).toBe('corner:a:>corner:b:');
    expect(run.ends).toBe(ends);
    // Its ends' marks stand on the side itself.
    expect(run).toMatchObject({ from: side.from, to: side.to, offset: 0 });
  });

  it('the other end kept: the same triangle (the inside decides), its kept end the other', () => {
    const slope = slopeLengths(side, { gridSize: 100, keep: 'to' });
    expect(slope.corner).toEqual({ x: 800, y: 320 });
    expect(slope.kept).toEqual(side.to);
    expect(slope.moving).toEqual(side.from);
  });

  it('a free wall or beam: the run leg from the kept end', () => {
    const line = { from: { x: 100, y: 100 }, to: { x: 300, y: 200 }, ends, inside: null };
    expect(slopeLengths(line, { gridSize: 100 }).corner).toEqual({ x: 300, y: 100 });
    expect(slopeLengths(line, { gridSize: 100, keep: 'to' }).corner).toEqual({ x: 100, y: 200 });
  });

  it('none along x or y; read-only values where the side’s length is', () => {
    expect(slopeLengths({ ...side, to: { x: 800, y: 320 } }, { gridSize: 100 })).toBeNull();
    const fixed = slopeLengths({ ...side, ends: null }, { gridSize: 100 });
    expect(fixed.dimensions.map((dimension) => dimension.key)).toEqual([null, null, null]);
  });

  it('only while its length or one of its values is open: a room’s side', () => {
    const room = {
      sides: [
        {
          start: side.from,
          end: side.to,
          normal: side.inside,
          pieces: [
            { from: side.from, to: { x: 500, y: 296 }, faceId: 'shared' },
            { from: { x: 500, y: 296 }, to: side.to, faceId: 'own' },
          ],
          openings: [],
          stations: [
            { at: side.from, refs: [ends.from], moves: ['left'] },
            { at: { x: 500, y: 296 }, refs: [{ kind: 'corner', vertexId: 's' }], moves: ['x'] },
            { at: side.to, refs: [ends.to], moves: ['right'] },
          ],
        },
      ],
    };
    const group = 'corner:a:>corner:b:';
    const slope = roomSlopeFor(room, group, { gridSize: 100 });
    expect(slope.dimensions[0].ends).toMatchObject({ from: ends.from, to: ends.to, keep: 'from' });
    expect(roomSlopeFor(room, `${group}#rise`, { gridSize: 100 }).dimensions[0].group).toBe(group);
    // A piece's length, another side's, none open: no triangle.
    expect(roomSlopeFor(room, 'corner:a:>corner:s:', { gridSize: 100 })).toBeNull();
    expect(roomSlopeFor(room, null, { gridSize: 100 })).toBeNull();
  });

  it('a free wall’s or beam’s: its whole length open', () => {
    const entry = {
      lengths: [
        { kind: 'length', from: { x: 100, y: 100 }, to: { x: 300, y: 200 }, ends },
        { kind: 'clearance', from: { x: 100, y: 100 }, to: { x: 0, y: 100 }, ends: null },
      ],
    };
    const group = 'corner:a:>corner:b:';
    expect(elementSlopeFor(entry, group, { gridSize: 100 }).corner).toEqual({ x: 300, y: 100 });
    expect(elementSlopeFor(entry, 'other', { gridSize: 100 })).toBeNull();
  });

  it('while it shows, every other length fades: not its own length, nor its values', () => {
    const slope = slopeLengths(side, { gridSize: 100 });
    const group = slope.dimensions[0].group;
    expect(slopeFades(slope, { key: group })).toBe(false);
    expect(slopeFades(slope, slope.dimensions[1])).toBe(false);
    expect(slopeFades(slope, { key: 'corner:x:>opening:d:start' })).toBe(true);
    expect(slopeFades(slope, { key: null })).toBe(true);
    // None shown: none fade.
    expect(slopeFades(null, { key: 'corner:x:>opening:d:start' })).toBe(false);
  });

  it('what is open: the field’s length, else the one Tab or a press opens next', () => {
    expect(slopeShownKey({ lengthEdit: { key: 'a' }, pendingLengthStep: null })).toBe('a');
    expect(slopeShownKey({ lengthEdit: null, pendingLengthStep: { key: 'a#run' } })).toBe('a#run');
    expect(
      slopeShownKey({ lengthEdit: null, pendingLengthStep: { key: null, target: 'a#rise' } })
    ).toBe('a#rise');
    expect(slopeShownKey({ lengthEdit: null, pendingLengthStep: null })).toBeNull();
  });

  it('the pills: run beside its leg, rise beside its leg on the triangle’s side, angle by the arc', () => {
    const slope = slopeLengths(side, { gridSize: 100 });
    const spots = slopePillSpots(slope, { pixel: 1, widths: { run: 40, rise: 40, angle: 40 } });
    // Below the run leg (away from the side), into the room.
    expect(spots.run.y).toBeGreaterThan(320);
    // Left of the rise leg, towards the triangle.
    expect(spots.rise.x).toBeLessThan(800);
    expect(spots.rise.y).toBeCloseTo(290);
    // The angle's pill nearer the arc than the run's.
    expect(Math.abs(spots.angle.x - 300)).toBeLessThan(Math.abs(spots.run.x - 300));
  });
});

describe('the pills clear of the lengths already drawn (D11)', () => {
  it('each slides along its own leg past a pill in its way; none in the way: as planned', () => {
    const slope = slopeLengths(side, { gridSize: 100 });
    const options = { pixel: 1, widths: { run: 40, rise: 40, angle: 40 } };
    const planned = slopePillSpots(slope, options);
    // A side's length pill, tilted with the side, standing where the run's would.
    const avoid = [{ centre: planned.run, angle: -0.12, width: 46, height: 18 }];
    const moved = slopePillSpots(slope, { ...options, avoid });
    expect(moved.run.y).toBeCloseTo(planned.run.y);
    expect(Math.abs(moved.run.x - planned.run.x)).toBeGreaterThan(40);
    expect(moved.rise).toEqual(planned.rise);
    expect(moved.angle).toEqual(planned.angle);
    // Clear of each other too.
    expect(Math.abs(moved.run.x - moved.angle.x)).toBeGreaterThan(40);
    // Nowhere to go along the leg: where it was planned.
    const wall = [{ centre: planned.run, angle: 0, width: 600, height: 18 }];
    expect(slopePillSpots(slope, { ...options, avoid: wall }).run).toEqual(planned.run);
  });
});

describe('an angle’s text (D11)', () => {
  const en = createBuildingPlanPresentation({});
  const fr = createBuildingPlanPresentation({ locale: 'fr' });
  it('one decimal and the degree sign, in the locale’s decimal sign', () => {
    expect(formatAngle(6.8428, en)).toBe('6.8°');
    expect(formatAngle(6.8428, fr)).toBe('6,8°');
  });
  it('typed with or without its sign; anything else is not an angle', () => {
    expect(parseTypedAngle(en, '10')).toEqual({ value: 10 });
    expect(parseTypedAngle(en, ' 12.5 ° ')).toEqual({ value: 12.5 });
    expect(parseTypedAngle(fr, '12,5°')).toEqual({ value: 12.5 });
    expect(parseTypedAngle(en, 'abc')).toEqual({ error: true, example: '30.0°' });
  });
});

describe('Tab round a diagonal’s values (D11)', () => {
  const pill = (key, group) => ({ dimension: { key, group, ends } });
  const pills = [
    pill('w1'),
    pill('side'),
    pill('w3'),
    pill('side#run', 'side'),
    pill('side#rise', 'side'),
    pill('side#angle', 'side'),
  ];
  const next = (key, step = 1) => nextTypeablePill(pills, key, step).dimension.key;
  it('length → run → rise → angle → length; Shift+Tab back', () => {
    expect(next('side')).toBe('side#run');
    expect(next('side#run')).toBe('side#rise');
    expect(next('side#angle')).toBe('side');
    expect(next('side', -1)).toBe('side#angle');
    // Other lengths as before; a diagonal's values are reached from its length.
    expect(next('w1')).toBe('side');
    expect(next('w3')).toBe('w1');
  });
});
