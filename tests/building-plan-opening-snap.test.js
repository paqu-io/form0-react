import { describe, expect, it } from 'vitest';
import { snapOpeningRatios } from 'form0-core/building-plan/canvas/internals';

const close = (value, expected) => expect(value).toBeCloseTo(expected, 9);

describe('openings on a 1 cm step', () => {
  // A room side covering 1 m to 5 m of its wall.
  const forward = { interval: [1, 5], direction: 1 };
  const backward = { interval: [1, 5], direction: -1 };
  const ends = (binding, { startRatio, endRatio }) =>
    binding.direction > 0
      ? [1 + startRatio * 4, 1 + endRatio * 4]
      : [5 - endRatio * 4, 5 - startRatio * 4];

  it('moves an opening to whole centimetres from the wall start, its width kept', () => {
    for (const binding of [forward, backward]) {
      const snapped = snapOpeningRatios(binding, 0.18286794876, 0.40786794876, {
        keepWidth: true,
      });
      const [start, end] = ends(binding, snapped);
      close(start * 100, Math.round(start * 100));
      close(end - start, 0.9);
      expect(snapped.width).toBe(0.9);
    }
  });

  it('in imperial, moves it to whole inches, its width kept as it is (4c)', () => {
    // 0.9 m is 35⅜": a move doesn't round it to 35" (the step is coarser than typed values).
    for (const binding of [forward, backward]) {
      const snapped = snapOpeningRatios(binding, 0.18286794876, 0.40786794876, {
        keepWidth: true,
        step: 0.0254,
      });
      const [start, end] = ends(binding, snapped);
      close(start / 0.0254, Math.round(start / 0.0254));
      close(end - start, 0.9);
      expect(snapped.width).toBe(0.9);
    }
    // A width typed to the eighth of an inch (2' 11⅜") stays.
    const typed = 35.375 * 0.0254;
    const moved = snapOpeningRatios(forward, 0.1, 0.1 + typed / 4, {
      keepWidth: true,
      step: 0.0254,
    });
    expect(moved.width).toBe(Number(typed.toFixed(6)));
  });

  it('puts both ends of a resized opening on the step, never under one step wide', () => {
    const snapped = snapOpeningRatios(forward, 0.1004, 0.3537);
    const [start, end] = ends(forward, snapped);
    close(start, 1.4);
    close(end, 2.41);
    const tiny = snapOpeningRatios(forward, 0.5, 0.5001);
    expect(tiny.width).toBe(0.01);
  });

  it('stays within the room side, and leaves ratios alone without one', () => {
    const snapped = snapOpeningRatios(forward, 0.999, 1.2, { keepWidth: true });
    expect(snapped.endRatio).toBe(1);
    close(snapped.endRatio - snapped.startRatio, 0.201);
    expect(snapOpeningRatios(null, 0.2, 0.4)).toEqual({
      startRatio: 0.2,
      endRatio: 0.4,
      width: null,
    });
  });
});
