// A plan question docked at the bottom of the canvas showing its floor (G34, 2026-12-15), and the
// veil over everything but the canvas's drawing area while it is open.
import { globalStyle, style } from '@vanilla-extract/css';
import { vars } from '../theme.css.js';

// Above the page and its dialogs, as the centred dialog's backdrop (`alertOverlay`).
const LAYER = 12000;

export const questionVeil = style({
  position: 'fixed',
  inset: 0,
  zIndex: LAYER,
  // Light: the page stays readable, it only waits.
  background: `color-mix(in srgb, ${vars.color.background} 58%, transparent)`,
});

export const questionCard = style({
  position: 'fixed',
  zIndex: LAYER + 1,
  boxSizing: 'border-box',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: '0.75rem 1.25rem',
  padding: '1rem 1.125rem',
  background: vars.color.background,
  color: vars.color.foreground,
  border: `1px solid ${vars.color.border}`,
  borderRadius: `calc(${vars.borderRadius} + 4px)`,
  boxShadow: '0 10px 28px rgba(20, 23, 28, 0.16)',
  fontFamily: vars.fontFamily.base,
  fontSize: vars.fontSize.base,
  lineHeight: vars.lineHeight.normal,
  outline: 'none',
});

export const questionText = style({
  flex: '1 1 16rem',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: '0.375rem',
});

export const questionButtons = style({
  flex: '0 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: '0.5rem',
  marginLeft: 'auto',
});

// What lies over the drawing area waits too: the zoom pill (`data-question` on the canvas host,
// `use-question-dock.js`). Pan and wheel zoom work on the canvas itself.
globalStyle('.building-plan-canvas-host[data-question] .building-plan-zoom-controls', {
  opacity: 0.42,
  pointerEvents: 'none',
});
globalStyle(
  '.building-plan-canvas-host[data-question] .building-plan-canvas-stage > :not(.building-plan-canvas-panel)',
  { pointerEvents: 'none' }
);

// The answers' text centred in their full-width buttons (the secondary style is a flex row).
globalStyle(`${questionButtons} > button`, {
  justifyContent: 'center',
  textAlign: 'center',
});
