// Door swing, control (a) (2026-12-17): the two round buttons over a selected door or window, a fixed size
// at any zoom, in the plan's surface with an accent ring, as in the mockup.
import { style } from '@vanilla-extract/css';
import { planVars } from './plan-tokens.css.js';

export const flipButton = style({
  position: 'absolute',
  zIndex: 3,
  transform: 'translate(-50%, -50%)',
  width: 30,
  height: 30,
  padding: 0,
  margin: 0,
  display: 'grid',
  placeItems: 'center',
  border: `1.5px solid ${planVars.accent}`,
  borderRadius: '50%',
  background: planVars.room,
  color: planVars.accent,
  cursor: 'pointer',
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.18)',
  selectors: {
    '&:hover': {
      background: `color-mix(in srgb, ${planVars.accent} 12%, ${planVars.room})`,
    },
    '&:focus-visible': {
      outline: `2px solid ${planVars.accent}`,
      outlineOffset: 2,
    },
  },
});

/** A double casement's ⇄ (windows, 2026-12-17): shown, muted, its tooltip saying why. */
export const flipButtonDisabled = style({
  borderColor: `color-mix(in srgb, ${planVars.accent} 35%, ${planVars.room})`,
  color: `color-mix(in srgb, ${planVars.accent} 35%, ${planVars.room})`,
  cursor: 'not-allowed',
  boxShadow: 'none',
  selectors: {
    '&:hover': { background: planVars.room },
  },
});

export const flipIcon = style({ display: 'block', pointerEvents: 'none' });
