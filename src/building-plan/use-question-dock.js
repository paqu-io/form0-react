/**
 * Registers a plan canvas host as a place to ask plan questions (G34, `question-dock.js`): the
 * canvas showing the question's floor takes it docked at its bottom. While it is open the canvas
 * draws what it names and only pans and zooms (`legacy/question-mode.js`), the canvas's own
 * buttons wait (`data-question` on the host), and no plan takes the keyboard. Closing waits a
 * moment, so a question that follows at once (the next of an edit's questions) keeps the view.
 */
import { useEffect, useRef } from 'react';
import { registerQuestionDock } from './question-dock.js';
import { holdPlanKeyboard } from './plan-keyboard.js';

const CLOSE_DELAY_MS = 220;

/**
 * @param {{
 *   hostRef: { current: HTMLElement | null },
 *   containerRef: { current: HTMLElement | null },
 *   canvasRef: { current: object | null },
 *   controllerRef: { current: object | null },
 *   covered: boolean,
 * }} refs `covered`: Front or 3D shows, not the plan: questions go elsewhere
 * @returns {{ current: number | null }} the dock's id, for the questions this canvas asks
 */
export function useQuestionDock({ hostRef, containerRef, canvasRef, controllerRef, covered }) {
  const coveredRef = useRef(covered);
  coveredRef.current = covered;
  const idRef = useRef(null);
  useEffect(() => {
    let closing = null;
    let release = null;
    const finish = () => {
      closing = null;
      if (!release) return;
      release();
      release = null;
      hostRef.current?.removeAttribute('data-question');
      controllerRef.current?.clearQuestion?.();
      canvasRef.current?.closeQuestion?.();
    };
    const dock = registerQuestionDock({
      floorId: () => (coveredRef.current ? null : (controllerRef.current?.floorId ?? null)),
      element: () => containerRef.current,
      open(focus) {
        clearTimeout(closing);
        closing = null;
        if (!release) {
          release = holdPlanKeyboard();
          hostRef.current?.setAttribute('data-question', 'open');
          canvasRef.current?.openQuestion?.();
        }
        controllerRef.current?.showQuestion?.(focus);
      },
      frame(inset) {
        canvasRef.current?.frameQuestion?.(inset);
      },
      close() {
        clearTimeout(closing);
        closing = setTimeout(finish, CLOSE_DELAY_MS);
      },
    });
    idRef.current = dock.id;
    return () => {
      clearTimeout(closing);
      finish();
      dock.unregister();
    };
  }, [hostRef, containerRef, canvasRef, controllerRef]);
  return idRef;
}
