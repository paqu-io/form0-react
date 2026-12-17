// @vitest-environment jsdom
import React, { useRef } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

// Its styles need the build's vanilla-extract step: class names stand in for them here.
vi.mock('../src/building-plan/opening-flip-buttons.css.js', () => ({
  flipButton: 'flipButton',
  flipButtonDisabled: 'flipButtonDisabled',
  flipIcon: 'flipIcon',
}));
const flips = vi.hoisted(() => ({ flipSelectedOpening: vi.fn(async () => null) }));
vi.mock('../src/building-plan/opening-flips.js', () => ({
  OPENING_FLIPS_EVENT: 'plan-opening-flips',
  ...flips,
}));
const { OpeningFlipButtons } = await import('../src/building-plan/opening-flip-buttons.jsx');

// Door swing, control (a) (chosen 2026-12-17): the two buttons over the selected door, where the
// canvas says (`opening-flips.js`, stubbed here), with their names and shortcuts for the plan
// tooltip; a click or Alt+Shift+H / Alt+Shift+F flips; none in Front. Windows (2026-12-17): the
// same over a selected window; a double casement's ⇄ disabled, its tooltip saying why.

let canvasElement;
let canvasObject;
function Stage({ hidden = false }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  if (!canvasRef.current) {
    canvasObject = { canvas: null };
    canvasRef.current = canvasObject;
  }
  return (
    <div>
      <div ref={containerRef}>
        <canvas
          data-testid="canvas"
          ref={(element) => {
            canvasElement = element;
            canvasRef.current.canvas = element;
          }}
        />
      </div>
      <OpeningFlipButtons containerRef={containerRef} canvasRef={canvasRef} hidden={hidden} />
    </div>
  );
}

const places = {
  id: 'face-1:door-1',
  kind: 'door',
  hingeDisabled: false,
  hinge: { x: 300, y: 359 },
  swing: { x: 416, y: 405 },
  angle: 90,
};
const tell = (detail) =>
  act(() => {
    canvasElement.dispatchEvent(new CustomEvent('plan-opening-flips', { bubbles: true, detail }));
  });
const hingeButton = () => screen.queryByRole('button', { name: 'Flip hinge side' });
const swingButton = () => screen.queryByRole('button', { name: 'Flip the side it opens to' });

afterEach(() => {
  cleanup();
  flips.flipSelectedOpening.mockClear();
});

it('shows both buttons where the canvas says, named with their shortcuts', () => {
  render(<Stage />);
  expect(hingeButton()).toBeNull();
  tell(places);
  expect(hingeButton().getAttribute('data-shortcut')).toBe('Alt+Shift+H');
  expect(hingeButton().getAttribute('aria-keyshortcuts')).toBe('Alt+Shift+H');
  expect(hingeButton().getAttribute('data-tooltip')).toBe('Flip hinge side');
  expect(swingButton().getAttribute('data-shortcut')).toBe('Alt+Shift+F');
  expect(hingeButton().style.left).toBe('300px');
  expect(hingeButton().style.top).toBe('359px');
  expect(swingButton().style.left).toBe('416px');
  // Their arrows turn with the wall.
  expect(hingeButton().querySelector('svg').style.transform).toBe('rotate(90deg)');
  tell(null);
  expect(hingeButton()).toBeNull();
});

it('a click flips the hinge or the swing', () => {
  render(<Stage />);
  tell(places);
  fireEvent.click(hingeButton());
  fireEvent.click(swingButton());
  expect(flips.flipSelectedOpening.mock.calls).toEqual([
    [canvasObject, 'hinge'],
    [canvasObject, 'swing'],
  ]);
});

it('Alt+Shift+H and Alt+Shift+F flip while the buttons show, nothing otherwise', () => {
  render(<Stage />);
  const press = (code) =>
    fireEvent.keyDown(window, { code, key: code.slice(3), altKey: true, shiftKey: true });
  press('KeyH');
  expect(flips.flipSelectedOpening).not.toHaveBeenCalled();
  tell(places);
  press('KeyH');
  press('KeyF');
  fireEvent.keyDown(window, { code: 'KeyH', key: 'h', altKey: true });
  expect(flips.flipSelectedOpening.mock.calls).toEqual([
    [canvasObject, 'hinge'],
    [canvasObject, 'swing'],
  ]);
});

it('none in Front', () => {
  render(<Stage hidden />);
  tell(places);
  expect(hingeButton()).toBeNull();
  fireEvent.keyDown(window, { code: 'KeyH', key: 'H', altKey: true, shiftKey: true });
  expect(flips.flipSelectedOpening).not.toHaveBeenCalled();
});

it("a double casement's ⇄ shows disabled with its reason; a click or Alt+Shift+H does nothing", () => {
  render(<Stage />);
  tell({ ...places, id: 'face-1:window-1', kind: 'window', hingeDisabled: true });
  expect(hingeButton().getAttribute('aria-disabled')).toBe('true');
  expect(hingeButton().className).toContain('flipButtonDisabled');
  expect(hingeButton().getAttribute('data-tooltip')).toBe('A double casement hinges on both sides');
  expect(hingeButton().getAttribute('data-shortcut')).toBeNull();
  expect(swingButton().getAttribute('aria-disabled')).toBeNull();
  fireEvent.click(hingeButton());
  fireEvent.keyDown(window, { code: 'KeyH', key: 'H', altKey: true, shiftKey: true });
  expect(flips.flipSelectedOpening).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { code: 'KeyF', key: 'F', altKey: true, shiftKey: true });
  expect(flips.flipSelectedOpening.mock.calls).toEqual([[canvasObject, 'swing']]);
});
