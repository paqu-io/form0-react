import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildingPlan3dCamera } from 'form0-core';
import { pickMetaEntry } from '../canvas-adapters.js';
import { planText } from 'form0-core/building-plan/canvas';
import { canShow3d } from './use-view-3d-scene.js';

const { fit, zoomOf, zoomed, ZOOM } = buildingPlan3dCamera;

/** What a moved camera belongs to: the building, or one floor shown on its own. */
const placeOf = (view) => (view.floorsBelow ? 'building' : view.floorId);

/**
 * The 3D view's state for one canvas (Plan | Front | 3D, decided 2026-12-24): wherever the canvas
 * shows a room, that is the whole floor on the plan page and in a floor's entry, the room in a
 * room's entry and in the entry of anything in it, which is then drawn in the accent, the view
 * opening with its wall across the room. Off where the floor has no rooms, and in a browser
 * without WebGL. While on, it follows every canvas update (the entry's unsaved values included),
 * from core (`controller.view3d`). Every entry still opens as it did; the camera is the dialog's
 * own, kept while it is open.
 * @param {{
 *   controllerRef: { current: object | null },
 *   focus: { collection: string, id: string } | null,
 *   scope?: { roomId?: string } | null,
 *   hasRooms: boolean,
 *   buildingPlanMeta: object[],
 *   section: object,
 *   floorsBelow?: boolean | null,
 *   onEnter?: () => void,
 * }} options `focus`: the entry's own element (the room in a read-only record's); `hasRooms`:
 *   whether the floor shown has any, reported by the canvas; `floorsBelow`: the plan page, the
 *   floor in its building, with those below or without; `onEnter`: 3D turned on (the tools go back
 *   to Select)
 */
export function useView3d({
  controllerRef,
  focus,
  scope = null,
  hasRooms,
  buildingPlanMeta,
  section,
  floorsBelow = null,
  onEnter = () => {},
}) {
  const derived = useMemo(
    () => pickMetaEntry(buildingPlanMeta, section?.data_name)?.version === 2,
    [buildingPlanMeta, section]
  );
  const roomId = scope?.roomId || null;
  const element = focus && focus.collection !== 'rooms' ? focus : null;
  // The rooms first: a page rendered on a server and the browser's first render say the same.
  let unavailable = null;
  if (!derived || !hasRooms) unavailable = planText('plan.view.threeDNoRooms');
  else if (!canShow3d()) unavailable = planText('plan.view.threeDUnsupported');
  const [chosen, setChosen] = useState(false);
  const on = chosen && !unavailable;
  const [view, setView] = useState(null);
  useEffect(() => {
    const controller = controllerRef.current;
    if (!on || typeof controller?.view3d !== 'function') {
      setView(null);
      return undefined;
    }
    return controller.subscribe(() => setView(controller.view3d({ roomId, element, floorsBelow })));
  }, [on, roomId, element?.collection, element?.id, floorsBelow]);

  // The view fitted, at its opening angle, until the camera is moved; then it stays: in the
  // building over all its floors (another tab only shows another of them), else on that floor.
  const [moved, setMoved] = useState(null);
  const [box, setBox] = useState(null);
  const shown = on ? view : null;
  const camera = useMemo(() => {
    if (!shown || !box) return null;
    if (moved && moved.place === placeOf(shown)) return moved.camera;
    return fit(shown.bounds, box.width / box.height, shown.start);
  }, [shown, box, moved]);
  // Moves can come faster than React draws: each starts from the one before it.
  const latest = useRef(null);
  latest.current = shown && camera ? { place: placeOf(shown), camera } : null;
  const move = useCallback((change) => {
    if (!latest.current) return;
    latest.current = { ...latest.current, camera: change(latest.current.camera) };
    setMoved(latest.current);
  }, []);

  const setOn = useCallback(
    (next) => {
      if (next) onEnter();
      setChosen(next);
    },
    [onEnter]
  );
  const zoomBy = (factor) => move((current) => zoomed(current, factor, box.height));
  return {
    /** Why it can't be shown here, for the switch's tooltip; null when it can. */
    unavailable,
    on,
    setOn,
    view: shown,
    camera,
    /** Moves the camera: `move((camera) => camera)`. */
    move,
    /** The view's size, measured where it is drawn. */
    setBox,
    zoom: camera ? zoomOf(camera) : 1,
    zoomLimits: ZOOM,
    zoomIn: () => zoomBy(ZOOM.step),
    zoomOut: () => zoomBy(1 / ZOOM.step),
    fit: () => setMoved(null),
  };
}
