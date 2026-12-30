// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openFloor } from './fixtures/plan-window-band.jsx';

// G34 (2026-12-15): a plan question docks at the bottom of the canvas showing its floor, a light
// veil over the rest of the page, the canvas's own buttons waiting; answered, the canvas comes
// back. The band clash of building-plan-band-clash.test.jsx, on the Floor entry's canvas.

const BOX = { left: 100, top: 50, width: 600, height: 400 };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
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
  // jsdom lays nothing out: the canvas's drawing area on screen at BOX.
  const measure = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box() {
    if (!this.classList?.contains('building-plan-canvas-panel')) return measure.call(this);
    return { ...BOX, x: BOX.left, y: BOX.top, right: 700, bottom: 450 };
  });
});

it('docks on the canvas showing its floor, the rest waiting; answered, it lets go', async () => {
  const dialog = await openFloor(2.4);
  const underside = await dialog.findByLabelText(/Lintel band underside/);
  fireEvent.change(underside, { target: { value: '2.2' } });
  fireEvent.blur(underside);

  const card = await screen.findByRole('alertdialog', { name: 'Openings in the way' });
  // At the bottom of the drawing area, 12 px in.
  expect(card.style.left).toBe('112px');
  expect(card.style.bottom).toBe(`${window.innerHeight - 450 + 12}px`);
  // The canvas's host waits: its zoom pill and the rest over the drawing area.
  const host = document.querySelector('.building-plan-canvas-host[data-question="open"]');
  expect(host).not.toBeNull();
  // The veil leaves the drawing area to the pointer.
  const veil = [...document.body.children].find((node) => node.style?.clipPath);
  expect(veil.style.clipPath).toContain('100px 50px');

  fireEvent.click(within(card).getByRole('button', { name: 'Fit the openings' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  await waitFor(() => expect(document.querySelector('[data-question]')).toBeNull());
  await waitFor(() => expect(underside.value).toBe('2.2'));
});

it('with no canvas showing its floor on screen, the centred dialog as before', async () => {
  Element.prototype.getBoundingClientRect.mockRestore();
  const dialog = await openFloor(2.4);
  const underside = await dialog.findByLabelText(/Lintel band underside/);
  fireEvent.change(underside, { target: { value: '2.2' } });
  fireEvent.blur(underside);
  const centred = await screen.findByRole('alertdialog', { name: 'Openings in the way' });
  expect(centred.style.left).toBe('');
  expect(document.querySelector('[data-question]')).toBeNull();
  fireEvent.click(within(centred).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
});

// Found 2026-12-30: the entry's dialog under the question took the keys first, so Esc did nothing
// and the entry's own shortcuts still acted on it.
const askAboutOpenings = async () => {
  const dialog = await openFloor(2.4);
  const underside = await dialog.findByLabelText(/Lintel band underside/);
  fireEvent.change(underside, { target: { value: '2.2' } });
  fireEvent.blur(underside);
  const card = await screen.findByRole('alertdialog', { name: 'Openings in the way' });
  return { underside, card };
};

it('Esc keeps the previous layout, and the entry under the question stays open', async () => {
  const { underside, card } = await askAboutOpenings();
  fireEvent.keyDown(within(card).getAllByRole('button')[0], { key: 'Escape', code: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  await waitFor(() => expect(underside.value).toBe('2.4'));
  expect(underside.isConnected).toBe(true);
});

it.each([
  ['Save', 'KeyS', 's'],
  ['Cancel', 'KeyQ', 'q'],
])("the entry's own %s shortcut waits for the answer", async (name, code, key) => {
  const { underside, card } = await askAboutOpenings();
  fireEvent.keyDown(within(card).getAllByRole('button')[0], { key, code, altKey: true });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(screen.getAllByRole('alertdialog')).toEqual([card]);
  expect(underside.isConnected).toBe(true);
  fireEvent.click(within(card).getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
});
