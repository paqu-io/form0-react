import { expect, it } from 'vitest';
import { attachRecordWorker } from '../src/record-context.jsx';
import { createRecordCoordinator } from '../src/utils/record-coordinator.js';

// 2026-12-13, the survey template: double-clicking a window on a room's plan opened its wall and
// the window at once. In worker mode the wall's engine had not answered yet and read as empty,
// so the window's worker got the record with the wall's row emptied, and core refused it
// ("BuildingPlan walls requires a versioned model identity"). Until its worker answers, an
// editor reads as the values it was started with, as a main-thread engine does.

const wallPath = [{ repeatableKey: 'walls', instanceId: 'w1', index: 0, identity: 'id' }];
const windowPath = [
  ...wallPath,
  { repeatableKey: 'windows', instanceId: 'n1', index: 0, identity: 'id' },
];

function client() {
  return {
    state: null,
    getState() {
      return this.state;
    },
    getMode: () => 'edit',
    eval: async () => ({}),
    setValues: async () => ({}),
    prepareValueUpdates: (updates) => updates,
    syncRecordContext: async () => {},
    applyRecordState: async () => ({}),
    releaseRecord: async () => ({}),
    terminate() {},
  };
}

it('a wall whose worker has not answered yet keeps its values in the record its window gets', () => {
  const windows = { windows: [{ id: 'n1', values: {} }] };
  const seed = {
    values: {},
    repeatable: { walls: [{ id: 'w1', values: { wall_model: 'M' }, repeatable: windows }] },
  };
  const coordinator = createRecordCoordinator({ schema: { form: { elements: [] } }, seed });
  const wall = client();
  attachRecordWorker(wall, coordinator, wallPath, {
    metadata: () => ({ id: 'w1' }),
    initialValues: () => ({ wall_model: 'M' }),
    repeatable: () => windows,
  });
  expect(coordinator.capture(windowPath).repeatable.walls[0].values).toEqual({ wall_model: 'M' });
  // Once it has answered: its engine's values.
  wall.state = { values: { wall_model: 'M', note: 'Damp' } };
  expect(coordinator.capture(windowPath).repeatable.walls[0].values).toEqual({
    wall_model: 'M',
    note: 'Damp',
  });
});
