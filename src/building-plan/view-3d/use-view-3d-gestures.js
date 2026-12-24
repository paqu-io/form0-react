import { useEffect, useRef, useState } from 'react';
import { buildingPlan3dCamera } from 'form0-core';
import { isPlanShortcutEvent } from '../plan-shortcuts.js';
import { ownsPlanKeyboard } from '../plan-keyboard.js';

const { turned, panned, zoomed } = buildingPlan3dCamera;
const WHEEL = 0.002; // as the plan canvas and Front
// Alt+Shift+arrows, in degrees: the eye goes the arrow's way.
const KEYS = { ArrowLeft: [15, 0], ArrowRight: [-15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] };

/** The middle of the pointers down, and how far apart the first two are. */
function gripOf(pointers) {
  const all = [...pointers.values()];
  const middle = (key) => all.reduce((sum, pointer) => sum + pointer[key], 0) / all.length;
  const gap = all.length > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0;
  return { x: middle('x'), y: middle('y'), gap };
}

/**
 * The 3D view's gestures (decided 2026-12-24): a drag turns and tilts, Shift-drag or the middle
 * button pans, the wheel zooms about the pointer; on a touch screen one finger turns, two pan and
 * pinch; Alt+Shift+arrows turn and tilt, in the top dialog's plan only.
 * @param {{ current: HTMLElement | null }} rootRef
 * @param {(change: (camera: object) => object) => void} move
 * @returns {{ held: 'turn' | 'pan' | null, handlers: object }}
 */
export function useView3dGestures(rootRef, move) {
  const pointers = useRef(new Map());
  const [held, setHeld] = useState(null);

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return undefined;
    // A listener of its own: React's is passive.
    const onWheel = (event) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      const factor = Math.exp(-event.deltaY * WHEEL);
      move((camera) => zoomed(camera, factor, element.clientHeight || 1, x, y));
    };
    const onKeyDown = (event) => {
      if (!isPlanShortcutEvent(event)) return;
      const by = KEYS[event.code || event.key];
      if (!by || !ownsPlanKeyboard(element)) return;
      event.preventDefault();
      event.stopPropagation();
      move((camera) => turned(camera, ...by, 180)); // half a turn over the height: one a degree
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      element.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [rootRef, move]);

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button > 1) return;
    const pan = event.button === 1 || event.shiftKey;
    if (pan) event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY, pan });
    setHeld(pan || pointers.current.size > 1 ? 'pan' : 'turn');
  };
  const onPointerMove = (event) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const before = gripOf(pointers.current);
    pointers.current.set(event.pointerId, { ...last, x: event.clientX, y: event.clientY });
    const now = gripOf(pointers.current);
    const rect = event.currentTarget.getBoundingClientRect();
    const height = rect.height || 1;
    const by = [now.x - before.x, now.y - before.y, height];
    if (pointers.current.size > 1) {
      const x = now.x - rect.left - rect.width / 2;
      const y = now.y - rect.top - rect.height / 2;
      const pinch = before.gap > 0 ? now.gap / before.gap : 1;
      move((camera) => zoomed(panned(camera, ...by), pinch, height, x, y));
    } else move((camera) => (last.pan ? panned : turned)(camera, ...by));
  };
  const onPointerUp = (event) => {
    if (!pointers.current.delete(event.pointerId)) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    const left = [...pointers.current.values()][0];
    setHeld(left ? (left.pan ? 'pan' : 'turn') : null);
  };
  return {
    held,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
