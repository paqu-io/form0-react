// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import {
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  writeBuildingPlanRecord,
} from 'form0-core';
import { listRows } from './fixtures/plan-window-band.jsx';

// G33 (aligned 2026-12-16): a plan question's values in the form's measurement system, as the
// fields show them. The renderer gives its plan editor the schema's `measurement_system` beside
// the locale; before, the session wrote metres and millimetres whatever the form's units.

afterEach(cleanup);
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      new Proxy(
        { measureText: () => ({ width: 30 }) },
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

const answer = (value) => ({ choice: [{ value, label: value }], other: [] });
const named = (label) => ({ choice: [], other: [{ label }] });

/** Bedroom and Kitchen side by side, 3 m high, on an imperial form. */
function imperialPlan() {
  const schema = {
    form: {
      name: 'Building',
      measurement_system: 'imperial',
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
      floor_name: answer('ground_floor'),
      floor_elevation: 0,
      floor_structural_clear_height: 3,
      floor_interior_wall_thickness: 0.2,
      floor_exterior_wall_thickness: 0.2,
    },
  }).created.id;
  for (const [label, x] of [
    ['Bedroom', 0],
    ['Kitchen', 4.2],
  ])
    session.apply({
      type: 'create_room',
      floorId,
      rectangle: { x, y: 0, width: 4, height: 3 },
      values: { room_name: named(label) },
    });
  const record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  return { schema, snapshot: { raw_values: {}, repeatable: record.repeatable } };
}

it('a shared wall question names its heights in feet and inches, as the fields show them', async () => {
  const f = imperialPlan();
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
  const dialog = within(await screen.findByRole('dialog'));
  await dialog.findByText(/Structural clear height/i);
  const rooms = dialog.getAllByText('Rooms', { exact: true }).at(-1).parentElement.parentElement;
  fireEvent.click(within(rooms).getByRole('button', { name: 'View', exact: true }));
  fireEvent.click((await listRows('Rooms'))[0]);
  const height = (await screen.findAllByLabelText(/Structural clear height \[ft\]/)).at(-1);
  fireEvent.change(height, { target: { value: `8' 2 3/8"` } });
  fireEvent.blur(height);

  const question = within(await screen.findByRole('alertdialog'));
  expect(question.getByText('Shared wall: choose one value')).toBeTruthy();
  expect(question.getByRole('button', { name: `Bedroom: 8' 2 3/8"` })).toBeTruthy();
  expect(question.getByRole('button', { name: `Kitchen: 9' 10 1/8"` })).toBeTruthy();
  fireEvent.click(question.getByRole('button', { name: 'Cancel edit' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
});
