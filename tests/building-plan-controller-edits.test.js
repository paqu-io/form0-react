// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, renderHook } from '@testing-library/react';
import { useBuildingPlanController } from '../src/building-plan/controller.js';

// What `useBuildingPlanController`, a public export, says may be edited in each mode. The rules are
// core's (`buildingPlanEdits`) since 2026-12-26; the names and values are the ones it always gave.

afterEach(cleanup);

const NONE = {
  canSelect: true,
  canMove: false,
  canMoveRoom: false,
  canMoveStructural: false,
  canResize: false,
  canMoveResize: false,
  canDrawFloor: false,
  canDrawRoom: false,
  canDrawWall: false,
  canDrawColumn: false,
  canDrawBeam: false,
  canDrawDoor: false,
  canDrawWindow: false,
};
const FLOOR = { ...NONE, canMoveRoom: true, canDrawRoom: true };
const ROOM = {
  ...NONE,
  canMove: true,
  canMoveStructural: true,
  canResize: true,
  canMoveResize: true,
  canDrawWall: true,
  canDrawColumn: true,
  canDrawBeam: true,
  canDrawDoor: true,
  canDrawWindow: true,
};

it.each([
  [undefined, NONE],
  ['parent', NONE],
  ['floor', FLOOR],
  ['floor-modal', FLOOR],
  ['room', ROOM],
  ['room-modal', ROOM],
  ['another', NONE],
])('in mode %s', (mode, edits) => {
  const options = { buildingPlanMeta: [], repeatableState: {}, ...(mode ? { mode } : {}) };
  const { result } = renderHook(() => useBuildingPlanController(options));
  expect(result.current.toolbarState).toEqual(edits);
  expect(result.current.toolbarStateLegacy).toMatchObject(edits);
});
