import { describe, expect, it } from 'vitest';
import { BuildingPlanCanvas } from '../src/building-plan/legacy/building-plan-canvas.js';
import { lockedPress } from '../src/building-plan/canvas-selection.js';
import { FULL, OUT } from '../src/building-plan/draw/scope-levels.js';

// A covered stretch of wall has no row (core's caps): a wall is picked along the line it lights up
// over (core's `extentPoints`), the nearest line first (2026-12-22). Before, the click tested the
// row's own line only: a room's inner corner selected nothing, though the highlight covers it.
// Doors and windows stay off those stretches, and what is placed on a wall keeps to its row.

const line = (...points) => points.map(([x, y]) => ({ x, y }));
const EVERYTHING = { canMove: true, canMoveRoom: false, canMoveStructural: true, canResize: true };

function canvas({ rooms, walls, footprints = [], ...more }) {
  const calls = [];
  const c = Object.assign(Object.create(BuildingPlanCanvas.prototype), {
    mode: 'select',
    readOnly: false,
    zoomLevel: 1,
    gridSize: 100,
    rooms,
    walls: walls.map((wall) => ({ ...wall, physicalWallId: `physical-${wall.id}` })),
    wallFootprints: footprints.map(([id, ...points]) => ({
      id: `physical-${id}`,
      polygons: [line(...points)],
    })),
    doors: [],
    windows: [],
    columns: [],
    beams: [],
    controller: {
      scope: { floorId: 'f', roomId: rooms[0].id },
      toolbarState: { ...EVERYTHING, canDrawDoor: true, canDrawWindow: true },
      focusWall: (id) => calls.push(`open ${id}`),
      focusRoom: (id) => calls.push(`open room ${id}`),
      createDoor: (id) => (calls.push(`door on ${id}`), { id: 'new-door' }),
      createWindow: (id) => (calls.push(`window on ${id}`), { id: 'new-window' }),
    },
    getCanvasPoint: (event) => ({ x: event.x, y: event.y }),
    cutAllowed: () => true,
    findRoomHandle: () => null,
    updateButtonStates() {},
    updateCursor() {},
    updateStatusLine() {},
    setHoverState() {},
    render() {},
    ...more,
  });
  return { c, calls };
}

// The example after its bottom-left wall W3 moved 0.6 m down (100 units a metre): at the Bedroom's
// inner corner (2.8, 3), W3.1's last 0.2 m and W8.1's first 0.2 m have no row. The 20 cm square
// behind the corner is where the two walls meet.
const corner = (more) =>
  canvas({
    rooms: [
      {
        id: 'bedroom',
        vertices: line([0, 0], [500, 0], [500, 300], [280, 300], [280, 360], [0, 360]),
      },
    ],
    walls: [
      {
        id: 'W3.1',
        roomId: 'bedroom',
        points: line([500, 300], [300, 300]),
        extentPoints: line([500, 300], [280, 300]),
      },
      {
        id: 'W8.1',
        roomId: 'bedroom',
        points: line([280, 320], [280, 360]),
        extentPoints: line([280, 300], [280, 360]),
      },
      { id: 'W3', roomId: 'bedroom', points: line([280, 360], [0, 360]) },
    ],
    footprints: [
      ['W3.1', [280, 300], [500, 300], [500, 320], [280, 320]],
      ['W8.1', [280, 320], [300, 320], [300, 360], [280, 360]],
    ],
    ...more,
  });
// Room 2's top wall after the wall behind it moved 0.18 m in, W3.1 with its own plaster: 0.18 m of
// W5 have no row, between W3.1's end and W5's.
const inLine = (more) =>
  canvas({
    rooms: [{ id: 'room-2', vertices: line([300, 320], [800, 320], [800, 620], [300, 620]) }],
    walls: [
      { id: 'W3.1', roomId: 'room-2', points: line([300, 320], [482, 320]) },
      {
        id: 'W5',
        roomId: 'room-2',
        points: line([500, 320], [800, 320]),
        extentPoints: line([482, 320], [800, 320]),
      },
    ],
    ...more,
  });
const press = async (c, x, y) => c.handleMouseDown({ x, y, button: 0 });

describe('a click on a covered stretch', () => {
  it('selects its wall, and a double-click opens that wall’s entry', async () => {
    for (const [make, x, y, wall] of [
      [corner, 288, 300, 'W3.1'],
      [corner, 280, 312, 'W8.1'],
      [inLine, 491, 320, 'W5'],
      // Beside W3.1's end, whose handle isn't drawn: still W5's stretch.
      [inLine, 485, 320, 'W5'],
      [inLine, 478, 320, 'W3.1'],
    ]) {
      const { c, calls } = make();
      await press(c, x, y);
      expect(c.selectedWallId, `${x}, ${y}`).toBe(wall);
      c.pendingFocus();
      expect(calls).toEqual([`open ${wall}`]);
    }
  });

  it('into the wall behind an inner corner, selects the wall with the nearer line', async () => {
    const { c } = corner();
    await press(c, 291, 304);
    expect(c.selectedWallId).toBe('W3.1');
    await press(c, 284, 311);
    expect(c.selectedWallId).toBe('W8.1');
  });

  it('keeps selecting the wall whose row it hits', async () => {
    const { c } = corner();
    for (const [x, y, wall] of [
      [400, 300, 'W3.1'],
      [400, 312, 'W3.1'],
      [280, 340, 'W8.1'],
      [140, 360, 'W3'],
    ]) {
      await press(c, x, y);
      expect(c.selectedWallId, `${x}, ${y}`).toBe(wall);
    }
    await press(c, 250, 280); // the room's floor
    expect(c.selectedWallId).toBeNull();
  });

  it('shows the wall’s cursor under the pointer', () => {
    expect(corner().c.hoverAt({ x: 290, y: 300 })).toEqual({ type: 'wall', wallId: 'W3.1' });
    expect(inLine().c.hoverAt({ x: 491, y: 320 })).toEqual({ type: 'wall', wallId: 'W5' });
  });

  it('shows it over another room’s faded wall behind the stretch too, as a click selects it', async () => {
    const { c } = inLine({
      levels: { of: (collection) => (collection === 'footprints' ? OUT : FULL) },
      footprints: [['W2', [482, 0], [500, 0], [500, 320], [482, 320]]],
    });
    const behind = { x: 491, y: 316 };
    expect(c.isFadedAt(behind)).toBe(true);
    expect(c.hoverAt(behind)).toEqual({ type: 'wall', wallId: 'W5' });
    await press(c, behind.x, behind.y);
    expect(c.selectedWallId).toBe('W5');
    // Out of the wall's reach, the faded wall as before.
    expect(c.hoverAt({ x: 491, y: 200 })).toEqual({ type: 'faded' });
  });

  it('starts the wall’s drag, from its row', async () => {
    const { c } = inLine();
    await press(c, 491, 320);
    expect(c.wallDragState).toMatchObject({
      type: 'move',
      wallId: 'W5',
      originalPoints: line([500, 320], [800, 320]),
    });
  });

  it('pins its wall with the Pin tool', async () => {
    const { c } = inLine({ mode: 'pin' });
    await press(c, 491, 320);
    expect(c.pinTarget).toBe('W5');
  });

  it('is its wall on a locked canvas too', () => {
    const { c, calls } = corner({ readOnly: true });
    const hit = lockedPress(c, { x: 280, y: 312 });
    expect(hit.target).toEqual({ collection: 'walls', id: 'W8.1' });
    hit.open();
    expect(calls).toEqual(['open W8.1']);
  });

  it('takes the wall’s line as it is previewed while its wall is dragged', () => {
    const { c } = inLine();
    c.walls[1].previewPoints = line([500, 360], [800, 360]);
    expect(c.hoverAt({ x: 491, y: 320 })).not.toEqual({ type: 'wall', wallId: 'W5' });
  });
});

it('a selected wall’s end mark is pressed where it is drawn, at the end of its covered stretch', async () => {
  const { c } = inLine({ selectedWallId: 'W5' });
  await press(c, 482, 320);
  expect(c.wallDragState).toMatchObject({ type: 'resize', wallId: 'W5', handleIndex: 0 });
  expect(c.wallDragState.originalPoints).toEqual(line([500, 320], [800, 320]));
});

describe('what goes on a wall keeps to its row', () => {
  for (const kind of ['door', 'window'])
    it(`the ${kind} tool places nothing on a covered stretch, up to the row’s end`, async () => {
      for (const [make, x, y] of [
        [corner, 288, 300],
        [corner, 296, 300], // 4 px past the row's end: before, it went on the row
        [corner, 280, 312],
        [inLine, 491, 320],
        [inLine, 497, 320],
      ]) {
        const { c, calls } = make({ mode: `draw-${kind}` });
        await press(c, x, y);
        expect(calls, `${x}, ${y}`).toEqual([]);
      }
      const { c, calls } = corner({ mode: `draw-${kind}` });
      await press(c, 400, 300);
      await press(c, 400, 312);
      expect(calls).toEqual([`${kind} on W3.1`, `${kind} on W3.1`]);
    });

  it('a point pulled onto a wall lands on its row', () => {
    const { c } = inLine();
    expect(c.snapPointToWall({ x: 497, y: 322 }).point).toEqual({ x: 500, y: 320 });
    expect(c.findWallNearPoint({ x: 491, y: 320 })).toBeNull();
  });
});
