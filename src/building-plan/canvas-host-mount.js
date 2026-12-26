import { BuildingPlanCanvasController } from 'form0-core';
import { BuildingPlanCanvas } from './plan-canvas.js';
import { resolvePlanTheme } from './resolve-plan-theme.js';
import { planVars } from './plan-tokens.css.js';
import { pickMetaEntry } from './canvas-adapters.js';
import { doubleClickTarget } from './entry-chain.js';
import { DEFAULT_PLAN_LAYERS } from './plan-layers.jsx';

/**
 * Creating a plan canvas for `BuildingPlanCanvasHost` (moved out of `canvas-host.jsx`): core's
 * controller and the canvas (`plan-canvas.js`), wired to the host's state. Core makes version 2 plan
 * metadata only; without it nothing is mounted.
 */

// Magnetic alignment and edge auto-pan are always on (no toggle until the UI revamp).
const EDITING_POLICY = Object.freeze({
  snapping: true,
  edgeAutoPan: true,
  copyCustomAnswersAutomatically: true,
});
// The canvas shows room names only.
const LABEL_SETTINGS = Object.freeze({
  rooms: true,
  walls: false,
  doors: false,
  windows: false,
  columns: false,
  beams: false,
});

/**
 * Test pages only: a page that sets `globalThis.__FORM0_PLAN_CAPTURE__` to an object gets a
 * reader per open plan canvas in its `readers` (the last one opened last), each returning the
 * plan that canvas shows, unsaved entry work included, so a "Save state" button can keep it.
 * Nothing happens when the page doesn't ask.
 */
function capturePlan(controller, read) {
  const capture = globalThis.__FORM0_PLAN_CAPTURE__;
  if (!capture || typeof capture !== 'object') return;
  capture.readers = [...(capture.readers || []), read];
  const dispose = controller.dispose?.bind(controller);
  controller.dispose = () => {
    capture.readers = (capture.readers || []).filter((entry) => entry !== read);
    dispose?.();
  };
}

/**
 * @param {object} options
 * @param {HTMLElement} options.container the canvas's panel
 * @param {HTMLElement | null} options.host the host element, whose tokens theme the canvas
 * @param {object} options.section the BuildingPlanSection
 * @param {object[]} options.buildingPlanMeta
 * @param {object} options.repeatableState
 * @param {{ floorId: string | null, roomId: string | null }} options.scope
 * @param {string} options.mode
 * @param {boolean} options.locked
 * @param {boolean} [options.lockedSelection] true: a click selects on a locked canvas (core's
 *   `canvas-selection.js`; an option, off by default)
 * @param {boolean} [options.windowSwing] true: windows' sashes and arcs show, and their flip
 *   buttons (an option, off by default; windows, 2026-12-17)
 * @param {Record<string, { current: any }>} options.refs repeatableRef, repeatableApiRef,
 *   canvasRef, presentationRef, highlightRef, focusRef, findingMarkersRef, onSelectRef,
 *   layersRef (the Show menu's layers, step 2)
 * @param {Record<string, Function>} options.on setFloorTabs, setStatus, setActiveToolMode,
 *   setZoomLevel, setSelected (the selected element, core's `selection` report), setHasRooms
 *   (whether the floor shown has any, for 3D), reportProblems (the snapshot's problems to fix
 *   before saving, bands 4a)
 * @returns {{ controller: object, canvas: object } | null} null without version 2 plan metadata
 */
export function mountPlanCanvas({
  container,
  host,
  section,
  buildingPlanMeta,
  repeatableState,
  scope,
  mode,
  locked,
  lockedSelection = false,
  windowSwing = false,
  refs,
  on,
}) {
  const {
    repeatableRef,
    repeatableApiRef,
    canvasRef,
    presentationRef,
    highlightRef,
    focusRef,
    findingMarkersRef,
    onSelectRef,
    layersRef,
    questionDockRef,
  } = refs;
  const { setFloorTabs, setStatus, setActiveToolMode, setZoomLevel, setSelected } = on;
  const { setHasRooms, reportProblems } = on;
  const metaEntry = pickMetaEntry(buildingPlanMeta, section.data_name);
  if (metaEntry?.version !== 2) return null;
  repeatableRef.current = repeatableState;

  // Issues go to the canvas, which keeps them with the gesture that caused them; any reported
  // before the canvas exists are handed over once it does.
  let canvas = null;
  let earlyIssues = null;
  const controller = new BuildingPlanCanvasController({
    meta: metaEntry,
    managedTransactions: true,
    editingPolicy: EDITING_POLICY,
    // The floor or room this entry is about: shown (F1), and edited there; none, the plan page.
    scope: scope || {},
    // The plan's language and units from the start, for its own session (G33); the canvas keeps
    // them current (`setPresentation`).
    locale: presentationRef.current?.locale,
    measurementSystem: presentationRef.current?.measurementSystem,
    // The door cut, core's question (G34): asked docked on this canvas, the edit shown done.
    confirmOpeningRemoval: async (question) => {
      const ask = repeatableApiRef.current.askQuestion;
      if (typeof ask !== 'function')
        return globalThis.confirm?.(`${question.title}\n\n${question.message}`) === true;
      const reply = await ask({ ...question, askedFrom: questionDockRef?.current ?? null });
      return reply?.value === 'remove-openings';
    },
    readRecord: () => ({ values: {}, repeatable: repeatableRef.current }),
    writeRecord: (record, command) =>
      repeatableApiRef.current.writeBuildingPlan?.(record, command) ?? false,
    // A double-click: on a Floor canvas or the plan page, rooms only (2026-11-22). One the
    // entry can't open says where it opens (2026-11-26); one in Front opens on Front.
    focusRow: (path) => {
      const view = canvas?.openingFrom || null;
      const result = repeatableApiRef.current.focusRow?.(doubleClickTarget(path, mode), {
        view,
      });
      if (result?.elsewhere) canvas?.showHint?.('plan.status.openElsewhere', result.elsewhere);
    },
    reportIssues: (issues) => {
      if (canvas) canvas.showIssues(issues);
      else earlyIssues = issues;
    },
    readOnly: () => canvasRef.current?.readOnly || mode === 'parent',
  });

  capturePlan(controller, () => ({ values: {}, repeatable: repeatableRef.current }));
  // Problems to fix before saving (bands 4a), from every snapshot (previews too).
  controller.subscribe((view) => {
    reportProblems?.(view.problems || []);
    setHasRooms?.(view.rooms.length > 0);
  });

  canvas = new BuildingPlanCanvas({
    presentation: presentationRef.current,
    container,
    controller,
    labelSettings: LABEL_SETTINGS,
    readOnly: locked, // Disable canvas interactions in view mode and in view-only entries
    lockedSelection: lockedSelection === true,
    windowSwing: windowSwing === true,
  });
  if (earlyIssues) canvas.showIssues(earlyIssues);
  canvas.setTheme(resolvePlanTheme(host, planVars));
  canvas.setHighlight(highlightRef.current || null);
  canvas.setFocus(focusRef.current || null);
  canvas.setFindingMarkers(findingMarkersRef.current);
  canvas.setLayers(layersRef?.current || DEFAULT_PLAN_LAYERS);

  // What the plan tells, now and from now on, to the host's state.
  canvas.on('floors', setFloorTabs);
  canvas.on('status', (hint) => setStatus((current) => ({ ...current, ...hint })));
  canvas.on('messages', (refused) => setStatus((current) => ({ ...current, ...refused })));
  canvas.on('selection', (selection) => {
    onSelectRef.current?.(selection);
    setSelected?.(selection);
  });
  canvas.on('tool', setActiveToolMode);
  canvas.on('zoom', setZoomLevel);

  return { controller, canvas };
}
