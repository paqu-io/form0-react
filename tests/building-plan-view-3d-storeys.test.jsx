// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import {
  createBuildingPlanSession,
  expandBuildingPlanSchema,
  readBuildingPlanRecord,
  writeBuildingPlanRecord,
} from 'form0-core';
import { afterEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import { fixture } from './building-plan-front-fixture.js';
import { mockWebGl, view3dIn } from './building-plan-view-3d-fixture.js';

// Several storeys in 3D (3D-6, 2026-12-24): on the plan page the floors below stand under the one
// shown, switched by the plan's own "Floor below" in Show; the camera stays from tab to tab.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The fixture's Ground floor with an Upper floor of one room over it. */
async function planPage(elevation = 3) {
  const f = fixture();
  const meta = expandBuildingPlanSchema(f.schema).buildingPlanMeta[0];
  const record = { values: f.snapshot.raw_values, repeatable: f.snapshot.repeatable };
  let serial = 0;
  const session = createBuildingPlanSession({
    snapshot: readBuildingPlanRecord({ schema: f.schema, record }),
    properties: meta.properties,
    createId: () => `upper-${++serial}`,
  });
  const named = (value, label) => ({ choice: [{ value, label }], other: [] });
  const upper = session.apply({
    type: 'create_floor',
    values: {
      floor_name: named('upper_floor', 'Upper floor'),
      floor_upper_number: 1,
      floor_elevation: elevation,
      floor_structural_clear_height: 2.4,
      floor_exterior_wall_thickness: 0.3,
    },
  }).created.id;
  session.apply({
    type: 'create_room',
    floorId: upper,
    rectangle: { x: 0, y: 0, width: 4, height: 3 },
    values: { room_name: named('attic', 'Attic') },
  });
  const next = writeBuildingPlanRecord({ meta, plan: session.getSnapshot(), record });
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={{
        raw_values: record.values,
        repeatable: { ...record.repeatable, ...next.repeatable },
      }}
      mode="edit"
      engineOptions={{ events: { recordKind: 'existing' }, diagnostics: { console: false } }}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  await screen.findByRole('tab', { name: /^Upper floor/ });
  return within(document.body);
}
const tab = (name) => fireEvent.click(screen.getByRole('tab', { name }));

it('the floors below under the one shown, off and on with Show; the camera stays', async () => {
  const gl = mockWebGl();
  const page = await planPage();
  const view = view3dIn(page);
  tab(/^Upper floor/);
  await waitFor(() => expect(view.button('3D').disabled).toBe(false));
  fireEvent.click(view.button('3D'));
  await view.ready();
  expect(view.names()).toEqual(['Attic']);
  /** How much one picture draws. */
  const drawn = async (change) => {
    const before = gl.contexts[0].drawn;
    change();
    await waitFor(() => expect(gl.contexts[0].drawn).toBeGreaterThan(before));
    return gl.contexts[0].drawn - before;
  };

  // Show has one switch to use here; the rest say whether 3D shows them.
  fireEvent.click(page.getByRole('button', { name: /^Show in 3D/ }));
  const box = (name) => page.getByRole('checkbox', { name });
  expect([box(/^Floors below/).checked, box(/^Floors below/).disabled]).toEqual([true, false]);
  for (const [name, on] of [
    [/^Lengths/, false],
    [/^Plaster/, false],
    [/^Beams/, true],
    [/^Bands/, true],
  ])
    expect([box(name).checked, box(name).disabled]).toEqual([on, true]);
  const alone = await drawn(() => fireEvent.click(box(/^Floors below/)));
  expect(box(/^Floors below/).checked).toBe(false);
  const both = await drawn(() => fireEvent.click(box(/^Floors below/)));
  expect(both).toBeGreaterThan(alone + 5);
  fireEvent.keyDown(document, { key: 'Escape' });

  // Moved, the camera stays for every floor of the building; "Fit view" fits the one shown.
  fireEvent.click(page.getByRole('button', { name: 'Zoom in' }));
  expect(view.level()).toBe('125%');
  fireEvent.click(screen.getAllByRole('tab')[0]);
  await waitFor(() => expect(view.names()).toEqual(['Bedroom']));
  expect(view.level()).toBe('125%');
  // Nothing below the lowest floor: Show waits, as in a room's entry.
  expect(page.getByRole('button', { name: /^Show in 3D/ }).disabled).toBe(true);
  fireEvent.click(page.getByRole('button', { name: 'Fit view' }));
  expect(view.level()).toBe('100%');
});

it('a floor without a story elevation: said once, on every floor', async () => {
  mockWebGl();
  const page = await planPage(null);
  const view = view3dIn(page);
  await waitFor(() => expect(view.button('3D').disabled).toBe(false));
  fireEvent.click(view.button('3D'));
  await view.ready();
  expect(view.status()).toMatch(/Upper floor 1 isn't shown until its story elevation is known/);
  tab(/^Upper floor/);
  await waitFor(() => expect(view.names()).toEqual(['Attic']));
  expect(view.status()).toMatch(/Floors below show once this floor has its story elevation/);
});
