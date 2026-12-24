// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FormRenderer } from '../dist/index.js';
import { fixture, listRows, mockCanvas } from './building-plan-front-fixture.js';
import { lastDialog, mockWebGl, view3dIn } from './building-plan-view-3d-fixture.js';

// Plan | Front | 3D (decided 2026-12-24): 3D wherever the canvas shows a room, on the plan page
// and in a floor's entry the whole floor, in a room's and in an element's entry the room, the
// element named; each option of the switch disabled on its own, saying why. The renderer is real
// (Three.js, loaded on first use); only the WebGL context under it draws nothing.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function show(change = (f) => f) {
  const f = change(fixture());
  render(
    <FormRenderer
      schema={f.schema}
      initialSnapshot={f.snapshot}
      mode="edit"
      repeatableEntryMode="edit"
      engineOptions={{ events: { recordKind: 'existing' }, diagnostics: { console: false } }}
    />
  );
}
async function planPage(change) {
  show(change);
  fireEvent.click(await screen.findByRole('button', { name: 'View', exact: true }));
  await screen.findByRole('group', { name: 'View' });
  return within(document.body);
}
async function open(label, row = () => true, dialogs) {
  await waitFor(() =>
    expect(screen.getAllByText(label, { exact: true }).length).toBeGreaterThan(0)
  );
  const section = screen.getAllByText(label, { exact: true }).at(-1).parentElement.parentElement;
  const view = within(section).queryByRole('button', { name: 'View', exact: true });
  if (view) fireEvent.click(view);
  fireEvent.click((await listRows(label)).find(row));
  await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(dialogs));
  return lastDialog();
}
const key = (code) => fireEvent.keyDown(window, { code, key: code, altKey: true, shiftKey: true });

it('the plan page: the floor in 3D, turned, moved and zoomed, then the plan as it was', async () => {
  const gl = mockWebGl();
  const page = await planPage();
  const view = view3dIn(page);
  await waitFor(() => expect(view.button('3D').disabled).toBe(false));
  // Front needs a wall: off here on its own, saying where it works.
  expect(view.why('Front')).toMatch(/^Front: open a room's or a wall's entry/);
  expect(view.button('Plan').getAttribute('aria-pressed')).toBe('true');
  const planLevel = view.level();
  expect(gl.contexts).toHaveLength(0);

  fireEvent.click(view.button('3D'));
  await view.ready();
  expect(view.button('3D').getAttribute('aria-pressed')).toBe('true');
  expect(view.names()).toEqual(['Bedroom']);
  expect(gl.contexts).toHaveLength(1);
  expect(gl.contexts[0].drawn).toBeGreaterThan(5);
  expect(view.status()).toMatch(/Drag to turn · Shift-drag pans · the wheel zooms/);
  // Nothing is edited here: Show and the tools wait.
  const showMenu = page.getByRole('button', { name: /^Show in 3D/ });
  expect(showMenu.disabled).toBe(true);
  expect(showMenu.parentElement.dataset.tooltip).toBe('3D always shows bands and beams');

  // A drag turns; Shift-drag pans; so do the keys; the wheel and the pill zoom.
  const start = view.place();
  const drag = (options) => {
    const from = { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 300, clientY: 200 };
    fireEvent.pointerDown(view.root(), { ...from, ...options });
    fireEvent.pointerMove(view.root(), { ...from, ...options, clientX: 360, clientY: 190 });
    fireEvent.pointerUp(view.root(), { ...from, ...options });
    return view.place();
  };
  const moved = [start, drag(), drag({ shiftKey: true })];
  for (const code of ['ArrowLeft', 'ArrowUp']) {
    key(code);
    moved.push(view.place());
  }
  expect(new Set(moved).size).toBe(moved.length);
  expect(view.level()).toBe('100%');
  fireEvent.click(page.getByRole('button', { name: 'Zoom in' }));
  expect(view.level()).toBe('125%');
  fireEvent.wheel(view.root(), { deltaY: -200 });
  expect(Number.parseInt(view.level(), 10)).toBeGreaterThan(125);
  // "Fit view": the opening angle again.
  fireEvent.click(page.getByRole('button', { name: 'Fit view' }));
  expect([view.level(), view.place()]).toEqual(['100%', start]);
  key('ArrowRight');
  const turned = view.place();

  fireEvent.click(view.button('Plan'));
  await waitFor(() => expect(page.queryByRole('img', { name: '3D view' })).toBeNull());
  expect(view.level()).toBe(planLevel);
  expect(page.getByRole('button', { name: /^Show on the plan/ }).disabled).toBe(false);
  // The dialog keeps its camera; a new context, the last one given back.
  fireEvent.click(view.button('3D'));
  await view.ready();
  expect(view.place()).toBe(turned);
  expect(gl.contexts).toHaveLength(2);
});

it("a room's and an element's entry: the room, the element named; Front and 3D in turn", async () => {
  mockWebGl();
  await planPage();
  await open('Floors', undefined, 1);
  const room = await open('Rooms', undefined, 2);
  let view = view3dIn(room);
  await waitFor(() => expect(view.button('3D').disabled).toBe(false));
  fireEvent.click(view.button('Front'));
  await room.findByRole('img', { name: 'Front view of W1' });
  fireEvent.click(view.button('3D'));
  await view.ready();
  expect(room.queryByRole('img', { name: /^Front view/ })).toBeNull();
  expect(view.button('Front').getAttribute('aria-pressed')).toBe('false');
  expect(view.names()).toEqual(['Bedroom']);
  // Alt+Shift+arrows turn it; they don't step through Front's walls.
  const before = view.place();
  key('ArrowRight');
  expect(view.place()).not.toBe(before);

  // An issue picked from the list is shown where it is marked: on the plan.
  fireEvent.click(room.getByRole('button', { name: /1 issue/ }));
  fireEvent.click(room.getByText(/^Window A and Lintel band/).closest('button'));
  await waitFor(() => expect(view.button('Plan').getAttribute('aria-pressed')).toBe('true'));

  // A window's entry opens as before, on the plan; its 3D names it.
  await open('Walls', (row) => /^W1\b/.test(row.textContent), 3);
  const window = await open('Windows', undefined, 4);
  view = view3dIn(window);
  expect(view.button('Plan').getAttribute('aria-pressed')).toBe('true');
  await waitFor(() => expect(view.button('3D').disabled).toBe(false));
  fireEvent.click(view.button('3D'));
  await view.ready();
  expect(view.names()).toEqual(['Bedroom', 'Window A']);
  expect(view.status()).toMatch(/View onlyDrag to turn/);
});

it('where it cannot be shown: no rooms, no WebGL, no context', async () => {
  mockWebGl();
  const empty = (f) => ({ ...f, snapshot: { raw_values: {}, repeatable: {} } });
  let view = view3dIn(await planPage(empty));
  expect(view.why('3D')).toBe('3D: there are no rooms here yet');
  expect(view.button('Plan').disabled).toBe(false);
  cleanup();

  vi.unstubAllGlobals();
  mockCanvas();
  view = view3dIn(await planPage());
  await waitFor(() => expect(view.why('3D')).toBe("3D isn't available in this browser"));
  cleanup();

  vi.spyOn(console, 'error').mockImplementation(() => {});
  mockWebGl({ broken: true });
  const page = await planPage();
  view = view3dIn(page);
  await waitFor(() => expect(view.button('3D').disabled).toBe(false));
  fireEvent.click(view.button('3D'));
  await page.findByText(/^3D couldn't start in this browser/);
  fireEvent.click(view.button('Plan'));
  await waitFor(() => expect(page.queryByText(/^3D couldn't start/)).toBeNull());
});
