// @vitest-environment jsdom
// An application that writes `overrideValues={{ … }}` in place gives another object at each render.
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import { sameContents } from '../src/use-same-contents.js';
import { field, repeatable } from './fixtures/diagnostic-conformance.js';

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

const schema = {
  form: {
    name: 'Override values',
    elements: [
      field('TextField', 'note'),
      field('TextField', 'office'),
      repeatable('rows', [field('TextField', 'name')]),
    ],
  },
};
const engineOptions = { events: { recordKind: 'existing' }, diagnostics: { console: false } };
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function open(overrideValues, props = {}) {
  const snapshots = vi.fn();
  const form = (values) => (
    <FormRenderer
      schema={schema}
      engineOptions={engineOptions}
      onSnapshotChange={snapshots}
      overrideValues={values}
      {...props}
    />
  );
  const view = render(form(overrideValues));
  await waitFor(() => expect(screen.getByLabelText('office').value).toBe('North'));
  await settle();
  return {
    snapshots,
    last: () => snapshots.mock.calls.at(-1),
    again: async (values) => {
      view.rerender(form(values));
      await settle();
    },
  };
}

it('the same values in another object change nothing', async () => {
  const { snapshots, last, again } = await open({ office: 'North' });
  type('note', 'typed');
  type('office', 'corrected');
  await settle();
  const [before, meta] = last();
  expect(meta).toEqual({ kind: 'change', dirty: true });

  snapshots.mockClear();
  await again({ office: 'North' });
  expect(snapshots).not.toHaveBeenCalled();
  expect(screen.getByLabelText('office').value).toBe('corrected');

  type('note', 'more');
  await settle();
  expect(last()[1]).toEqual({ kind: 'change', dirty: true });
  expect(last()[0].timestamps.created_at_client).toBe(before.timestamps.created_at_client);
});

it('other values are followed, and what was typed still counts as a change', async () => {
  const { last, again } = await open({ office: 'North' });
  const created = last()[0].timestamps.created_at_client;
  type('note', 'typed');
  await settle();

  await again({ office: 'South' });
  expect(screen.getByLabelText('office').value).toBe('South');
  expect(last()[0].raw_values).toMatchObject({ note: 'typed', office: 'South' });
  expect(last()[0].timestamps.created_at_client).toBe(created);
  expect(last()[1]).toEqual({ kind: 'change', dirty: true });
});

it('other values alone are not a change by the person', async () => {
  const { last, again } = await open({ office: 'North' });
  await again({ office: 'South', created_at_client: '2026-01-02T03:04:05.000Z' });
  expect(last()[0].raw_values.office).toBe('South');
  expect(last()[0].timestamps.created_at_client).toBe('2026-01-02T03:04:05.000Z');
  expect(last()[1]).toEqual({ kind: 'seed', dirty: false });
});

it('a snapshot kept in state does not render for ever', async () => {
  let renders = 0;
  function Application() {
    const [, setSnapshot] = React.useState(null);
    renders += 1;
    if (renders > 50) throw new Error('It renders for ever');
    return (
      <FormRenderer
        schema={schema}
        engineOptions={engineOptions}
        overrideValues={{ office: 'North' }}
        onSnapshotChange={setSnapshot}
      />
    );
  }
  render(<Application />);
  await settle();
  const opened = renders;
  await settle();
  expect(renders).toBe(opened);
  expect(opened).toBeLessThan(10);
});

it('closing still asks about a row added before the application rendered again', async () => {
  const onRequestClose = vi.fn();
  const { again } = await open(
    { office: 'North' },
    { formPlacement: 'form-modal', onRequestClose }
  );
  const press = async (name) => {
    fireEvent.click(screen.getAllByRole('button', { name }).at(-1));
    await settle();
  };
  await press('View');
  await press('Add');
  type('name', 'First');
  await press(/^Save/);
  await again({ office: 'North' });
  await press(/^Back/);
  await press(/^(Close|Cancel)/);
  expect(onRequestClose).not.toHaveBeenCalled();
  expect(screen.getByText(/unsaved changes/i)).toBeTruthy();
});

it('compares plain values by what they hold, and files by identity', () => {
  const date = '2026-01-02';
  expect(sameContents({ a: [1, { b: date }] }, { a: [1, { b: date }] })).toBe(true);
  expect(sameContents({ a: 1, b: undefined }, { a: 1, c: undefined })).toBe(false);
  expect(sameContents({ a: null }, { a: {} })).toBe(false);
  expect(sameContents(undefined, {})).toBe(false);
  const photo = new File(['x'], 'photo.jpg');
  expect(sameContents({ photo }, { photo })).toBe(true);
  expect(sameContents({ photo }, { photo: new File(['y'], 'photo.jpg') })).toBe(false);
});
