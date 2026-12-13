// A plan saved by a newer version of the app (step 6, 2, unit 7): its message in the canvas's box,
// and the smaller version line under it (in the panel and in the dialog).
import { style } from '@vanilla-extract/css';
import { vars } from '../theme.css.js';
import { derived } from '../theme-derived.css.js';

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  padding: '24px',
  boxSizing: 'border-box',
  textAlign: 'center',
  background: vars.color.section,
});

export const message = style({
  margin: 0,
  maxWidth: '44ch',
  fontSize: '15px',
  fontWeight: 600,
  lineHeight: 1.4,
});

export const versions = style({
  margin: 0,
  color: derived.muted,
  fontSize: '12px',
});
