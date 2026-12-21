import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { lengthField, lengthFieldTag } from './length-field.css.js';
import { planText } from './plan-text.js';
import { LENGTH_EDIT_EVENT } from './length-typing.js';
import { fieldKey, fieldLeft, fieldTyped } from './field-typing.js';

/**
 * The field a length is typed in (step 4, 4a, T1): over the length's pill while the canvas edits
 * it (`length-typing.js` tells it through `LENGTH_EDIT_EVENT`), its text selected first. Enter
 * applies, Esc cancels, Tab and Shift+Tab apply and open the next length (T12); a press outside
 * the plan applies too. Split's distance is typed in it too (4e: Tab measures from the other
 * end, a press outside drops it; `field-typing.js`), and a room being drawn's width and depth
 * (4g-1: following the pointer until typed). Its keys are taken on `window` before the
 * form's and the dialog's own (Esc would close nothing, Tab would leave the dialog's focus trap).
 * @param {{ containerRef: { current: HTMLElement | null },
 *   canvasRef: { current: object | null } }} props `containerRef`: the canvas's panel
 */
export function LengthField({ containerRef, canvasRef }) {
  const [edit, setEdit] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const inputRef = useRef(null);
  const fieldId = useId();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const onEdit = (event) => {
      const detail = event.detail;
      if (detail) {
        // The field stands in the stage; the canvas may sit lower in it.
        const canvas = event.target.getBoundingClientRect();
        const stage = container.parentElement.getBoundingClientRect();
        setOffset({ x: canvas.left - stage.left, y: canvas.top - stage.top });
      }
      setEdit(detail);
    };
    container.addEventListener(LENGTH_EDIT_EVENT, onEdit);
    return () => container.removeEventListener(LENGTH_EDIT_EVENT, onEdit);
  }, [containerRef]);

  // A new length opened: its text selected, ready to be typed over.
  const key = edit?.key ?? null;
  useLayoutEffect(() => {
    if (!key) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [key]);
  // A room being drawn: its length follows the pointer until typed (4g-1), kept selected.
  const live = Boolean(edit?.live);
  const text = edit?.text;
  useLayoutEffect(() => {
    if (live && document.activeElement === inputRef.current) inputRef.current.select();
  }, [live, text]);
  // Kept focused while the length is typed: the press that opened it, or a click on its end's
  // ring, takes the focus to the page once the canvas has handled it (a canvas can't hold it).
  const typed = useRef(false);
  useEffect(() => {
    typed.current = false;
  }, [key]);
  const onBlur = () => {
    setTimeout(() => {
      const input = inputRef.current;
      if (!input || document.activeElement === input) return;
      input.focus();
      if (!typed.current) input.select();
    });
  };

  useEffect(() => {
    if (!key) return undefined;
    const canvas = () => canvasRef.current;
    const onKeyDown = (event) => {
      if (event.target !== inputRef.current) return;
      const step =
        event.key === 'Tab' ? (event.shiftKey ? -1 : 1) : event.key === 'Enter' ? 0 : null;
      if (step === null && event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      fieldKey(canvas(), event.key, event.shiftKey);
    };
    // A press outside the plan applies what was typed (the canvas takes its own presses).
    const onPointerDown = (event) => {
      const target = event.target;
      if (target === inputRef.current || canvas()?.canvas?.contains(target)) return;
      fieldLeft(canvas());
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [key, canvasRef]);

  if (!edit) return null;
  // Red when not a length or refused; not while core would only ask first (4d-3b).
  const invalid = edit.status !== 'ready' && edit.status !== 'asks';
  // A diagonal's length, run, rise or angle (D11): which, tagged over the field.
  const tag = edit.measure ? planText(`plan.length.${edit.measure}`) : null;
  return (
    <>
      {tag && (
        <label
          htmlFor={fieldId}
          className={lengthFieldTag}
          style={{ left: offset.x + edit.x, top: offset.y + edit.y }}
          data-plan-length-tag=""
        >
          {tag}
        </label>
      )}
      <input
        id={fieldId}
        ref={inputRef}
        className={lengthField}
        style={{
          left: offset.x + edit.x,
          top: offset.y + edit.y,
          width: `${Math.max(5, edit.text.length + 1)}ch`,
        }}
        value={edit.text}
        onChange={(event) => {
          typed.current = true;
          fieldTyped(canvasRef.current, event.target.value);
        }}
        onBlur={onBlur}
        aria-invalid={invalid ? 'true' : 'false'}
        inputMode={edit.imperial ? 'text' : 'decimal'}
        autoComplete="off"
        spellCheck={false}
        data-plan-length-field=""
      />
    </>
  );
}
