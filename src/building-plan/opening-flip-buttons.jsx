import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowUpDown } from 'lucide-react';
import { flipButton, flipButtonDisabled, flipIcon } from './opening-flip-buttons.css.js';
import { flipSelectedOpening, planText } from 'form0-core/building-plan/canvas';
import { OPENING_FLIPS_EVENT } from './plan-page.js';
import { ownsPlanKeyboard } from './plan-keyboard.js';
import { isPlanShortcutEvent, planShortcut, planShortcutKey } from './plan-shortcuts.js';

const FLIPS = [
  { which: 'hinge', key: 'H', text: 'plan.door.flipHinge', Icon: ArrowLeftRight },
  { which: 'swing', key: 'F', text: 'plan.door.flipSwing', Icon: ArrowUpDown },
];

/** A double casement's ⇄: it hinges at both jambs, there is nothing to flip. */
const disabled = (shown, which) => which === 'hinge' && Boolean(shown?.hingeDisabled);

/**
 * Door swing, control (a) (chosen 2026-12-17): ⇄ flips the selected door's hinge side, ⇅ the
 * side it opens to, over the door where the canvas says (`opening-flips.js`,
 * `OPENING_FLIPS_EVENT`), their arrows turned with its wall; Alt+Shift+H and Alt+Shift+F do the
 * same while they show. None in Front (`hidden`). Windows (2026-12-17): the same over a selected
 * window; a double casement's ⇄ stays, disabled (`aria-disabled`, so the plan tooltip still says
 * why), and Alt+Shift+H does nothing.
 * @param {{ containerRef: { current: HTMLElement | null },
 *   canvasRef: { current: object | null }, hidden?: boolean }} props
 */
export function OpeningFlipButtons({ containerRef, canvasRef, hidden = false }) {
  const [places, setPlaces] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const shown = places && !hidden ? places : null;
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const onFlips = (event) => {
      if (event.detail) {
        // The buttons stand in the stage; the canvas may sit lower in it (as the length field).
        const canvas = event.target.getBoundingClientRect();
        const stage = container.parentElement.getBoundingClientRect();
        setOffset({ x: canvas.left - stage.left, y: canvas.top - stage.top });
      }
      setPlaces(event.detail || null);
    };
    container.addEventListener(OPENING_FLIPS_EVENT, onFlips);
    return () => container.removeEventListener(OPENING_FLIPS_EVENT, onFlips);
  }, [containerRef]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onKeyDown = (event) => {
      if (!shownRef.current || !isPlanShortcutEvent(event)) return;
      const flip = FLIPS.find((entry) => entry.key === planShortcutKey(event));
      if (!flip || !ownsPlanKeyboard(canvasRef.current?.canvas)) return;
      event.preventDefault();
      event.stopPropagation();
      if (!disabled(shownRef.current, flip.which))
        flipSelectedOpening(canvasRef.current, flip.which);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [canvasRef]);

  if (!shown) return null;
  return FLIPS.map(({ which, key, text, Icon }) => {
    const at = shown[which];
    const name = planText(text);
    const off = disabled(shown, which);
    return (
      <button
        key={which}
        type="button"
        className={off ? `${flipButton} ${flipButtonDisabled}` : flipButton}
        style={{ left: offset.x + at.x, top: offset.y + at.y }}
        onClick={() => !off && flipSelectedOpening(canvasRef.current, which)}
        aria-label={name}
        aria-disabled={off ? 'true' : undefined}
        aria-keyshortcuts={off ? undefined : planShortcut(key)}
        data-tooltip={off ? planText('plan.window.doubleHinge') : name}
        data-shortcut={off ? undefined : planShortcut(key)}
        data-plan-opening-flip={which}
      >
        <Icon
          className={flipIcon}
          size={16}
          strokeWidth={2.25}
          aria-hidden="true"
          style={{ transform: `rotate(${shown.angle}deg)` }}
        />
      </button>
    );
  });
}
