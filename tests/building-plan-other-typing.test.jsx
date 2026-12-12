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

// Typing in a choice's Other box in a plan entry (found with the 3b hand test, 2026-12-12): every
// key saved the whole plan, and the entry, taking the plan's values back, lost the letters typed
// meanwhile. Now the plan waits until the box is left, as for a text field.

afterEach(cleanup);
let drawn = [];
beforeEach(() => {
  drawn = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      new Proxy(
        {
          measureText: (text) => ({ width: String(text).length * 6 }),
          fillText: (text) => drawn.push(String(text)),
        },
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
});

async function listRows(label) {
  const lists = await screen.findAllByRole('list', { name: label });
  return within(lists.at(-1))
    .getAllByRole('button')
    .filter((button) => !/^Remove /.test(button.getAttribute('aria-label') || ''));
}

function fixture() {
  const schema = {
    form: {
      name: 'Building',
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
          node_overrides: null,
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
  return { schema, snapshot: { raw_values: {}, repeatable: record.repeatable } };
}

it("the plan takes a room's Other name when its box is left, not at every key", async () => {
  const f = fixture();
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      repeatableEntryMode="edit"
      engineOptions={{ events: { recordKind: 'existing' }, diagnostics: { console: false } }}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  fireEvent.click((await listRows('Floors'))[0]);
  await within(await screen.findByRole('dialog')).findByText(/Structural clear height/i);
  await waitFor(() =>
    expect(screen.getAllByText('Rooms', { exact: true }).length).toBeGreaterThan(0)
  );
  const rooms = screen.getAllByText('Rooms', { exact: true }).at(-1).parentElement.parentElement;
  fireEvent.click(within(rooms).getByRole('button', { name: 'View', exact: true }));
  fireEvent.click((await listRows('Rooms'))[0]);
  await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(2));
  const entry = within(screen.getAllByRole('dialog').at(-1));
  const box = await entry.findByLabelText('Name: Other');
  expect(box.value).toBe('Bedroom');
  await waitFor(() => expect(drawn).toContain('Bedroom'));

  fireEvent.focus(box);
  for (const typed of ['Bedroom L', 'Bedroom Li', 'Bedroom Liv']) {
    fireEvent.change(box, { target: { value: typed } });
    await waitFor(() => expect(box.value).toBe(typed));
  }
  // Give a save, had there been one, the time to reach the canvas.
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(drawn.filter((text) => /^Bedroom L/.test(text))).toEqual([]);
  expect(box.value).toBe('Bedroom Liv');

  fireEvent.blur(box);
  await waitFor(() => expect(drawn).toContain('Bedroom Liv'));
  expect(drawn).not.toContain('Bedroom L');
});
