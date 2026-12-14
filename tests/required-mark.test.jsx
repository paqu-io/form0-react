// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import { field } from './fixtures/diagnostic-conformance.js';

afterEach(cleanup);

// A required field's asterisk is drawn in the form's validation red (2026-12-14): its own span,
// so only its colour changes; the label's text and the control's accessible name stay "… *".

const schema = {
  form: {
    name: 'Required mark',
    elements: [
      field('TextField', 'site', { label: 'Site name', required: true }),
      field('TextField', 'note', { label: 'Note' }),
    ],
  },
};

it('draws a required field’s asterisk in its own span, its label’s text unchanged', async () => {
  render(
    <FormRenderer
      schema={schema}
      engineOptions={{ events: { recordKind: 'new' }, diagnostics: { console: false } }}
    />
  );
  const site = await screen.findByLabelText('Site name *');
  const label = document.querySelector(`label[for="${site.id}"]`);
  expect(label.textContent).toBe('Site name *');
  const mark = label.querySelector('span');
  expect(mark.textContent).toBe('*');
  expect(mark.className).not.toBe('');

  const note = screen.getByLabelText('Note');
  expect(document.querySelector(`label[for="${note.id}"]`).querySelector('span')).toBeNull();
});
