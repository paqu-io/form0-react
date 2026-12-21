// The field a length is typed in (step 4, 4a): it stands where the length's pill was, in the
// pill's face and size, ringed in the accent; red while what is typed isn't a length or is
// refused (T9).
import { style } from '@vanilla-extract/css';
import { planVars } from './plan-tokens.css.js';

export const lengthField = style({
  position: 'absolute',
  zIndex: 3,
  transform: 'translate(-50%, -50%)',
  boxSizing: 'content-box',
  height: 18,
  padding: '0 5px',
  margin: 0,
  border: `1.5px solid ${planVars.accent}`,
  borderRadius: 4,
  background: planVars.room,
  color: planVars.label,
  font: '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  textAlign: 'center',
  outline: 'none',
  boxShadow: `0 0 0 3px color-mix(in srgb, ${planVars.accent} 22%, transparent)`,
  selectors: {
    '&[aria-invalid="true"]': {
      borderColor: planVars.error,
      color: planVars.error,
      boxShadow: `0 0 0 3px color-mix(in srgb, ${planVars.error} 22%, transparent)`,
    },
  },
});

// A diagonal's length, run, rise or angle (D11): which, on a tag over the field (mockup A1).
export const lengthFieldTag = style({
  position: 'absolute',
  zIndex: 3,
  transform: 'translate(-50%, calc(-100% - 13px))',
  padding: '1px 6px',
  borderRadius: 4,
  background: planVars.accent,
  color: planVars.handle,
  font: '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
});
