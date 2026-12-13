// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import {
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';

// Step 6, 2, unit 7 (2026-12-12): a record whose plan was saved by a newer version of the app than
// this one's core reads opens read-only, with a dialog saying why; the plan shows a message in its
// canvas's place, without its tools, floor tabs or Floors list. As on any read-only record, Submit
// and Add Floor stay in place, disabled, and Edit is disabled too, its tooltip saying why. Before,
// the plan page showed an empty canvas beside its Floors list and Submit failed silently.

afterEach(cleanup);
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
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

/** A copy with every plan JSON's version set to `version`. */
function withPlanVersion(tree, version) {
  const copy = structuredClone(tree);
  (function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === 'string' && value.startsWith('{"version":2'))
        node[key] = JSON.stringify({ ...JSON.parse(value), version });
      else visit(value);
    }
  })(copy);
  return copy;
}

function fixture(version) {
  const schema = {
    form: {
      name: 'Versions',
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
    values: { room_name: { choice: [], other: [{ label: 'Bedroom' }] } },
  });
  const record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  return {
    schema,
    snapshot: { raw_values: {}, repeatable: withPlanVersion(record.repeatable, version) },
  };
}

function open(version) {
  const f = fixture(version);
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      repeatableEntryMode="edit"
      onSubmit={vi.fn()}
      engineOptions={{
        events: { lifecycle: true, recordKind: 'existing' },
        diagnostics: { console: false },
      }}
    />
  );
}

async function closeDialog() {
  const dialog = await screen.findByRole('alertdialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'OK' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
}

it('a record holding a newer plan opens read-only, with a dialog saying why', async () => {
  open(3);
  const dialog = await screen.findByRole('alertdialog');
  expect(within(dialog).getByText('This record opens read-only')).toBeTruthy();
  expect(
    within(dialog).getByText(
      'This building plan was saved with a newer version of the app. Update the app to see or change it.'
    )
  ).toBeTruthy();
  expect(within(dialog).getByText('Plan version 3; this app reads version 2.')).toBeTruthy();
  await closeDialog();
  expect(screen.getByText('Viewing')).toBeTruthy();
  expect(screen.getByRole('button', { name: /^Submit/ }).disabled).toBe(true);
  const edit = screen.getByRole('button', { name: /^Edit/ });
  expect(edit.disabled).toBe(true);
  expect(edit.getAttribute('title')).toMatch(/^This building plan was saved with a newer version/);
}, 30000);

it("its plan shows the message in the canvas's place, without tools, tabs or Floors list", async () => {
  open(3);
  await closeDialog();
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  const panel = await waitFor(() => {
    const element = document.querySelector('[data-newer-plan]');
    expect(element).toBeTruthy();
    return element;
  });
  expect(within(panel).getByRole('status').textContent).toMatch(
    /Update the app to see or change it\.Plan version 3; this app reads version 2\.$/
  );
  expect(document.querySelector('canvas')).toBeNull();
  expect(document.querySelector('.building-plan-toolbar')).toBeNull();
  expect(screen.queryByRole('list', { name: 'Floors' })).toBeNull();
  expect(screen.getByRole('button', { name: /^Add Floor/ }).disabled).toBe(true);
}, 30000);

it('a record holding a current plan opens as before: editable, no dialog, its canvas drawn', async () => {
  open(2);
  await screen.findByRole('button', { name: /^Submit/ });
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.getByText('Editing')).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  await waitFor(() => expect(document.querySelector('canvas')).toBeTruthy());
  expect(document.querySelector('[data-newer-plan]')).toBeNull();
  expect((await screen.findAllByRole('list', { name: 'Floors' })).length).toBeGreaterThan(0);
}, 30000);
