/**
 * A plan question docked at the bottom of the canvas showing its floor (G34, 2026-12-15), in
 * place of the centred dialog: the canvas above it stays as it is and shows what the question
 * names; a light veil over everything else waits for the answer. The dialog's own parts (its
 * title and message styles, its buttons, the focus trap, Esc) are `ManagedAlertDialog`'s.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as alertStyles from '../form-renderer.css.js';
import * as styles from './docked-question.css.js';

// The card's distance from the canvas's edges, in pixels.
const GAP = 12;
const CARD_MAX_WIDTH = 640;

/** The drawing area's box on screen, kept current as the page lays out. */
function useBox(element) {
  const [box, setBox] = useState(() => element?.getBoundingClientRect() || null);
  useLayoutEffect(() => {
    if (!element) return undefined;
    const measure = () => {
      const next = element.getBoundingClientRect();
      setBox((previous) =>
        previous &&
        previous.left === next.left &&
        previous.top === next.top &&
        previous.width === next.width &&
        previous.height === next.height
          ? previous
          : next
      );
    };
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [element]);
  return box;
}

/** The veil's shape: the viewport with the drawing area cut out, where the pointer passes. */
function veilClip(box) {
  if (!box) return undefined;
  const { left, top, right, bottom } = box;
  return `polygon(0 0, 0 100%, ${left}px 100%, ${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px, ${left}px ${bottom}px, ${left}px 100%, 100% 100%, 100% 0)`;
}

/** The veil alone: kept a moment after a question closes, for one that follows at once. */
export function QuestionVeil({ dock, portalTarget, themeClass }) {
  const box = useBox(dock.element());
  return createPortal(
    <div
      // The theme's class: the veil is outside the form, on the page's body.
      className={`${styles.questionVeil} ${themeClass}`}
      style={{ clipPath: veilClip(box) }}
      aria-hidden="true"
    />,
    portalTarget
  );
}

/**
 * @param {object} props
 * @param {object} props.alert the question: title, message, buttons, focus
 * @param {import('./question-dock.js').QuestionDock} props.dock the canvas it docks on
 * @param {Element} props.portalTarget
 * @param {string} props.themeClass
 * @param {React.Ref} props.dialogRef
 * @param {React.Ref} props.firstButtonRef
 * @param {(button: { id: string, label: string }) => void} props.onAnswer
 */
export function DockedQuestion({
  alert,
  dock,
  portalTarget,
  themeClass,
  dialogRef,
  firstButtonRef,
  onAnswer,
}) {
  const element = dock.element();
  const box = useBox(element);
  const cardRef = useRef(null);
  const setCard = (node) => {
    cardRef.current = node;
    if (typeof dialogRef === 'function') dialogRef(node);
    else if (dialogRef) dialogRef.current = node;
  };
  // The canvas shows what it names while it is open (before it frames them, below).
  useLayoutEffect(() => {
    dock.open(alert.focus);
    return () => dock.close();
  }, [dock, alert]);
  // What it names sits above the card.
  const height = cardRef.current?.offsetHeight || 0;
  useLayoutEffect(() => {
    if (cardRef.current) dock.frame(cardRef.current.offsetHeight + GAP);
  }, [dock, alert, box?.width, box?.height, height]);
  if (!box) return null;
  const width = Math.min(box.width - GAP * 2, CARD_MAX_WIDTH);
  const buttons = alert.buttons || [{ id: 'OK', label: 'OK' }];
  return createPortal(
    <>
      <div
        className={`${styles.questionVeil} ${themeClass}`}
        style={{ clipPath: veilClip(box) }}
        aria-hidden="true"
      />
      <div
        ref={setCard}
        className={`${styles.questionCard} ${themeClass}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="form0-react-plan-question-title"
        aria-describedby="form0-react-plan-question-message"
        tabIndex={-1}
        style={{
          left: box.left + (box.width - width) / 2,
          width,
          bottom: window.innerHeight - box.bottom + GAP,
        }}
      >
        <div className={styles.questionText}>
          <h3
            id="form0-react-plan-question-title"
            className={alertStyles.alertTitle}
            // No close button to clear: Esc keeps the previous layout.
            style={{ paddingRight: 0 }}
          >
            {alert.title}
          </h3>
          <div id="form0-react-plan-question-message" className={alertStyles.alertMessage}>
            {alert.message || ''}
          </div>
        </div>
        <div className={styles.questionButtons}>
          {buttons.map((button, index) => (
            <button
              key={button.id}
              type="button"
              ref={index === 0 ? firstButtonRef : undefined}
              className={
                index === 0 ? alertStyles.alertOkButton : alertStyles.confirmSecondaryButton
              }
              onClick={() => onAnswer(button)}
            >
              {button.label}
            </button>
          ))}
        </div>
      </div>
    </>,
    portalTarget
  );
}
