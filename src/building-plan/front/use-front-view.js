import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FRONT_FIT,
  FRONT_ZOOM,
  frontAbout,
  frontNext,
  frontShows,
  frontStart,
  frontWalls,
  frontZoomed,
  opensOnFront,
} from 'form0-core/building-plan/canvas/internals';
import { pickMetaEntry } from '../canvas-adapters.js';
import { isPlanShortcutEvent } from '../plan-shortcuts.js';
import { ownsPlanKeyboard } from '../plan-keyboard.js';

/** The element's snapshot entry: its row (`wallId`) and its name. */
const entryOf = (snapshot, element) =>
  snapshot?.[element.collection]?.find?.((entry) => entry.id === element.id) || null;

/**
 * The Plan | Front switch's state for one canvas (A2, decided 2026-11-26). Front shows the wall
 * row of a wall's entry (its `focus`), or, in a room's entry (A3), one of the room's rows at a
 * time: at first the wall selected on the plan, or the one what is selected is on, if it is the
 * room's, else its Walls list's first row; the wall line's arrows and Alt+Shift+←/→ step through
 * the room's rows (free walls included), round from the last to the first, and a click on a wall on
 * the mini-map shows it. Showing a wall selects it on the plan, as a click there does, so its row
 * is marked in the Walls list; the zoom is kept and the view re-centred. An element's entry (A4: a
 * door's, a window's, a wall beam's or a band's) shows its wall row, the element its `subject`.
 * Elsewhere the switch stays on Plan, disabled. Per dialog: wall beams and bands open on Front,
 * every other entry on Plan. While on, the view follows every canvas update (the entry's unsaved
 * values included), from core (`controller.frontView`); which wall it is about is core's rule too
 * (`frontAbout`). Its zoom and pan are its own and kept while the dialog is open, so the plan keeps
 * its zoom too.
 * @param {{
 *   controllerRef: { current: object | null },
 *   canvasRef: { current: object | null },
 *   focus: { collection: string, id: string } | null,
 *   scope?: { roomId?: string } | null,
 *   selected?: { collection: string, id: string } | null,
 *   highlight?: { collection: string, id: string } | null,
 *   buildingPlanMeta: object[],
 *   section: object,
 *   onEnter?: () => void,
 *   initialView?: 'front' | null,
 * }} options `focus`: the entry's own element (none in a room's entry, which edits the plan; the
 *   room in a read-only record's); `scope`: the canvas's (a room's entry: its room);
 *   `selected`: the plan's selected element; `highlight`: a hovered list row's (a Walls row lights
 *   its wall on the mini-map, 2026-11-26); `onEnter`: Front turned on (the tools go back to
 *   Select); `initialView`: 'front' for a dialog opened by a double-click in Front (2026-11-26),
 *   which opens on Front where it has it
 */
export function useFrontView({
  controllerRef,
  canvasRef,
  focus,
  scope = null,
  selected = null,
  highlight = null,
  buildingPlanMeta,
  section,
  onEnter = () => {},
  initialView = null,
}) {
  const derived = useMemo(
    () => pickMetaEntry(buildingPlanMeta, section?.data_name)?.version === 2,
    [buildingPlanMeta, section]
  );
  const about = (derived && frontAbout(focus, scope)) || {};
  const { wallId: wallFace = null, element = null, roomId = null } = about;
  const [stepped, setStepped] = useState(null);
  const faceId = wallFace || (roomId ? stepped : null);
  const [chosen, setChosen] = useState(false);
  const on = chosen && Boolean(faceId || element);
  const [view, setView] = useState(null);
  const [subjectName, setSubjectName] = useState('');
  const [camera, setCamera] = useState(FRONT_FIT);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!on || typeof controller?.frontView !== 'function') {
      setView(null);
      return undefined;
    }
    return controller.subscribe((snapshot) => {
      const entry = element && entryOf(snapshot, element);
      if (element) setSubjectName(entry?.displayLabel || '');
      const face = element ? entry?.wallId : faceId;
      const next = face ? controller.frontView(face) : null;
      // A row gone (undone, removed): back to the list's first.
      if (!next && roomId) setStepped(frontWalls(snapshot?.walls, roomId)[0]?.id || null);
      else setView(next);
    });
  }, [on, faceId, roomId, element?.collection, element?.id]);

  const setOn = useCallback(
    (next) => {
      if (next && roomId)
        setStepped(frontStart(controllerRef.current?.getSnapshot?.(), roomId, selected));
      if (next) onEnter();
      setChosen(next);
    },
    [roomId, selected, onEnter]
  );

  // Opened by a double-click in Front, or a wall beam's or band's entry (A4): on Front at once,
  // where this canvas has it.
  const started = useRef(false);
  const available = Boolean(wallFace || roomId || element);
  const startsOnFront = initialView === 'front' || opensOnFront(element);
  useEffect(() => {
    if (started.current || !startsOnFront || !available) return;
    started.current = true;
    setOn(true);
  }, [available, startsOnFront, setOn]);

  const shown = on ? view : null;
  const rows = roomId && shown?.rows?.length ? shown.rows : null;
  const index = rows ? rows.findIndex((row) => row.faceId === shown.faceId) : 0;
  const show = useCallback(
    (id) => {
      setStepped(id);
      setCamera((current) => ({ zoom: current.zoom, pan: { x: 0, y: 0 } }));
      canvasRef.current?.select({ collection: 'walls', id });
    },
    [canvasRef]
  );
  const step = rows ? (by) => show(frontNext(rows, shown.faceId, by)) : null;

  // Alt+Shift+← / → step through the rows, in the top dialog's plan only.
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!rows || typeof window === 'undefined') return undefined;
    const onKeyDown = (event) => {
      if (!isPlanShortcutEvent(event)) return;
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.code || event.key];
      if (!by || !ownsPlanKeyboard(canvasRef.current?.canvas)) return;
      event.preventDefault();
      event.stopPropagation();
      stepRef.current?.(by);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [Boolean(rows)]);

  const zoomBy = useCallback((factor) => setCamera((current) => frontZoomed(current, factor)), []);
  return {
    available,
    on,
    setOn,
    view: shown,
    camera,
    setCamera,
    zoomIn: () => zoomBy(FRONT_ZOOM.step),
    zoomOut: () => zoomBy(1 / FRONT_ZOOM.step),
    fit: () => setCamera(FRONT_FIT),
    /** An element's entry's element (A4), drawn in the accent; its name for when Front can't. */
    subject: element ? { collection: element.collection, id: element.id, name: subjectName } : null,
    /** The wall a hovered Walls row names, lit on the mini-map. */
    lit: highlight?.collection === 'walls' ? highlight.id : null,
    /** The wall line's "n of N" (1 of 1 outside a room's entry). */
    position: rows ? { index: index + 1, total: rows.length } : { index: 1, total: 1 },
    /** Steps by ±1 through the room's rows; null where Front doesn't step. */
    step,
    /** Shows one of the room's rows (a click on the mini-map); null where Front doesn't step. */
    show: rows ? show : null,
    /** Whether the view shows the element at an index path (an issue's). */
    shows: (path) => Boolean(shown && frontShows(shown, path)),
  };
}
