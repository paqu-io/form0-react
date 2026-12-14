// @vitest-environment jsdom
import React from 'react';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Worker as NodeWorker } from 'node:worker_threads';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { field } from './fixtures/diagnostic-conformance.js';

// A plan entry on a worker engine read its state from the worker before each completion; the
// reply re-rendered the entry with new value objects, which asked for another completion: an open
// room kept its worker busy (about 30 completions a second) while nobody touched it, and every
// Save waited behind them (2026-12-13, the survey template, whose engines run in workers).

const workers = new Set();
class ThreadWorker {
  constructor(url) {
    this.handlers = new Set();
    this.sent = [];
    this.worker = new NodeWorker(
      pathToFileURL(resolve(process.cwd(), 'tests/fixtures/worker-thread-adapter.js')),
      { workerData: { moduleUrl: url.href } }
    );
    this.worker.on('message', (data) => this.handlers.forEach((handler) => handler({ data })));
    workers.add(this);
  }
  addEventListener(_kind, handler) {
    this.handlers.add(handler);
  }
  removeEventListener(_kind, handler) {
    this.handlers.delete(handler);
  }
  postMessage(message) {
    this.sent.push(message);
    this.worker.postMessage(message);
  }
  terminate() {
    workers.delete(this);
    return this.worker.terminate();
  }
}
vi.stubGlobal('Worker', ThreadWorker);
const { FormRenderer } = await import('../dist/index.js');
const createWorker = () =>
  new ThreadWorker(pathToFileURL(resolve(process.cwd(), 'dist/engine-worker.js')));

afterEach(() => {
  cleanup();
  for (const worker of workers) worker.terminate();
  vi.restoreAllMocks();
});
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      new Proxy(
        { measureText: (text) => ({ width: String(text).length * 6 }) },
        {
          get: (target, name) => target[name] || (() => {}),
          set: (target, name, value) => {
            target[name] = value;
            return true;
          },
        }
      )
  );
  HTMLElement.prototype.scrollIntoView = () => {};
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
});

function fixture() {
  const schema = {
    form: {
      name: 'Worker entry',
      elements: [
        {
          type: 'BuildingPlanSection',
          key: 'plan',
          data_name: 'plan',
          label: 'Plan',
          description: null,
          description_mode: null,
          visible: true,
          visible_conditions: null,
          read_only: false,
          read_only_conditions: null,
          node_overrides: { rooms: { extra_elements: [field('TextField', 'room_note')] } },
        },
      ],
    },
  };
  const meta = expandBuildingPlanSchema(schema).buildingPlanMeta[0];
  const session = createBuildingPlanSession({ properties: meta.properties });
  const floorId = session.apply({
    type: 'create_floor',
    values: {
      floor_name: { choice: [{ value: 'ground_floor', label: 'Ground floor' }], other: [] },
      floor_elevation: 0,
      floor_structural_clear_height: 3,
      floor_interior_wall_thickness: 0.2,
      floor_exterior_wall_thickness: 0.2,
    },
  }).created.id;
  session.apply({
    type: 'create_room',
    floorId,
    rectangle: { x: 0, y: 0, width: 5, height: 4 },
    values: { room_name: { choice: [], other: [{ value: 'Bedroom', label: 'Bedroom' }] } },
  });
  const record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  return { schema, snapshot: { raw_values: {}, repeatable: record.repeatable } };
}

const top = () => screen.getAllByRole('dialog').at(-1);
async function openEntry(label) {
  const count = screen.queryAllByRole('dialog').length;
  const lists = await screen.findAllByRole('list', { name: label });
  const rows = within(lists.at(-1))
    .getAllByRole('button')
    .filter((button) => !/^Remove /.test(button.getAttribute('aria-label') || ''));
  fireEvent.click(rows[0]);
  await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(count + 1));
}
async function openSection(title) {
  await waitFor(() =>
    expect(within(top()).getAllByText(title, { exact: true }).length).toBeGreaterThan(0)
  );
  const box = within(top()).getAllByText(title, { exact: true }).at(-1).parentElement.parentElement;
  fireEvent.click(within(box).getByRole('button', { name: 'View', exact: true }));
}
const sent = () => [...workers].reduce((total, worker) => total + worker.sent.length, 0);
const settle = (ms) => new Promise((done) => setTimeout(done, ms));

it('an open room on a worker engine leaves its worker idle until something changes', async () => {
  const f = fixture();
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      engineMode="worker"
      engineOptions={{
        createWorker,
        events: { lifecycle: true, recordKind: 'new' },
        diagnostics: { console: false },
      }}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  await openEntry('Floors');
  await openSection('Rooms');
  await openEntry('Rooms');
  await settle(1500);
  const before = sent();
  await settle(1000);
  expect(sent() - before).toBe(0);
}, 30000);
