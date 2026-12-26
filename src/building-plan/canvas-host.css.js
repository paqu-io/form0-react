// Layout and chrome of the plan canvas on the theme tokens: the panel and the canvas element, whose
// class names the canvas creates (globalStyle).
import { globalStyle, keyframes } from '@vanilla-extract/css';
import { vars } from '../theme.css.js';
import { derived } from '../theme-derived.css.js';

globalStyle('.building-plan-layout', { display: 'flex', flexDirection: 'row', gap: '16px' });

globalStyle('.building-plan-canvas-host', {
  position: 'relative',
  display: 'grid',
  gridTemplateColumns: 'max-content minmax(0, 1fr)',
  alignItems: 'start',
  gap: '8px',
  flex: '1 1 50%',
  minWidth: 0,
  minHeight: '360px',
});

// A view-only canvas has no tool rail.
globalStyle('.building-plan-canvas-host--view', { gridTemplateColumns: 'minmax(0, 1fr)' });

// The card around the floor tab row and the canvas.
globalStyle('.building-plan-canvas-panel-wrapper', {
  position: 'relative',
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  background: vars.color.background,
  border: `1px solid ${vars.color.border}`,
  borderRadius: '12px',
  padding: '10px',
  // Isolate the stacking context so the zoom pill doesn't rise above overlay dialogs.
  isolation: 'isolate',
});

// The zoom pill sits inside the canvas's corner, past the card's padding.
globalStyle('.building-plan-canvas-panel-wrapper > .building-plan-zoom-controls', {
  right: '19px',
  bottom: '19px',
});

// The canvas's panel and, in Front (A2), the front view over it; the canvas stays, hidden, so the
// plan keeps its zoom and nothing moves. It sizes as the panel did before it: an entry's layout
// stretches both (plan-entry-layout.css.js).
globalStyle('.building-plan-canvas-stage', {
  position: 'relative',
  flex: '0 0 auto',
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});
// Front and 3D lie over it.
globalStyle('.building-plan-canvas-stage:not([data-view="plan"]) > .building-plan-canvas-panel', {
  visibility: 'hidden',
});

globalStyle('.building-plan-canvas-panel', {
  vars: { '--building-plan-canvas-aspect-ratio': '16 / 9' },
  flex: '0 0 auto',
  width: '100%',
  boxSizing: 'border-box',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

globalStyle('.building-plan-detail-panel', {
  flex: '1 1 50%',
  maxHeight: '520px',
  overflowY: 'auto',
});

globalStyle('.building-plan-canvas-wrapper', {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
});

globalStyle('.building-plan-canvas-container', {
  position: 'relative',
  width: '100%',
  height: 'auto',
  aspectRatio: 'var(--building-plan-canvas-aspect-ratio, 16 / 9)',
  minHeight: '320px',
  maxHeight: '70vh',
  border: `1px solid ${vars.color.border}`,
  borderRadius: '8px',
  overflow: 'hidden',
});

globalStyle('.building-plan-canvas', {
  width: '100%',
  height: '100%',
  display: 'block',
  // The canvas clears to transparent; the theme's section tint shows through as its ground.
  background: vars.color.section,
  cursor: 'crosshair',
});

const focusFlash = keyframes({
  '0%': { backgroundColor: derived.primarySoft },
  '100%': { backgroundColor: 'transparent' },
});

globalStyle('.building-plan-focus', {
  animation: `${focusFlash} 1.5s ease`,
  outline: `2px solid ${vars.color.primary}`,
});
