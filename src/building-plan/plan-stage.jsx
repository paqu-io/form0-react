import React, { useCallback } from 'react';
import { PlanStatus } from './plan-status.jsx';
import { ZoomControls } from './zoom-controls.jsx';
import { formatLength } from 'form0-core/building-plan/canvas';
import { planText } from './plan-text.js';
import { FrontView } from './front/front-view.jsx';
import { FRONT_ZOOM } from './front/front-camera.js';
import { View3d } from './view-3d/view-3d.jsx';
import { view3dNote } from './view-3d/view-3d-note.js';
import { LengthField } from './length-field.jsx';
import { OpeningFlipButtons } from './opening-flip-buttons.jsx';

/** Opens a part's entry from Front: the canvas marks the double-click's view while it runs. */
function openFromFront(canvasRef, controllerRef, ref) {
  const canvas = canvasRef.current;
  if (canvas) canvas.openingFrom = 'front';
  try {
    controllerRef.current?.focus?.(ref.collection, ref.id);
  } finally {
    if (canvas) canvas.openingFrom = null;
  }
}

const touch = () => globalThis.matchMedia?.('(pointer: coarse)')?.matches === true;

/**
 * The plan canvas's panel with what lies over it (moved out of `canvas-host.jsx`): the front view
 * in Front (A2) or the 3D view (2026-12-24), the canvas kept under it, hidden, so the plan keeps
 * its zoom; the status line; the zoom pill, Front's or 3D's own zoom while it shows.
 * @param {{
 *   containerRef: { current: HTMLElement | null },
 *   canvasRef: { current: object | null },
 *   controllerRef: { current: object | null },
 *   front: ReturnType<typeof import('./front/use-front-view.js').useFrontView>,
 *   view3d: ReturnType<typeof import('./view-3d/use-view-3d.js').useView3d>,
 *   status: object,
 *   zoomLevel: number,
 *   tools: ReturnType<typeof import('./use-plan-tools.js').usePlanTools>,
 *   presentation: object,
 *   selection: { collection: string, id: string } | null,
 *   markers: Array<Array<{ key: string, index: number }>>,
 *   access?: 'view' | 'read' | null,
 *   windowSwing?: boolean,
 * }} props `zoomLevel`, `tools`: the plan's zoom and the zoom pill's handlers for it; `access`:
 *   a canvas that edits nothing, said first in the status line; `windowSwing`: windows' marks in
 *   Front (`FormRenderer`'s `buildingPlanWindowSwing`)
 */
export function PlanStage({
  containerRef,
  canvasRef,
  controllerRef,
  front,
  view3d,
  status,
  zoomLevel,
  tools,
  presentation,
  selection,
  markers,
  access = null,
  windowSwing = false,
}) {
  const format = useCallback((metres) => formatLength(metres, presentation), [presentation]);
  const view = front.view;
  // Front always shows lengths: the status line says their unit.
  const lengthsNote =
    presentation?.unitFor?.() === 'ft' ? 'plan.status.lengthsNote.ft' : 'plan.status.lengthsNote.m';
  const frontHint =
    view && !status.hintParams && (front.step ? 'plan.status.frontSteps' : 'plan.status.view');
  const solid = view3d.view;
  // 3D's own line: how to move, then once what isn't drawn.
  const line = solid
    ? {
        hintKey: touch() ? 'plan.status.view3dTouch' : 'plan.status.view3d',
        note: view3dNote(solid),
      }
    : {
        // Front edits nothing: its own hint over the plan tool's (a room's entry steps, A3).
        hintKey: frontHint || status.hintKey,
        hintParams: status.hintParams,
        // A hint naming elements stands alone, as the canvas drops its note under a hint.
        noteKey: view && !status.hintParams ? lengthsNote : status.noteKey,
      };
  return (
    <>
      <div
        className="building-plan-canvas-stage"
        data-view={solid ? '3d' : view ? 'front' : 'plan'}
      >
        <div ref={containerRef} className="building-plan-canvas-panel" />
        {/* A length typed on the plan (step 4): its field over its pill. */}
        <LengthField containerRef={containerRef} canvasRef={canvasRef} />
        {/* A selected door's flip buttons (door swing, control (a)); none in Front or 3D. */}
        <OpeningFlipButtons
          containerRef={containerRef}
          canvasRef={canvasRef}
          hidden={Boolean(view || solid)}
        />
        {view && (
          <FrontView
            view={view}
            camera={front.camera}
            onCamera={front.setCamera}
            selection={selection}
            markers={markers}
            format={format}
            // A double-click opens a part's entry as on the plan, on Front (every dialog on the
            // way too, 2026-11-26); a click selects it.
            onOpen={(ref) => openFromFront(canvasRef, controllerRef, ref)}
            onPick={(ref) =>
              canvasRef.current?.pickElement?.(ref && { collection: ref.collection, id: ref.id })
            }
            position={front.position}
            lit={front.lit}
            onStep={front.step}
            onShow={front.show}
            subject={front.subject}
            windowSwing={windowSwing}
          />
        )}
        {solid && (
          <View3d view={solid} camera={view3d.camera} onMove={view3d.move} onBox={view3d.setBox} />
        )}
      </div>
      <PlanStatus
        access={access}
        {...line}
        messages={status.messages}
        index={status.index}
        codes={status.codes}
        onStep={() => canvasRef.current?.showMessage(status.index + 1)}
        onDismiss={() => canvasRef.current?.dismissMessages()}
      />
      {solid ? (
        <ZoomControls
          zoomLevel={view3d.zoom}
          onZoomIn={view3d.zoomIn}
          onZoomOut={view3d.zoomOut}
          onReset={view3d.fit}
          limits={view3d.zoomLimits}
          fitLabel={planText('plan.zoom.fitFront')}
        />
      ) : view ? (
        <ZoomControls
          zoomLevel={front.camera.zoom}
          onZoomIn={front.zoomIn}
          onZoomOut={front.zoomOut}
          onReset={front.fit}
          limits={FRONT_ZOOM}
          fitLabel={planText('plan.zoom.fitFront')}
        />
      ) : (
        <ZoomControls
          zoomLevel={zoomLevel}
          onZoomIn={tools.handleZoomIn}
          onZoomOut={tools.handleZoomOut}
          onReset={tools.handleZoomReset}
        />
      )}
    </>
  );
}
