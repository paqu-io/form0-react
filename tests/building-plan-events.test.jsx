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
import { field } from './fixtures/diagnostic-conformance.js';

// Authors' events in plan entries (step 6, 2, 2026-12-12): handlers written with the names in the
// author's schema (`room_note`, `rooms`, `doors`) run in plan entries as in an ordinary repeatable
// section; before, they never ran and nothing said so. Core translates the names.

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
});

const CODE = `
ON('edit-repeatable', 'rooms', function () { SETVALUE('room_opened', 'opened'); });
ON('new-repeatable', 'rooms', function () { SETVALUE('room_opened', 'new'); });
ON('change', 'room_note', function () { SETVALUE('room_echo', 'note ' + $room_note); });
ON('change', 'wall_note', function () { SETVALUE('wall_echo', 'wall ' + $wall_note + ' in ' + OTHER($room_name)); });
ON('edit-repeatable', 'doors', function () { SETVALUE('door_note', 'width ' + $door_width); });
`;

function fixture() {
  const schema = {
    form: {
      name: 'Events',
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
          node_overrides: {
            rooms: {
              extra_elements: ['room_note', 'room_opened', 'room_echo'].map((name) =>
                field('TextField', name)
              ),
            },
            walls: {
              extra_elements: ['wall_note', 'wall_echo'].map((name) => field('TextField', name)),
            },
            doors: { extra_elements: [field('TextField', 'door_note')] },
          },
        },
      ],
      events: { code: CODE },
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
  const { floors } = session.getSnapshot();
  session.apply({
    type: 'create_opening',
    floorId,
    wallId: floors[0].walls[0].id,
    kind: 'door',
    offset: 1,
    width: 0.9,
    height: 2.1,
  });
  const record = writeBuildingPlanRecord({ meta, plan: session.getSnapshot() });
  return { schema, snapshot: { raw_values: {}, repeatable: record.repeatable } };
}

async function listRows(label) {
  const lists = await screen.findAllByRole('list', { name: label });
  return within(lists.at(-1))
    .getAllByRole('button')
    .filter((button) => !/^Remove /.test(button.getAttribute('aria-label') || ''));
}
const top = () => screen.getAllByRole('dialog').at(-1);
const roomWallField = (name) =>
  expandBuildingPlanSchema(fixture().schema).buildingPlanMeta[0].repeatablesByNodeKey.walls
    .fieldsByOriginalDataName[name].dataName;
async function openSection(title) {
  await waitFor(() =>
    expect(within(top()).getAllByText(title, { exact: true }).length).toBeGreaterThan(0)
  );
  const box = within(top()).getAllByText(title, { exact: true }).at(-1).parentElement.parentElement;
  fireEvent.click(within(box).getByRole('button', { name: 'View', exact: true }));
}
async function openEntry(list, row = 0) {
  const count = screen.queryAllByRole('dialog').length;
  fireEvent.click((await listRows(list))[row]);
  await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(count + 1));
  return within(top());
}

async function openFloor() {
  const f = fixture();
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      repeatableEntryMode="edit"
      engineOptions={{
        events: { lifecycle: true, recordKind: 'existing' },
        diagnostics: { console: false },
      }}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  await openEntry('Floors');
  await openSection('Rooms');
}

it("a room entry runs the author's handlers for rooms and for its fields", async () => {
  await openFloor();
  const room = await openEntry('Rooms');
  await waitFor(() => expect(room.getByLabelText('room_opened').value).toBe('opened'));
  fireEvent.change(room.getByLabelText('room_note'), { target: { value: 'north' } });
  await waitFor(() => expect(room.getByLabelText('room_echo').value).toBe('note north'));
}, 30000);

it("a room's wall and its door run the handlers for walls, doors and their fields", async () => {
  await openFloor();
  await openEntry('Rooms');
  await openSection('Walls');
  await openEntry('Walls');
  // A room's wall also shows the other side's answers under the same labels (`_outside`).
  const own = (name) => top().querySelector(`[name="${roomWallField(name)}"]`);
  fireEvent.change(own('wall_note'), { target: { value: 'cracked' } });
  await waitFor(() => expect(own('wall_echo').value).toBe('wall cracked in Bedroom'));
  await openSection('Doors');
  const door = await openEntry('Doors');
  await waitFor(() => expect(door.getByLabelText('door_note').value).toBe('width 0.9'));
}, 30000);

it('+ Add in the rooms list runs the new-repeatable handler for rooms', async () => {
  await openFloor();
  const count = screen.getAllByRole('dialog').length;
  const add = within(top())
    .getAllByRole('button')
    .find((button) => /^Add(Alt\+A)?$/.test(button.textContent.trim()));
  fireEvent.click(add);
  await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(count + 1));
  await waitFor(() => expect(within(top()).getByLabelText('room_opened').value).toBe('new'));
}, 30000);
