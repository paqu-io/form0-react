import { describe, expect, it, vi } from 'vitest';
import {
  flipSelectedOpening,
  openingFlipPlaces,
  reportOpeningFlips,
} from 'form0-core/building-plan/canvas/internals';
import { OPENING_FLIPS_EVENT, PLAN_PAGE } from '../src/building-plan/plan-page.js';
import { tellPage } from './fixtures/tell-page.js';

// Door swing, control (a) (chosen 2026-12-17): two buttons on one selected door in a plan that
// edits doors. ⇄ (the hinge side) at the door's middle on the side without the leaf, ⇅ (the side
// it opens to) just past the drawn door's end on the wall line; a fixed size at any zoom, so
// they stand a fixed number of screen pixels out. The canvas tells the overlay where
// (`OPENING_FLIPS_EVENT`), as the length field is told. Windows (2026-12-17): the same two on one
// selected window; a double casement hinges at both jambs, so its ⇄ shows disabled.

const GAP = 26;

/** A canvas as the legacy one holds it: one door on a horizontal wall, 20 px thick. */
function canvasWith(overrides = {}) {
  const door = {
    id: 'face-1:door-1',
    swing: { hinge: 'start', side: 1 },
    physical: { thickness: 0.2 },
  };
  const element = { dispatchEvent: vi.fn() };
  return {
    ...PLAN_PAGE,
    tell: tellPage,
    canvas: element,
    doors: [door],
    selection: { collection: 'doors', id: door.id },
    gridSize: 100,
    zoomLevel: 2,
    panOffset: { x: 10, y: 5 },
    mode: 'select',
    readOnly: false,
    openingDragState: null,
    controller: {
      canEdit: () => true,
      edits: { canMove: true },
      flipDoor: vi.fn(async () => ({ status: 'applied' })),
      flipWindow: vi.fn(async () => ({ status: 'applied' })),
    },
    getOpeningGeometry: () => ({
      startPoint: { x: 100, y: 200 },
      endPoint: { x: 190, y: 200 },
      centerPoint: { x: 145, y: 200 },
      unit: { x: 1, y: 0 },
      perpendicular: { x: 0, y: 1 },
      segmentLength: 300,
    }),
    worldToScreen(point) {
      return {
        x: point.x * this.zoomLevel + this.panOffset.x,
        y: point.y * this.zoomLevel + this.panOffset.y,
      };
    },
    ...overrides,
  };
}

describe('where the flip buttons stand', () => {
  it('⇄ at the middle on the side without the leaf, ⇅ past the drawn end, in screen pixels', () => {
    const canvas = canvasWith();
    // The wall's face is 10 world units out (half of 0.2 m at 100 px a metre); the button GAP
    // screen pixels beyond it: GAP / zoom world units. The leaf goes +y, so ⇄ stands at -y.
    expect(openingFlipPlaces(canvas)).toEqual({
      id: 'face-1:door-1',
      kind: 'door',
      hingeDisabled: false,
      hinge: { x: 145 * 2 + 10, y: (200 - 10 - GAP / 2) * 2 + 5 },
      swing: { x: (190 + GAP / 2) * 2 + 10, y: 200 * 2 + 5 },
      angle: 0,
    });
  });

  it('⇄ moves across when the door opens the other way; ⇅ stays', () => {
    const canvas = canvasWith();
    canvas.doors[0].swing = { hinge: 'end', side: -1 };
    const places = openingFlipPlaces(canvas);
    expect(places.hinge).toEqual({ x: 145 * 2 + 10, y: (200 + 10 + GAP / 2) * 2 + 5 });
    expect(places.swing).toEqual({ x: (190 + GAP / 2) * 2 + 10, y: 200 * 2 + 5 });
  });

  it('turns with the wall, never upside down', () => {
    const geometry = canvasWith().getOpeningGeometry();
    const along = (unit) =>
      openingFlipPlaces(
        canvasWith({
          getOpeningGeometry: () => ({
            ...geometry,
            unit,
            perpendicular: { x: -unit.y, y: unit.x },
          }),
        })
      ).angle;
    expect(along({ x: 0, y: 1 })).toBe(90);
    expect(along({ x: 0, y: -1 })).toBe(90);
    expect(along({ x: -1, y: 0 })).toBe(0);
  });

  it('none without one selected door that this plan edits, nor while it is dragged', () => {
    const none = (overrides) => expect(openingFlipPlaces(canvasWith(overrides))).toBeNull();
    none({ selection: null });
    none({ readOnly: true });
    none({ mode: 'door' });
    none({ openingDragState: { moved: true } });
    none({ controller: { canEdit: () => false, edits: { canMove: true }, flipDoor() {} } });
    // A Floor canvas moves rooms only: its doors are edited in their room.
    none({ controller: { canEdit: () => true, edits: { canMove: false }, flipDoor() {} } });
    none({ doors: [{ id: 'face-1:door-1', swing: null }] });
  });
});

describe('telling the overlay', () => {
  it('once per change, and null when the buttons go', () => {
    const canvas = canvasWith();
    reportOpeningFlips(canvas);
    reportOpeningFlips(canvas);
    expect(canvas.canvas.dispatchEvent).toHaveBeenCalledTimes(1);
    const [event] = canvas.canvas.dispatchEvent.mock.calls[0];
    expect(event.type).toBe(OPENING_FLIPS_EVENT);
    expect(event.detail.id).toBe('face-1:door-1');
    canvas.selection = null;
    reportOpeningFlips(canvas);
    expect(canvas.canvas.dispatchEvent).toHaveBeenCalledTimes(2);
    expect(canvas.canvas.dispatchEvent.mock.calls[1][0].detail).toBeNull();
  });
});

describe('flipping', () => {
  it("asks core to flip the selected door's hinge or swing", async () => {
    const canvas = canvasWith();
    await flipSelectedOpening(canvas, 'hinge');
    await flipSelectedOpening(canvas, 'swing');
    expect(canvas.controller.flipDoor.mock.calls).toEqual([
      ['face-1:door-1', 'hinge'],
      ['face-1:door-1', 'swing'],
    ]);
  });

  it('does nothing where the buttons are not shown', async () => {
    const canvas = canvasWith({ readOnly: true });
    expect(await flipSelectedOpening(canvas, 'hinge')).toBeNull();
    expect(canvas.controller.flipDoor).not.toHaveBeenCalled();
  });
});

/**
 * The same canvas with one selected window instead (`swing`: core's, with its sashes), windows'
 * swings shown (`FormRenderer`'s `buildingPlanWindowSwing`, off by default).
 */
function windowCanvas(swing, overrides = {}) {
  const window = { id: 'face-1:window-1', swing, physical: { thickness: 0.2 } };
  return canvasWith({
    doors: [],
    windows: [window],
    selection: { collection: 'windows', id: window.id },
    windowSwing: true,
    ...overrides,
  });
}

describe('on a window', () => {
  it('a single casement: the two buttons where a door has them', () => {
    expect(openingFlipPlaces(windowCanvas({ hinge: 'start', side: 1, sashes: 1 }))).toEqual({
      id: 'face-1:window-1',
      kind: 'window',
      hingeDisabled: false,
      hinge: { x: 145 * 2 + 10, y: (200 - 10 - GAP / 2) * 2 + 5 },
      swing: { x: (190 + GAP / 2) * 2 + 10, y: 200 * 2 + 5 },
      angle: 0,
    });
  });

  it('a double casement: ⇄ disabled, on the side without the sashes', () => {
    const places = openingFlipPlaces(windowCanvas({ hinge: null, side: -1, sashes: 2 }));
    expect(places.hingeDisabled).toBe(true);
    expect(places.hinge).toEqual({ x: 145 * 2 + 10, y: (200 + 10 + GAP / 2) * 2 + 5 });
  });

  it("asks core to flip the selected window; not a double casement's hinge", async () => {
    const single = windowCanvas({ hinge: 'end', side: 1, sashes: 1 });
    await flipSelectedOpening(single, 'hinge');
    await flipSelectedOpening(single, 'swing');
    expect(single.controller.flipWindow.mock.calls).toEqual([
      ['face-1:window-1', 'hinge'],
      ['face-1:window-1', 'swing'],
    ]);
    expect(single.controller.flipDoor).not.toHaveBeenCalled();
    const double = windowCanvas({ hinge: null, side: 1, sashes: 2 });
    expect(await flipSelectedOpening(double, 'hinge')).toBeNull();
    await flipSelectedOpening(double, 'swing');
    expect(double.controller.flipWindow.mock.calls).toEqual([['face-1:window-1', 'swing']]);
  });

  it('none for a window without a swing, nor where the plan does not edit it', () => {
    expect(openingFlipPlaces(windowCanvas(null))).toBeNull();
    expect(
      openingFlipPlaces(windowCanvas({ hinge: 'start', side: 1, sashes: 1 }, { readOnly: true }))
    ).toBeNull();
  });

  it("none while windows' swings are not shown (the option off, its default)", async () => {
    const canvas = windowCanvas({ hinge: 'start', side: 1, sashes: 1 }, { windowSwing: false });
    expect(openingFlipPlaces(canvas)).toBeNull();
    expect(await flipSelectedOpening(canvas, 'swing')).toBeNull();
    expect(canvas.controller.flipWindow).not.toHaveBeenCalled();
    const unset = windowCanvas({ hinge: 'start', side: 1, sashes: 1 }, { windowSwing: undefined });
    expect(openingFlipPlaces(unset)).toBeNull();
  });
});
