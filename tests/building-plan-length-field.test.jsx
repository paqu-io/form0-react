// @vitest-environment jsdom
import React, { useRef } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Its styles need the build's vanilla-extract step: a class name stands in for them here.
vi.mock('../src/building-plan/length-field.css.js', () => ({
  lengthField: 'lengthField',
  lengthFieldTag: 'lengthFieldTag',
}));
const typing = vi.hoisted(() => ({
  applyLengthEdit: vi.fn(),
  cancelLengthEdit: vi.fn(),
  commitLengthEdit: vi.fn(),
  typeLength: vi.fn(),
}));
vi.mock('../src/building-plan/length-typing.js', () => ({
  LENGTH_EDIT_EVENT: 'plan-length-edit',
  ...typing,
}));
const { LengthField } = await import('../src/building-plan/length-field.jsx');

// Step 4, 4a (2026-11-30): the field a length is typed in, over its pill while the canvas edits
// it. The canvas tells it what to show and where (`length-typing.js`, stubbed here); its keys are
// taken on `window` before the form's and the dialog's (Enter, Esc, Tab, Shift+Tab), and a press
// outside the plan applies what was typed.

let canvasElement;
function Stage() {
  const containerRef = useRef(null);
  const canvasRef = useRef({ canvas: null });
  return (
    <div data-testid="stage">
      <div ref={containerRef}>
        <canvas
          data-testid="canvas"
          ref={(element) => {
            canvasElement = element;
            canvasRef.current.canvas = element;
          }}
        />
      </div>
      <LengthField containerRef={containerRef} canvasRef={canvasRef} />
      <button type="button">Elsewhere</button>
    </div>
  );
}

const open = (detail) =>
  act(() => {
    canvasElement.dispatchEvent(new CustomEvent('plan-length-edit', { bubbles: true, detail }));
  });
const field = () => screen.queryByRole('textbox');

beforeEach(() => Object.values(typing).forEach((fn) => fn.mockClear()));
afterEach(cleanup);

it('opens over the pill, its text selected, and follows what the canvas says', () => {
  render(<Stage />);
  expect(field()).toBeNull();
  open({ key: 'a', text: '1.00', status: 'ready', imperial: false, x: 120, y: 40 });
  const input = field();
  expect(input.value).toBe('1.00');
  expect(document.activeElement).toBe(input);
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
  expect(input.style.left).toBe('120px');
  expect(input.style.top).toBe('40px');
  expect(input.getAttribute('inputmode')).toBe('decimal');
  expect(input.getAttribute('aria-invalid')).toBe('false');
  fireEvent.change(input, { target: { value: '1.2' } });
  expect(typing.typeLength).toHaveBeenCalledWith(expect.anything(), '1.2');
  open({ key: 'a', text: '4', status: 'refused', imperial: false, x: 120, y: 40 });
  expect(field().getAttribute('aria-invalid')).toBe('true');
  // Core would ask (it cuts through an opening, 4d-3b): not red.
  open({ key: 'a', text: '0.9', status: 'asks', imperial: false, x: 120, y: 40 });
  expect(field().getAttribute('aria-invalid')).toBe('false');
  open(null);
  expect(field()).toBeNull();
});

it('Enter applies, Tab and Shift+Tab apply and go on, Esc cancels: before anyone else', () => {
  render(<Stage />);
  const other = vi.fn();
  // The dialog's own Esc, on the document's capture phase (form-renderer's modal handler).
  document.addEventListener('keydown', other, true);
  open({ key: 'a', text: '1.00', status: 'ready', imperial: true, x: 0, y: 0 });
  expect(field().getAttribute('inputmode')).toBe('text');
  for (const [init, call] of [
    [{ key: 'Enter' }, ['applyLengthEdit', 0]],
    [{ key: 'Tab' }, ['applyLengthEdit', 1]],
    [{ key: 'Tab', shiftKey: true }, ['applyLengthEdit', -1]],
    [{ key: 'Escape' }, ['cancelLengthEdit']],
  ]) {
    const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
    field().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    const [name, step] = call;
    if (step === undefined) expect(typing[name]).toHaveBeenLastCalledWith(expect.anything());
    else expect(typing[name]).toHaveBeenLastCalledWith(expect.anything(), step);
  }
  expect(other).not.toHaveBeenCalled();
  // Other keys are the field's own.
  fireEvent.keyDown(field(), { key: '5' });
  expect(other).toHaveBeenCalledTimes(1);
  document.removeEventListener('keydown', other, true);
});

it('a press outside the plan applies what was typed; one on the canvas is the canvas’s', () => {
  render(<Stage />);
  open({ key: 'a', text: '1.00', status: 'ready', imperial: false, x: 0, y: 0 });
  fireEvent.pointerDown(canvasElement);
  expect(typing.commitLengthEdit).not.toHaveBeenCalled();
  fireEvent.pointerDown(field());
  expect(typing.commitLengthEdit).not.toHaveBeenCalled();
  fireEvent.pointerDown(screen.getByText('Elsewhere'));
  expect(typing.commitLengthEdit).toHaveBeenCalledTimes(1);
  expect(typing.cancelLengthEdit).not.toHaveBeenCalled();
});

it("a diagonal's run, rise or angle (D11): tagged with which; a plain length, not", () => {
  render(<Stage />);
  open({ key: 'a', text: '1.00', status: 'ready', imperial: false, x: 120, y: 40 });
  expect(screen.queryByText('Run · x')).toBeNull();
  open({ key: 'b', text: '5.00', status: 'ready', imperial: false, measure: 'run', x: 120, y: 40 });
  expect(screen.getByLabelText('Run · x')).toBe(field());
  open({ key: 'c', text: '6.8°', status: 'ready', imperial: false, measure: 'angle', x: 9, y: 9 });
  expect(screen.getByLabelText('Angle · from x')).toBe(field());
});
