// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { EngineWorkerClient } from '../src/engine-worker-client.js';
import { attachRecordWorker } from '../src/record-context.jsx';

// Each plan Save on worker engines made about 40 round trips (2026-12-13, the survey template):
// 19 state reads the client could answer itself, and four or five syncs of the whole record
// (276 KB) that had not changed. A read goes to the worker only when something may have changed
// there since its last state; the record goes again only when it changed.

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
  const client = new EngineWorkerClient({ createWorker: () => worker, onState() {} });
  const reply = (payload) => receive({ data: { id: posted.at(-1).id, payload } });
  return { client, posted, reply };
}

const state = { values: { room_note: 'Damp' }, visible: { room_note: true } };

it('a read with nothing pending answers from the state the worker last sent', async () => {
  const { client, posted, reply } = connect();
  const evaluated = client.eval();
  reply({ state, stateVersion: 1 });
  await evaluated;
  const sent = posted.length;
  const answer = await Promise.race([
    client.readState(),
    new Promise((done) => setTimeout(() => done('asked the worker'), 100)),
  ]);
  expect(answer).toEqual(state);
  expect(posted).toHaveLength(sent);
});

it('a read asks the worker after a reply without state, or while a call is pending', async () => {
  const { client, posted, reply } = connect();
  const evaluated = client.eval();
  reply({ state, stateVersion: 1 });
  await evaluated;
  // Event reads change the worker's values without sending its state back.
  const synced = client.syncEventReads({ room_note: 'Dry' });
  reply({ scopeId: null });
  await synced;
  const read = client.readState();
  await Promise.resolve();
  expect(posted.at(-1).action).toBe('READ_STATE');
  reply({ state: { ...state, values: { room_note: 'Dry' } }, stateVersion: 2 });
  expect((await read).values.room_note).toBe('Dry');
  const pending = client.eval();
  const whilePending = client.readState();
  await Promise.resolve();
  expect(posted.at(-1).action).toBe('READ_STATE');
  reply({ state, stateVersion: 4 });
  posted.pop();
  reply({ state, stateVersion: 3 });
  await Promise.all([pending, whilePending]);
});

function recordWorker(capture) {
  const syncs = [];
  const client = {
    state: { values: {} },
    getState() {
      return this.state;
    },
    getMode: () => 'edit',
    eval: async () => ({}),
    setValues: async () => ({}),
    prepareValueUpdates: (updates) => updates,
    syncRecordContext: async (snapshot) => syncs.push(snapshot),
    applyRecordState: async () => ({}),
    releaseRecord: async () => ({}),
    terminate() {},
  };
  const coordinator = {
    bind: () => () => {},
    setBackend() {},
    hasCollections: () => true,
    changed() {},
    capture: () => capture(),
  };
  attachRecordWorker(client, coordinator, [{ repeatableKey: 'rooms', instanceId: 'r1' }], {});
  return { client, syncs };
}

it('the record goes to the worker again only when it changed', async () => {
  let record = { values: { room_note: 'Damp' }, repeatable: {} };
  const { client, syncs } = recordWorker(() => structuredClone(record));
  await client.eval();
  await client.setValues({ room_note: 'Damp' });
  await client.eval();
  expect(syncs).toHaveLength(1);
  record = { values: { room_note: 'Dry' }, repeatable: {} };
  await client.eval();
  expect(syncs).toHaveLength(2);
  // A reply that cleared hidden values changed the worker's copy: the next call sends it again.
  client.recordClears = 1;
  await client.eval();
  expect(syncs).toHaveLength(3);
});

it('a record changed back while the last one is still on its way goes again', async () => {
  let record = { values: { room_note: 'Damp' }, repeatable: {} };
  const { client, syncs } = recordWorker(() => structuredClone(record));
  await client.eval();
  // The next record is sent, and before it arrives the record is as it was.
  const arrivals = [];
  client.syncRecordContext = (snapshot) => {
    syncs.push(snapshot);
    return new Promise((resolve) => arrivals.push(resolve));
  };
  record = { values: { room_note: 'Dry' }, repeatable: {} };
  const first = client.eval();
  record = { values: { room_note: 'Damp' }, repeatable: {} };
  const second = client.eval();
  await Promise.resolve();
  expect(syncs.map((snapshot) => snapshot.values.room_note)).toEqual(['Damp', 'Dry', 'Damp']);
  arrivals.forEach((arrive) => arrive());
  await Promise.all([first, second]);
});
