// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { EngineWorkerClient } from '../src/engine-worker-client.js';

// The root's worker also evaluates entries' scopes for the record coordinator (a plan floor's
// Save). Those replies carry the scope's state; taking one as the root's own hid the root's
// fields for a moment and sent the form back to its start (2026-12-13, the survey template).

afterEach(() => vi.unstubAllGlobals());

function connect() {
  vi.stubGlobal('Worker', class {});
  let receive = null;
  const posted = [];
  const worker = {
    addEventListener: (_, listener) => (receive = listener),
    postMessage: (message) => posted.push(message),
    terminate() {},
  };
  const states = [];
  const client = new EngineWorkerClient({
    createWorker: () => worker,
    onState: (state) => states.push(state),
  });
  const reply = (payload) => receive({ data: { id: posted.at(-1).id, payload } });
  return { client, states, reply };
}

const root = { values: { include_plan: 'yes' }, visible: { building_plan: true } };
const floor = { values: { floor_name: 'Ground floor' }, visible: { floor_name: true } };

for (const method of ['evaluateRecordScope', 'inspectHiddenValue', 'correctHiddenValue'])
  it(`${method} answers with a scope's state without making it the root's`, async () => {
    const { client, states, reply } = connect();
    const read = client.call('READ_STATE');
    reply({ state: root });
    await read;
    const answer = client[method]({}, {});
    reply({ status: 'evaluated', instancePath: [{ repeatableKey: 'floors' }], state: floor });
    expect((await answer).state).toEqual(floor);
    expect(states).toEqual([root]);
    expect(client.getState()).toEqual(root);
  });
