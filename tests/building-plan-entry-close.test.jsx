// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import { WALL_NOTE, fixture, listRows, mockCanvas } from './fixtures/building-plan-editor.jsx';

// Where closing an entry lands (DL1 to DL5, 2026-12-01): on the list its row belongs to, that row
// marked, whatever opened it. A row opened from a dialog's canvas (a double-click, or one in its
// "n issues" list) used to leave that dialog as it was, while the dialogs opened on the way
// showed their lists: a door closed in W3's Doors list, a wall back on its room's entry.

afterEach(cleanup);
beforeEach(mockCanvas);

const dialogs = () => screen.queryAllByRole('dialog');
const topDialog = () => within(dialogs().at(-1));
async function press(name) {
  fireEvent.click(topDialog().getByRole('button', { name }));
  await new Promise((resolve) => setTimeout(resolve, 50));
}
const marked = (rows, name) =>
  rows.find((row) => row.textContent.includes(name))?.closest('[data-plan-marked]')?.dataset
    .planMarked;

// The plan submitted without its walls' notes, then its floor's entry opened from the plan page.
async function openFloorWithIssues() {
  const f = fixture({ walls: { extra_elements: [WALL_NOTE] } });
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      onSubmit={vi.fn(async () => ({}))}
      engineOptions={{ events: { recordKind: 'existing' }, diagnostics: { console: false } }}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: /^Submit/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  fireEvent.click((await listRows('Floors'))[0]);
  await screen.findByRole('dialog');
}

// A wall's issue double-clicked in the floor's "n issues" list: the room opens on the way, then
// the wall.
async function openWallFromIssues() {
  fireEvent.click(await topDialog().findByRole('button', { name: /^\d+ issues?$/ }));
  const items = within(topDialog().getByRole('list', { name: 'Issues' })).getAllByRole('button');
  const [wallName] = items[0].textContent.match(/W\d+/);
  fireEvent.doubleClick(items[0]);
  await waitFor(() => expect(dialogs()).toHaveLength(3));
  return wallName;
}

it('closing a row opened from a dialog lands on the list it belongs to, in that dialog too', async () => {
  await openFloorWithIssues();
  // The floor's entry shows its own fields.
  expect(screen.queryByRole('list', { name: 'Rooms' })).toBeNull();
  const wallName = await openWallFromIssues();
  await press(/^Cancel/);
  await waitFor(() => expect(dialogs()).toHaveLength(2));
  await waitFor(async () => expect(marked(await listRows('Walls'), wallName)).toBe('true'));
  await press(/^Back/);
  await press(/^Cancel/);
  await waitFor(() => expect(dialogs()).toHaveLength(1));
  // The floor's entry, where the issue was double-clicked: its Rooms list, the Bedroom marked.
  await waitFor(async () => expect(marked(await listRows('Rooms'), 'Bedroom')).toBe('true'));
});

it("the sidebar's tab stays as it was", async () => {
  await openFloorWithIssues();
  const tab = (name) =>
    topDialog()
      .getAllByRole('button', { name: new RegExp(`^${name}`) })
      .find((button) => button.dataset.active != null);
  // A Save stopped by a required field opens the Validation tab.
  const elevation = await topDialog().findByLabelText(/Story elevation/);
  fireEvent.change(elevation, { target: { value: '' } });
  fireEvent.blur(elevation);
  await press(/^Save/);
  await waitFor(() => expect(tab('Validation').dataset.active).toBe('true'));
  await openWallFromIssues();
  await press(/^Cancel/);
  await press(/^Back/);
  await press(/^Cancel/);
  await waitFor(() => expect(dialogs()).toHaveLength(1));
  await listRows('Rooms');
  expect(tab('Validation').dataset.active).toBe('true');
});

// Asked for at DL's hand test (2026-12-01): a dialog showing one of its lists dropped its title
// row (the record's name and status under the header), so its panels moved up about 30 px.
it('a dialog keeps its title row while it shows one of its lists', async () => {
  await openFloorWithIssues();
  const summary = () => topDialog().queryByRole('group', { name: 'Repeatable entry summary' });
  expect(summary()?.textContent).toMatch(/Ground Floor/);
  const rooms = topDialog().getAllByText('Rooms', { exact: true }).at(-1).parentElement;
  fireEvent.click(within(rooms.parentElement).getByRole('button', { name: 'View', exact: true }));
  await listRows('Rooms');
  expect(summary()?.textContent).toMatch(/Ground Floor/);
});
