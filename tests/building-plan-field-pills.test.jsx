// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import { WALL_NOTE, fixture, mockCanvas } from './fixtures/building-plan-editor.jsx';

afterEach(cleanup);
beforeEach(mockCanvas);

// The pills (G35, 2026-12-15): core chooses a plan field's tag and what shows inside it. The tags
// are worded in pairs (Room side / Exterior side, Whole wall / Shared wall); inside a field only
// the inherited source, an empty Form default included, or Reset; a value set on the row with
// nothing to return to shows no chip ("This side", "This wall" are gone). In the plan's language.

/** The Bedroom's first exterior wall with a Wall note to fill, opened from the Validation list. */
async function openWall(locale = 'en') {
  const f = fixture({ walls: { extra_elements: [WALL_NOTE] } });
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      locale={locale}
      onSubmit={vi.fn(async () => ({}))}
      engineOptions={{ events: { recordKind: 'existing' }, diagnostics: { console: false } }}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: /^Submit/ }));
  fireEvent.click(await screen.findByRole('button', { name: /^Validation/ }));
  const [issue] = await screen.findAllByRole('button', { name: /Wall note/ });
  fireEvent.click(issue);
  const dialog = within((await screen.findAllByRole('dialog')).at(-1));
  await dialog.findAllByLabelText(/^Wall note/);
  return dialog;
}

it('tags a wall’s fields in pairs and shows only inherited sources or Reset', async () => {
  const dialog = await openWall();
  expect(dialog.getAllByText('Room side').length).toBeGreaterThan(0);
  expect(dialog.getAllByText('Exterior side').length).toBeGreaterThan(0);
  expect(dialog.getAllByText('Whole wall').length).toBeGreaterThan(0);
  expect(dialog.queryByText('Exterior')).toBeNull();
  expect(dialog.getAllByText('Floor default').length).toBeGreaterThan(0);
  // The note is empty: its Form default shows all the same (5 a).
  // The room side's note (the first), looked up again: once answered it is drawn without the
  // source's frame.
  const note = () => dialog.getAllByLabelText(/^Wall note/)[0];
  const chip = () => note().closest('[data-adornment="source"]');
  expect(chip()?.textContent).toBe('Form default');
  expect(chip().querySelector('[title]')?.getAttribute('title')).toBe('Inherited: Form default');

  // Its own answer has nothing to return to: an ordinary field, no "This side".
  fireEvent.change(note(), { target: { value: 'Brick' } });
  fireEvent.blur(note());
  await waitFor(() => expect(chip()).toBeNull());
  expect(note().value).toBe('Brick');
  expect(dialog.queryByText('This side')).toBeNull();
  expect(dialog.queryByText('This wall')).toBeNull();
});

it('words the tags and sources in the plan’s language', async () => {
  const dialog = await openWall('fr');
  expect(dialog.getAllByText('Côté pièce').length).toBeGreaterThan(0);
  expect(dialog.getAllByText('Côté extérieur').length).toBeGreaterThan(0);
  expect(dialog.getAllByText('Mur entier').length).toBeGreaterThan(0);
  expect(dialog.getAllByText('Valeur du niveau').length).toBeGreaterThan(0);
  expect(dialog.getAllByText('Valeur du formulaire').length).toBeGreaterThan(0);
  expect(dialog.queryByText('Room side')).toBeNull();
});
