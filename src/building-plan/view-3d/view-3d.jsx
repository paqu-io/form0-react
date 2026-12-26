import React, { useLayoutEffect, useRef, useState } from 'react';
import { buildingPlan3dCamera } from 'form0-core';
import { useThemeClass } from '../../theme-context.jsx';
import { planText } from 'form0-core/building-plan/canvas';
import { cursorStyle } from '../cursor-images.js';
import { useBoxSize } from '../use-box-size.js';
import { useView3dGestures } from './use-view-3d-gestures.js';
import { useView3dScene } from './use-view-3d-scene.js';
import { view3dBase } from './view-3d-colors.js';
import * as styles from './view-3d.css.js';

/**
 * The read-only 3D view of a room or a floor (2026-12-24), over the plan canvas in its place, from
 * core's view (`controller.view3d`). The renderer draws the solids; the names lie over them as
 * ordinary text, placed by core's camera: the rooms', the walls and columns of unknown height, and
 * the entry's own element in the accent.
 * @param {{
 *   view: object,
 *   camera: object | null,
 *   onMove: (change: (camera: object) => object) => void,
 *   onBox: (box: { width: number, height: number }) => void,
 * }} props `camera`: null until `onBox` has told the view's size
 */
export function View3d({ view, camera, onMove, onBox }) {
  const rootRef = useRef(null);
  const box = useBoxSize(rootRef);
  useLayoutEffect(() => onBox(box), [box, onBox]);
  // The colours are read again when the form's theme changes.
  const themeClass = useThemeClass();
  const [base, setBase] = useState(null);
  useLayoutEffect(() => setBase(view3dBase(rootRef.current)), [themeClass]);
  const { held, handlers } = useView3dGestures(rootRef, onMove);
  return (
    <div
      ref={rootRef}
      className={styles.root}
      style={{ cursor: cursorStyle(held ? 'grabbing' : 'grab') }}
      role="img"
      aria-label={planText('plan.view3d.label')}
      {...handlers}
    >
      {camera && base && <Drawing {...{ view, base, camera, box }} />}
    </div>
  );
}

function Drawing({ view, base, camera, box }) {
  const hostRef = useRef(null);
  const state = useView3dScene(hostRef, { view, base, camera, box });
  return (
    <>
      <div ref={hostRef} className={styles.scene} data-scene={state} />
      {state === 'ready' && <Names labels={view.labels} camera={camera} box={box} />}
      {state !== 'ready' && (
        <p className={styles.note3d[state]}>{planText(`plan.view3d.${state}`)}</p>
      )}
    </>
  );
}

function Names({ labels, camera, box }) {
  return labels.map(({ kind, id, text, at }) => {
    const place = buildingPlan3dCamera.projected(camera, at, box.width, box.height);
    if (!place) return null;
    // A room's name in the middle of its floor; the others over what they name.
    const over = kind === 'room' ? '-50%' : '-130%';
    const [x, y] = [place.x.toFixed(1), place.y.toFixed(1)];
    return (
      <span
        key={`${kind}:${id}`}
        className={styles.name[kind]}
        data-name={kind}
        style={{ transform: `translate(${x}px, ${y}px) translate(-50%, ${over})` }}
      >
        {kind === 'height_unknown' ? planText('plan.view3d.heightUnknown', { name: text }) : text}
      </span>
    );
  });
}
