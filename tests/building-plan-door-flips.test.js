import { describe, expect, it, vi } from 'vitest';
import {
  DOOR_FLIPS_EVENT,
  doorFlipPlaces,
  flipSelectedDoor,
  reportDoorFlips,
} from '../src/building-plan/door-flips.js';

// Door swing, control (a) (chosen 2026-12-17): two buttons on one selected door in a plan that
// edits doors. ⇄ (the hinge side) at the door's middle on the side without the leaf, ⇅ (the side
// it opens to) just past the drawn door's end on the wall line; a fixed size at any zoom, so
// they stand a fixed number of screen pixels out. The canvas tells the overlay where
// (`DOOR_FLIPS_EVENT`), as the length field is told.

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
    canvas: element,
    doors: [door],
    selectedDoorId: door.id,
    gridSize: 100,
    zoomLevel: 2,
    panOffset: { x: 10, y: 5 },
    mode: 'select',
    readOnly: false,
    openingDragState: null,
    controller: {
      canEdit: () => true,
      toolbarState: { canMove: true },
      flipDoor: vi.fn(async () => ({ status: 'applied' })),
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
    expect(doorFlipPlaces(canvas)).toEqual({
      id: 'face-1:door-1',
      hinge: { x: 145 * 2 + 10, y: (200 - 10 - GAP / 2) * 2 + 5 },
      swing: { x: (190 + GAP / 2) * 2 + 10, y: 200 * 2 + 5 },
      angle: 0,
    });
  });

  it('⇄ moves across when the door opens the other way; ⇅ stays', () => {
    const canvas = canvasWith();
    canvas.doors[0].swing = { hinge: 'end', side: -1 };
    const places = doorFlipPlaces(canvas);
    expect(places.hinge).toEqual({ x: 145 * 2 + 10, y: (200 + 10 + GAP / 2) * 2 + 5 });
    expect(places.swing).toEqual({ x: (190 + GAP / 2) * 2 + 10, y: 200 * 2 + 5 });
  });

  it('turns with the wall, never upside down', () => {
    const geometry = canvasWith().getOpeningGeometry();
    const along = (unit) =>
      doorFlipPlaces(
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
    const none = (overrides) => expect(doorFlipPlaces(canvasWith(overrides))).toBeNull();
    none({ selectedDoorId: null });
    none({ readOnly: true });
    none({ mode: 'door' });
    none({ openingDragState: { moved: true } });
    none({ controller: { canEdit: () => false, toolbarState: { canMove: true }, flipDoor() {} } });
    // A Floor canvas moves rooms only: its doors are edited in their room.
    none({ controller: { canEdit: () => true, toolbarState: { canMove: false }, flipDoor() {} } });
    none({ doors: [{ id: 'face-1:door-1', swing: null }] });
  });
});

describe('telling the overlay', () => {
  it('once per change, and null when the buttons go', () => {
    const canvas = canvasWith();
    reportDoorFlips(canvas);
    reportDoorFlips(canvas);
    expect(canvas.canvas.dispatchEvent).toHaveBeenCalledTimes(1);
    const [event] = canvas.canvas.dispatchEvent.mock.calls[0];
    expect(event.type).toBe(DOOR_FLIPS_EVENT);
    expect(event.detail.id).toBe('face-1:door-1');
    canvas.selectedDoorId = null;
    reportDoorFlips(canvas);
    expect(canvas.canvas.dispatchEvent).toHaveBeenCalledTimes(2);
    expect(canvas.canvas.dispatchEvent.mock.calls[1][0].detail).toBeNull();
  });
});

describe('flipping', () => {
  it("asks core to flip the selected door's hinge or swing", async () => {
    const canvas = canvasWith();
    await flipSelectedDoor(canvas, 'hinge');
    await flipSelectedDoor(canvas, 'swing');
    expect(canvas.controller.flipDoor.mock.calls).toEqual([
      ['face-1:door-1', 'hinge'],
      ['face-1:door-1', 'swing'],
    ]);
  });

  it('does nothing where the buttons are not shown', async () => {
    const canvas = canvasWith({ readOnly: true });
    expect(await flipSelectedDoor(canvas, 'hinge')).toBeNull();
    expect(canvas.controller.flipDoor).not.toHaveBeenCalled();
  });
});
