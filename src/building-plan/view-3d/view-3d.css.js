// The 3D view (2026-12-24) on the plan tokens (the host's `planTokens`): its frame, its names. The
// solids' colours are mixed from the same tokens in `view-3d-paint.js`.
import { keyframes, style, styleVariants } from '@vanilla-extract/css';
import { vars } from '../../theme.css.js';
import { derived } from '../../theme-derived.css.js';
import { planVars } from '../plan-tokens.css.js';

// Over the plan canvas, its size and frame, so switching views moves nothing.
export const root = style({
  position: 'absolute',
  inset: 0,
  boxSizing: 'border-box',
  border: `1px solid ${vars.color.border}`,
  borderRadius: '8px',
  overflow: 'hidden',
  background: planVars.ground,
  touchAction: 'none',
  userSelect: 'none',
});
export const scene = style({ position: 'absolute', inset: 0 });

const appear = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const note = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  margin: 0,
  padding: '16px',
  textAlign: 'center',
  fontFamily: vars.fontFamily.base,
  fontSize: '13px',
  color: derived.muted,
});
export const note3d = styleVariants({
  // Said only when it takes a while.
  loading: [note, { animation: `${appear} 200ms ease-out 400ms both` }],
  failed: [note],
});

const words = style({
  position: 'absolute',
  left: 0,
  top: 0,
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
  fontFamily: vars.fontFamily.base,
  fontSize: '13px',
  fontWeight: 600,
});
const tag = { padding: '1px 7px', borderRadius: '6px', background: planVars.room };
/** The names over the view, by core's kind of label. */
export const name = styleVariants({
  // Over walls and beams too: the room's surface shines round the letters.
  room: [
    words,
    {
      color: planVars.labelMuted,
      textShadow: [0, 1, 2].map(() => `0 0 3px ${planVars.room}`).join(', '),
    },
  ],
  height_unknown: [
    words,
    { ...tag, border: `1px solid ${vars.color.border}`, color: planVars.symbol },
  ],
  subject: [words, { ...tag, border: `1px solid ${planVars.accent}`, color: planVars.accent }],
});
