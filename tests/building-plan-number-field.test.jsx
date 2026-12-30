// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { expandBuildingPlanSchema } from 'form0-core';
import { BuildingPlanPresentationProvider } from '../src/building-plan/presentation.jsx';
import { FieldRegistryProvider } from '../src/field-registry-context.jsx';
import { FieldRenderer } from '../src/field-renderer.jsx';

// Its styles need the build's vanilla-extract step: names stand in for them here.
vi.mock('@vanilla-extract/css', () => ({
  createThemeContract: (contract) => contract,
  createTheme: () => 'theme',
  createVar: () => 'var(--x)',
  style: () => 'style',
  styleVariants: (variants) => Object.fromEntries(Object.keys(variants).map((key) => [key, key])),
  globalStyle: () => {},
  globalFontFace: () => {},
  keyframes: () => 'keyframes',
}));

// The plan's own number fields (2026-12-30): what is typed stays as typed until the field is left
// (62.55 became 635, 4.875 became 5), and a form in feet and inches takes them, as its drawing
// does (8' 10" became 810). The value stays a number of metres; other number fields are as before.

afterEach(cleanup);

const schemaIn = (measurement_system) => ({
  form: {
    name: 'Building',
    measurement_system,
    elements: [{ type: 'BuildingPlanSection', key: 'plan', data_name: 'plan', node_overrides: {} }],
  },
});
const meta = expandBuildingPlanSchema(schemaIn('si')).buildingPlanMeta[0];
const HEIGHT =
  meta.repeatablesByNodeKey.floors.fieldsByOriginalDataName.floor_structural_clear_height.field;
const THICKNESS = meta.repeatablesByNodeKey.walls.fieldsByOriginalDataName.wall_thickness.field;
const COST = { type: 'NumericField', key: 'cost', data_name: 'cost', label: 'Cost' };

function show(field, system, { value = null, keep = (next) => next, ...props } = {}) {
  const sent = vi.fn();
  let give;
  const Host = () => {
    const [now, setNow] = useState(value);
    give = setNow;
    return (
      <FieldRenderer
        field={field}
        value={now}
        onChange={(next) => (sent(next), setNow(keep(next)))}
        {...props}
      />
    );
  };
  render(
    <BuildingPlanPresentationProvider schema={schemaIn(system)}>
      <FieldRegistryProvider>
        <Host />
      </FieldRegistryProvider>
    </BuildingPlanPresentationProvider>
  );
  const input = () => screen.getByRole(system === 'imperial' ? 'textbox' : 'spinbutton');
  // jsdom empties a number box at "62.", where a browser keeps it: that step is tried in one.
  const steps = (text) =>
    Array.from(text, (_, index) => text.slice(0, index + 1)).filter(
      (part) => !/^\d+\.$/.test(part)
    );
  const type = (text) =>
    steps(text).map((part) => {
      fireEvent.change(input(), { target: { value: part } });
      return input().value;
    });
  return { input, type, steps, sent, last: () => sent.mock.lastCall?.[0], give: (v) => give(v) };
}

it('keeps a thickness in millimetres as it is typed', () => {
  const f = show(THICKNESS, 'si');
  expect(f.input().type).toBe('number');
  expect(f.type('62.54')).toEqual(f.steps('62.54'));
  expect(f.last()).toBeCloseTo(0.06254, 9);
  fireEvent.blur(f.input());
  expect(f.input().value).toBe('62.5');
  f.type('12.5');
  fireEvent.blur(f.input());
  expect(f.input().value).toBe('12.5');
  expect(f.last()).toBeCloseTo(0.0125, 9);
});

it('takes a height in feet and inches, and shows it as the drawing does once left', () => {
  const f = show(HEIGHT, 'imperial', { value: 2.7 });
  expect(f.input().type).toBe('text');
  expect(f.input().value).toBe(`8' 10 5/16"`);
  expect(screen.getByText('Structural clear height [ft]')).toBeTruthy();
  expect(f.type(`6'8`)).toEqual(f.steps(`6'8`));
  expect(f.last()).toBeCloseTo(2.032, 6);
  fireEvent.blur(f.input());
  expect(f.input().value).toBe(`6' 8"`);
  // Looked at and left, a field gives nothing.
  f.sent.mockClear();
  fireEvent.focus(f.input());
  fireEvent.blur(f.input());
  expect(f.sent).not.toHaveBeenCalled();
});

it('takes a thickness in inches, with a fraction or a decimal', () => {
  const f = show(THICKNESS, 'imperial', { value: 0.2 });
  expect(f.input().value).toBe('7 7/8"');
  for (const text of ['4 7/8', '4.875', '4 7/8"']) {
    expect(f.type(text)).toEqual(f.steps(text));
    fireEvent.blur(f.input());
    expect(f.input().value).toBe('4 7/8"');
    expect(f.last()).toBeCloseTo(0.123825, 6);
  }
});

it('says what is no length once the field is left, and keeps the length it had', () => {
  const f = show(HEIGHT, 'imperial', { value: 2.4384 });
  const message = () => screen.queryByText(`Not a length: type it like 8' 6"`);
  f.type('abc');
  expect(message()).toBeNull();
  fireEvent.blur(f.input());
  expect(message()).toBeTruthy();
  expect(f.input().value).toBe('abc');
  expect(f.input().getAttribute('aria-invalid')).toBe('true');
  expect(f.sent).not.toHaveBeenCalled();
  f.type(`8' 6`);
  expect(message()).toBeNull();
  fireEvent.blur(f.input());
  expect(f.input().value).toBe(`8' 6"`);
});

it('gives up what was typed for a value from elsewhere', () => {
  const f = show(HEIGHT, 'imperial', { value: 2.4384 });
  f.type('abc');
  fireEvent.blur(f.input());
  React.act(() => f.give(3.048));
  expect(f.input().value).toBe(`10' 0"`);
  expect(screen.queryByText(/Not a length/)).toBeNull();
});

it('empties a field, and leaves a read-only one alone', () => {
  const f = show(HEIGHT, 'imperial', { value: 2.4384 });
  fireEvent.change(f.input(), { target: { value: '' } });
  expect(f.last()).toBeNull();
  cleanup();
  const locked = show(HEIGHT, 'imperial', { value: 2.4384, readOnly: true });
  expect(locked.input().value).toBe(`8' 0"`);
  expect(locked.input().disabled).toBe(true);
});

it('any other number field is the box it was, in either system', () => {
  for (const system of ['si', 'imperial']) {
    show(COST, system, { value: 12.345 });
    const box = screen.getByRole('spinbutton');
    expect([box.type, box.value]).toEqual(['number', '12.345']);
    cleanup();
  }
});

it("an application's own number component is still given the number, in the field's unit", () => {
  const given = [];
  const Own = ({ value, onChange }) => {
    given.push(value);
    return <button onClick={() => onChange(8)}>eight</button>;
  };
  const f = { sent: vi.fn() };
  render(
    <BuildingPlanPresentationProvider schema={schemaIn('imperial')}>
      <FieldRegistryProvider renderers={{ NumericField: Own }}>
        <FieldRenderer field={HEIGHT} value={2.7} onChange={f.sent} />
      </FieldRegistryProvider>
    </BuildingPlanPresentationProvider>
  );
  expect(given.at(-1)).toBe(8.86);
  fireEvent.click(screen.getByText('eight'));
  expect(f.sent).toHaveBeenLastCalledWith(2.4384);
});
