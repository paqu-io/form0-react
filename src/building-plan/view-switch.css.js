import { style } from '@vanilla-extract/css';
import { vars } from '../theme.css.js';
import { control, derived } from '../theme-derived.css.js';

// The Plan | Front | 3D switch: segments, as the floor tabs.
export const viewSwitch = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '2px',
  padding: '3px',
  borderRadius: '10px',
  background: derived.fillHover,
});
export const viewOption = style({ display: 'inline-flex' });
export const viewButton = style({
  height: '24px',
  padding: '0 10px',
  border: 'none',
  borderRadius: '7px',
  background: 'transparent',
  color: derived.muted,
  cursor: 'pointer',
  fontFamily: vars.fontFamily.base,
  fontSize: '12px',
  fontWeight: 600,
  whiteSpace: 'nowrap',
  selectors: {
    '&:hover:not(:disabled)': { color: vars.color.foreground },
    '&[aria-pressed="true"]': {
      background: vars.color.background,
      color: vars.color.foreground,
      boxShadow: '0 1px 2px rgb(0 0 0 / 0.16)',
    },
    // Disabled: what holds it shows the tooltip.
    '&:disabled': { color: derived.disabledFg, cursor: 'not-allowed', pointerEvents: 'none' },
    '&:focus-visible': { outline: control.focusOutline, outlineOffset: '1px' },
  },
});
