import {
  BUILDING_PLAN_ZOOM_LIMITS,
  buildingPlanFittedLabel,
  createBuildingPlanPresentation,
  groupBuildingPlanIssues,
} from 'form0-core';
import { DEFAULT_PLAN_THEME } from '../draw/plan-theme.js';
import {
  closeQuestion,
  drawQuestion,
  frameQuestion,
  openQuestion,
  questionPointer,
} from './question-mode.js';
import { stopViewMotion } from './view-motion.js';
import { drawFindingMarkers, elementAtPath, findingMarkerAnchors } from '../draw/issue-markers.js';
import {
  drawRefusalMarks,
  refusalArrowStart,
  refusalGhost,
  refusalOutlines,
} from '../draw/refusal-marks.js';
import { drawGrid as drawPlanGrid } from '../draw/grid.js';
import { NO_SCOPE, OUT, levelTheme, scopeLevels } from '../draw/scope-levels.js';
import {
  drawWallBeams,
  shownWallBeams,
  wallBeamLines,
  wallBeamNameAt,
} from '../draw/wall-beams.js';
import { drawWallFootprints } from '../draw/walls.js';
import { nameAboveLine, nameBeside, nameToward } from '../draw/selection-name.js';
import { OPENING_STEP_M, snapOpeningRatios } from '../opening-snap.js';
import { columnRatios, snapColumnCentre } from '../column-placement.js';
import {
  beamDragLengths,
  beamOutlineAt,
  beamPreview,
  snapBeamEnd,
  snapBeamMove,
} from '../beam-placement.js';
import { markFromClick } from '../insertion-mark.js';
import { handleWalls, litWallPoints, openingWallAt, pickWall } from '../wall-pick.js';
import { columnStretch, keepInStretch } from '../opening-clear.js';
import { addPlanElement } from '../add-elements.js';
import { drawInsertionMark } from '../draw/insertion-mark.js';
import { freeWallSide } from '../free-wall-side.js';
import { planText } from '../plan-text.js';
import { dragCursor, hoverCursor } from '../canvas-cursors.js';
import { cursorStyle } from '../cursor-images.js';
import { ownsPlanKeyboard } from '../plan-keyboard.js';
import { DIMENSION_OFFSET, drawDimensions, formatLength } from '../draw/dimensions.js';
import { PILL_HEIGHT } from '../draw/dimension-layout.js';
import { changedSides, draftRoomLengths, openingChain } from '../drag-lengths.js';
import { roomLengths, roomTooSmall } from '../room-lengths.js';
import {
  columnDragClearances,
  columnRestLengths,
  freeWallChainLengths,
  freeWallOpeningDragChain,
  linearDragClearances,
  linearRestLengths,
} from '../element-lengths.js';
import { afterLengthsDrawn, cancelLengthEdit, lengthHover, lengthPress } from '../length-typing.js';
import { updateLengthTip } from '../length-tip.js';
import {
  cancelColumnCorner,
  columnCornerAt,
  columnCornerHandles,
  columnCornerKeys,
  columnCornerLengths,
  dragColumnCorner,
  endColumnCorner,
  startColumnCorner,
} from '../column-corners.js';
import { changedSince, shownReadOnly } from '../length-pills.js';
import { elementSlopeFor, roomSlopeFor, slopeFades, slopeShownKey } from '../slope-lengths.js';
import { drawSlopeTriangle } from '../draw/slope-triangle.js';
import {
  afterSplitDrawn,
  cancelSplit,
  placeSplit,
  splitAtOnce,
  splitLengths,
  steppedPlacement,
} from '../split-typing.js';
import {
  afterDrawDrawn,
  cancelDraw,
  finishDraw,
  pointDraw,
  releasedAsClick,
  startLineDraw,
  startRoomDraw,
} from '../draw-typing.js';
import { drawPointer, wallDraftLengths } from '../draw-targets.js';
import { freeMoveKey, freeMoveRunning, movePoint } from '../move-one-way.js';
import { freeWallHalfWidth, runLength, splitPointLengths } from '../content-lengths.js';
import { drawFloorBelow } from '../draw/floor-below.js';
import { drawGuides } from '../draw/guides.js';
import {
  HIGHLIGHT_FIELDS,
  applyMarks,
  lockedCursor,
  lockedPress,
  pickElement,
  picksOn,
  releaseLockedPress,
  setMarks,
} from '../canvas-selection.js';
import { clipInside, clipOutside, drawPlasterBands, plasterBands } from '../draw/plaster-bands.js';
import { plasterLabel } from '../plaster-values.js';
import {
  COLUMN_GRIP_RADIUS,
  PIN_BADGE_RADIUS,
  WALL_GRIP_RADIUS,
  drawCapsule,
  drawGrip,
  drawHandle,
  drawPinBadge,
  quarterAlong,
} from '../draw/handles.js';
import {
  drawBeamSymbol,
  drawColumnSymbol,
  drawDoorSymbol,
  drawPlanLabel,
  drawWindowSymbol,
} from '../draw/symbols.js';
import { reportOpeningFlips } from '../opening-flips.js';
const MODE_SELECT = 'select';
const MODE_DRAW_ROOM = 'draw-room';
const MODE_DRAW_WALL = 'draw-wall';
const MODE_DRAW_DOOR = 'draw-door';
const MODE_DRAW_WINDOW = 'draw-window';
const MODE_DRAW_COLUMN = 'draw-column';
const MODE_DRAW_BEAM = 'draw-beam';
/** The tools that draw by typing too (4g: TD1). */
const DRAW_TYPED_MODES = [MODE_DRAW_ROOM, MODE_DRAW_WALL, MODE_DRAW_BEAM];
// The pointer over a faded element, outside the room in scope (1e, V1): a plain arrow.
const FADED_HOVER = Object.freeze({ type: 'faded' });
// Hovers that draw what is under the pointer hot: handles fill, grips tint (3-H1).
const HOT_HOVERS = new Set([
  'length',
  'length-end',
  'corner',
  'wall-handle',
  'wall-grip',
  'column',
  'column-corner',
  'beam-handle',
  'opening-handle',
]);

// Canvas units per metre: at 100% zoom a metre is 100 px, so a 1,000 to 1,500 px canvas shows 10
// to 15 m, a usual floor plan. Labels, handles and pointer tolerances are in canvas units, so
// they keep their screen size at 100%; geometry is in metres throughout.
const DEFAULT_GRID_SIZE = 100;
// The furthest fitting zooms in (250%: a small room doesn't fill the canvas with its walls).
const FIT_MAX_ZOOM = 2.5;
const FIT_MARGIN_PX = 48;
const SNAP_RADIUS = 10;
// Handle sizes and hit distances are screen pixels: `px()` turns them into canvas units, so they
// keep their size at any zoom.
const WALL_HIT_TOLERANCE = 6;
const ROOM_HANDLE_SIZE = 8;
const ROOM_HANDLE_HIT_SIZE = 16;
const WALL_HANDLE_HIT_RADIUS = 8;
const OPENING_HIT_TOLERANCE = 12;
// How far from an opening's or a beam's handle a press takes it (drawn by `draw/handles.js`).
const OPENING_HANDLE_RADIUS = 10;
// An opening is hit anywhere on its band through the wall, or this close to it.
const OPENING_REACH = 6;
// How far into the room a dragged opening's chain of lengths stands off its side (3-L3).
const OPENING_CHAIN_OFFSET = 26;
const DOOR_LINE_WIDTH = 6;
const WINDOW_LINE_WIDTH = 6;
const LABEL_FONT_SIZE = 12;
// Room names are the plan's main labels: a little larger than wall, opening and element names.
const ROOM_LABEL_FONT_SIZE = 14;
const labelFont = (scale = 1, size = LABEL_FONT_SIZE) =>
  `600 ${size * scale}px Inter, system-ui, sans-serif`;
const LABEL_PADDING_X = 6;
const LABEL_PADDING_Y = 4;
const STRUCTURAL_SNAP_TOLERANCE = 14;
// A new door's or window's heights come from core (the bands on its wall, bands unit 5).
const DEFAULT_DOOR_WIDTH_M = 0.9;
const DEFAULT_WINDOW_WIDTH_M = 1.2;
const DEFAULT_COLUMN_WIDTH_M = 0.3;
const DEFAULT_COLUMN_HEIGHT_M = 0.3;
const DEFAULT_COLUMN_VERTICAL_HEIGHT_M = 3;
const DEFAULT_BEAM_WIDTH_M = 0.15;
const DEFAULT_BEAM_HEIGHT_M = 0.3;
const MIN_OPENING_RATIO = 0.05;
const ROUND_DECIMALS = 3;

// Zoom configuration
const { min: MIN_ZOOM, max: MAX_ZOOM } = BUILDING_PLAN_ZOOM_LIMITS;
// Multiplicative, so each click is proportionate across the whole zoom range.
const ZOOM_STEP = 1.25;
const ZOOM_WHEEL_SENSITIVITY = 0.002;

const DEFAULT_LABEL_SETTINGS = {
  rooms: true,
  walls: true,
  doors: true,
  windows: true,
  columns: true,
  beams: true,
};

const CAPABILITY_DEFAULTS = {
  canMove: false,
  canMoveRoom: false,
  canMoveStructural: false,
  canResize: false,
  canDrawFloor: false,
  canDrawRoom: false,
  canDrawWall: false,
  canDrawColumn: false,
  canDrawBeam: false,
  canDrawDoor: false,
  canDrawWindow: false,
};

function getCapabilities(controller) {
  if (controller && controller.toolbarState && typeof controller.toolbarState === 'object') {
    return { ...CAPABILITY_DEFAULTS, ...controller.toolbarState };
  }
  return { ...CAPABILITY_DEFAULTS };
}

/** A corner's key among the hot handles (3-H1): its room and its vertex. */
function cornerKey(corner) {
  return `corner:${corner.roomId}:${corner.id}`;
}

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function clonePoints(points = []) {
  return Array.isArray(points) ? points.map((point) => ({ ...point })) : [];
}

function pointToSegmentDistance(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return distance(point, a);

  const t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy);
  if (t < 0) return distance(point, a);
  if (t > 1) return distance(point, b);
  return distance(point, { x: a.x + t * dx, y: a.y + t * dy });
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function projectScalarToSegment(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return 0;
  return ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq;
}

function getSegmentPoints(points = [], segmentIndex = 0) {
  if (!Array.isArray(points) || points.length < 2) {
    return null;
  }
  const index = clamp(segmentIndex, 0, points.length - 2);
  const start = points[index];
  const end = points[index + 1];
  if (!start || !end) {
    return null;
  }
  return { start, end };
}

function lengthToMeters(length, gridSize = DEFAULT_GRID_SIZE) {
  if (!Number.isFinite(length) || !Number.isFinite(gridSize) || gridSize === 0) {
    return 0;
  }
  return length / gridSize;
}

function metersToLength(meters, gridSize = DEFAULT_GRID_SIZE) {
  if (!Number.isFinite(meters)) return 0;
  return meters * gridSize;
}

function clampPointToRoom(point, rect) {
  if (!rect) return { x: point.x, y: point.y };
  return {
    x: clamp(point.x, rect.x, rect.x + rect.width),
    y: clamp(point.y, rect.y, rect.y + rect.height),
  };
}

function pointInRect(point, rect) {
  if (!rect) return false;
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function pointInRoom(point, room) {
  const vertices = room.previewRect ? null : room.vertices;
  if (!vertices?.length) return pointInRect(point, room.previewRect || room.rect);
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i],
      b = vertices[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

function inflateRect(rect, amount) {
  return {
    x: rect.x - amount,
    y: rect.y - amount,
    width: rect.width + amount * 2,
    height: rect.height + amount * 2,
  };
}

function roundCoordinate(value, decimals = ROUND_DECIMALS) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function roundPointValues(point, decimals = ROUND_DECIMALS) {
  if (!point) return { x: 0, y: 0 };
  return {
    x: roundCoordinate(point.x, decimals),
    y: roundCoordinate(point.y, decimals),
  };
}

function roundRectValues(rect, decimals = ROUND_DECIMALS) {
  if (!rect) return null;
  return {
    x: roundCoordinate(rect.x, decimals),
    y: roundCoordinate(rect.y, decimals),
    width: roundCoordinate(rect.width, decimals),
    height: roundCoordinate(rect.height, decimals),
  };
}

function roundPoints(points, decimals = ROUND_DECIMALS) {
  return Array.isArray(points) ? points.map((point) => roundPointValues(point, decimals)) : [];
}

// The canvas last touched: Esc dismisses its refusal, and no other canvas's (a plan page under a
// dialog keeps its own message).
let activeCanvas = null;

export class BuildingPlanCanvas {
  constructor({
    container,
    controller,
    labelSettings = {},
    presentation,
    externalToolbar = false,
    readOnly = false,
    onFloorTabs = null,
    onStatus = null,
    onMessages = null,
  }) {
    this.container = container;
    // With an external toolbar the host draws the floor tabs from this report.
    this.onFloorTabs = typeof onFloorTabs === 'function' ? onFloorTabs : null;
    // ...and the status line: the tool's hint (onStatus) and an edit core refused (onMessages).
    this.onStatus = typeof onStatus === 'function' ? onStatus : null;
    this.onMessages = typeof onMessages === 'function' ? onMessages : null;
    // A refused edit (1e): its messages, the one shown, and where the gesture would have put the
    // element (the ghost of the running gesture, and the one kept with the messages).
    this.messages = [];
    this.messageIndex = 0;
    this.gestureGhost = null;
    this.messageGhost = null;
    // Rows with validation findings, marked on their elements (1e, M2): index paths.
    this.findingMarkers = [];
    this.controller = controller;
    this.presentation = presentation || createBuildingPlanPresentation();
    // The step drags land on, from the plan's units (4c); the door question's language (G33).
    this.controller?.setMeasurementSystem?.(this.presentation.measurementSystem);
    this.controller?.setLocale?.(this.presentation.locale);
    this.labelSettings = { ...DEFAULT_LABEL_SETTINGS, ...labelSettings };
    this.externalToolbar = externalToolbar;
    this.readOnly = readOnly;

    this.mode = MODE_SELECT;
    // An element marked from outside (a view-only entry, a hovered list row): { collection, id }.
    this.highlight = null;
    // The entry's own element (1e, V1), and the scope levels of the last render.
    this.focus = null;
    this.levels = null;
    // The view fits the plan once it has rooms and a size (on open, after a floor switch).
    this.fitPending = true;
    this.rooms = [];
    this.walls = [];
    this.doors = [];
    this.windows = [];
    this.columns = [];
    this.beams = [];
    this.wallBeams = [];
    this.physicalOpenings = [];
    this.floors = [];
    this.activeFloorIndex = 0;
    this.hasFloors = false;
    this.selectedRoomId = null;
    this.selectedWallId = null;
    this.selectedDoorId = null;
    this.selectedWindowId = null;
    this.selectedColumnId = null;
    this.selectedBeamId = null;
    this.selectedWallBeamId = null;

    this.dragState = null;
    this.wallDragState = null;
    this.openingDragState = null;
    this.columnDragState = null;
    this.beamDragState = null;
    this.wallDraft = null;
    this.roomDraft = null;
    this.beamDraft = null;
    this.hoverState = null;

    this.gridSize = DEFAULT_GRID_SIZE;
    if (this.controller && typeof this.controller.setGridSize === 'function') {
      this.controller.setGridSize(this.gridSize);
    }

    // Zoom and pan state
    this.zoomLevel = 1;
    this.panOffset = { x: 0, y: 0 };
    this.onZoomChange = null; // Callback for React integration

    // Panning state (always allowed, even in readOnly mode)
    this.isPanning = false;
    this.panStartPoint = null;
    this.panStartOffset = null;

    this.unsubscribe = null;
    this.floorTabsContainer = null;

    this.buildUI();
    this.attachEvents();
    this.subscribeToController();
    this.render();
  }

  destroy() {
    stopViewMotion(this);
    cancelLengthEdit(this);
    this.stopEdgePan();
    if (this.moveFrame != null) cancelAnimationFrame(this.moveFrame);
    this.canvas?.removeEventListener('pointercancel', this.boundPointerCancel);
    this.canvas?.removeEventListener('lostpointercapture', this.boundLostCapture);
    window.removeEventListener('keydown', this.boundGestureKey, true);
    window.removeEventListener('keyup', this.boundGestureKeyUp, true);
    if (activeCanvas === this) activeCanvas = null;
    window.removeEventListener('resize', this.boundResizeHandler);
    this.pixelRatioQuery?.removeEventListener?.('change', this.boundPixelRatioChange);
    this.pixelRatioQuery = null;
    if (this.resizeObserver) {
      try {
        this.resizeObserver.disconnect();
      } catch (err) {
        console.error('[BuildingPlan] Resize observer disconnect error', err);
      }
      this.resizeObserver = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.boundMouseDown);
      this.canvas.removeEventListener('pointermove', this.boundMouseMove);
      this.canvas.removeEventListener('pointerup', this.boundMouseUp);
      this.canvas.removeEventListener('dblclick', this.boundDoubleClick);
      this.canvas.removeEventListener('mouseleave', this.boundMouseLeave);
      this.canvas.removeEventListener('wheel', this.boundWheelHandler);
    }
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  /**
   * Colours from the form theme, resolved by the host (`draw/plan-theme.js`).
   * @param {typeof DEFAULT_PLAN_THEME} theme
   */
  setTheme(theme) {
    this.theme = theme || null;
    this.render();
  }

  /** The colours in use: the host's theme, or the light defaults until it arrives. */
  get planTheme() {
    return this.theme || DEFAULT_PLAN_THEME;
  }

  setLabelSettings(settings = {}) {
    const next = { ...DEFAULT_LABEL_SETTINGS, ...settings };
    const changed = Object.keys(DEFAULT_LABEL_SETTINGS).some(
      (key) => this.labelSettings[key] !== next[key]
    );
    this.labelSettings = next;
    if (changed) {
      this.render();
    }
  }

  // ─── Zoom Methods ────────────────────────────────────────────────────────────

  /**
   * Set the zoom level, clamped to valid range.
   * @param {number} level - New zoom level
   * @param {Object} [focalPoint] - Optional point to zoom toward (canvas coordinates)
   */
  setZoom(level, focalPoint = null) {
    stopViewMotion(this);
    const prevZoom = this.zoomLevel;
    const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, level));

    if (newZoom === prevZoom) return;

    // If a focal point is provided, adjust pan to keep that point stationary
    if (focalPoint) {
      // Convert focal point to world coordinates at old zoom
      const worldX = (focalPoint.x - this.panOffset.x) / prevZoom;
      const worldY = (focalPoint.y - this.panOffset.y) / prevZoom;

      // Calculate new pan offset to keep focal point at same screen position
      this.panOffset.x = focalPoint.x - worldX * newZoom;
      this.panOffset.y = focalPoint.y - worldY * newZoom;
    }

    this.zoomLevel = newZoom;
    this.notifyZoomChange();
    this.render();
  }

  /** A plan question opens on the canvas (G34, `question-mode.js`). */
  openQuestion() {
    openQuestion(this);
  }

  /** Pans what the open question names above its card, `inset` screen pixels tall. */
  frameQuestion(inset) {
    frameQuestion(this, inset);
  }

  /** The question is answered: the view and the selection as they were. */
  closeQuestion() {
    closeQuestion(this);
  }

  /**
   * Get the current zoom level.
   */
  getZoom() {
    return this.zoomLevel;
  }

  /**
   * Zoom in by one step.
   */
  zoomIn() {
    const center = this.getCanvasCenter();
    this.setZoom(this.zoomLevel * ZOOM_STEP, center);
  }

  /**
   * Zoom out by one step.
   */
  zoomOut() {
    const center = this.getCanvasCenter();
    this.setZoom(this.zoomLevel / ZOOM_STEP, center);
  }

  /**
   * Reset zoom to 100% and center the view.
   */
  resetZoom() {
    stopViewMotion(this);
    this.zoomLevel = 1;
    this.panOffset = { x: 0, y: 0 };
    this.notifyZoomChange();
    this.render();
  }

  /**
   * Get the center point of the canvas in screen coordinates.
   */
  getCanvasCenter() {
    const { width, height } = this.getViewSize();
    return { x: width / 2, y: height / 2 };
  }

  /**
   * Notify listeners of zoom level changes.
   */
  notifyZoomChange() {
    if (typeof this.onZoomChange === 'function') {
      this.onZoomChange(this.zoomLevel);
    }
  }

  /**
   * Handle mouse wheel for zooming.
   */
  handleWheel(event) {
    // Prevent default scroll behavior
    event.preventDefault();

    // Get mouse position relative to canvas
    const rect = this.canvas.getBoundingClientRect();
    const focalPoint = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    // Calculate zoom delta (negative deltaY = zoom in)
    const delta = -event.deltaY * ZOOM_WHEEL_SENSITIVITY;
    const newZoom = this.zoomLevel * (1 + delta);

    this.setZoom(newZoom, focalPoint);
  }

  shouldShowLabel(type) {
    if (!this.labelSettings) return true;
    if (Object.prototype.hasOwnProperty.call(this.labelSettings, type)) {
      return Boolean(this.labelSettings[type]);
    }
    return true;
  }

  buildUI() {
    this.container.innerHTML = '';
    this.container.classList.add('building-plan-canvas-wrapper');

    // Only create the legacy toolbar if not using external (React) toolbar
    if (!this.externalToolbar) {
      this.toolbar = document.createElement('div');
      this.toolbar.className = 'building-plan-toolbar';

      this.selectButton = this.createToolbarButton('Select / Move / Resize', MODE_SELECT);
      this.floorButton = document.createElement('button');
      this.floorButton.type = 'button';
      this.floorButton.className = 'building-plan-toolbar-button';
      this.floorButton.textContent = 'Draw Floor';
      this.floorButton.addEventListener('click', () => {
        if (this.controller && typeof this.controller.createFloor === 'function') {
          this.controller.createFloor();
        }
      });
      this.roomButton = this.createToolbarButton('Draw Room', MODE_DRAW_ROOM);
      this.wallButton = this.createToolbarButton('Draw Wall', MODE_DRAW_WALL);
      this.columnButton = this.createToolbarButton('Place Column', MODE_DRAW_COLUMN);
      this.beamButton = this.createToolbarButton('Draw Beam', MODE_DRAW_BEAM);
      this.doorButton = this.createToolbarButton('Place Door', MODE_DRAW_DOOR);
      this.windowButton = this.createToolbarButton('Place Window', MODE_DRAW_WINDOW);

      this.clearButton = document.createElement('button');
      this.clearButton.type = 'button';
      this.clearButton.className = 'building-plan-toolbar-button';
      this.clearButton.textContent = 'Clear Selection';
      this.clearButton.addEventListener('click', () => this.clearSelection());

      this.toolbar.appendChild(this.selectButton);
      this.toolbar.appendChild(this.floorButton);
      this.toolbar.appendChild(this.roomButton);
      this.toolbar.appendChild(this.wallButton);
      this.toolbar.appendChild(this.columnButton);
      this.toolbar.appendChild(this.beamButton);
      this.toolbar.appendChild(this.doorButton);
      this.toolbar.appendChild(this.windowButton);
      this.toolbar.appendChild(this.clearButton);
    }

    this.canvasContainer = document.createElement('div');
    this.canvasContainer.className = 'building-plan-canvas-container';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'building-plan-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.canvasContainer.appendChild(this.canvas);

    if (!this.onFloorTabs) {
      this.floorTabsContainer = document.createElement('div');
      this.floorTabsContainer.className = 'building-plan-floor-tabs';
      this.container.appendChild(this.floorTabsContainer);
    }

    // Only append toolbar if it was created
    if (this.toolbar) {
      this.container.appendChild(this.toolbar);
    }
    this.buildCutControls();
    this.container.appendChild(this.canvasContainer);

    this.renderFloorTabs();

    this.boundResizeHandler = () => this.resizeCanvas();
    window.addEventListener('resize', this.boundResizeHandler);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
      this.resizeObserver.observe(this.canvasContainer);
    }
    this.watchPixelRatio();

    this.resizeCanvas();
    this.updateCursor();
    this.updateButtonStates();
  }

  createToolbarButton(label, mode) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.className = 'building-plan-toolbar-button';
    button.addEventListener('click', () => {
      this.setMode(mode);
    });
    if (mode === this.mode) {
      button.classList.add('active');
    }
    return button;
  }

  setMode(mode) {
    cancelLengthEdit(this);
    cancelColumnCorner(this);
    if (this.splitEdit) cancelSplit(this);
    if (this.drawEdit) cancelDraw(this);
    updateLengthTip(this, null);
    this.insertionMark = null;
    this.hintOverride = null;
    if (this.draftStart) this.controller?.interaction?.reset?.();
    this.draftStart = null;
    this.cornerDragState = null;
    this.pinTarget = null;
    this.cutGesture = false;
    this.cutTarget = this.cutDraft = null;
    const caps = getCapabilities(this.controller);
    const modeAllowed =
      mode === MODE_SELECT ||
      (['split', 'rejoin', 'pin'].includes(mode) && caps.canResize) ||
      (mode === MODE_DRAW_ROOM && caps.canDrawRoom) ||
      (mode === MODE_DRAW_WALL && caps.canDrawWall) ||
      (mode === MODE_DRAW_COLUMN && caps.canDrawColumn) ||
      (mode === MODE_DRAW_BEAM && caps.canDrawBeam) ||
      (mode === MODE_DRAW_DOOR && caps.canDrawDoor) ||
      (mode === MODE_DRAW_WINDOW && caps.canDrawWindow) ||
      (mode === MODE_DRAW_ROOM && caps.canDrawRoom) ||
      (mode === MODE_DRAW_ROOM && caps.canDrawRoom);
    if (!modeAllowed) {
      return;
    }
    if (mode === MODE_DRAW_ROOM && this.roomButton && this.roomButton.disabled) {
      return;
    }
    if (mode === MODE_DRAW_WALL && this.wallButton && this.wallButton.disabled) {
      return;
    }
    if (mode === MODE_DRAW_COLUMN && this.columnButton && this.columnButton.disabled) {
      return;
    }
    if (mode === MODE_DRAW_BEAM && this.beamButton && this.beamButton.disabled) {
      return;
    }
    if (mode === MODE_DRAW_DOOR && this.doorButton && this.doorButton.disabled) {
      return;
    }
    if (mode === MODE_DRAW_WINDOW && this.windowButton && this.windowButton.disabled) {
      return;
    }
    this.mode = mode;
    // Split, Rejoin and Pin act on the wall a click finds: an element left selected would suggest
    // otherwise (4e hand test, 2026-12-01). The room stays, the entry's.
    if (['split', 'rejoin', 'pin'].includes(mode))
      this.selectedWallId =
        this.selectedDoorId =
        this.selectedWindowId =
        this.selectedColumnId =
        this.selectedBeamId =
        this.selectedWallBeamId =
          null;

    // Ensure a primary room is selected when entering wall mode
    if (mode === MODE_DRAW_WALL && !this.selectedRoomId && Array.isArray(this.rooms)) {
      const primary = this.rooms.find((room) => room && !room.isDimmed) || this.rooms[0];
      if (primary) {
        this.selectedRoomId = primary.id;
      }
    }
    // Only update button states if not using external toolbar
    if (this.selectButton) {
      this.selectButton.classList.toggle('active', mode === MODE_SELECT);
    }
    if (this.roomButton) {
      this.roomButton.classList.toggle('active', mode === MODE_DRAW_ROOM);
    }
    if (this.wallButton) {
      this.wallButton.classList.toggle('active', mode === MODE_DRAW_WALL);
    }
    if (this.columnButton) {
      this.columnButton.classList.toggle('active', mode === MODE_DRAW_COLUMN);
    }
    if (this.beamButton) {
      this.beamButton.classList.toggle('active', mode === MODE_DRAW_BEAM);
    }
    if (this.doorButton) {
      this.doorButton.classList.toggle('active', mode === MODE_DRAW_DOOR);
    }
    if (this.windowButton) {
      this.windowButton.classList.toggle('active', mode === MODE_DRAW_WINDOW);
    }
    this.wallDraft = null;
    this.roomDraft = null;
    this.beamDraft = null;
    this.dragState = null;
    this.wallDragState = null;
    this.openingDragState = null;
    this.columnDragState = null;
    this.beamDragState = null;
    this.hoverState = null;
    this.updateCursor();
    this.updateButtonStates();
    this.render();
  }

  buildCornerControls() {
    if (!this.controller?.getCornerPlacement) return;
    if (this.externalToolbar) {
      // Pin is a tool of the external rail; the hints live in a status line on the canvas.
      this.buildStatusLine();
      return;
    }
    this.cornerToolbar = document.createElement('div');
    this.cornerToolbar.className = 'building-plan-toolbar';
    this.pinWallButton = document.createElement('button');
    this.pinWallButton.type = 'button';
    this.pinWallButton.className = 'building-plan-toolbar-button';
    this.pinWallButton.addEventListener('click', () => {
      if (this.cutAllowed()) this.setMode(this.mode === 'pin' ? MODE_SELECT : 'pin');
      this.render();
    });
    const hint = document.createElement('span');
    hint.textContent =
      'Drag a corner to reshape. Alt allows free corner movement. Wall drags stay parallel.';
    this.cornerHint = hint;
    this.cornerToolbar.append(this.pinWallButton, hint);
    this.container.appendChild(this.cornerToolbar);
  }

  /** The host shows the status line (plan-status.jsx); the canvas reports what goes in it. */
  buildStatusLine() {
    this.reportsStatus = true;
    this.statusKey = undefined;
  }

  /** The status text for the current tool, or null for drawing tools (they say nothing yet). */
  statusTextKey() {
    if (this.hintOverride) return this.hintOverride;
    // While a drag shows lengths, the line names their unit (3-L4); a column's corner (4f-2) and
    // a move Shift keeps to one direction (SM4), the keys that change it too.
    if (this.lengthsShown) {
      const unit = this.presentation?.unitFor?.() === 'ft' ? 'ft' : 'm';
      return this.columnCornerState?.moved || freeMoveRunning(this)
        ? `plan.status.dragKeys.${unit}`
        : `plan.status.lengths.${unit}`;
    }
    // Such a move without lengths (a room on its floor): its keys on their own.
    if (freeMoveRunning(this)) return 'plan.status.moveKeys';
    if (this.mode === 'split') return 'plan.status.split';
    if (this.mode === 'rejoin') return 'plan.status.rejoin';
    if (this.mode === 'pin') return 'plan.status.pin';
    // A drag draws, or a click starts a room, free wall or beam typed by its lengths (4g).
    if (this.mode === MODE_DRAW_ROOM) return 'plan.status.room';
    if (this.mode === MODE_DRAW_WALL) return 'plan.status.wall';
    if (this.mode === MODE_DRAW_BEAM) return 'plan.status.beam';
    if (this.mode !== MODE_SELECT) return null;
    return this.cutAllowed() ? 'plan.status.select' : 'plan.status.view';
  }

  /** What the status line adds about a room's lengths (step 2: S9, S12), or null. */
  statusNoteKey() {
    if (this.hintOverride || this.lengthsShown) return null;
    if (this.lengthsNote === 'hidden') return 'plan.status.lengthsHidden';
    if (this.lengthsNote !== 'shown') return null;
    return this.presentation?.unitFor?.() === 'ft'
      ? 'plan.status.lengthsNote.ft'
      : 'plan.status.lengthsNote.m';
  }

  updateStatusLine() {
    if (!this.reportsStatus) return;
    const key = this.statusTextKey();
    const note = this.statusNoteKey();
    const params = this.hintOverride ? this.hintParams || null : null;
    const status = `${key}|${note}|${JSON.stringify(params)}`;
    if (status === this.statusKey) return;
    this.statusKey = status;
    if (params) this.onStatus?.(key, note, params);
    else if (note) this.onStatus?.(key, note);
    else this.onStatus?.(key);
  }

  /**
   * Issues from the controller (an edit core refused) or the host (undo / redo), grouped by
   * message; an empty list clears them. A refusal reported during a gesture keeps where the
   * gesture would have put the element, until the next gesture, × or Esc (1e).
   */
  receiveIssues(issues) {
    const messages = groupBuildingPlanIssues(issues);
    if (!messages.length && !this.messages.length) return;
    const same =
      messages.length === this.messages.length &&
      messages.every((entry, index) => entry.message === this.messages[index].message);
    this.messages = messages;
    this.messageGhost = messages.length ? this.gestureGhost : null;
    if (!same) {
      this.messageIndex = 0;
      this.reportMessages();
    }
    this.render();
  }

  /** Shows message `index` of several (it wraps), with its outline. */
  showMessage(index) {
    const count = this.messages.length;
    if (!count) return;
    this.messageIndex = ((index % count) + count) % count;
    this.reportMessages();
    this.render();
  }

  dismissMessages() {
    this.receiveIssues([]);
  }

  reportMessages() {
    const current = this.messages[this.messageIndex];
    this.onMessages?.({
      messages: this.messages.map((entry) => entry.message),
      index: this.messageIndex,
      codes: [...new Set((current?.issues || []).map((issue) => issue.code).filter(Boolean))],
    });
  }

  /** Rows with validation findings (index paths), marked on their elements with a "!" (1e, M2). */
  setFindingMarkers(paths) {
    this.findingMarkers = Array.isArray(paths) ? paths : [];
    this.render();
  }

  /** Selects the element of a row (an index path), as `selectElement`; false if not shown. */
  selectRow(indexPath) {
    const found = elementAtPath(this, indexPath);
    return found ? this.selectElement({ collection: found.collection, id: found.entry.id }) : false;
  }

  drawFindings() {
    if (!this.findingMarkers.length) return;
    drawFindingMarkers(this.ctx, findingMarkerAnchors(this, this.findingMarkers), {
      color: this.planTheme.error,
      ground: this.planTheme.room,
      zoom: this.zoomLevel,
    });
  }

  /**
   * On a Floor canvas or the plan page, which edit no room's contents, a press on anything inside
   * a room selects the room: what a double-click there opens, and the row the Rooms list marks
   * (2026-11-22). Nothing happens on a canvas scoped to a room.
   * @param {string | null | undefined} roomId
   */
  selectRoomOf(roomId) {
    if (!roomId || this.controller?.scope?.roomId) return;
    this.selectElement({ collection: 'rooms', id: roomId });
  }

  /**
   * Selects an element from outside the canvas (an item of the issues list) as a click on it
   * does, so the selection is reported and the entry's list marks its row.
   * @param {{ collection: string, id: string }} target
   * @returns {boolean} false when the canvas doesn't show it
   */
  selectElement(target) {
    // A locked canvas keeps it as a click's pick (`canvas-selection.js`), unless picks are off.
    if (picksOn(this)) return pickElement(this, target);
    const field = target && HIGHLIGHT_FIELDS[target.collection];
    const entry = field && (this[target.collection] || []).find((item) => item.id === target.id);
    if (!entry) return false;
    this.insertionMark = null;
    for (const other of Object.values(HIGHLIGHT_FIELDS)) this[other] = null;
    this[field] = target.id;
    if (target.collection !== 'rooms' && entry.roomId) this.selectedRoomId = entry.roomId;
    this.updateButtonStates();
    this.render();
    return true;
  }

  /** The ghost, and the outline of the elements the message shown names, over everything. */
  drawRefusal() {
    if (!this.messages.length) return;
    const ghost = this.messageGhost;
    drawRefusalMarks(this.ctx, {
      // The arrow starts where the element is shown now: where it stopped, or where it went back.
      ghost: ghost && { ...ghost, from: refusalArrowStart(this, ghost) },
      outlines: refusalOutlines(this, this.messages[this.messageIndex]?.issues),
      color: this.planTheme.error,
      zoom: this.zoomLevel,
    });
  }

  cornerAt(point) {
    if (!this.controller?.getCornerPlacement || !this.cutAllowed()) return null;
    return this.controller.getCornerPlacement(point, {
      roomId: this.controller.scope?.roomId || this.controller.getActiveRoomId?.(),
      preferredRoomId:
        this.controller.getActiveRoomId?.() ||
        this.controller.preferredRoomId ||
        this.selectedRoomId,
      zoom: this.zoomLevel,
    });
  }

  drawCornerControls() {
    if (!this.controller?.getCornerPlacement) return;
    const view = this.controller.getSnapshot();
    const roomId =
      this.controller.scope?.roomId ||
      this.controller.getActiveRoomId?.() ||
      this.controller.preferredRoomId ||
      this.selectedRoomId;
    const ctx = this.ctx;
    const style = { theme: this.planTheme, pixel: this.px(1) };
    // Corners and a free wall's split points take the handle every dragged point has (3-H1).
    if (this.cutAllowed() && this.mode === MODE_SELECT)
      for (const corner of view.corners || []) {
        if (corner.roomId !== roomId) continue;
        drawHandle(ctx, corner.point, { ...style, hot: this.isHot(cornerKey(corner)) });
      }
    // A pinned wall's badge, a quarter along its axis (3-P); its tooltip comes from the hover.
    this.pinBadges = [];
    for (const wall of view.walls.filter((wall) => wall.pinned)) {
      const point = quarterAlong(wall.axisPoints?.length >= 2 ? wall.axisPoints : wall.points);
      if (!point) continue;
      drawPinBadge(ctx, point, style);
      this.pinBadges.push({ wallId: wall.id, point });
    }
    if (this.pinWallButton) {
      this.pinWallButton.disabled = !this.cutAllowed();
      this.pinWallButton.textContent = 'Pin / unpin';
      this.pinWallButton.title = 'Choose this tool, then click a wall to pin or unpin it.';
      this.pinWallButton.setAttribute('aria-pressed', String(this.mode === 'pin'));
      this.cornerHint.textContent =
        this.mode === 'pin'
          ? 'Click a wall to pin or unpin it, then return to Select.'
          : 'Drag a corner to reshape. Alt allows free corner movement. Wall drags stay parallel.';
    }
  }

  buildCutControls() {
    if (!this.controller?.getCutPlacement) return;
    if (!this.externalToolbar) {
      this.splitButton = this.createToolbarButton('Split', 'split');
      this.rejoinButton = this.createToolbarButton('Rejoin', 'rejoin');
      this.toolbar.append(this.splitButton, this.rejoinButton);
    }
    this.buildCornerControls();
  }

  cutAllowed() {
    return Boolean(
      this.controller?.getCutPlacement &&
      this.controller.canEdit() &&
      !this.readOnly &&
      (!this.externalToolbar || this.controller.toolbarState?.canResize)
    );
  }

  setPresentation(presentation) {
    this.presentation = presentation;
    this.controller?.setMeasurementSystem?.(presentation?.measurementSystem);
    this.controller?.setLocale?.(presentation?.locale);
  }

  updateCutControls() {
    for (const [button, mode] of [
      [this.splitButton, 'split'],
      [this.rejoinButton, 'rejoin'],
    ]) {
      if (!button) continue;
      button.disabled = !this.cutAllowed();
      button.classList.toggle('active', this.mode === mode);
      button.setAttribute('aria-pressed', String(this.mode === mode));
    }
    this.updateStatusLine();
  }

  updateCutPlacement(point, event) {
    if (!this.cutAllowed()) return;
    // A placed split mark stays until a press moves it (4e).
    if (this.mode === 'split' && this.splitEdit && !this.cutGesture) return;
    const options = {
      roomId: this.controller.scope?.roomId,
      preferredRoomId: this.controller.getActiveRoomId?.() || this.selectedRoomId,
      zoom: this.zoomLevel,
      bypass: Boolean(event.altKey),
    };
    // Split's mark on the step when nothing pulls it (4e).
    this.cutDraft =
      this.mode === 'split'
        ? steppedPlacement(this.controller.getCutPlacement(point, options), this)
        : this.controller.getJoinPlacement(point, options);
    if (this.mode === 'split' && this.cutDraft) this.cutTarget = this.cutDraft;
    this.render();
  }

  drawEditingCuts() {
    const roomId = this.controller?.scope?.roomId;
    const nodes = (this.editingCuts || []).filter((cut) => !roomId || cut.roomId === roomId);
    if (this.cutDraft) nodes.push(this.cutDraft);
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = this.planTheme.handle;
    ctx.strokeStyle = this.planTheme.accent;
    ctx.lineWidth = 1.5 / this.zoomLevel;
    for (const node of nodes) {
      ctx.beginPath();
      ctx.arc(
        node.point.x,
        node.point.y,
        (node === this.cutDraft ? 5 : 3) / this.zoomLevel,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }
    if (this.cutDraft?.guide) {
      ctx.setLineDash([4 / this.zoomLevel, 4 / this.zoomLevel]);
      ctx.beginPath();
      ctx.moveTo(this.cutDraft.guide.from.x, this.cutDraft.guide.from.y);
      ctx.lineTo(this.cutDraft.guide.to.x, this.cutDraft.guide.to.y);
      ctx.stroke();
    }
    if (this.mode === 'split' && this.cutTarget?.start) {
      const origin = this.cutTarget.start;
      ctx.setLineDash([]);
      ctx.font = `${11 / this.zoomLevel}px sans-serif`;
      ctx.fillStyle = this.planTheme.accent;
      ctx.fillText('0', origin.x + 6 / this.zoomLevel, origin.y - 6 / this.zoomLevel);
    }
    ctx.restore();
  }

  snapRoomOrigin(room, origin, only = null) {
    if (!this.controller?.interaction) return this.snapPoint(origin);
    const initial = this.gestureRooms?.get(room.id);
    if (!initial?.vertices?.length) return origin;
    const points = initial.vertices.map((point) => ({
      x: point.x + origin.x - initial.rect.x,
      y: point.y + origin.y - initial.rect.y,
    }));
    const snapped = this.controller.interaction.snapTranslation(points, {
      roomId: room.id,
      zoom: this.zoomLevel,
      originalPoints: initial.vertices,
      bypass: Boolean(this.lastPointerEvent?.altKey),
      only,
    });
    return { x: origin.x + snapped[0].x - points[0].x, y: origin.y + snapped[0].y - points[0].y };
  }

  drawAlignmentGuides() {
    // Lines from what a pull lined up with; rings on what it took below (`draw/guides.js`).
    drawGuides(this.ctx, this.controller?.interaction?.getGuides() || [], {
      theme: this.planTheme,
      pixel: 1 / this.zoomLevel,
    });
  }

  stopEdgePan() {
    if (this.edgePanFrame != null) cancelAnimationFrame(this.edgePanFrame);
    this.edgePanFrame = null;
    this.edgePanEvent = null;
  }

  queueEdgePan(event) {
    if (!this.controller?.interaction || this.activePointerId == null) return;
    this.edgePanEvent = event;
    if (this.edgePanFrame != null) return;
    const tick = (now) => {
      this.edgePanFrame = null;
      const latest = this.edgePanEvent;
      if (!latest || this.activePointerId == null) return;
      if (
        !this.isPanning &&
        !this.panGesture &&
        (this.dragState?.moved || this.wallDragState?.moved || this.roomDraft || this.wallDraft)
      ) {
        const box = this.canvas.getBoundingClientRect();
        const delta = this.controller.interaction.edgePan(
          { x: latest.clientX - box.left, y: latest.clientY - box.top },
          { width: box.width, height: box.height },
          now
        );
        if (delta.x || delta.y) {
          this.panOffset.x += delta.x;
          this.panOffset.y += delta.y;
          this.pendingMove = latest;
          this.flushPointerMove();
        }
      }
      this.edgePanFrame = requestAnimationFrame(tick);
    };
    this.edgePanFrame = requestAnimationFrame(tick);
  }

  attachEvents() {
    this.canvas.style.touchAction = 'none';
    this.boundMouseDown = (event) => {
      // A press stops the view's move where it is (`view-motion.js`).
      stopViewMotion(this);
      // A plan question open on the canvas: a drag pans, nothing else (G34).
      if (questionPointer(this, 'down', event)) return;
      if (this.activePointerId != null) return;
      // A length typed on the canvas takes the press (step 4, `length-typing.js`).
      if (event.button === 0 && !event.shiftKey && lengthPress(this, this.getCanvasPoint(event)))
        return;
      this.activePointerId = event.pointerId;
      this.lastPointerEvent = event;
      this.gestureRooms = new Map(
        this.rooms.map((room) => [
          room.id,
          {
            rect: { ...room.rect },
            vertices: room.vertices?.map((point) => ({ ...point })),
          },
        ])
      );
      this.pendingFocus = null;
      activeCanvas = this;
      this.gestureGhost = null;
      // Where the press landed, for the insertion mark (3b); a hint a command showed goes.
      this.pressPoint = this.getCanvasPoint(event);
      // A gesture keeps the handle it started on hot and its cursor (3-H1, 3-H3), a grab
      // turned into grabbing.
      this.pressHover = this.hoverState;
      this.pressCursor = hoverCursor(this.hoverState, getCapabilities(this.controller));
      if (this.hintOverride) {
        this.hintOverride = null;
        this.updateStatusLine();
      }
      this.controller?.clearPreview?.({ clearIssues: true });
      this.controller?.interaction?.begin();
      this.canvas.setPointerCapture?.(event.pointerId);
      return this.handleMouseDown(event);
    };
    const flushMove = () => {
      if (this.moveFrame != null) cancelAnimationFrame(this.moveFrame);
      this.moveFrame = null;
      const event = this.pendingMove;
      this.pendingMove = null;
      if (event) {
        this.handleMouseMove(event);
        // A drag or resize that starts takes the insertion mark away (3b).
        if (this.insertionMark && this.gestureMoved()) {
          this.insertionMark = null;
          this.render();
        }
        // Kept before the previews: a refused one shows it (receiveIssues).
        this.gestureGhost = refusalGhost(this);
        if (this.cornerDragState?.moved && this.cornerDragState.previewPoint) {
          const state = this.cornerDragState;
          this.controller.previewCorner(state.roomId, state.id, state.previewPoint);
        }
        if (this.dragState?.moved && this.controller?.previewRoom) {
          const room = this.rooms.find((entry) => entry.id === this.dragState.roomId);
          if (room) this.controller.previewRoom(room.id, room.previewRect || room.rect);
        }
        if (
          this.wallDragState?.moved &&
          this.controller?.previewWall &&
          this.wallDragState.previewPoints
        )
          this.controller.previewWall(this.wallDragState.wallId, this.wallDragState.previewPoints);
        // The wall closes behind a dragged opening and opens under it while it moves.
        if (this.openingDragState?.moved && this.controller?.previewOpening) {
          const state = this.openingDragState;
          const updates = this.openingDragUpdates(state);
          if (updates)
            this.controller.previewOpening(
              state.type === 'door' ? 'doors' : 'windows',
              state.openingId,
              updates
            );
        }
      }
    };
    this.flushPointerMove = flushMove;
    this.boundMouseMove = (event) => {
      if (questionPointer(this, 'move', event)) return;
      this.lastPointerEvent = event;
      this.queueEdgePan(event);
      this.pendingMove = event;
      if (this.moveFrame == null) this.moveFrame = requestAnimationFrame(flushMove);
    };
    this.boundMouseUp = async (event) => {
      if (questionPointer(this, 'up', event)) return;
      if (this.activePointerId !== event.pointerId) return;
      flushMove();
      this.activePointerId = null;
      this.stopEdgePan();
      this.canvas.releasePointerCapture?.(event.pointerId);
      const moved = this.gestureMoved();
      // A click only selects; a double-click opens the clicked item's row (boundDoubleClick).
      this.clickFocus = moved ? null : this.pendingFocus;
      this.pendingFocus = null;
      try {
        if (this.mode === 'pin') {
          if (this.pinTarget && this.cutAllowed()) this.controller.toggleWallPin(this.pinTarget);
          this.pinTarget = null;
          this.render();
        } else {
          await this.handleMouseUp(event);
          // A click on one of the room's walls, or inside it, leaves the insertion mark there.
          this.insertionMark = moved ? null : markFromClick(this, this.pressPoint);
          this.pressHover = null;
          // The handle still under the pointer stays hot, with its cursor.
          if (event.pointerType !== 'touch' && this.mode === MODE_SELECT && !this.readOnly)
            this.setHoverState(this.hoverAt(this.getCanvasPoint(event)));
          this.render();
        }
      } finally {
        this.controller?.clearPreview?.();
        this.gestureGhost = null;
      }
    };
    this.boundDoubleClick = () => {
      if (this.questionView) return;
      // Split: a double-click splits at once where its clicks placed the mark (4e).
      if (this.mode === 'split') return void splitAtOnce(this);
      const focus = this.clickFocus;
      this.clickFocus = null;
      focus?.();
    };
    this.boundMouseLeave = () => {
      if (this.activePointerId == null) this.handleMouseLeave();
    };
    this.boundPointerCancel = () => {
      const pointerId = this.activePointerId;
      this.cornerDragState = null;
      this.activePointerId = null;
      this.stopEdgePan();
      if (pointerId != null && this.canvas.hasPointerCapture?.(pointerId))
        this.canvas.releasePointerCapture?.(pointerId);
      this.isPanning = false;
      this.panStartPoint = null;
      this.panStartOffset = null;
      this.pendingFocus = null;
      this.clickFocus = null;
      this.pendingMove = null;
      if (this.moveFrame != null) cancelAnimationFrame(this.moveFrame);
      this.moveFrame = null;
      this.handleMouseLeave();
      this.gestureGhost = null;
      this.controller?.clearPreview?.({ clearIssues: true });
    };
    this.boundGestureKey = (event) => {
      // Only the top dialog's plan: Esc in a Rooms entry is not the Floor entry's under it.
      if (!ownsPlanKeyboard(this.canvas)) return;
      if (this.columnCornerKey(event) || freeMoveKey(this, event)) return;
      // The length field takes its own Esc (step 4), Split's distance and a room drawn by
      // typing too (4e, 4g-1).
      if (this.lengthEdit || this.splitEdit || this.drawEdit) return;
      // Esc leaves these tools; the drawing tools too since 4g (TD5), when no drag runs (a
      // drag's Esc goes back to pointing, as a typed one's does).
      const leaves =
        ['split', 'rejoin', 'pin'].includes(this.mode) ||
        (DRAW_TYPED_MODES.includes(this.mode) && this.activePointerId == null);
      if (event.key === 'Escape' && (this.activePointerId != null || leaves)) {
        event.preventDefault();
        event.stopPropagation();
        this.boundPointerCancel();
        if (leaves) this.setMode(MODE_SELECT);
      } else if (event.key === 'Escape' && this.messages.length && activeCanvas === this) {
        event.preventDefault();
        event.stopPropagation();
        this.dismissMessages();
      }
    };
    this.canvas.addEventListener('pointercancel', this.boundPointerCancel);
    this.boundLostCapture = () => {
      if (this.activePointerId != null) this.boundPointerCancel();
    };
    this.canvas.addEventListener('lostpointercapture', this.boundLostCapture);
    window.addEventListener('keydown', this.boundGestureKey, true);
    this.boundGestureKeyUp = (event) => this.columnCornerKey(event) || freeMoveKey(this, event);
    window.addEventListener('keyup', this.boundGestureKeyUp, true);

    this.boundWheelHandler = (event) => this.handleWheel(event);

    this.canvas.addEventListener('pointerdown', this.boundMouseDown);
    this.canvas.addEventListener('pointermove', this.boundMouseMove);
    this.canvas.addEventListener('pointerup', this.boundMouseUp);
    this.canvas.addEventListener('dblclick', this.boundDoubleClick);
    this.canvas.addEventListener('mouseleave', this.boundMouseLeave);
    this.canvas.addEventListener('wheel', this.boundWheelHandler, { passive: false });
  }

  subscribeToController() {
    if (!this.controller) return;
    this.unsubscribe = this.controller.subscribe((snapshot) => {
      const prevActiveFloor = this.activeFloorIndex;
      const prevFloorCount = this.floors ? this.floors.length : 0;

      this.rooms = snapshot.rooms || [];
      this.walls = snapshot.walls || [];
      this.lengthStep = snapshot.lengthStep || OPENING_STEP_M;
      this.wallFootprints = snapshot.wallFootprints;
      this.editingCuts = snapshot.editingCuts || [];
      this.columns = snapshot.columns || [];
      this.beams = snapshot.beams || [];
      // Wall beams and bands per room face (D1a), and the openings' gaps they pass over.
      this.wallBeams = snapshot.wallBeams || [];
      this.physicalOpenings = snapshot.physicalOpenings || [];
      // Problems to fix (4a): a band with one is drawn in the error colour (D1c).
      this.problems = snapshot.problems || [];
      this.doors = snapshot.doors || [];
      this.windows = snapshot.windows || [];
      this.floors = snapshot.floors || [];
      // The floor directly below, drawn under this one (F2).
      this.floorBelow = snapshot.floorBelow || null;
      // Every visible wall face with its plaster (step 2, core), previews included.
      this.plasterSurfaces = snapshot.plasterSurfaces || [];
      // What an open plan question names (G34), drawn over the plan.
      this.question = snapshot.question || null;
      this.activeFloorIndex =
        typeof snapshot.activeFloorIndex === 'number' ? snapshot.activeFloorIndex : 0;
      this.hasFloors = this.floors.length > 0;
      if (prevActiveFloor !== this.activeFloorIndex) this.fitPending = true;
      if (prevFloorCount === 0 && this.hasFloors && this.wallFootprints?.length) {
        // Initial framing includes material outside room faces at the floor origin.
        // Later previews and completed gestures never recenter the viewport.
        const points = this.wallFootprints.flatMap((wall) => wall.polygons.flat());
        if (points.length)
          this.panOffset = {
            x: Math.max(0, 8 - Math.min(...points.map((point) => point.x))),
            y: Math.max(0, 8 - Math.min(...points.map((point) => point.y))),
          };
      }

      // Auto-select a primary room (preferring non-dimmed) when none is selected; none while a
      // question sets the selection aside (G34).
      if (
        !this.questionView &&
        !this.selectedRoomId &&
        Array.isArray(this.rooms) &&
        this.rooms.length > 0
      ) {
        const primary = this.rooms.find((room) => room && !room.isDimmed) || this.rooms[0];
        if (primary) {
          this.selectedRoomId = primary.id;
        }
      }

      if (prevActiveFloor !== this.activeFloorIndex || prevFloorCount !== this.floors.length) {
        this.selectedRoomId = null;
        this.selectedWallId = null;
        this.wallDragState = null;
        this.selectedDoorId = null;
        this.selectedWindowId = null;
        this.openingDragState = null;
      } else {
        if (this.selectedRoomId && !this.rooms.find((room) => room.id === this.selectedRoomId)) {
          this.selectedRoomId = null;
        }
        if (this.selectedWallId && !this.walls.find((wall) => wall.id === this.selectedWallId)) {
          this.selectedWallId = null;
        }
        if (this.selectedDoorId && !this.doors.find((door) => door.id === this.selectedDoorId)) {
          this.selectedDoorId = null;
        }
        if (
          this.selectedWindowId &&
          !this.windows.find((window) => window.id === this.selectedWindowId)
        ) {
          this.selectedWindowId = null;
        }
        if (
          this.selectedColumnId &&
          !this.columns.find((column) => column.id === this.selectedColumnId)
        ) {
          this.selectedColumnId = null;
        }
        if (this.selectedBeamId && !this.beams.find((beam) => beam.id === this.selectedBeamId)) {
          this.selectedBeamId = null;
        }
        if (
          this.selectedWallBeamId &&
          !this.wallBeams.find((entry) => entry.id === this.selectedWallBeamId)
        )
          this.selectedWallBeamId = null;
      }

      this.applyHighlight();
      if (this.fitPending && this.fitToContent({ render: false })) this.fitPending = false;
      this.renderFloorTabs();
      this.updateCursor();
      this.updateButtonStates();
      this.render();
    });
  }

  /** Tells `onSelect` which element is selected, when that changes (doors before walls before rooms). */
  reportSelection() {
    if (typeof this.onSelect !== 'function') return;
    const pick = [
      ['wallBeams', 'selectedWallBeamId'],
      ['doors', 'selectedDoorId'],
      ['windows', 'selectedWindowId'],
      ['columns', 'selectedColumnId'],
      ['beams', 'selectedBeamId'],
      ['walls', 'selectedWallId'],
      ['rooms', 'selectedRoomId'],
    ].find(([, field]) => this[field]);
    const key = pick ? `${pick[0]}:${this[pick[1]]}` : '';
    if (key === this.reportedSelection) return;
    this.reportedSelection = key;
    const entry = pick ? (this[pick[0]] || []).find((item) => item.id === this[pick[1]]) : null;
    this.onSelect(entry ? { collection: pick[0], entry } : null);
  }

  /**
   * Marks one element as selected from outside the canvas (a view-only entry shows its element,
   * a hovered list row its own). It is applied again after every data refresh; null clears it.
   * @param {{ collection: 'walls'|'doors'|'windows'|'columns'|'beams'|'rooms', id: string } | null} highlight
   */
  /**
   * The entry's own element, { collection, id } (1e, V1): drawn in full, the rest of its room at
   * half strength. Unlike `highlight`, a hovered list row doesn't change it.
   */
  setFocus(focus) {
    this.focus = focus || null;
    this.render();
  }

  /** What the plan shows (step 2): the Show menu's switches, `{ floorBelow }`. */
  setLayers(layers) {
    this.layers = { ...layers };
    this.render();
  }

  /** The floor below as drawn and fitted to: none while its switch is off (step 2, S4). */
  shownFloorBelow() {
    return this.layers?.floorBelow === false ? null : this.floorBelow;
  }

  /** How strongly an element is drawn (`draw/scope-levels.js`). */
  levelOf(collection, entry) {
    return (this.levels || NO_SCOPE).of(collection, entry);
  }

  /** Whether `point` lies on a faded room or wall, outside the room in scope. */
  isFadedAt(point) {
    if (!point || !this.levels) return false;
    const faded = (collection, entry) => this.levelOf(collection, entry) === OUT;
    return (
      (this.rooms || []).some((room) => faded('rooms', room) && pointInRoom(point, room)) ||
      (this.wallFootprints || []).some(
        (wall) =>
          faded('footprints', wall) &&
          wall.polygons.some((vertices) => pointInRoom(point, { vertices }))
      )
    );
  }

  setHighlight(highlight) {
    setMarks(this, highlight);
  }

  applyHighlight() {
    applyMarks(this);
  }

  /** The front view's click (A2): picks an element, or none (the entry's own again). */
  pickElement(target) {
    if (this.readOnly) return picksOn(this) && pickElement(this, target);
    return target ? this.selectElement(target) : false;
  }

  /**
   * Fits the view to the rooms in scope (the floor's rooms, or the room an entry is about), with
   * a margin, zooming in no further than FIT_MAX_ZOOM.
   * @returns {boolean} false when there is nothing to fit or the canvas has no size yet
   */
  fitToContent({ render = true } = {}) {
    stopViewMotion(this);
    const inScope = (this.rooms || []).filter((room) => room && !room.isDimmed);
    const rooms = inScope.length ? inScope : this.rooms || [];
    const roomPoints = rooms.flatMap((room) => {
      if (room.vertices?.length) return room.vertices;
      const rect = room.rect;
      return rect
        ? [
            { x: rect.x, y: rect.y },
            { x: rect.x + rect.width, y: rect.y + rect.height },
          ]
        : [];
    });
    // An empty floor fits to the floor below once it shows (F2): where its rooms will go.
    const points = roomPoints.length
      ? roomPoints
      : [
          ...(this.shownFloorBelow()?.walls || []),
          ...(this.shownFloorBelow()?.columns || []),
        ].flat();
    const { width, height } = this.getViewSize();
    if (!points.length || !(width > 0) || !(height > 0)) return false;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const spanX = Math.max(Math.max(...xs) - minX, 1);
    const spanY = Math.max(Math.max(...ys) - minY, 1);
    const zoom = clamp(
      Math.min((width - 2 * FIT_MARGIN_PX) / spanX, (height - 2 * FIT_MARGIN_PX) / spanY),
      MIN_ZOOM,
      Math.min(FIT_MAX_ZOOM, MAX_ZOOM)
    );
    this.zoomLevel = zoom;
    this.panOffset = {
      x: width / 2 - (minX + spanX / 2) * zoom,
      y: height / 2 - (minY + spanY / 2) * zoom,
    };
    this.notifyZoomChange();
    if (render) this.render();
    return true;
  }

  updateCursor() {
    if (!this.canvas) return;
    // A plan question open: the canvas only pans (G34).
    if (this.questionView) {
      this.canvas.style.cursor = this.questionPan ? 'grabbing' : 'grab';
      return;
    }
    if (this.mode !== MODE_SELECT) {
      this.canvas.style.cursor = 'crosshair';
      return;
    }
    // A locked canvas only opens elements: the pointing hand where a double-click does something
    // (`lockedCursor`), the arrow elsewhere (C1, 2026-11-26; was V1's grab).
    if (this.readOnly) {
      this.canvas.style.cursor = this.lockedHover || 'default';
      return;
    }
    // A Floor canvas and the plan page open the room of anything inside it (2026-11-22).
    const opens = !this.controller?.scope?.roomId;
    // Our own grab hands (G1, `cursor-images.js`).
    this.canvas.style.cursor = cursorStyle(
      this.gestureRunning()
        ? dragCursor(this.pressCursor)
        : hoverCursor(this.hoverState, getCapabilities(this.controller), { opens })
    );
  }

  /**
   * Whether handles that need these capabilities are drawn: a handle shows only where it can be
   * dragged, in the select tool of an editable canvas.
   * @param {...string} needs `canMove`, `canMoveStructural`, `canResize`
   */
  showsHandles(...needs) {
    if (this.readOnly || this.mode !== MODE_SELECT) return false;
    const caps = getCapabilities(this.controller);
    return needs.every((need) => caps[need]);
  }

  /**
   * Shift or Alt pressed or released during a column's corner drag (4f-2): the drag follows at
   * once. True when the key was the drag's.
   */
  columnCornerKey(event) {
    if (!this.columnCornerState || !['Shift', 'Alt'].includes(event.key)) return false;
    const keys = { bypass: Boolean(event.altKey), oneWay: Boolean(event.shiftKey) };
    if (columnCornerKeys(this, keys)) this.render();
    return true;
  }

  /** Whether a drag of a room, corner, wall, column, beam or opening is running. */
  gestureRunning() {
    return Boolean(
      this.dragState ||
      this.cornerDragState ||
      this.wallDragState ||
      this.columnDragState ||
      this.columnCornerState ||
      this.beamDragState ||
      this.openingDragState
    );
  }

  /**
   * What the pointer is over in the select tool, in the order a press takes it
   * (`handleMouseDown`). Handles carry their `point` (drawn filled while hovered) and, where the
   * cursor follows the element, its `direction` (`canvas-cursors.js`).
   */
  hoverAt(point) {
    // A length you can type (step 4): its pill lies over the rest.
    const length = lengthHover(this, point);
    if (length) return length;
    // A selected column's corners (4f) lie over the room's corners.
    const columnCorner = columnCornerAt(this, point);
    if (columnCorner)
      return {
        type: 'column-corner',
        handle: columnCorner.handle,
        columnId: columnCorner.columnId,
        key: columnCorner.key,
        point: columnCorner.point,
      };
    const corner = this.cornerAt(point);
    if (corner)
      return { type: 'corner', roomId: corner.roomId, key: cornerKey(corner), point: corner.point };
    const roomHandle = this.findRoomHandle(point);
    if (roomHandle)
      return { type: 'room-handle', handle: roomHandle.handle, roomId: roomHandle.room.id };
    const wallHandle = this.findWallHandle(point);
    if (wallHandle)
      return {
        type: 'wall-handle',
        handle: wallHandle.index === 0 ? 'start' : 'end',
        wallId: wallHandle.wall.id,
        key: `wall:${wallHandle.wall.id}:${wallHandle.index === 0 ? 'start' : 'end'}`,
      };
    const grip = this.wallGrip();
    if (grip && this.findWallGrip(point))
      return {
        type: 'wall-grip',
        wallId: grip.wall.id,
        key: `grip:${grip.wall.id}`,
        free: grip.free,
        direction: grip.normal,
      };
    const badge = this.findPinBadge(point);
    if (badge) return { type: 'pin', wallId: badge.wallId, badge };
    // The selected beam's ends come before columns (3a): an end resting on a column's centre.
    const selectedEnd = this.selectedBeamId && this.findBeamHandle(point, this.selectedBeamId);
    const columnHit = selectedEnd ? null : this.findColumnHit(point);
    if (columnHit) {
      const { column } = columnHit;
      return {
        type: 'column',
        columnId: column.id,
        key: `column:${column.id}`,
        hit: columnHit.type,
      };
    }
    const beamHandle = selectedEnd || this.findBeamHandle(point);
    if (beamHandle) {
      const { beam, handle } = beamHandle;
      const start = beam._renderStart;
      const end = beam._renderEnd;
      return {
        type: 'beam-handle',
        beamId: beam.id,
        handle,
        key: `beam:${beam.id}:${handle}`,
        direction: { x: end.x - start.x, y: end.y - start.y },
      };
    }
    const beamHit = this.findBeamHit(point);
    if (beamHit) return { type: 'beam', beamId: beamHit.beam.id, hit: beamHit.type };
    const openingHandle = this.findOpeningHandle(point);
    if (openingHandle) {
      const { geometry, handle } = openingHandle;
      return {
        type: 'opening-handle',
        handle,
        openingType: openingHandle.type,
        openingId: openingHandle.openingId,
        key: `opening:${openingHandle.openingId}:${handle}`,
        direction: {
          x: geometry.endPoint.x - geometry.startPoint.x,
          y: geometry.endPoint.y - geometry.startPoint.y,
        },
      };
    }
    const openingHit = this.findOpeningNearPoint(point);
    if (openingHit)
      return { type: 'opening', openingType: openingHit.type, openingId: openingHit.openingId };
    // Bodies, for the cursor: a wall moves where structure moves, a room on a Floor canvas. The
    // wall first, as a press does: a faded wall's material can lie behind a covered stretch.
    const wall = pickWall(this, point)?.wall;
    if (wall) return { type: 'wall', wallId: wall.id };
    if (this.isFadedAt(point)) return FADED_HOVER;
    const room = this.findRoomAtPoint(point);
    return room ? { type: 'room', roomId: room.id } : null;
  }

  /**
   * Whether the handle or grip with `key` is hot (3-H1): under the pointer, or the one a running
   * gesture started on (it stays filled while dragged).
   */
  isHot(key) {
    const hover = this.gestureRunning() ? this.pressHover : this.hoverState;
    return Boolean(key) && hover?.key === key;
  }

  /** The pinned wall's badge at `point`, if any (drawn by `drawCornerControls`). */
  findPinBadge(point) {
    return (
      (this.pinBadges || []).find(
        (badge) => distance(badge.point, point) <= this.px(PIN_BADGE_RADIUS)
      ) || null
    );
  }

  /**
   * Shows or hides the plan's tooltip for a pinned wall's badge: the canvas sends `plan-tooltip`
   * with the text and the badge's box in client coordinates (`plan-tooltip.jsx`).
   */
  announcePinTip(badge) {
    if (!this.canvas?.dispatchEvent || typeof CustomEvent !== 'function') return;
    let detail = null;
    if (badge) {
      const box = this.canvas.getBoundingClientRect();
      const x = box.left + badge.point.x * this.zoomLevel + this.panOffset.x;
      const y = box.top + badge.point.y * this.zoomLevel + this.panOffset.y;
      const r = PIN_BADGE_RADIUS;
      detail = {
        text: planText('plan.wall.pinned'),
        box: { left: x - r, right: x + r, top: y - r, bottom: y + r, width: 2 * r, height: 2 * r },
      };
    }
    this.canvas.dispatchEvent(new CustomEvent('plan-tooltip', { bubbles: true, detail }));
  }

  /**
   * Sizes the canvas to its box. The bitmap has one pixel per screen pixel
   * (devicePixelRatio), so lines and text stay sharp on high-density screens; positions, pan
   * and zoom stay in CSS pixels.
   */
  resizeCanvas() {
    const rect = this.canvasContainer.getBoundingClientRect();
    const ratio = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    this.pixelRatio = ratio;
    this.viewWidth = rect.width;
    this.viewHeight = rect.height;
    this.canvas.width = Math.round(rect.width * ratio);
    this.canvas.height = Math.round(rect.height * ratio);
    if (this.fitPending && this.fitToContent({ render: false })) this.fitPending = false;
    this.render();
  }

  /** Screen pixels in canvas units: handles and hit distances keep their size at any zoom. */
  px(value) {
    return value / (this.zoomLevel || 1);
  }

  /** The canvas box in CSS pixels (the bitmap is larger on high-density screens). */
  getViewSize() {
    return {
      width: this.viewWidth ?? this.canvas.width,
      height: this.viewHeight ?? this.canvas.height,
    };
  }

  /** Re-sizes the bitmap when the screen density changes (another monitor, browser zoom). */
  watchPixelRatio() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    this.pixelRatioQuery?.removeEventListener?.('change', this.boundPixelRatioChange);
    this.boundPixelRatioChange ??= () => {
      this.resizeCanvas();
      this.watchPixelRatio();
    };
    this.pixelRatioQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    this.pixelRatioQuery.addEventListener?.('change', this.boundPixelRatioChange);
  }

  clearSelection() {
    cancelColumnCorner(this);
    this.insertionMark = null;
    this.selectedRoomId = null;
    this.selectedWallId = null;
    this.selectedDoorId = null;
    this.selectedWindowId = null;
    this.selectedColumnId = null;
    this.selectedBeamId = null;
    this.selectedWallBeamId = null;
    this.wallDragState = null;
    this.openingDragState = null;
    this.columnDragState = null;
    this.beamDragState = null;
    this.beamDraft = null;
    this.hoverState = null;
    this.rooms.forEach((room) => {
      if (room.previewRect) delete room.previewRect;
    });
    this.walls.forEach((wall) => {
      if (wall.previewPoints) delete wall.previewPoints;
    });
    if (Array.isArray(this.doors)) {
      this.doors.forEach((door) => {
        if (door.preview && door.preview.points) {
          delete door.preview;
        }
      });
    }
    if (Array.isArray(this.windows)) {
      this.windows.forEach((window) => {
        if (window.preview && window.preview.points) {
          delete window.preview;
        }
      });
    }
    if (Array.isArray(this.columns)) {
      this.columns.forEach((column) => {
        if (column.preview) {
          delete column.preview;
        }
      });
    }
    if (Array.isArray(this.beams)) {
      this.beams.forEach((beam) => {
        if (beam.preview) {
          delete beam.preview;
        }
      });
    }
    this.updateCursor();
    this.updateButtonStates();
    this.render();
  }

  async handleMouseDown(event) {
    // Panning with middle mouse button or space+left click (always allowed)
    if (event.button === 1 || (event.button === 0 && event.shiftKey)) {
      event.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      this.isPanning = true;
      this.panStartPoint = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      this.panStartOffset = { ...this.panOffset };
      this.canvas.style.cursor = cursorStyle('grabbing');
      return;
    }

    // Block all other interactions in read-only mode
    // A locked canvas (a view-only entry, a read-only record): what a double-click opens, and
    // what a click picks when released (`canvas-selection.js`, 2026-11-26).
    if (this.readOnly) {
      const press = lockedPress(this, this.getCanvasPoint(event));
      this.pendingFocus = press.open;
      this.lockedTarget = press.target;
      return;
    }

    const caps = getCapabilities(this.controller);
    const point = this.getCanvasPoint(event);
    // A wall beam selected from a problem stays until the next press (D1c).
    this.selectedWallBeamId = null;
    if (this.mode === 'pin') {
      this.pendingFocus = null;
      this.pinTarget = this.cutAllowed()
        ? pickWall(this, point, this.controller.scope?.roomId)?.wall.id
        : null;
      return;
    }
    // Drawing by typing (4g): a second click draws what is shown.
    if (this.drawEdit && DRAW_TYPED_MODES.includes(this.mode))
      return void finishDraw(this, drawPointer(this, point));
    if (['split', 'rejoin'].includes(this.mode)) {
      this.pendingFocus = null;
      this.cutGesture = this.cutAllowed();
      if (this.cutGesture) this.updateCutPlacement(point, event);
      return;
    }

    if (this.mode === MODE_DRAW_COLUMN) {
      if (!caps.canDrawColumn) return;
      const room = this.findRoomAtPoint(point);
      if (!room) {
        return;
      }
      const roomRect = this.getRoomRect(room.id);
      if (!roomRect) {
        return;
      }
      const placed = this.snapColumnPoint(point, {
        roomId: room.id,
        width: DEFAULT_COLUMN_WIDTH_M,
        height: DEFAULT_COLUMN_HEIGHT_M,
      });
      if (!placed) return;
      const ratios = columnRatios(placed.point, roomRect);
      const created = await this.controller?.createColumn?.(room.id, {
        centerU: ratios.u,
        centerV: ratios.v,
        width: DEFAULT_COLUMN_WIDTH_M,
        height: DEFAULT_COLUMN_HEIGHT_M,
        vertical: DEFAULT_COLUMN_VERTICAL_HEIGHT_M,
      });
      if (created) {
        this.selectedColumnId = created.id;
        this.selectedBeamId = null;
        this.selectedWallId = null;
        this.selectedDoorId = null;
        this.selectedWindowId = null;
      }
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_BEAM) {
      if (!caps.canDrawBeam) return;
      const room = this.findRoomAtPoint(point);
      if (!room) {
        return;
      }
      const roomRect = this.getRoomRect(room.id);
      if (!roomRect) {
        return;
      }
      // Its first end pulled too (3a, `beam-placement.js`).
      const startPoint = snapBeamEnd(this, point, { roomId: room.id, width: DEFAULT_BEAM_WIDTH_M });
      this.beamDraft = {
        roomId: room.id,
        start: startPoint,
        current: startPoint,
        preview: beamPreview(this, room.id, startPoint, startPoint),
      };
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_DOOR || this.mode === MODE_DRAW_WINDOW) {
      if (this.mode === MODE_DRAW_DOOR && !caps.canDrawDoor) return;
      if (this.mode === MODE_DRAW_WINDOW && !caps.canDrawWindow) return;
      const wallHit = openingWallAt(this, point);
      if (wallHit && wallHit.wall) {
        await this.placeOpening(this.mode === MODE_DRAW_DOOR ? 'door' : 'window', wallHit);
        this.updateButtonStates();
        this.updateCursor();
        this.render();
      }
      return;
    }

    if (this.mode === MODE_SELECT) {
      // A selected column's corner (4f): resized, the corner across kept.
      const columnCorner = columnCornerAt(this, point);
      if (columnCorner) {
        startColumnCorner(this, columnCorner, point);
        this.pendingFocus = () => this.controller?.focusColumn?.(columnCorner.columnId);
        this.render();
        return;
      }
      const corner = this.cornerAt(point);
      if (corner) {
        this.cornerDragState = { ...corner, pointerStart: point, moved: false };
        this.selectedRoomId = corner.roomId;
        this.selectedWallId = null;
        this.pendingFocus = () => this.controller.focusRoom(corner.roomId);
        this.render();
        return;
      }
      const roomHandleHit = this.findRoomHandle(point);
      if (roomHandleHit && roomHandleHit.room) {
        // A double-click opens what was pressed even where it can't be dragged (2026-11-22).
        this.pendingFocus = () => this.controller?.focusRoom(roomHandleHit.room.id);
        if (!caps.canResize) return this.selectRoomOf(roomHandleHit.room.id);
        const { room, handle } = roomHandleHit;
        const rect = room.previewRect || room.rect;
        if (rect) {
          this.selectedRoomId = room.id;
          this.selectedWallId = null;
          this.selectedDoorId = null;
          this.selectedWindowId = null;
          this.dragState = {
            type: 'resize',
            roomId: room.id,
            handle,
            baseRect: { ...rect },
            pointerStart: point,
            moved: false,
          };
          this.setHoverState(null);
          this.updateButtonStates();
          this.updateCursor();
          this.render();
          return;
        }
      }

      const wallHandleHit = this.findWallHandle(point);
      if (wallHandleHit && wallHandleHit.wall) {
        this.pendingFocus = () => this.controller?.focusWall(wallHandleHit.wall.id);
        if (!caps.canResize || !caps.canMoveStructural) return;
        const { wall, index } = wallHandleHit;
        const basePoints =
          wall.previewPoints && wall.previewPoints.length > 0
            ? clonePoints(wall.previewPoints)
            : clonePoints(wall.points);
        this.selectedRoomId = wall.roomId;
        this.selectedWallId = wall.id;
        this.selectedDoorId = null;
        this.selectedWindowId = null;
        this.wallDragState = {
          type: 'resize',
          wallId: wall.id,
          physicalWallId: wall.physicalWallId,
          handleIndex: index,
          originalPoints: basePoints,
          pointerStart: point,
          moved: false,
        };
        this.setHoverState(null);
        this.updateButtonStates();
        this.updateCursor();
        this.render();
        return;
      }

      // The selected wall's grip sits over whatever is under it (an opening in the middle).
      const gripWall = this.findWallGrip(point);
      if (gripWall) {
        this.startWallMove(gripWall, point);
        return;
      }

      // The selected beam's ends come before columns (3a): an end resting on a column's centre.
      const selectedEnd = this.selectedBeamId && this.findBeamHandle(point, this.selectedBeamId);
      const columnHit = selectedEnd ? null : this.findColumnHit(point);
      if (columnHit) {
        this.pendingFocus = () => this.controller?.focusColumn?.(columnHit.column.id);
        if (!caps.canMoveStructural) return this.selectRoomOf(columnHit.column.roomId);
        const { column } = columnHit;
        this.selectedColumnId = column.id;
        this.selectedBeamId = null;
        this.selectedWallId = null;
        this.selectedDoorId = null;
        this.selectedWindowId = null;
        const center = column._renderCenter || { x: point.x, y: point.y };
        this.columnDragState = {
          columnId: column.id,
          pointerStart: point,
          offsetX: center.x - point.x,
          offsetY: center.y - point.y,
          lastCenter: { x: center.x, y: center.y },
          moved: false,
        };
        this.setHoverState(null);
        this.updateButtonStates();
        this.updateCursor();
        this.render();
        return;
      }

      const beamHandleHit = selectedEnd || this.findBeamHandle(point);
      if (beamHandleHit) {
        this.pendingFocus = () => this.controller?.focusBeam?.(beamHandleHit.beam.id);
        if (!caps.canResize || !caps.canMoveStructural)
          return this.selectRoomOf(beamHandleHit.beam.roomId);
        const { beam, handle } = beamHandleHit;
        this.selectedBeamId = beam.id;
        this.selectedColumnId = null;
        this.selectedWallId = null;
        this.selectedDoorId = null;
        this.selectedWindowId = null;
        this.beamDragState = {
          beamId: beam.id,
          mode: handle === 'start' ? 'resize-start' : 'resize-end',
          handle,
          pointerStart: point,
          roomId: beam.roomId,
          original: {
            startPoint: beam._renderStart ? { ...beam._renderStart } : null,
            endPoint: beam._renderEnd ? { ...beam._renderEnd } : null,
            startU: beam.startU,
            startV: beam.startV,
            endU: beam.endU,
            endV: beam.endV,
            width: beam.width,
            height: beam.height,
          },
        };
        this.setHoverState(null);
        this.updateButtonStates();
        this.updateCursor();
        this.render();
        return;
      }

      const beamHit = this.findBeamHit(point);
      if (beamHit) {
        this.pendingFocus = () => this.controller?.focusBeam?.(beamHit.beam.id);
        if (!caps.canMoveStructural) return this.selectRoomOf(beamHit.beam.roomId);
        const { beam } = beamHit;
        this.selectedBeamId = beam.id;
        this.selectedColumnId = null;
        this.selectedWallId = null;
        this.selectedDoorId = null;
        this.selectedWindowId = null;
        const roomRect = this.getRoomRect(beam.roomId);
        const startPoint = beam._renderStart;
        const endPoint = beam._renderEnd;
        this.beamDragState = {
          beamId: beam.id,
          mode: 'move',
          pointerStart: point,
          roomId: beam.roomId,
          original: {
            startPoint: startPoint ? { ...startPoint } : null,
            endPoint: endPoint ? { ...endPoint } : null,
            startU: beam.startU,
            startV: beam.startV,
            endU: beam.endU,
            endV: beam.endV,
            width: beam.width,
            height: beam.height,
          },
          roomRect,
        };
        this.setHoverState(null);
        this.updateButtonStates();
        this.updateCursor();
        this.render();
        return;
      }

      // The capsule moves the opening where openings move (a Floor canvas too); an end that
      // can't resize it falls through to its body, which moves it.
      const openingHandleHit = this.findOpeningHandle(point);
      const handle = openingHandleHit?.handle;
      if (openingHandleHit && (handle === 'center' ? caps.canMove : caps.canResize)) {
        this.grabOpening(openingHandleHit, handle === 'center' ? 'move' : handle, point);
        return;
      }

      // Anywhere else on an opening selects it and moves it, as its centre handle does (before,
      // only the centre selected an opening that wasn't selected yet).
      const openingHit = this.findOpeningNearPoint(point);
      if (openingHit) {
        // The plan page can't move it; a double-click there still opens its room (2026-11-22).
        const focus = openingHit.type === 'door' ? 'focusDoor' : 'focusWindow';
        this.pendingFocus = () => this.controller?.[focus]?.(openingHit.openingId);
        if (!caps.canMove) return this.selectRoomOf(openingHit.geometry?.wall?.roomId);
        this.grabOpening(openingHit, 'move', point);
        return;
      }
    }

    if (this.mode === MODE_DRAW_ROOM) {
      if (!caps.canDrawRoom) return;
      if (!this.hasFloors) {
        return;
      }
      const corner = this.snapDraftCorner(point);
      this.draftStart = null;
      this.roomDraft = { start: corner, current: corner };
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_WALL) {
      if (!caps.canDrawWall) return;
      if (!this.selectedRoomId) {
        const hitRoom = this.findRoomAtPoint(point);
        if (hitRoom) {
          this.selectedRoomId = hitRoom.id;
        } else {
          return;
        }
      }
      const room = this.findRoomAtPoint(point);
      if (!room || room.id !== this.selectedRoomId) {
        this.wallDraft = null;
        return;
      }

      const snapStart = this.snapFreeWallPoint(point, room);
      this.wallDraft = { roomId: room.id, start: snapStart, end: snapStart };
      this.render();
      return;
    }

    const wall = pickWall(this, point)?.wall || null;
    const room = this.findRoomAtPoint(point);

    if (this.mode === MODE_SELECT && wall) {
      if (!caps.canMoveStructural) {
        this.pendingFocus = () => this.controller?.focusWall?.(wall.id);
        this.selectRoomOf(wall.roomId);
        return;
      }
      this.startWallMove(wall, point);
      return;
    }

    if (room) {
      // Openings follow `canMove`; the whole room moves only where `canMoveRoom` (a floor canvas).
      if (!caps.canMoveRoom) {
        this.pendingFocus = () => this.controller?.focusRoom(room.id);
        this.selectRoomOf(room.id);
        // In the room's own entry, a click on its floor puts the insertion mark there (3b), so
        // an element selected before (a wall a door would go in) is no longer.
        if (this.controller?.scope?.roomId === room.id) {
          this.selectedWallId = this.selectedDoorId = this.selectedWindowId = null;
          this.selectedColumnId = this.selectedBeamId = null;
          this.render();
        }
        return;
      }
      this.selectedRoomId = room.id;
      this.selectedWallId = null;
      this.selectedDoorId = null;
      this.selectedWindowId = null;
      this.dragState = {
        type: 'move',
        roomId: room.id,
        pointerStart: point,
        moved: false,
        offsetX: point.x - room.rect.x,
        offsetY: point.y - room.rect.y,
      };
      this.setHoverState(null);
      this.pendingFocus = () => this.controller?.focusRoom(room.id);
      this.updateButtonStates();
      this.updateCursor();
      this.render();
      return;
    }

    this.clearSelection();
  }

  handleMouseMove(event) {
    // Handle panning (always allowed)
    if (this.isPanning && this.panStartPoint && this.panStartOffset) {
      const rect = this.canvas.getBoundingClientRect();
      const currentX = event.clientX - rect.left;
      const currentY = event.clientY - rect.top;
      this.panOffset = {
        x: this.panStartOffset.x + (currentX - this.panStartPoint.x),
        y: this.panStartOffset.y + (currentY - this.panStartPoint.y),
      };
      this.render();
      return;
    }

    // Block edits while retaining the existing pan gesture in every tool.
    if (this.readOnly || this.mode === 'pin') {
      if (this.mode === MODE_SELECT) {
        const point = this.getCanvasPoint(event);
        // What a double-click there does, for the cursor (`canvas-selection.js`, C1).
        this.lockedHover = lockedCursor(this, point);
        this.setHoverState(this.isFadedAt(point) ? FADED_HOVER : null);
        this.updateCursor();
      }
      return;
    }

    const point = this.getCanvasPoint(event);
    if (['split', 'rejoin'].includes(this.mode)) {
      this.updateCutPlacement(point, event);
      return;
    }

    if (
      this.mode === MODE_SELECT &&
      !this.dragState &&
      !this.cornerDragState &&
      !this.wallDragState &&
      !this.openingDragState &&
      !this.roomDraft &&
      !this.wallDraft
    ) {
      this.setHoverState(this.hoverAt(point));
      // A read-only length's value says why in the plan's tooltip (4d-4).
      updateLengthTip(this, point);
    }

    // The room tool before its press: the corner a press would start at, pulled as the press
    // pulls it (into line with rooms and the floor below), with its guides (2026-11-22).
    // Drawn by typing (4g): it follows the pointer as far as its typed lengths let it.
    if (this.drawEdit && DRAW_TYPED_MODES.includes(this.mode)) {
      pointDraw(this, drawPointer(this, point));
      return;
    }
    if (this.mode === MODE_DRAW_ROOM && !this.roomDraft) {
      this.draftStart = this.hasFloors ? this.snapDraftCorner(point) : null;
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_ROOM && this.roomDraft) {
      this.roomDraft.current = this.snapDraftCorner(point);
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_WALL && this.wallDraft) {
      const room = this.rooms.find((r) => r.id === this.wallDraft.roomId);
      if (!room) return;
      this.wallDraft.end = this.snapFreeWallPoint(point, room, { from: this.wallDraft.start });
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_BEAM && this.beamDraft) {
      this.updateBeamDraft(point);
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.dragState) {
      const state = this.dragState;
      const room = this.rooms.find((r) => r.id === state.roomId);
      if (!room) return;

      if (state.type === 'move') {
        state.moved =
          state.moved ||
          Math.hypot(point.x - state.pointerStart.x, point.y - state.pointerStart.y) > 3;
        const width = room.rect.width;
        const height = room.rect.height;
        // Shift: one direction (SM1).
        const { point: to, only } = movePoint(state.pointerStart, point, event.shiftKey);
        const snappedOrigin = this.snapRoomOrigin(
          room,
          { x: to.x - state.offsetX, y: to.y - state.offsetY },
          only
        );
        const newRect = roundRectValues({
          x: snappedOrigin.x,
          y: snappedOrigin.y,
          width,
          height,
        });

        this.previewRoomMovement(room.id, newRect);
      } else if (state.type === 'resize') {
        const snappedPoint = this.snapPoint(point);
        const newRect = this.computeResizedRect(state.baseRect, state.handle, snappedPoint);
        if (newRect) {
          state.moved =
            state.moved ||
            newRect.x !== state.baseRect.x ||
            newRect.y !== state.baseRect.y ||
            newRect.width !== state.baseRect.width ||
            newRect.height !== state.baseRect.height;
          const roundedRect = roundRectValues(newRect);
          this.previewRoomMovement(room.id, roundedRect);
          state.previewRect = roundedRect;
        }
      }

      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.cornerDragState) {
      const state = this.cornerDragState;
      const delta = { x: point.x - state.pointerStart.x, y: point.y - state.pointerStart.y };
      state.moved ||= Math.hypot(delta.x, delta.y) * this.zoomLevel > 3;
      if (state.moved)
        state.previewPoint = this.controller.interaction.snapCorner(
          {
            x: state.point.x + delta.x,
            y: state.point.y + delta.y,
          },
          {
            originalPoint: state.point,
            roomId: state.roomId,
            vertexId: state.id,
            zoom: this.zoomLevel,
            bypass: Boolean(event.altKey),
          }
        );
      return;
    }

    if (this.mode === MODE_SELECT && this.wallDragState) {
      const state = this.wallDragState;
      const previewWall = this.walls.find((w) => w.id === state.wallId);
      // Candidate topology can replace this facing row during the gesture.
      // Read stable metadata from the accepted scene; write previews only to the view.
      const wall = this.controller?.walls?.get?.(state.wallId) || previewWall;
      if (!wall) return;
      const room = this.rooms.find((r) => r.id === wall.roomId);
      if (!room || !room.rect) return;

      if (state.type === 'move') {
        // Shift keeps a free wall to one direction (SM1); a room wall moves one way already.
        const freeMove = !wall.isBoundary && !wall.isCutPortion;
        const { point: to, only } = movePoint(
          state.pointerStart,
          point,
          freeMove && event.shiftKey
        );
        const deltaX = to.x - state.pointerStart.x;
        const deltaY = to.y - state.pointerStart.y;

        if (!state.moved && Math.abs(deltaX) + Math.abs(deltaY) > 1) {
          state.moved = true;
        }

        const newPoints = state.originalPoints.map((pt) => {
          const translated = {
            x: pt.x + deltaX,
            y: pt.y + deltaY,
          };
          if (this.controller?.interaction) return translated;
          if (wall.isBoundary || wall.isCutPortion) {
            const increment = this.gridSize / 10;
            return {
              x: Math.round(translated.x / increment) * increment,
              y: Math.round(translated.y / increment) * increment,
            };
          }
          const clamped = {
            x: clamp(translated.x, room.rect.x, room.rect.x + room.rect.width),
            y: clamp(translated.y, room.rect.y, room.rect.y + room.rect.height),
          };
          return this.snapPoint(clamped);
        });

        const freeWall = !wall.isBoundary && !wall.isCutPortion;
        const snappedPoints =
          freeWall && this.controller?.interaction?.snapFreeWallTranslation
            ? this.controller.interaction.snapFreeWallTranslation(newPoints, {
                roomId: room.id,
                wallId: wall.id,
                zoom: this.zoomLevel,
                originalPoints: state.originalPoints,
                bypass: Boolean(this.lastPointerEvent?.altKey),
                only,
              })
            : (wall.isBoundary || wall.isCutPortion) && this.controller?.interaction
              ? this.controller.interaction.snapWallTranslation(newPoints, {
                  perpendicular: wall.isCutPortion && !wall.isBoundary,
                  roomId: room.id,
                  physicalWallId: state.physicalWallId,
                  editingGroupId: wall.isCutPortion ? wall.editingGroupId : null,
                  faceId: wall.id,
                  zoom: this.zoomLevel,
                  originalPoints: state.originalPoints,
                  bypass: Boolean(this.lastPointerEvent?.altKey),
                })
              : newPoints;
        const roundedPoints = roundPoints(snappedPoints);
        if (previewWall) previewWall.previewPoints = roundedPoints;
        state.previewPoints = roundedPoints;
      } else if (state.type === 'resize') {
        // A click within a handle's tolerance is still a click, even off its exact centre.
        if (!state.moved && distance(point, state.pointerStart) <= 1) return;
        state.moved = true;
        const snappedPoint = wall.isBoundary
          ? {
              x: Math.round(point.x / (this.gridSize / 10)) * (this.gridSize / 10),
              y: Math.round(point.y / (this.gridSize / 10)) * (this.gridSize / 10),
            }
          : this.snapFreeWallPoint(point, room, {
              from: state.originalPoints[
                state.handleIndex === 0 ? state.originalPoints.length - 1 : 0
              ],
              wallId: wall.id,
            });
        let newPoints = state.originalPoints.map((pt, idx) =>
          idx === state.handleIndex ? { ...snappedPoint } : { ...pt }
        );
        if ((wall.isBoundary || wall.isCutPortion) && this.controller?.interaction) {
          const a = state.originalPoints[0],
            b = state.originalPoints.at(-1);
          const length = Math.hypot(b.x - a.x, b.y - a.y);
          const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
          const base = state.originalPoints[state.handleIndex];
          const amount = (point.x - base.x) * normal.x + (point.y - base.y) * normal.y;
          newPoints = this.controller.interaction.snapTranslation(
            state.originalPoints.map((pt) => ({
              x: pt.x + normal.x * amount,
              y: pt.y + normal.y * amount,
            })),
            {
              roomId: room.id,
              physicalWallId: state.physicalWallId,
              editingGroupId: wall.isCutPortion ? wall.editingGroupId : null,
              faceId: wall.id,
              zoom: this.zoomLevel,
              originalPoints: state.originalPoints,
              bypass: Boolean(this.lastPointerEvent?.altKey),
            }
          );
        }

        const roundedPoints = roundPoints(newPoints);
        if (previewWall) previewWall.previewPoints = roundedPoints;
        state.previewPoints = roundedPoints;
      }

      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.openingDragState) {
      const state = this.openingDragState;
      const opening = this.getOpeningById(state.type, state.openingId);
      if (!opening) return;
      const wall = this.walls.find((w) => w.id === opening.wallId);
      if (!wall) return;

      const renderedPoints = this.getRenderedWallPoints(wall);
      if (!Array.isArray(renderedPoints) || renderedPoints.length < 2) return;

      if (state.handle === 'move') {
        // A click doesn't move the opening; a drag keeps the point where it was grabbed under
        // the pointer (it can be grabbed anywhere on its band, not only at its centre).
        if (!state.moved && distance(point, state.pointerStart) < this.px(3)) return;
        let segmentIndex = state.originalSegmentIndex;
        let centerRatio;
        const wallHit = this.findWallNearPoint(point);
        if (wallHit && wallHit.wall && wallHit.wall.id === wall.id) {
          segmentIndex = wallHit.segmentIndex;
          centerRatio = clamp(wallHit.ratio, 0, 1);
        } else {
          const segment = getSegmentPoints(renderedPoints, segmentIndex);
          if (!segment) return;
          centerRatio = clamp(projectScalarToSegment(point, segment.start, segment.end), 0, 1);
        }
        if (state.grabOffset === undefined) {
          const segment = getSegmentPoints(renderedPoints, state.originalSegmentIndex);
          state.grabOffset =
            segment && state.grabCenter
              ? projectScalarToSegment(state.pointerStart, segment.start, segment.end) -
                projectScalarToSegment(state.grabCenter, segment.start, segment.end)
              : 0;
        }
        centerRatio -= state.grabOffset;
        // Between the columns against the wall (3b), when the opening fits there.
        const between =
          segmentIndex === state.originalSegmentIndex
            ? columnStretch(this, wall, segmentIndex, state.originalStart, state.originalEnd)
            : null;
        const stretch = between && between[1] - between[0] >= state.spanRatio ? between : [0, 1];
        const minCenter = stretch[0] + state.spanRatio / 2;
        const maxCenter = stretch[1] - state.spanRatio / 2;
        const clampedCenter = clamp(centerRatio, minCenter, maxCenter);
        const startRatio = clamp(clampedCenter - state.spanRatio / 2, 0, 1 - state.spanRatio);
        const endRatio = clamp(startRatio + state.spanRatio, 0, 1);
        // Whole centimetres from the wall start, the width kept.
        const snapped = keepInStretch(
          snapOpeningRatios(wall.bindings?.[segmentIndex], startRatio, endRatio, {
            keepWidth: true,
            step: this.lengthStep,
          }),
          between && stretch,
          wall.bindings?.[segmentIndex],
          true,
          this.lengthStep
        );
        state.preview = {
          startRatio: snapped.startRatio,
          endRatio: snapped.endRatio,
          segmentIndex,
        };
        state.moved = true;
      } else {
        // As a whole opening: a click doesn't resize it, and the edge moves as far as the pointer
        // from where it was grabbed, not to the pointer (2026-12-14: a click by a door's edge
        // made it 8 cm narrower).
        if (!state.moved && distance(point, state.pointerStart) < this.px(3)) return;
        const segment = getSegmentPoints(renderedPoints, state.originalSegmentIndex);
        if (!segment) return;
        const along = (at) => projectScalarToSegment(at, segment.start, segment.end);
        const grabbed = state.handle === 'start' ? state.originalStart : state.originalEnd;
        const ratio = clamp(grabbed + along(point) - along(state.pointerStart), 0, 1);
        let startRatio = state.originalStart;
        let endRatio = state.originalEnd;
        // Not past the columns against the wall (3b).
        const stretch = columnStretch(
          this,
          wall,
          state.originalSegmentIndex,
          state.originalStart,
          state.originalEnd
        ) || [0, 1];
        if (state.handle === 'start') {
          const maxStart = Math.max(0, endRatio - MIN_OPENING_RATIO);
          startRatio = clamp(ratio, Math.min(stretch[0], maxStart), maxStart);
          if (endRatio - startRatio < MIN_OPENING_RATIO) {
            startRatio = Math.max(0, endRatio - MIN_OPENING_RATIO);
          }
        } else {
          endRatio = clamp(
            ratio,
            Math.max(startRatio + MIN_OPENING_RATIO, 0),
            Math.max(stretch[1], startRatio + MIN_OPENING_RATIO)
          );
          if (endRatio - startRatio < MIN_OPENING_RATIO) {
            endRatio = Math.min(1, startRatio + MIN_OPENING_RATIO);
          }
        }
        const spanRatio = clamp(endRatio - startRatio, MIN_OPENING_RATIO, 1);
        // Both ends on whole centimetres.
        const snapped = keepInStretch(
          snapOpeningRatios(wall.bindings?.[state.originalSegmentIndex], startRatio, endRatio, {
            step: this.lengthStep,
          }),
          stretch,
          wall.bindings?.[state.originalSegmentIndex],
          false,
          this.lengthStep
        );
        state.preview = {
          startRatio: snapped.startRatio,
          endRatio: snapped.endRatio,
          segmentIndex: state.originalSegmentIndex,
        };
        state.spanRatio = spanRatio;
        state.moved =
          state.moved ||
          Math.abs(startRatio - state.originalStart) > 0.0005 ||
          Math.abs(endRatio - state.originalEnd) > 0.0005;
      }

      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.columnCornerState) {
      const keys = { bypass: Boolean(event.altKey), oneWay: Boolean(event.shiftKey) };
      if (dragColumnCorner(this, point, keys)) this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.columnDragState) {
      const state = this.columnDragState;
      const column = this.columns.find((c) => c.id === state.columnId);
      if (!column) return;
      const roomRect = this.getRoomRect(column.roomId);
      if (!roomRect) return;

      // A click that wobbles a little is still a click: it doesn't move the column.
      if (!state.moved && distance(point, state.pointerStart) <= this.px(3)) return;
      // Shift: one direction (SM1).
      const { point: to, only } = movePoint(state.pointerStart, point, event.shiftKey);
      const snapped = this.snapColumnPoint(
        { x: to.x + state.offsetX, y: to.y + state.offsetY },
        {
          roomId: column.roomId,
          columnId: column.id,
          width: column.width || DEFAULT_COLUMN_WIDTH_M,
          height: column.height || DEFAULT_COLUMN_HEIGHT_M,
          from: state.lastCenter,
          only,
        }
      );
      if (!snapped) return;
      state.lastCenter = snapped.point;
      const ratios = columnRatios(snapped.point, roomRect);
      column.preview = {
        centerU: ratios.u,
        centerV: ratios.v,
      };
      state.moved = true;
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.beamDragState) {
      const state = this.beamDragState;
      const beam = this.beams.find((b) => b.id === state.beamId);
      if (!beam) return;
      const roomId = state.roomId || beam.roomId;
      const roomRect = this.getRoomRect(roomId);
      if (!roomRect) return;
      // A click that wobbles a little is still a click: it doesn't move the beam.
      if (!state.moved && distance(point, state.pointerStart) <= this.px(3)) return;

      // Through core's beam snapping (3a, `beam-placement.js`).
      const at = (u, v) => ({
        x: roomRect.x + u * roomRect.width,
        y: roomRect.y + v * roomRect.height,
      });
      const originalStart =
        state.original.startPoint || at(state.original.startU, state.original.startV);
      const originalEnd = state.original.endPoint || at(state.original.endU, state.original.endV);
      const beamOptions = {
        roomId,
        beamId: beam.id,
        width: state.original.width || DEFAULT_BEAM_WIDTH_M,
      };
      let startPoint = originalStart;
      let endPoint = originalEnd;
      if (state.mode === 'move') {
        // Shift: one direction (SM1).
        const { point: to, only } = movePoint(state.pointerStart, point, event.shiftKey);
        const delta = { x: to.x - state.pointerStart.x, y: to.y - state.pointerStart.y };
        [startPoint, endPoint] = snapBeamMove(
          this,
          [originalStart, originalEnd].map((p) => ({ x: p.x + delta.x, y: p.y + delta.y })),
          { ...beamOptions, originalPoints: [originalStart, originalEnd], only }
        );
      } else if (state.mode === 'resize-start') {
        startPoint = snapBeamEnd(this, point, { ...beamOptions, from: originalEnd });
      } else if (state.mode === 'resize-end') {
        endPoint = snapBeamEnd(this, point, { ...beamOptions, from: originalStart });
      } else {
        return;
      }

      const preview = beamPreview(this, roomId, startPoint, endPoint);
      if (preview) {
        beam.preview = preview;
        if (!state.moved) {
          const diff =
            Math.abs(preview.startU - beam.startU) +
            Math.abs(preview.startV - beam.startV) +
            Math.abs(preview.endU - beam.endU) +
            Math.abs(preview.endV - beam.endV);
          if (diff > 0.0005) {
            state.moved = true;
          }
        }
      }
      this.render();
      return;
    }
  }

  async handleMouseUp(event) {
    // Stop panning (always allowed)
    if (this.isPanning) {
      this.isPanning = false;
      this.panStartPoint = null;
      this.panStartOffset = null;
      this.updateCursor();
      return;
    }

    // A locked canvas: a click picks what it pressed.
    if (this.readOnly) return releaseLockedPress(this, this.getCanvasPoint(event));

    const point = this.getCanvasPoint(event);
    if (['split', 'rejoin'].includes(this.mode)) {
      const target = this.cutDraft;
      const allowed = this.cutGesture && this.cutAllowed();
      this.cutGesture = false;
      // Split places its mark, a distance typed then (4e, T8); Rejoin rejoins at once.
      if (this.mode === 'split') {
        if (allowed) placeSplit(this, target);
        return;
      }
      if (allowed && target) await this.controller.rejoinCut(target.id);
      this.cutDraft = this.cutTarget = null;
      this.render();
      return;
    }

    // Drawn by typing (4g): its second click drew it on the press.
    if (this.drawEdit && DRAW_TYPED_MODES.includes(this.mode)) return;
    if (this.mode === MODE_DRAW_ROOM && this.roomDraft) {
      // A click, not a drag: the first corner placed, its width and depth typed (4g-1, TD2).
      if (releasedAsClick(this, point))
        return void startRoomDraw(this, this.roomDraft.start, this.snapDraftCorner(point));
      const rect = this.normalizeRectangle(this.roomDraft.start, this.snapDraftCorner(point));
      this.roomDraft = null;

      if (rect.width >= 5 && rect.height >= 5) {
        const snapped = {
          x: this.snapCoordinate(rect.x),
          y: this.snapCoordinate(rect.y),
          width: this.snapSize(rect.width),
          height: this.snapSize(rect.height),
        };
        const created = await this.controller?.createRoom(snapped);
        if (created) this.selectedRoomId = created.id;
      }

      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_WALL && this.wallDraft) {
      const room = this.rooms.find((r) => r.id === this.wallDraft.roomId);
      if (room) {
        const endPoint = this.snapFreeWallPoint(point, room, { from: this.wallDraft.start });
        // A click, not a drag: the first end placed, its length typed (4g-2, TD2).
        if (releasedAsClick(this, point)) {
          const { start } = this.wallDraft;
          return void startLineDraw(this, {
            kind: 'wall',
            roomId: room.id,
            start,
            pointer: endPoint,
          });
        }
        if (distance(this.wallDraft.start, endPoint) > 3) {
          const wallPoints = roundPoints([this.wallDraft.start, endPoint]);
          const created = await this.controller?.createWall(room.id, wallPoints);
          if (created) this.selectedWallId = created.id;
        }
      }
      this.wallDraft = null;
      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_DRAW_BEAM && this.beamDraft) {
      const draft = this.beamDraft;
      // A click, not a drag: the first end placed, its length typed (4g-2, TD2).
      if (releasedAsClick(this, point))
        return void startLineDraw(this, {
          kind: 'beam',
          roomId: draft.roomId,
          start: draft.start,
          pointer: draft.current,
          width: DEFAULT_BEAM_WIDTH_M,
          height: DEFAULT_BEAM_HEIGHT_M,
        });
      if (draft.preview) {
        const preview = draft.preview;
        const startPoint = preview.startPoint;
        const endPoint = preview.endPoint;
        const length = startPoint && endPoint ? distance(startPoint, endPoint) : 0;
        if (length > 5) {
          const created = await this.controller?.createBeam?.(draft.roomId, {
            startU: preview.startU,
            startV: preview.startV,
            endU: preview.endU,
            endV: preview.endV,
            width: DEFAULT_BEAM_WIDTH_M,
            height: DEFAULT_BEAM_HEIGHT_M,
          });
          if (created) {
            this.selectedBeamId = created.id;
            this.selectedColumnId = null;
            this.selectedDoorId = null;
            this.selectedWindowId = null;
            this.selectedWallId = null;
          }
        }
      }
      this.beamDraft = null;
      this.render();
      this.updateCursor();
      this.updateButtonStates();
      return;
    }

    if (this.mode === MODE_SELECT && this.dragState) {
      const state = this.dragState;
      const room = this.rooms.find((r) => r.id === state.roomId);
      if (room) {
        const commitRect = room.previewRect || room.rect;
        if (commitRect && state.moved) {
          await this.controller?.updateRoom(room.id, commitRect);
        }
      }
      this.dragState = null;
      this.rooms.forEach((r) => delete r.previewRect);
      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.cornerDragState) {
      const state = this.cornerDragState;
      this.cornerDragState = null;
      if (state.moved && state.previewPoint)
        await this.controller.updateCorner(state.roomId, state.id, state.previewPoint);
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.wallDragState) {
      const state = this.wallDragState;
      this.wallDragState = null;
      try {
        if (state.previewPoints && state.moved)
          await this.controller?.updateWall(state.wallId, state.previewPoints);
      } finally {
        for (const wall of this.walls) delete wall.previewPoints;
        this.updateCursor();
        this.updateButtonStates();
        this.render();
      }
      return;
    }

    if (this.mode === MODE_SELECT && this.openingDragState) {
      const state = this.openingDragState;
      const updates = state.moved ? this.openingDragUpdates(state) : null;
      if (updates) {
        if (state.type === 'door') await this.controller?.updateDoor?.(state.openingId, updates);
        else await this.controller?.updateWindow?.(state.openingId, updates);
      }
      this.openingDragState = null;
      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.columnCornerState) {
      await endColumnCorner(this);
      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.columnDragState) {
      const state = this.columnDragState;
      const column = this.columns.find((c) => c.id === state.columnId);
      if (column) {
        const preview = column.preview;
        if (preview && state.moved) {
          await this.controller?.updateColumn?.(column.id, {
            centerU: preview.centerU,
            centerV: preview.centerV,
          });
        }
        if (column.preview) {
          delete column.preview;
        }
      }
      this.columnDragState = null;
      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }

    if (this.mode === MODE_SELECT && this.beamDragState) {
      const state = this.beamDragState;
      const beam = this.beams.find((b) => b.id === state.beamId);
      if (beam) {
        const preview = beam.preview;
        if (preview && state.moved) {
          await this.controller?.updateBeam?.(beam.id, {
            startU: preview.startU,
            startV: preview.startV,
            endU: preview.endU,
            endV: preview.endV,
          });
        }
        if (beam.preview) {
          delete beam.preview;
        }
      }
      this.beamDragState = null;
      this.updateCursor();
      this.updateButtonStates();
      this.render();
      return;
    }
  }

  handleMouseLeave() {
    updateLengthTip(this, null);
    this.cutGesture = false;
    if (!this.splitEdit) this.cutDraft = null;
    // What is drawn by typing stays when the pointer leaves (onto its field, too; 4g).
    if (this.mode === MODE_DRAW_ROOM && !this.drawEdit) {
      this.roomDraft = null;
      if (this.draftStart) this.controller?.interaction?.reset?.();
      this.draftStart = null;
    }
    if (this.mode === MODE_DRAW_WALL && !this.drawEdit) {
      this.wallDraft = null;
    }
    if (this.mode === MODE_DRAW_BEAM && !this.drawEdit) {
      this.beamDraft = null;
    }
    if (this.mode === MODE_SELECT) {
      this.rooms.forEach((r) => delete r.previewRect);
      this.dragState = null;
      if (this.wallDragState) {
        const wall = this.walls.find((w) => w.id === this.wallDragState.wallId);
        if (wall) {
          delete wall.previewPoints;
        }
        this.wallDragState = null;
      }
      if (this.columnDragState) {
        const column = this.columns.find((c) => c.id === this.columnDragState.columnId);
        if (column && column.preview) {
          delete column.preview;
        }
        this.columnDragState = null;
      }
      cancelColumnCorner(this);
      if (this.beamDragState) {
        const beam = this.beams.find((b) => b.id === this.beamDragState.beamId);
        if (beam && beam.preview) {
          delete beam.preview;
        }
        this.beamDragState = null;
      }
      this.openingDragState = null;
      this.setHoverState(null);
    }
    this.updateCursor();
    this.updateButtonStates();
    this.render();
  }

  /**
   * Convert screen coordinates to world (canvas) coordinates,
   * accounting for zoom and pan.
   */
  getCanvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;

    // Convert screen coordinates to world coordinates
    return {
      x: (screenX - this.panOffset.x) / this.zoomLevel,
      y: (screenY - this.panOffset.y) / this.zoomLevel,
    };
  }

  /**
   * Convert world coordinates to screen coordinates.
   */
  worldToScreen(worldPoint) {
    return {
      x: worldPoint.x * this.zoomLevel + this.panOffset.x,
      y: worldPoint.y * this.zoomLevel + this.panOffset.y,
    };
  }

  normalizeRectangle(start, end) {
    const x1 = start.x;
    const y1 = start.y;
    const x2 = end.x;
    const y2 = end.y;
    return {
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
    };
  }

  /**
   * Get the effective snap size based on current zoom level.
   * At higher zoom levels, use finer snapping.
   * At lower zoom levels, use coarser snapping.
   *
   * Thresholds:
   * - zoom <= 0.5: snap to 5m (gridSize * 5)
   * - zoom < 1.5: snap to 1m (gridSize)
   * - zoom >= 1.5: snap to 10cm (gridSize / 10)
   */
  getEffectiveSnapSize() {
    if (this.zoomLevel <= 0.5) {
      return this.gridSize * 5; // 5m snap at very low zoom
    }
    if (this.zoomLevel >= 1.5) {
      return this.gridSize / 10; // 10cm snap at high zoom
    }
    return this.gridSize; // 1m snap at normal zoom
  }

  snapCoordinate(value) {
    if (this.controller?.interaction) return value;
    const snapSize = this.getEffectiveSnapSize();
    return Math.round(value / snapSize) * snapSize;
  }

  snapSize(value) {
    if (this.controller?.interaction) return Math.max(0.001, value);
    const snapSize = this.getEffectiveSnapSize();
    return Math.max(snapSize, Math.round(value / snapSize) * snapSize);
  }

  snapPoint(point) {
    if (this.controller?.interaction)
      return this.controller.interaction.snapPoint(point, {
        roomId: this.dragState?.roomId,
        zoom: this.zoomLevel,
        bypass: Boolean(this.lastPointerEvent?.altKey),
      });
    const snapped = {
      x: this.snapCoordinate(point.x),
      y: this.snapCoordinate(point.y),
    };

    let bestPoint = snapped;
    let bestDistance = SNAP_RADIUS + 1;

    this.rooms.forEach((room) => {
      const vertices = room.rect
        ? [
            { x: room.rect.x, y: room.rect.y },
            { x: room.rect.x + room.rect.width, y: room.rect.y },
            { x: room.rect.x, y: room.rect.y + room.rect.height },
            { x: room.rect.x + room.rect.width, y: room.rect.y + room.rect.height },
          ]
        : [];

      vertices.forEach((vertex) => {
        const dist = distance(vertex, point);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestPoint = { x: vertex.x, y: vertex.y };
        }
      });
    });

    return roundPointValues(bestPoint);
  }

  /**
   * An end of a free wall being drawn or dragged, through core's free wall snapping: horizontal or
   * vertical with `from`, pulls, lining up, the 1 cm step, and never outside the room. Without it
   * (an older core), the room's edges as before.
   */
  snapFreeWallPoint(point, room, { from = null, wallId = null } = {}) {
    const interaction = this.controller?.interaction;
    if (!interaction?.snapFreeWallEnd) return this.snapToRoomEdges(point, room);
    return roundPointValues(
      interaction.snapFreeWallEnd(point, {
        roomId: room.id,
        wallId,
        from,
        zoom: this.zoomLevel,
        bypass: Boolean(this.lastPointerEvent?.altKey),
      })
    );
  }

  /**
   * "Add door", "Add window" or "Add column" (3b): adds one where the selection and the insertion
   * mark say (`add-elements.js`), then selects it. Without the selection it needs, the status line
   * says what to select; where it can't go, a refusal says so.
   * @param {'door' | 'window' | 'column'} kind
   */
  async addElement(kind) {
    const result = await addPlanElement(this, kind, {
      door: { width: DEFAULT_DOOR_WIDTH_M },
      window: { width: DEFAULT_WINDOW_WIDTH_M },
      column: {
        width: DEFAULT_COLUMN_WIDTH_M,
        height: DEFAULT_COLUMN_HEIGHT_M,
        vertical: DEFAULT_COLUMN_VERTICAL_HEIGHT_M,
      },
    });
    if (result.status === 'needs') return this.showHint(result.hintKey);
    if (result.status === 'refused') {
      this.receiveIssues([{ code: 'no_room_to_add', message: planText(result.messageKey) }]);
      return;
    }
    if (result.status !== 'added') return;
    const field = {
      door: 'selectedDoorId',
      window: 'selectedWindowId',
      column: 'selectedColumnId',
    };
    const wallId = this.selectedWallId;
    this.selectedDoorId = this.selectedWindowId = this.selectedColumnId = null;
    this.selectedBeamId = null;
    this[field[kind]] = result.id;
    this.selectedWallId = kind === 'column' ? null : wallId;
    this.insertionMark = null;
    this.updateButtonStates();
    this.render();
  }

  /** Whether the gesture under way has moved something (a drag or a resize, not a click). */
  gestureMoved() {
    return [
      this.dragState,
      this.cornerDragState,
      this.wallDragState,
      this.columnDragState,
      this.columnCornerState,
      this.beamDragState,
      this.openingDragState,
    ].some((state) => state?.moved);
  }

  /**
   * Shows a hint in the status line (a command waiting for a selection; a double-click on what the
   * entry can't open, with its `params`) until the next press.
   */
  showHint(key, params = null) {
    this.hintOverride = key;
    this.hintParams = params;
    this.updateStatusLine();
  }

  /**
   * A column's centre through core's column snapping (`column-placement.js`); null when it fits
   * nowhere near. Without it (an older core), inside its room's box with the centre on a nearby
   * wall line, as before.
   * @param {{ x: number, y: number }} center
   * @param {{ roomId: string, columnId?: string, width: number, height: number, from?: object }} column
   * @returns {{ point: { x: number, y: number } } | null}
   */
  snapColumnPoint(center, column) {
    const snapped = snapColumnCentre(this, center, column, (point) => {
      const clamped = clampPointToRoom(point, this.getRoomRect(column.roomId));
      const wallSnap = this.snapPointToWall(clamped, column.roomId);
      return wallSnap ? wallSnap.point : clamped;
    });
    return snapped ? { point: { x: snapped.x, y: snapped.y } } : null;
  }

  snapToRoomEdges(point, room) {
    const rect = room.rect;
    if (!rect) return this.snapPoint(point);

    const snapped = this.snapPoint(point);
    const insideX = snapped.x >= rect.x && snapped.x <= rect.x + rect.width;
    const insideY = snapped.y >= rect.y && snapped.y <= rect.y + rect.height;

    const clamped = {
      x: clamp(snapped.x, rect.x, rect.x + rect.width),
      y: clamp(snapped.y, rect.y, rect.y + rect.height),
    };

    const vertices = [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.width, y: rect.y },
      { x: rect.x + rect.width, y: rect.y + rect.height },
      { x: rect.x, y: rect.y + rect.height },
    ];

    let bestVertex = null;
    let bestDistance = SNAP_RADIUS;

    vertices.forEach((vertex) => {
      const dist = distance(vertex, snapped);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestVertex = vertex;
      }
    });

    if (bestVertex) {
      return roundPointValues(bestVertex);
    }

    const edgeOptions = [];
    if (insideY) {
      edgeOptions.push({ point: { x: rect.x, y: snapped.y }, dist: Math.abs(snapped.x - rect.x) });
      edgeOptions.push({
        point: { x: rect.x + rect.width, y: snapped.y },
        dist: Math.abs(snapped.x - (rect.x + rect.width)),
      });
    }
    if (insideX) {
      edgeOptions.push({ point: { x: snapped.x, y: rect.y }, dist: Math.abs(snapped.y - rect.y) });
      edgeOptions.push({
        point: { x: snapped.x, y: rect.y + rect.height },
        dist: Math.abs(snapped.y - (rect.y + rect.height)),
      });
    }

    const nearestEdge = edgeOptions.sort((a, b) => a.dist - b.dist)[0];
    if (nearestEdge && nearestEdge.dist < SNAP_RADIUS) {
      return roundPointValues(nearestEdge.point);
    }

    if (!insideX || !insideY) {
      return roundPointValues(clamped);
    }

    return roundPointValues(snapped);
  }

  findRoomAtPoint(point) {
    for (let i = this.rooms.length - 1; i >= 0; i -= 1) {
      const room = this.rooms[i];
      if (room && room.isDimmed) continue;
      if (room._labelRect && pointInRect(point, room._labelRect)) {
        return room;
      }
      const rect = room.previewRect || room.rect;
      if (!rect) continue;
      if (pointInRoom(point, room)) {
        return room;
      }
    }
    return null;
  }

  getRoomById(roomId) {
    return this.rooms.find((room) => room.id === roomId) || null;
  }

  getRoomRect(roomId) {
    const room = this.getRoomById(roomId);
    if (!room) return null;
    return room.previewRect || room.rect || null;
  }

  updateBeamDraft(point) {
    if (!this.beamDraft) return;
    const { roomId, start } = this.beamDraft;
    if (!this.getRoomRect(roomId)) return;
    const current = snapBeamEnd(this, point, { roomId, from: start, width: DEFAULT_BEAM_WIDTH_M });
    this.beamDraft.current = current;
    this.beamDraft.preview = beamPreview(this, roomId, start, current);
  }

  findColumnHit(point) {
    const tolerance = this.px(OPENING_HIT_TOLERANCE);
    for (let i = this.columns.length - 1; i >= 0; i -= 1) {
      const column = this.columns[i];
      if (!column) continue;
      if (column.isDimmed) continue;
      const rect = column._renderRect ? inflateRect(column._renderRect, tolerance / 2) : null;
      const labelRect = column._labelRect;
      if (labelRect && pointInRect(point, labelRect)) {
        return { type: 'label', column };
      }
      if (rect && pointInRect(point, rect)) {
        return { type: 'body', column };
      }
    }
    return null;
  }

  /** A beam's end under `point` (`onlyId`: that beam's only). */
  findBeamHandle(point, onlyId = null) {
    const tolerance = this.px(OPENING_HANDLE_RADIUS + 2);
    if (!Array.isArray(this.beams)) return null;
    for (let i = 0; i < this.beams.length; i += 1) {
      const beam = this.beams[i];
      if (!beam || (onlyId && beam.id !== onlyId)) continue;
      if (beam.isDimmed || !this.roomBeamShown(beam)) continue;
      const start = beam._renderStart;
      const end = beam._renderEnd;
      if (start && distance(point, start) <= tolerance) {
        return { beam, handle: 'start' };
      }
      if (end && distance(point, end) <= tolerance) {
        return { beam, handle: 'end' };
      }
    }
    return null;
  }

  findBeamHit(point) {
    const tolerance = this.px(OPENING_HIT_TOLERANCE);
    if (!Array.isArray(this.beams)) return null;
    for (let i = this.beams.length - 1; i >= 0; i -= 1) {
      const beam = this.beams[i];
      if (!beam) continue;
      if (beam.isDimmed || !this.roomBeamShown(beam)) continue;
      const start = beam._renderStart;
      const end = beam._renderEnd;
      if (start && end) {
        const dist = pointToSegmentDistance(point, start, end);
        if (dist <= tolerance) {
          return { type: 'segment', beam };
        }
      }
      const labelRect = beam._labelRect;
      if (labelRect && pointInRect(point, labelRect)) {
        return { type: 'label', beam };
      }
    }
    return null;
  }

  getRoomHandlePositions(rect) {
    if (!rect) return {};
    return {
      'top-left': { x: rect.x, y: rect.y },
      'top-right': { x: rect.x + rect.width, y: rect.y },
      'bottom-right': { x: rect.x + rect.width, y: rect.y + rect.height },
      'bottom-left': { x: rect.x, y: rect.y + rect.height },
    };
  }

  findRoomHandle(point) {
    if (this.controller?.getCornerPlacement) return null;
    if (!point) return null;
    const hitOffset = this.px(ROOM_HANDLE_HIT_SIZE) / 2;
    for (let i = this.rooms.length - 1; i >= 0; i -= 1) {
      const room = this.rooms[i];
      if (room && room.isDimmed) continue;
      const rect = room.previewRect || room.rect;
      if (!rect) continue;
      const handles = this.getRoomHandlePositions(rect);
      const entries = Object.entries(handles);
      for (let j = 0; j < entries.length; j += 1) {
        const [key, handlePoint] = entries[j];
        if (
          Math.abs(point.x - handlePoint.x) <= hitOffset &&
          Math.abs(point.y - handlePoint.y) <= hitOffset
        ) {
          return { room, handle: key, handlePoint };
        }
      }
    }
    return null;
  }

  /**
   * The nearest wall to `point`, along its row; `lineOf` gives another line for each wall (a press
   * picks along the line it lights up over, `wall-pick.js`).
   */
  findWallNearPoint(point, roomId = null, lineOf = (wall) => this.getRenderedWallPoints(wall)) {
    let bestMatch = null;
    let bestDistance = this.px(WALL_HIT_TOLERANCE);

    this.walls.forEach((wall) => {
      if (wall && wall.isDimmed) return;
      if (roomId && wall.roomId !== roomId) {
        return;
      }
      const renderedPoints = lineOf(wall);
      if (!Array.isArray(renderedPoints) || renderedPoints.length < 2) {
        return;
      }

      if (wall._labelRect && pointInRect(point, wall._labelRect)) {
        const start = renderedPoints[0];
        const end = renderedPoints[renderedPoints.length - 1] || start;
        bestDistance = 0;
        bestMatch = {
          wall,
          onName: true,
          segmentIndex: 0,
          distance: 0,
          ratio: 0.5,
          closestPoint:
            start && end
              ? {
                  x: (start.x + end.x) / 2,
                  y: (start.y + end.y) / 2,
                }
              : { x: point.x, y: point.y },
        };
        return;
      }

      const inMaterial = this.wallFootprints
        ?.find((entry) => entry.id === wall.physicalWallId)
        ?.polygons.some((vertices) => pointInRoom(point, { vertices }));
      for (let index = 0; index < renderedPoints.length - 1; index += 1) {
        const start = renderedPoints[index];
        const end = renderedPoints[index + 1];
        const distanceToSegment = pointToSegmentDistance(point, start, end);
        const along = projectScalarToSegment(point, start, end);
        if (
          distanceToSegment < bestDistance ||
          (inMaterial && !bestMatch && along >= 0 && along <= 1)
        ) {
          const ratio = clamp(projectScalarToSegment(point, start, end), 0, 1);
          bestDistance = distanceToSegment;
          bestMatch = {
            wall,
            segmentIndex: index,
            distance: distanceToSegment,
            ratio,
            closestPoint: {
              x: start.x + (end.x - start.x) * ratio,
              y: start.y + (end.y - start.y) * ratio,
            },
          };
        }
      }
    });

    return bestMatch;
  }

  startWallMove(wall, point) {
    const basePoints =
      wall.previewPoints && wall.previewPoints.length > 0
        ? clonePoints(wall.previewPoints)
        : clonePoints(wall.points);
    this.selectedRoomId = wall.roomId;
    this.selectedWallId = wall.id;
    // The wall becomes the selection (an opening, column or beam selected before is not).
    this.selectedDoorId = null;
    this.selectedWindowId = null;
    this.selectedColumnId = null;
    this.selectedBeamId = null;
    this.wallDragState = {
      type: 'move',
      wallId: wall.id,
      physicalWallId: wall.physicalWallId,
      // Its room and kind, for the lengths it changes (a preview may replace the row's id).
      roomId: wall.roomId,
      freeWall: Boolean(wall.sidePoints),
      pointerStart: point,
      originalPoints: basePoints,
      moved: false,
    };
    this.setHoverState(null);
    this.pendingFocus = () => this.controller?.focusWall(wall.id);
    this.updateButtonStates();
    this.updateCursor();
    this.render();
  }

  /**
   * The grip on the selected wall's middle, where the wall can move: core moves a room wall at
   * right angles to its first segment (the grip's arrows), a partition drawn with the wall tool
   * any way (four arrows).
   */
  wallGrip() {
    if (this.mode !== MODE_SELECT || this.readOnly || !this.selectedWallId) return null;
    // Only for the wall itself: an opening, column or beam selected on it keeps its own handles.
    if (
      this.selectedDoorId ||
      this.selectedWindowId ||
      this.selectedColumnId ||
      this.selectedBeamId
    )
      return null;
    if (!getCapabilities(this.controller).canMoveStructural) return null;
    const wall = this.walls.find((entry) => entry.id === this.selectedWallId);
    if (!wall || wall.isDimmed) return null;
    const points =
      wall.axisPoints?.length >= 2 ? wall.axisPoints : this.getRenderedWallPoints(wall);
    if (!Array.isArray(points) || points.length < 2) return null;
    const lengths = points.slice(1).map((point, index) => distance(points[index], point));
    let rest = lengths.reduce((sum, length) => sum + length, 0) / 2;
    let index = 0;
    while (index < lengths.length - 1 && rest > lengths[index]) {
      rest -= lengths[index];
      index += 1;
    }
    const t = lengths[index] ? rest / lengths[index] : 0.5;
    const from = points[index];
    const to = points[index + 1];
    const [a, b] = points;
    const length = distance(a, b) || 1;
    return {
      wall,
      center: { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t },
      normal: { x: -(b.y - a.y) / length, y: (b.x - a.x) / length },
      free: !wall.isBoundary,
    };
  }

  findWallGrip(point) {
    const grip = point && this.wallGrip();
    return grip && distance(point, grip.center) <= this.px(WALL_GRIP_RADIUS + 2) ? grip.wall : null;
  }

  drawWallGrip() {
    const grip = this.wallGrip();
    if (!grip) return;
    const n = grip.normal;
    // Double arrows: along the wall's normal; a free partition also along the wall.
    drawGrip(this.ctx, grip.center, grip.free ? [n, { x: -n.y, y: n.x }] : [n], {
      theme: this.planTheme,
      pixel: this.px(1),
      radius: WALL_GRIP_RADIUS,
      hot: this.isHot(`grip:${grip.wall.id}`),
    });
  }

  findWallHandle(point) {
    if (!point) return null;
    const testWalls = handleWalls(this, point);

    for (let i = 0; i < testWalls.length; i += 1) {
      const wall = testWalls[i];
      if (wall && wall.isDimmed) continue;
      // Where a selected wall's end marks are drawn.
      const points = litWallPoints(this, wall);
      if (!Array.isArray(points) || points.length < 2) continue;
      for (let index = 0; index < 2; index += 1) {
        const handlePoint = points[index];
        const dist = distance(point, handlePoint);
        if (dist <= this.px(WALL_HANDLE_HIT_RADIUS)) {
          return { wall, index, handlePoint };
        }
      }
    }
    return null;
  }

  setHoverState(nextState) {
    const prev = this.hoverState;
    const same =
      prev &&
      nextState &&
      prev.type === nextState.type &&
      prev.handle === nextState.handle &&
      prev.wallId === nextState.wallId &&
      prev.roomId === nextState.roomId &&
      prev.openingId === nextState.openingId &&
      prev.openingType === nextState.openingType &&
      prev.columnId === nextState.columnId &&
      prev.beamId === nextState.beamId &&
      prev.key === nextState.key;
    if (same) return;
    if (!prev && !nextState) return;
    this.hoverState = nextState || null;
    this.updateCursor();
    const pinOf = (hover) => (hover?.type === 'pin' ? hover.badge : null);
    if (pinOf(prev) !== pinOf(nextState)) this.announcePinTip(pinOf(nextState));
    // A handle or grip under the pointer is drawn hot (3-H1).
    if (HOT_HOVERS.has(prev?.type) || HOT_HOVERS.has(nextState?.type)) this.render();
  }

  computeResizedRect(baseRect, handle, pointer) {
    if (!baseRect || !handle || !pointer) return null;
    const minSize = this.gridSize;

    let left = baseRect.x;
    let right = baseRect.x + baseRect.width;
    let top = baseRect.y;
    let bottom = baseRect.y + baseRect.height;

    switch (handle) {
      case 'top-left':
        left = Math.min(pointer.x, right - minSize);
        top = Math.min(pointer.y, bottom - minSize);
        break;
      case 'top-right':
        right = Math.max(pointer.x, left + minSize);
        top = Math.min(pointer.y, bottom - minSize);
        break;
      case 'bottom-right':
        right = Math.max(pointer.x, left + minSize);
        bottom = Math.max(pointer.y, top + minSize);
        break;
      case 'bottom-left':
        left = Math.min(pointer.x, right - minSize);
        bottom = Math.max(pointer.y, top + minSize);
        break;
      default:
        return null;
    }

    const rect = {
      x: left,
      y: top,
      width: Math.max(minSize, right - left),
      height: Math.max(minSize, bottom - top),
    };
    return roundRectValues(rect);
  }

  previewRoomMovement(roomId, newRect) {
    const roundedRect = newRect ? roundRectValues(newRect) : null;
    let targetRoom = null;
    this.rooms.forEach((room) => {
      if (room.id === roomId && roundedRect) {
        room.previewRect = roundedRect;
        targetRoom = room;
      } else {
        delete room.previewRect;
      }
    });

    const targetRect = roundedRect || newRect;

    this.walls.forEach((wall) => {
      if (!targetRoom || !targetRect || wall.roomId !== roomId) {
        delete wall.previewPoints;
        return;
      }

      const fromRect = targetRoom.rect;
      const toRect = targetRect;
      const fromWidth = fromRect.width || 1;
      const fromHeight = fromRect.height || 1;

      const previewPoints = (wall.points || []).map((point) => {
        const relativeX = fromWidth === 0 ? 0 : (point.x - fromRect.x) / fromWidth;
        const relativeY = fromHeight === 0 ? 0 : (point.y - fromRect.y) / fromHeight;
        return {
          x: toRect.x + relativeX * toRect.width,
          y: toRect.y + relativeY * toRect.height,
        };
      });
      wall.previewPoints = roundPoints(previewPoints);
    });
  }

  render() {
    if (!this.ctx) return;
    this.updateCutControls();
    this.reportSelection();

    const ctx = this.ctx;
    const { width, height } = this.canvas;

    // Clear the whole bitmap (no transform)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Zoom and pan are in CSS pixels; the pixel ratio maps them onto the bitmap.
    const ratio = this.pixelRatio || 1;
    const scale = this.zoomLevel * ratio;
    ctx.setTransform(scale, 0, 0, scale, this.panOffset.x * ratio, this.panOffset.y * ratio);

    this.drawGrid();

    if (!this.hasFloors) {
      // The overlay covers the canvas in CSS pixels
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.drawNoFloorOverlay();
      return;
    }

    this.levels = scopeLevels({
      roomId: this.controller?.scope?.roomId || null,
      focus: this.focus,
      plan: this,
    });
    this.selectedOutline = null;
    // Names go over every element, whichever is drawn first (`paintNames`).
    this.waitingNames = [];
    this.rooms.forEach((room) => this.drawRoom(room));
    // Over the room surfaces, under this floor's walls (F2).
    drawFloorBelow(this.ctx, this.shownFloorBelow(), { theme: this.planTheme, pixel: this.px(1) });
    // Plaster bands (step 2), over the room surfaces, under the walls.
    if (this.layers?.plaster !== false)
      drawPlasterBands(
        this.ctx,
        plasterBands(this.plasterSurfaces, { unitsPerMetre: this.gridSize, pixel: this.px(1) }),
        {
          theme: this.planTheme,
          levelOf: (surface) => {
            const footprint = (this.wallFootprints || []).find(
              (entry) => entry.id === surface.wallId
            );
            return footprint ? this.levelOf('footprints', footprint) : undefined;
          },
        }
      );

    // The lengths: a gesture's own, else the room's (step 2, 2c), worked out before the walls so
    // the selected element's name can stand past them; drawn last.
    const draftRoom = this.draftRoomRect();
    const lengths = this.planLengths(draftRoom);
    this.nameReach = lengths.reach
      ? { roomId: lengths.roomId, pixels: lengths.reach, side: lengths.side || null }
      : null;

    this.drawPhysicalWalls();
    this.drawSelectedOutline();
    this.walls.forEach((wall) => this.drawWall(wall));
    this.drawAlignmentGuides();

    // Beams over columns (3a): a beam is overhead, its outline shows across a column.
    this.columns.forEach((column) => this.drawColumn(column));
    this.beams.filter((beam) => this.roomBeamShown(beam)).forEach((beam) => this.drawBeam(beam));

    this.drawOpenings();
    // Wall beams and bands (D1b), over the openings' gaps.
    this.drawWallBeams();
    this.paintNames();
    drawInsertionMark(this.ctx, this);
    this.drawEditingCuts();
    this.drawCornerControls();
    this.drawWallGrip();

    if (this.wallDraft && this.wallDraft.start && this.wallDraft.end) {
      this.drawDraftWall(this.wallDraft.start, this.wallDraft.end);
    }

    if (this.beamDraft && this.beamDraft.preview) {
      this.drawDraftBeam(this.beamDraft);
    }

    if (draftRoom) this.drawDraftRoom(draftRoom);
    else if (this.draftStart && this.mode === MODE_DRAW_ROOM)
      drawHandle(this.ctx, this.draftStart, { theme: this.planTheme, pixel: this.px(1) });
    this.drawLengths(lengths);

    this.drawFindings();
    // A plan question open: what it names, not the gesture's refused ghost (G34).
    if (!this.questionView) this.drawRefusal();
    drawQuestion(this);

    // Reset transform for any subsequent operations
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // A selected door's or window's flip buttons (door swing and windows, 2026-12-17): told
    // where, when that changed.
    reportOpeningFlips(this);
  }

  computeLabelRect(
    text,
    anchor,
    {
      position = 'top',
      paddingX = LABEL_PADDING_X,
      paddingY = LABEL_PADDING_Y,
      scale = 1,
      strong = false,
    } = {}
  ) {
    if (!this.ctx || !text) return null;
    const ctx = this.ctx;
    // Names keep their size on screen at any zoom (canvas units shrink as the view zooms in).
    scale /= this.zoomLevel || 1;
    ctx.save();
    ctx.font = labelFont(scale, strong ? ROOM_LABEL_FONT_SIZE : LABEL_FONT_SIZE);
    const metrics = ctx.measureText(text);
    const textHeight =
      (metrics.actualBoundingBoxAscent || 8 * scale) +
      (metrics.actualBoundingBoxDescent || 4 * scale);
    const width = metrics.width + paddingX * scale * 2;
    const height = textHeight + paddingY * scale * 2;
    let x = anchor.x - width / 2;
    let y = anchor.y - height;
    if (position === 'bottom') {
      y = anchor.y;
    } else if (position === 'center') {
      y = anchor.y - height / 2;
    }
    ctx.restore();
    return { x, y, width, height };
  }

  /**
   * A name on the plan as plain text with a halo; its rectangle is returned for hit testing.
   * Room names (`strong`) use the label colour, the others the muted one.
   */
  /**
   * The name of a selected wall or opening, beside its line on the room's side, in the selection
   * colour (`draw/selection-name.js`). `clearance`: from the line to the room (half a wall's
   * thickness for an opening drawn on the wall's axis). Returns its rectangle, for hit testing.
   */
  drawSelectedName(text, start, end, roomId, clearance = 0, away = null, lines = []) {
    const room = (this.rooms || []).find((entry) => entry.id === roomId);
    const size = this.computeLabelRect(text, { x: 0, y: 0 }, { position: 'center' });
    if (!size) return null;
    // A selected wall's bands and beams under its name (D1b), placed with it as one block.
    const row = { position: 'center', paddingY: 1 };
    const rows = lines.map((line) => this.computeLabelRect(line, { x: 0, y: 0 }, row));
    const block = {
      width: Math.max(size.width, ...rows.map((entry) => entry?.width || 0)),
      height: size.height + rows.reduce((sum, entry) => sum + (entry?.height || 0), 0),
    };
    // Which side of the line a point is on; `away` (a free wall's body) keeps the name off it.
    const side = (point) =>
      Math.sign((end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x));
    // Past the lengths on its side, in the room they're about (step 2, S9); a gesture's, any room.
    const here = this.nameReach && (!this.nameReach.roomId || this.nameReach.roomId === roomId);
    const reach = here ? this.px(this.nameReach.pixels) : 0;
    const options = {
      size: block,
      clearance: clearance + reach + this.px(6),
      isInside: (point) =>
        Boolean(room && pointInRoom(point, room)) && (!away || side(point) !== side(away)),
    };
    // A selected free wall's own lengths' side (4d-3), unless its own entry names "This side".
    const toward = here && !away ? this.nameReach.side : null;
    const centre = toward
      ? nameToward(start, end, toward, options)
      : nameBeside(start, end, options);
    let top = centre.y - block.height / 2;
    const rect = this.drawLabelBadge(
      text,
      { x: centre.x, y: top + size.height / 2 },
      { position: 'center', color: this.planTheme.accent }
    );
    top += size.height;
    for (const [index, line] of lines.entries()) {
      const height = rows[index]?.height || 0;
      this.drawLabelBadge(line, { x: centre.x, y: top + height / 2 }, row);
      top += height;
    }
    return rect;
  }

  /**
   * In a free wall's own entry, its row's side (the face its fields tag "This side", 4a-3c) is
   * named off its body. Returns the side's middle, for the wall's name to keep away from.
   */
  drawFreeWallSideLabel(wall, line, start, end) {
    const room = (this.rooms || []).find((entry) => entry.id === wall.roomId);
    const [a, b] = [line[0], line[line.length - 1]];
    const text = planText('plan.side.this');
    const size = this.computeLabelRect(text, { x: 0, y: 0 }, { position: 'center' });
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (!size || !a || !b) return middle;
    // Off the body: across the centreline, beyond the row's face.
    const offsetOf = (point) =>
      (end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x);
    const beyond = (point) =>
      Math.sign(offsetOf(point)) === Math.sign(offsetOf(middle)) &&
      Math.abs(offsetOf(point)) > Math.abs(offsetOf(middle));
    const centre = nameBeside(a, b, {
      size,
      clearance: this.px(4),
      isInside: (point) => Boolean(room && pointInRoom(point, room)) && beyond(point),
    });
    this.drawLabelBadge(text, centre, { position: 'center', color: this.planTheme.accent });
    return middle;
  }

  /**
   * A selected (or list-hovered) free wall shows as a whole (after the V1 hand test; 4a-3c): its
   * body outlined, as heavy as a selected room wall's line. Returns the body's centre.
   */
  drawFreeWallOutline(wall) {
    const footprint = (this.wallFootprints || []).find((entry) => entry.id === wall.physicalWallId);
    const corners = (footprint?.polygons || []).flat();
    if (!corners.length) return null;
    const ctx = this.ctx;
    ctx.save();
    // Inside the body, so both faces' plaster shows (2b hand test).
    clipInside(ctx, footprint.polygons);
    ctx.strokeStyle = this.planTheme.accent;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const polygon of footprint.polygons) {
      if (!polygon.length) continue;
      ctx.moveTo(polygon[0].x, polygon[0].y);
      for (const point of polygon.slice(1)) ctx.lineTo(point.x, point.y);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
    return {
      x: corners.reduce((sum, point) => sum + point.x, 0) / corners.length,
      y: corners.reduce((sum, point) => sum + point.y, 0) / corners.length,
    };
  }

  drawLabelBadge(text, anchor, options = {}) {
    if (!this.ctx || !text) return null;
    const rect = this.computeLabelRect(text, anchor, options);
    if (!rect) return null;
    // A faded element's name is grey on the ground (`options.theme`, 1e V1).
    const theme = options.theme || this.planTheme;
    const scale = (options.scale || 1) / (this.zoomLevel || 1);
    const paint = () =>
      drawPlanLabel(
        this.ctx,
        text,
        { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
        {
          font: labelFont(scale, options.strong ? ROOM_LABEL_FONT_SIZE : LABEL_FONT_SIZE),
          color: options.color || (options.strong ? theme.label : theme.labelMuted),
          halo: theme.room,
          haloWidth: 3 * scale,
        }
      );
    if (this.waitingNames) this.waitingNames.push(paint);
    else paint();
    return rect;
  }

  /** The names of the elements drawn so far, over all of them: a door covered the next wall's. */
  paintNames() {
    const names = this.waitingNames || [];
    this.waitingNames = null;
    names.forEach((paint) => paint());
  }

  getColumnRenderInfo(column) {
    const roomRect = this.getRoomRect(column.roomId);
    if (!roomRect || roomRect.width === 0 || roomRect.height === 0) {
      return null;
    }
    const preview = column.preview || null;
    const centerU = preview ? preview.centerU : column.centerU;
    const centerV = preview ? preview.centerV : column.centerV;
    const widthMeters = preview && preview.width != null ? preview.width : column.width;
    const heightMeters = preview && preview.height != null ? preview.height : column.height;

    const center = {
      x: roomRect.x + centerU * roomRect.width,
      y: roomRect.y + centerV * roomRect.height,
    };
    const widthPx = Math.max(
      10,
      metersToLength(widthMeters || DEFAULT_COLUMN_WIDTH_M, this.gridSize)
    );
    const heightPx = Math.max(
      10,
      metersToLength(heightMeters || DEFAULT_COLUMN_HEIGHT_M, this.gridSize)
    );
    const rect = {
      x: center.x - widthPx / 2,
      y: center.y - heightPx / 2,
      width: widthPx,
      height: heightPx,
    };
    // Its short name, from core's snapshot (3b, 2026-12-11).
    const label = column.displayLabel || column.label;
    const labelAnchor = { x: center.x, y: rect.y - 6 };

    column._renderRect = rect;
    column._renderCenter = center;

    return { center, rect, label, labelAnchor, widthPx, heightPx };
  }

  drawColumn(column) {
    column._renderRect = null;
    column._labelRect = null;
    const info = this.getColumnRenderInfo(column);
    if (!info) return;
    const ctx = this.ctx;
    const isSelected = this.selectedColumnId === column.id;
    const tones = levelTheme(this.planTheme, this.levelOf('columns', column));
    ctx.save();
    drawColumnSymbol(ctx, info.rect, {
      theme: tones,
      selected: isSelected,
      pixel: 1 / this.zoomLevel,
    });
    ctx.restore();
    if (isSelected && this.showsHandles('canMoveStructural')) {
      const { x, y, width, height } = info.rect;
      drawGrip(
        ctx,
        { x: x + width / 2, y: y + height / 2 },
        [
          { x: 1, y: 0 },
          { x: 0, y: 1 },
        ],
        {
          theme: this.planTheme,
          pixel: this.px(1),
          radius: COLUMN_GRIP_RADIUS,
          hot: this.isHot(`column:${column.id}`),
        }
      );
      // Its corners, to resize it (4f).
      for (const handle of columnCornerHandles(this))
        drawHandle(ctx, handle.point, {
          theme: this.planTheme,
          pixel: this.px(1),
          hot: this.isHot(handle.key),
        });
    }

    if ((this.shouldShowLabel('columns') || isSelected) && info.label) {
      const labelRect = this.drawLabelBadge(info.label, info.labelAnchor, {
        position: 'top',
        theme: tones,
        color: isSelected ? this.planTheme.accent : null,
      });
      if (labelRect) {
        column._labelRect = labelRect;
      }
    } else {
      column._labelRect = null;
    }
  }

  getBeamRenderInfo(beam) {
    const roomRect = this.getRoomRect(beam.roomId);
    if (!roomRect || roomRect.width === 0 || roomRect.height === 0) {
      return null;
    }
    const preview = beam.preview || null;
    const startU = preview ? preview.startU : beam.startU;
    const startV = preview ? preview.startV : beam.startV;
    const endU = preview ? preview.endU : beam.endU;
    const endV = preview ? preview.endV : beam.endV;
    const widthMeters = preview && preview.width != null ? preview.width : beam.width;
    const heightMeters = preview && preview.height != null ? preview.height : beam.height;

    const startPoint = {
      x: roomRect.x + startU * roomRect.width,
      y: roomRect.y + startV * roomRect.height,
    };
    const endPoint = {
      x: roomRect.x + endU * roomRect.width,
      y: roomRect.y + endV * roomRect.height,
    };
    const centerPoint = {
      x: (startPoint.x + endPoint.x) / 2,
      y: (startPoint.y + endPoint.y) / 2,
    };
    const lineWidth = Math.max(
      4,
      metersToLength(heightMeters || DEFAULT_BEAM_HEIGHT_M, this.gridSize)
    );
    const label = beam.displayLabel || beam.label;
    beam._renderStart = startPoint;
    beam._renderEnd = endPoint;
    const widthPx = Math.max(4, metersToLength(widthMeters || DEFAULT_BEAM_WIDTH_M, this.gridSize));
    // Its ends cut along the faces they stop on (3a-3, `beam-placement.js`).
    const outline = beamOutlineAt(this, beam, {
      start: startPoint,
      end: endPoint,
      widthPx,
      moving: Boolean(preview),
    });

    return { startPoint, endPoint, centerPoint, lineWidth, widthPx, outline, label };
  }

  /** Room beams show while Show › Beams is on (D1b); the selected one always. */
  roomBeamShown(beam) {
    return this.layers?.beams !== false || beam.id === this.selectedBeamId;
  }

  /** The wall beam or band whose entry is open (D1c), as the canvas knows it, or null. */
  focusedWallBeamId() {
    return this.focus?.collection === 'wallBeams' &&
      (this.wallBeams || []).some((entry) => entry.id === this.focus.id)
      ? this.focus.id
      : null;
  }

  /** Wall beams and bands (D1b, `draw/wall-beams.js`), and the names of beams added by hand. */
  drawWallBeams() {
    const problemIds = new Set(
      (this.problems || []).flatMap((problem) =>
        problem.elements.filter((element) => element.type === 'beam').map((element) => element.id)
      )
    );
    const items = shownWallBeams({
      wallBeams: this.wallBeams,
      walls: this.walls,
      layers: this.layers,
      selectedWallId: this.selectedWallId,
      selectedWallBeamId: this.selectedWallBeamId || this.focusedWallBeamId(),
      problemIds,
      levelOf: (collection, entry) => this.levelOf(collection, entry),
    });
    const gaps = new Map();
    for (const opening of this.physicalOpenings || [])
      gaps.set(opening.wallId, [...(gaps.get(opening.wallId) || []), opening.polygon || []]);
    drawWallBeams(this.ctx, items, {
      theme: this.planTheme,
      pixel: this.px(1),
      gapsOf: (wallId) => gaps.get(wallId) || [],
    });
    // The selected one's name and height beside it, in its room (D1c).
    const selected = items.find((item) => item.tone === 'accent');
    if (selected) {
      const { entry, face } = selected;
      const [p0, , , p3] = entry.points;
      const height = Number.isFinite(entry.underside)
        ? formatLength(entry.underside, this.presentation, { unit: true })
        : null;
      const text = height
        ? planText('plan.beam.height', { name: entry.displayLabel, height })
        : entry.displayLabel;
      this.drawSelectedName(
        text,
        entry.axisPoints[0],
        entry.axisPoints[1],
        face.roomId,
        Math.hypot(p0.x - p3.x, p0.y - p3.y) / 2
      );
    }
    if (!this.shouldShowLabel('beams')) return;
    for (const { entry, face, level } of items) {
      if (entry.band) continue;
      const room = (this.rooms || []).find((candidate) => candidate.id === face.roomId);
      const size = this.computeLabelRect(
        entry.displayLabel,
        { x: 0, y: 0 },
        { position: 'center' }
      );
      if (!size) continue;
      const centre = wallBeamNameAt(entry, {
        size,
        pixel: this.px(1),
        inRoom: (point) => Boolean(room && pointInRoom(point, room)),
      });
      this.drawLabelBadge(entry.displayLabel, centre, {
        position: 'center',
        theme: levelTheme(this.planTheme, level),
      });
    }
  }

  drawBeam(beam) {
    beam._labelRect = null;
    const info = this.getBeamRenderInfo(beam);
    if (!info) return;
    const ctx = this.ctx;
    const isSelected = this.selectedBeamId === beam.id;
    const tones = levelTheme(this.planTheme, this.levelOf('beams', beam));
    ctx.save();
    drawBeamSymbol(ctx, info.startPoint, info.endPoint, info.widthPx, {
      theme: tones,
      selected: isSelected,
      pixel: 1 / this.zoomLevel,
      outline: info.outline,
    });

    if (isSelected && this.showsHandles('canResize', 'canMoveStructural'))
      [info.startPoint, info.endPoint].forEach((point, index) =>
        drawHandle(ctx, point, {
          theme: this.planTheme,
          pixel: this.px(1),
          hot: this.isHot(`beam:${beam.id}:${index === 0 ? 'start' : 'end'}`),
        })
      );
    ctx.restore();

    if ((this.shouldShowLabel('beams') || isSelected) && info.label) {
      const labelRect = this.drawLabelBadge(info.label, this.beamNameAt(beam, info, isSelected), {
        position: 'center',
        theme: tones,
        color: isSelected ? this.planTheme.accent : null,
      });
      if (labelRect) {
        beam._labelRect = labelRect;
      }
    } else {
      beam._labelRect = null;
    }
  }

  /**
   * Where a beam's name goes (3a): beside it, half its width and 6 px off its side, above a level
   * beam or left of a plumb one, the other side when that is outside its room; selected, past a
   * gesture's lengths on that side too (S9, as a selected wall's name).
   */
  beamNameAt(beam, info, isSelected) {
    const room = (this.rooms || []).find((entry) => entry.id === beam.roomId);
    const size = this.computeLabelRect(info.label, { x: 0, y: 0 }, { position: 'center' });
    const reach =
      isSelected &&
      this.nameReach &&
      (!this.nameReach.roomId || this.nameReach.roomId === beam.roomId)
        ? this.px(this.nameReach.pixels)
        : 0;
    const options = {
      size: size || { width: 0, height: 0 },
      clearance: info.widthPx / 2 + reach + this.px(6),
      isInside: (point) => Boolean(room && pointInRoom(point, room)),
    };
    // Selected at rest: the side its own lengths stand (4d-3, F4).
    const toward = isSelected && reach ? this.nameReach.side : null;
    return toward
      ? nameToward(info.startPoint, info.endPoint, toward, options)
      : nameAboveLine(info.startPoint, info.endPoint, options);
  }

  drawDraftBeam(draft) {
    if (!draft || !draft.preview) return;
    // As the beam will be drawn (3a): its outline at its width, which stays in the room (not a
    // line as wide as its depth).
    const { startPoint, endPoint } = draft.preview;
    const widthPx = metersToLength(DEFAULT_BEAM_WIDTH_M, this.gridSize);
    drawBeamSymbol(this.ctx, startPoint, endPoint, widthPx, {
      theme: this.planTheme,
      selected: false,
      pixel: 1 / this.zoomLevel,
      // Its ends cut along the faces they stop on, as it will be drawn (3a-3).
      outline: beamOutlineAt(this, null, {
        start: startPoint,
        end: endPoint,
        widthPx,
        moving: true,
        roomId: draft.roomId,
      }),
    });
  }
  renderFloorTabs() {
    if (this.onFloorTabs) {
      // Tabs in level order (core's `order`; today's engine: as added).
      const floors = [...(this.floors || [])].sort(
        (a, b) => (a.order ?? a.index) - (b.order ?? b.index)
      );
      this.onFloorTabs({
        tabs: floors.map((floor) => ({
          index: floor.index,
          label:
            floor.label ||
            'Floor #' +
              ((typeof floor.displayIndex === 'number' ? floor.displayIndex : floor.index) + 1),
          active: floor.index === this.activeFloorIndex,
          // The floor's row, for the findings the plan page lists (1e, M2).
          rowId: floor.rowId ?? null,
          id: floor.id ?? null,
        })),
        // The floor drawn under the one shown, named in the tab row (F2).
        below: this.floorBelow?.label || null,
      });
      return;
    }
    if (!this.floorTabsContainer) return;
    this.floorTabsContainer.innerHTML = '';

    // Show ghost placeholder when no floors exist
    if (!this.floors || this.floors.length === 0) {
      const placeholder = document.createElement('div');
      placeholder.className = 'building-plan-floor-placeholder';
      placeholder.textContent = 'No floors';
      placeholder.setAttribute('data-tooltip', 'Add a floor to begin drawing');
      this.floorTabsContainer.appendChild(placeholder);
      return;
    }

    this.floors.forEach((floor) => {
      const button = document.createElement('button');
      button.type = 'button';
      const displayNumber =
        typeof floor.displayIndex === 'number' ? floor.displayIndex + 1 : floor.index + 1;
      const buttonLabel = floor.label || 'Floor #' + displayNumber;
      button.textContent = buttonLabel;
      button.className = 'building-plan-floor-tab';
      if (floor.index === this.activeFloorIndex) {
        button.classList.add('active');
      }
      button.addEventListener('click', () => this.handleFloorTabClick(floor.index));
      this.floorTabsContainer.appendChild(button);
    });
  }

  handleFloorTabClick(index) {
    if (index === this.activeFloorIndex) {
      return;
    }
    this.selectedRoomId = null;
    this.selectedWallId = null;
    this.wallDragState = null;
    this.dismissMessages();
    this.activeFloorIndex = index;
    this.renderFloorTabs();
    if (this.controller && typeof this.controller.setActiveFloor === 'function') {
      this.controller.setActiveFloor(index);
    }
    this.updateButtonStates();
    this.updateCursor();
    this.render();
  }

  updateButtonStates() {
    const hasFloors = this.hasFloors;
    const hasSelectedRoom = Boolean(this.selectedRoomId);
    const hasWalls = Array.isArray(this.walls) && this.walls.length > 0;

    if (this.floorButton) {
      const canCreateFloor = Boolean(
        this.controller && typeof this.controller.createFloor === 'function'
      );
      this.floorButton.disabled = !canCreateFloor;
      this.floorButton.title = canCreateFloor ? 'Add a new floor' : 'Floor creation unavailable';
    }

    if (this.roomButton) {
      this.roomButton.disabled = !hasFloors;
      this.roomButton.title = hasFloors ? 'Draw a new room' : 'Add a floor to enable room drawing';
    }

    if (this.wallButton) {
      this.wallButton.disabled = !hasFloors || !hasSelectedRoom;
      if (!hasFloors) {
        this.wallButton.title = 'Add a floor to enable wall drawing';
      } else if (!hasSelectedRoom) {
        this.wallButton.title = 'Select a room to draw walls';
      } else {
        this.wallButton.title = 'Draw a wall for the selected room';
      }
    }

    if (this.columnButton) {
      this.columnButton.disabled = !hasFloors || !hasSelectedRoom;
      if (!hasFloors) {
        this.columnButton.title = 'Add a floor to enable column placement';
      } else if (!hasSelectedRoom) {
        this.columnButton.title = 'Select a room to place columns';
      } else {
        this.columnButton.title = 'Click inside a room to place a column';
      }
    }

    if (this.beamButton) {
      this.beamButton.disabled = !hasFloors || !hasSelectedRoom;
      if (!hasFloors) {
        this.beamButton.title = 'Add a floor to enable beam drawing';
      } else if (!hasSelectedRoom) {
        this.beamButton.title = 'Select a room to draw beams';
      } else {
        this.beamButton.title = 'Click and drag inside a room to draw a beam';
      }
    }

    if (this.doorButton) {
      this.doorButton.disabled = !hasFloors || !hasWalls;
      if (!hasFloors) {
        this.doorButton.title = 'Add a floor to enable door placement';
      } else if (!hasWalls) {
        this.doorButton.title = 'Draw or select a wall to place doors';
      } else {
        this.doorButton.title = 'Click a wall to place a door';
      }
    }

    if (this.windowButton) {
      this.windowButton.disabled = !hasFloors || !hasWalls;
      if (!hasFloors) {
        this.windowButton.title = 'Add a floor to enable window placement';
      } else if (!hasWalls) {
        this.windowButton.title = 'Draw or select a wall to place windows';
      } else {
        this.windowButton.title = 'Click a wall to place a window';
      }
    }
  }

  drawNoFloorOverlay() {
    const ctx = this.ctx;
    ctx.save();
    const view = this.getViewSize();
    ctx.fillStyle = this.planTheme.overlay;
    ctx.fillRect(0, 0, view.width, view.height);

    ctx.fillStyle = this.planTheme.labelMuted;
    ctx.font = '600 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Add a floor to enable the canvas tools', view.width / 2, view.height / 2);
    ctx.restore();
  }

  /**
   * Calculate the visible world bounds based on canvas size, zoom, and pan.
   */
  getVisibleWorldBounds() {
    const { width, height } = this.getViewSize();
    return {
      minX: -this.panOffset.x / this.zoomLevel,
      minY: -this.panOffset.y / this.zoomLevel,
      maxX: (width - this.panOffset.x) / this.zoomLevel,
      maxY: (height - this.panOffset.y) / this.zoomLevel,
    };
  }

  drawGrid() {
    drawPlanGrid(this.ctx, {
      bounds: this.getVisibleWorldBounds(),
      metre: this.gridSize,
      zoom: this.zoomLevel,
      pixelRatio: this.pixelRatio || 1,
      theme: this.planTheme,
      measurementSystem: this.presentation?.measurementSystem,
    });
  }

  /** The selected room's outline (from `drawRoom`), on the walls' side of its faces. */
  drawSelectedOutline() {
    const vertices = this.selectedOutline;
    if (!vertices?.length) return;
    const ctx = this.ctx;
    ctx.save();
    clipOutside(ctx, vertices);
    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (const point of vertices.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.closePath();
    ctx.lineWidth = 6;
    ctx.strokeStyle = this.planTheme.accent;
    ctx.stroke();
    ctx.restore();
  }

  drawRoom(room) {
    const ctx = this.ctx;
    const rect = room.previewRect || room.rect;
    if (!rect) return;

    room._labelRect = null;

    // While another element is marked (a wall, a door…), its room doesn't draw as selected, so
    // the mark stands out.
    const marksElement = Boolean(this.highlight && this.highlight.collection !== 'rooms');
    const isSelected = this.selectedRoomId === room.id && !marksElement;
    const level = this.levelOf('rooms', room);
    const faded = level === OUT;

    const theme = this.planTheme;
    ctx.save();
    const vertices = room.previewRect ? null : room.vertices;
    ctx.beginPath();
    if (vertices?.length) {
      ctx.moveTo(vertices[0].x, vertices[0].y);
      for (const vertex of vertices.slice(1)) ctx.lineTo(vertex.x, vertex.y);
      ctx.closePath();
    } else ctx.rect(rect.x, rect.y, rect.width, rect.height);
    // A room outside the scope has no surface: the ground shows through (1e, V1).
    if (!faded) {
      ctx.fillStyle = theme.room;
      ctx.fill();
    }
    if (isSelected) {
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.1;
      ctx.fill();
    } else if (room.color && !faded) {
      ctx.fillStyle = room.color;
      ctx.globalAlpha = 0.06;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    // The selected room's outline is drawn over the walls, on their side (2b hand test); not in a
    // room's or an element's entry, where the room is the scope (2b round 2).
    if (isSelected && !this.controller?.scope?.roomId)
      this.selectedOutline = vertices?.length
        ? vertices
        : [
            { x: rect.x, y: rect.y },
            { x: rect.x + rect.width, y: rect.y },
            { x: rect.x + rect.width, y: rect.y + rect.height },
            { x: rect.x, y: rect.y + rect.height },
          ];
    else {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = levelTheme(theme, level).wall;
      ctx.stroke();
    }

    if (isSelected && !this.controller?.getCornerPlacement) {
      const handleSize = this.px(ROOM_HANDLE_SIZE);
      const half = handleSize / 2;
      const corners = [
        { x: rect.x, y: rect.y },
        { x: rect.x + rect.width, y: rect.y },
        { x: rect.x + rect.width, y: rect.y + rect.height },
        { x: rect.x, y: rect.y + rect.height },
      ];

      ctx.fillStyle = theme.handle;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1;
      corners.forEach((corner) => {
        ctx.beginPath();
        ctx.rect(corner.x - half, corner.y - half, handleSize, handleSize);
        ctx.fill();
        ctx.stroke();
      });
    }

    ctx.restore();

    if (this.shouldShowLabel('rooms')) {
      // Its full name, from core's snapshot (3b, 2026-12-11).
      const labelText = room.displayLabel || '';
      if (labelText) {
        // Inside the room, clear of its walls, shrunk when the room is small (form0-core).
        const outline = vertices?.length
          ? vertices
          : [
              { x: rect.x, y: rect.y },
              { x: rect.x + rect.width, y: rect.y },
              { x: rect.x + rect.width, y: rect.y + rect.height },
              { x: rect.x, y: rect.y + rect.height },
            ];
        // Cut with "…" when it doesn't fit even at the smallest size (3b).
        const badgeOf = (text) =>
          this.computeLabelRect(text, { x: 0, y: 0 }, { position: 'center', strong: true });
        const placement = buildingPlanFittedLabel(outline, labelText, badgeOf) || {
          text: labelText,
          x: rect.x + rect.width / 2,
          y: rect.y + rect.height / 2,
          scale: 1,
        };
        const labelRect = this.drawLabelBadge(placement.text, placement, {
          position: 'center',
          scale: placement.scale,
          strong: true,
          theme: levelTheme(theme, level),
        });
        if (labelRect) {
          room._labelRect = labelRect;
        }
      }
    } else {
      room._labelRect = null;
    }
  }

  /** The room being drawn, snapped as it will be created (3c-2b), or null. */
  draftRoomRect() {
    if (!this.roomDraft) return null;
    const rect = this.normalizeRectangle(this.roomDraft.start, this.roomDraft.current);
    return {
      x: this.snapCoordinate(rect.x),
      y: this.snapCoordinate(rect.y),
      width: this.snapSize(rect.width),
      height: this.snapSize(rect.height),
    };
  }

  /**
   * Which lengths show. A gesture's own while it runs (step 3: 3-L1, 3-L5; the room being drawn
   * included), and they replace the room's (S10). Otherwise, while Lengths is on, a room's (step
   * 2: S8, S9; `room-lengths.js`), unless the room is too small on screen (S12).
   * @param {{ x: number, y: number, width: number, height: number } | null} draftRoom
   */
  planLengths(draftRoom) {
    const drag = draftRoom
      ? draftRoomLengths(draftRoom)
      : this.openingDragState
        ? this.openingDragLengths()
        : this.mode === 'split' && this.cutDraft
          ? this.splitMarkLengths()
          : (this.contentDragLengths() ?? this.roomDragLengths());
    const none = { drag, draft: Boolean(draftRoom), room: [], roomId: null, reach: 0, note: null };
    // The selected element's name stands past a gesture's lengths too (S9), in any room.
    if (drag.length) {
      const fallback = draftRoom ? DIMENSION_OFFSET : OPENING_CHAIN_OFFSET;
      const deepest = Math.max(...drag.map((dimension) => dimension.offset ?? fallback));
      return { ...none, reach: deepest + PILL_HEIGHT / 2 };
    }
    if (this.layers?.lengths === false) return none;
    const target = this.lengthsTarget();
    if (!target) return none;
    if (roomTooSmall(target.room.vertices, this.zoomLevel)) return { ...none, note: 'hidden' };
    // A selected column, free wall or room beam shows only its own lengths (4d-1b: E1 changed
    // after the 4d-1 hand test, the room's ran through a column against a wall; 4d-2); the
    // room's come back when it isn't. A free wall's runs together (it is selected whole).
    const pixel = { pixel: this.px(1) };
    const own = target.column
      ? columnRestLengths(target.column)
      : target.freeWall
        ? (this.walls || [])
            .filter(
              (entry) => entry.sidePoints && entry.physicalWallId === target.freeWall.physicalWallId
            )
            .flatMap((entry) => linearRestLengths(entry, pixel))
        : linearRestLengths(target.roomBeam, pixel);
    if (own.length) {
      // A free wall's or beam's name stands past its own lengths, on their side (4d-3, F4).
      const deepest = target.column
        ? null
        : own.reduce((best, dim) => (dim.offset > (best?.offset ?? 0) ? dim : best), null);
      const name = deepest ? { reach: deepest.offset + PILL_HEIGHT / 2, side: deepest.normal } : {};
      // A diagonal free wall's or beam's run, rise and angle (D11), while its length or one of
      // them is open; none for a bent free wall.
      const rows = target.freeWall
        ? (this.walls || []).filter(
            (entry) => entry.sidePoints && entry.physicalWallId === target.freeWall.physicalWallId
          )
        : [];
      const entry = target.freeWall ? (rows.length === 1 ? rows[0] : null) : target.roomBeam;
      const slope = target.column
        ? null
        : (key, keep) => elementSlopeFor(entry, key, { gridSize: this.gridSize, keep });
      return { ...none, room: own, roomId: target.room.id, note: 'shown', slope, ...name };
    }
    // A door or window on a free wall: the room's sides and that free wall's chain (4d-3, F1).
    const chain = freeWallChainLengths(target.openingWall, pixel);
    // A corner whose side beyond is pinned stays when a length is typed (step 4, 4b).
    const pinnedFaceIds = (this.walls || []).filter((wall) => wall.pinned).map((wall) => wall.id);
    const { dimensions, reach } = roomLengths(target.room, {
      faceId: target.faceId,
      openingId: target.openingId,
      beamId: target.beamId,
      minLength: this.gridSize / 200,
      pinnedFaceIds,
    });
    // A diagonal side's run, rise and angle (D11), while its length or one of them is open,
    // whether the room or one of the side's rows is selected.
    const slope = (key, keep) =>
      roomSlopeFor(target.room, key, { gridSize: this.gridSize, pinnedFaceIds, keep });
    return {
      ...none,
      room: [...dimensions, ...chain],
      roomId: target.room.id,
      reach,
      note: 'shown',
      slope,
    };
  }

  /**
   * The diagonal whose run, rise and angle show (D11): while its length or one of them is open,
   * or Tab or a pressed pill opens one next (decided 2026-12-21 after the hand test), from the
   * open edit's kept end; null for none.
   */
  shownSlope(lengths) {
    const key = slopeShownKey(this);
    if (!key || lengths.drag.length || !lengths.slope) return null;
    return lengths.slope(key, this.lengthEdit?.keep);
  }

  /**
   * The shown diagonal's triangle and its pills (`draw/slope-triangle.js`), clear of the
   * lengths' (`pills`).
   * @returns {Array<object>} its pills
   */
  drawSlope(slope, hot, pills) {
    if (!slope) return [];
    return drawSlopeTriangle(this.ctx, slope, {
      theme: this.planTheme,
      pixel: this.px(1),
      presentation: this.presentation,
      hot,
      editing: this.lengthEdit?.key ?? null,
      changing: (dimension) => changedSince(this.lengthBaseline, dimension, this.gridSize),
      avoid: pills,
    });
  }

  /** Split's mark's two distances to its row's ends (4e), in the row's room. */
  splitMarkLengths() {
    const room = (this.rooms || []).find((entry) => entry.id === this.cutDraft?.roomId);
    return splitLengths(this, { isInside: (point) => Boolean(room && pointInRoom(point, room)) });
  }

  /**
   * Whose lengths show (S8): the entry's room; else the selected room (the plan page and a Floor
   * canvas always have one). The selected wall row, door or window (or the entry's own) adds its
   * side's chain (S9). None for a room the canvas is moving itself (no sides for it).
   */
  lengthsTarget() {
    const find = (collection, id) => (this[collection] || []).find((entry) => entry.id === id);
    let opening = this.selectedDoorId
      ? find('doors', this.selectedDoorId)
      : this.selectedWindowId
        ? find('windows', this.selectedWindowId)
        : null;
    let wall = !opening && this.selectedWallId ? find('walls', this.selectedWallId) : null;
    // A wall beam or band (D1c): selected, else the entry's own.
    const beam =
      !opening && !wall
        ? find('wallBeams', this.selectedWallBeamId || this.focusedWallBeamId())
        : null;
    // A column (step 4, 4d-1): selected, else the entry's own.
    const column =
      !opening && !wall && !beam
        ? find(
            'columns',
            this.selectedColumnId || (this.focus?.collection === 'columns' ? this.focus.id : null)
          )
        : null;
    // A room beam (4d-2): selected, else the entry's own.
    const roomBeam =
      !opening && !wall && !beam && !column
        ? find(
            'beams',
            this.selectedBeamId || (this.focus?.collection === 'beams' ? this.focus.id : null)
          )
        : null;
    const focus = !opening && !wall && !beam ? this.focus : null;
    if (focus?.collection === 'walls') wall = find('walls', focus.id);
    else if (focus?.collection === 'doors' || focus?.collection === 'windows')
      opening = find(focus.collection, focus.id);
    const roomId =
      this.controller?.scope?.roomId ||
      opening?.roomId ||
      wall?.roomId ||
      beam?.roomId ||
      column?.roomId ||
      roomBeam?.roomId ||
      this.selectedRoomId;
    const room = (this.rooms || []).find((entry) => entry.id === roomId);
    if (!room?.sides || room.previewRect) return null;
    const host = opening ? find('walls', opening.wallId) : null;
    return {
      room,
      faceId: wall && !wall.sidePoints ? wall.id : null,
      openingId: opening ? opening.subjectId || opening.id : null,
      beamId: beam ? beam.subjectId : null,
      column: column || null,
      // A free wall (4d-2): selected, or the entry's own; the one a door or window stands on (4d-3).
      freeWall: wall?.sidePoints ? wall : null,
      openingWall: host?.sidePoints ? host : null,
      roomBeam: roomBeam || null,
    };
  }

  /**
   * Draws what `planLengths` found, over the plan. A pill that doesn't fit goes past its line's
   * end, inside the room first (S11): the lengths' room, else the room in scope, else any. The
   * status line names the unit (3-L4, S9), or says to zoom in while the room's are hidden (S12).
   */
  drawLengths(lengths) {
    const dimensions = lengths.drag.length ? lengths.drag : lengths.room;
    const fallback = lengths.draft ? DIMENSION_OFFSET : OPENING_CHAIN_OFFSET;
    const roomId = lengths.roomId || this.controller?.scope?.roomId;
    const inside = (this.rooms || []).find((room) => room.id === roomId);
    const hot = this.hoverState?.type === 'length' ? this.hoverState.key : null;
    // While a diagonal's run, rise and angle show, the other lengths fade (D11, 2026-12-21).
    const slope = this.shownSlope(lengths);
    const pills = drawDimensions(
      this.ctx,
      dimensions.map((dimension) => ({
        ...dimension,
        text: formatLength(
          lengthToMeters(distance(dimension.from, dimension.to), this.gridSize),
          this.presentation
        ),
        offset: dimension.offset ?? fallback,
        // While a value is typed, the lengths it changes (4e-0).
        changing:
          dimension.changing ||
          (!lengths.drag.length && changedSince(this.lengthBaseline, dimension, this.gridSize)),
        // Step 4: the length you can type under the pointer, and the one being typed; one that
        // can't be typed, without its pill where others can (4d-4).
        hot: Boolean(dimension.key) && hot === `length:${dimension.key}`,
        editing:
          Boolean(dimension.key) &&
          (this.lengthEdit?.key === dimension.key ||
            this.splitEdit?.key === dimension.key ||
            this.drawEdit?.key === dimension.key),
        readOnly: shownReadOnly(this, dimension, { gesture: lengths.drag.length > 0 }),
        faded: slopeFades(slope, dimension),
      })),
      {
        theme: this.planTheme,
        pixel: this.px(1),
        isInside: (point) =>
          inside
            ? pointInRoom(point, inside)
            : (this.rooms || []).some((room) => pointInRoom(point, room)),
      }
    );
    this.lengthsShown = lengths.drag.length > 0;
    this.lengthsNote = lengths.note;
    // What a press on a pill types (step 4, `length-typing.js`): the room's lengths only, and a
    // selected diagonal's run, rise and angle (D11).
    this.lengthPills = this.lengthsShown
      ? []
      : [
          ...pills.map((pill, index) => ({ ...pill, dimension: dimensions[index] })),
          ...this.drawSlope(slope, hot, pills),
        ];
    this.lengthPillsRoomId = lengths.roomId;
    afterLengthsDrawn(this);
    afterSplitDrawn(this, pills, dimensions);
    afterDrawDrawn(this, pills, dimensions);
    this.updateStatusLine();
  }

  /**
   * A drag of the room's contents (3c-4), from what the canvas draws: a free wall's end, its
   * run's length; a free wall's split point, both runs; a free wall or a column moved, its
   * clearances to the room's inside face; a beam the same (3a). Null for any other gesture.
   * @returns {Array<object> | null}
   */
  contentDragLengths() {
    const limits = { minLength: this.gridSize / 200, pixel: this.px(1) };
    // A beam drawn or dragged (3a): its length, or its clearances.
    const beam = beamDragLengths(this, { ...limits, newWidth: DEFAULT_BEAM_WIDTH_M });
    if (beam) return beam;
    // A free wall drawn (4g-2): its length, as a beam's.
    const drawn = wallDraftLengths(this, limits);
    if (drawn) return drawn;
    const roomOf = (roomId) => (this.rooms || []).find((room) => room.id === roomId);
    // A column resized by a corner (4f): its sizes and clearances.
    const resized = columnCornerLengths(this, limits);
    if (resized) return resized;
    const column = this.columnDragState;
    if (column) {
      const entry = column.moved && this.columns.find((c) => c.id === column.columnId);
      const info = entry && this.getColumnRenderInfo(entry);
      return info ? columnDragClearances(roomOf(entry.roomId), info.rect, limits) : [];
    }
    const corner = this.cornerDragState;
    if (corner?.freeWall) {
      if (!corner.moved || !corner.previewPoint) return [];
      const runs = this.walls.filter((wall) => corner.freeWall.faceIds?.includes(wall.id));
      return splitPointLengths(
        runs.map((wall) => this.getRenderedWallPoints(wall)),
        corner.previewPoint,
        { ...limits, halfWidth: freeWallHalfWidth(runs[0]) }
      );
    }
    const drag = this.wallDragState;
    const wall = drag && this.walls.find((entry) => entry.id === drag.wallId);
    if (!drag || !(drag.freeWall || wall?.sidePoints)) return null;
    if (!drag.moved) return [];
    const points = wall ? this.getRenderedWallPoints(wall) : drag.previewPoints;
    const halfWidth = freeWallHalfWidth(wall);
    if (drag.type === 'move')
      return linearDragClearances(
        roomOf(wall?.roomId ?? drag.roomId),
        { start: points[0], end: points.at(-1), half: halfWidth },
        limits
      );
    // On the side its length stood at rest (4d-3, F4: away from the nearer face).
    const away = wall?.lengths?.find((entry) => entry.kind === 'length')?.normal || null;
    return [runLength(points, { ...limits, halfWidth, away })].filter(Boolean);
  }

  /**
   * A room wall or corner drag (3c-3): the sides of the room in scope it changes, compared with
   * the room when the drag started (`gestureRooms`); the preview keeps its last valid shape when
   * core refuses, so the lengths do too (3-L5).
   */
  roomDragLengths() {
    const wallDrag = this.wallDragState;
    const cornerDrag = this.cornerDragState;
    let roomId = null;
    if (wallDrag?.moved && wallDrag.type === 'move' && !wallDrag.freeWall) roomId = wallDrag.roomId;
    else if (cornerDrag?.moved && !cornerDrag.freeWall) roomId = cornerDrag.roomId;
    if (!roomId) return [];
    roomId = this.controller?.scope?.roomId || roomId;
    return changedSides(
      this.gestureRooms?.get(roomId)?.vertices,
      (this.rooms || []).find((room) => room.id === roomId)?.vertices,
      { minChange: this.gridSize / 1000, minLength: this.gridSize / 200 }
    );
  }

  /**
   * A corner of a room being drawn (3c-2b): pulled into line with other rooms' corners, as a
   * corner drag is (Alt: no pull), and otherwise on whole centimetres, so the room created is
   * the one its lengths showed (core may still attach it to a room within 25 cm). Today's
   * engine snaps the drawn rectangle itself (`snapCoordinate`, `snapSize`).
   */
  snapDraftCorner(point) {
    const interaction = this.controller?.interaction;
    if (!interaction) return point;
    const pulled = interaction.snapPoint(point, {
      zoom: this.zoomLevel,
      bypass: Boolean(this.lastPointerEvent?.altKey),
    });
    const step = this.gridSize * (this.lengthStep || OPENING_STEP_M);
    const onStep = (axis) =>
      pulled[axis] !== point[axis] ? pulled[axis] : Math.round(point[axis] / step) * step;
    return { x: onStep('x'), y: onStep('y') };
  }

  /**
   * A dragged door's or window's chain along the inside face, measured in the room in scope
   * (either face of a shared wall finds that room's side), or in its own room on a Floor canvas.
   */
  openingDragLengths() {
    const state = this.openingDragState;
    if (!state?.moved) return [];
    const opening = this.getOpeningById(state.type, state.openingId);
    const geometry = opening && this.getOpeningGeometry(opening, state.preview);
    if (!geometry) return [];
    const roomId = this.controller?.scope?.roomId || geometry.wall?.roomId;
    const room = (this.rooms || []).find((entry) => entry.id === roomId);
    // The other doors and windows break the chain where they stand on the same side (3c-2b).
    const subject = opening.subjectId || opening.id;
    // Along a free wall: its chain, from core (4d-3, F7).
    const wall = geometry.wall;
    if (wall?.sidePoints)
      return freeWallOpeningDragChain(
        (this.rooms || []).find((entry) => entry.id === wall.roomId),
        { id: wall.id, points: wall.points, half: freeWallHalfWidth(wall) },
        [...(this.doors || []), ...(this.windows || [])]
          .filter((entry) => entry.wallId === wall.id)
          .map((entry) => {
            const id = entry.subjectId || entry.id;
            const drawn = id === subject ? geometry : this.getOpeningGeometry(entry);
            return drawn && { id, start: drawn.startPoint, end: drawn.endPoint };
          })
          .filter(Boolean),
        { id: subject, handle: state.handle },
        { pixel: this.px(1), minLength: this.gridSize / 200 }
      );
    const others = [...(this.doors || []), ...(this.windows || [])]
      .filter((entry) => (entry.subjectId || entry.id) !== subject)
      .map((entry) => this.getOpeningGeometry(entry))
      .filter(Boolean)
      .map((other) => ({ start: other.startPoint, end: other.endPoint }));
    return openingChain(
      room?.vertices,
      { start: geometry.startPoint, end: geometry.endPoint },
      state.handle,
      { reach: this.gridSize, minLength: this.gridSize / 200, others }
    );
  }

  drawDraftRoom(rect) {
    const ctx = this.ctx;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = this.planTheme.symbol;
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
    ctx.restore();
  }

  drawPhysicalWalls() {
    drawWallFootprints(this.ctx, this.wallFootprints, {
      theme: this.planTheme,
      levelOf: (wall) => this.levelOf('footprints', wall),
      zoom: this.zoomLevel,
    });
  }

  drawOpenings() {
    for (const [type, collection] of [
      ['door', this.doors],
      ['window', this.windows],
    ]) {
      for (const opening of collection) opening._labelRect = null;
      const chosen = new Map();
      for (const opening of collection) {
        const key = opening.subjectId || opening.id;
        const previous = chosen.get(key);
        const selected = type === 'door' ? this.selectedDoorId : this.selectedWindowId;
        if (
          !previous ||
          opening.id === selected ||
          (previous.id !== selected &&
            (previous.isDimmed ||
              opening.roomId === (this.controller?.getActiveRoomId?.() || this.selectedRoomId)))
        )
          chosen.set(key, opening);
      }
      for (const opening of chosen.values()) this.drawOpening(opening, type);
    }
  }

  drawWall(wall) {
    const ctx = this.ctx;
    const points = this.getRenderedWallPoints(wall);
    if (!Array.isArray(points) || points.length < 2) return;
    const tones = levelTheme(this.planTheme, this.levelOf('walls', wall));
    const start = points[0];
    const end = points[points.length - 1] || points[0];
    // A free wall comes by its centreline (4a-3); its own side, the row's face, is drawn and named.
    const line = freeWallSide(wall, points);
    const [lineStart, lineEnd] = [line[0], line[line.length - 1] || line[0]];

    wall._renderStart = start ? { ...start } : null;
    wall._renderEnd = end ? { ...end } : null;
    wall._labelRect = null;

    ctx.save();
    // A free wall (its Split portions too) is drawn as a whole when selected (4a-3c): its body
    // outlined, no heavier side, but in its own entry, where its row's side shows, "This side".
    const freeWall = Boolean(wall.sidePoints);
    const selected = this.selectedWallId === wall.id;
    const ownEntry = freeWall && this.focus?.collection === 'walls' && this.focus.id === wall.id;
    const heavy = (selected && !freeWall) || ownEntry;
    // A selected room wall runs on over the caps next to it, up to the room's corner (core's
    // `extentPoints`; not while it is previewed).
    const extent = heavy && !freeWall ? litWallPoints(this, wall) : line;
    ctx.strokeStyle = heavy ? this.planTheme.accent : tones.wall;
    ctx.lineWidth = heavy ? (freeWall ? this.px(4) : 6) : 3;
    // A selected room wall's stroke keeps to the wall's side of its face, as wide as before, so
    // the plaster in the room shows (2b hand test).
    const wallRoom = heavy && !freeWall && (this.rooms || []).find((r) => r.id === wall.roomId);
    if (wallRoom?.vertices?.length && !wallRoom.previewRect) {
      clipOutside(ctx, wallRoom.vertices);
      ctx.lineWidth = 12;
    }
    // In its own entry a free wall's "This side" line keeps inside its body too.
    const body =
      heavy && freeWall && (this.wallFootprints || []).find((f) => f.id === wall.physicalWallId);
    if (body?.polygons?.length) {
      clipInside(ctx, body.polygons);
      ctx.lineWidth = this.px(8);
    }
    ctx.beginPath();
    ctx.moveTo(extent[0].x, extent[0].y);
    for (let i = 1; i < extent.length; i += 1) {
      ctx.lineTo(extent[i].x, extent[i].y);
    }
    if (!this.wallFootprints || heavy) ctx.stroke();
    ctx.restore();
    if (selected && freeWall) this.drawFreeWallOutline(wall);
    const sideMiddle = ownEntry ? this.drawFreeWallSideLabel(wall, line, start, end) : null;

    if (this.selectedWallId === wall.id && this.showsHandles('canResize', 'canMoveStructural')) {
      const style = { theme: this.planTheme, pixel: this.px(1) };
      const ends = extent === line ? [start, end] : [extent[0], extent[extent.length - 1]];
      ends.forEach((point, index) =>
        drawHandle(ctx, point, {
          ...style,
          hot: this.isHot(`wall:${wall.id}:${index === 0 ? 'start' : 'end'}`),
        })
      );
    }

    // A selected wall is named, unless one of its openings is the selection.
    const named = this.selectedWallId === wall.id && !this.selectedDoorId && !this.selectedWindowId;
    if (this.shouldShowLabel('walls') || named) {
      const labelText = wall.displayLabel || wall.label;
      if (labelText && lineStart && lineEnd && named) {
        // With its plaster while the plaster shows (step 2, S6).
        const plaster =
          this.layers?.plaster !== false &&
          plasterLabel(wall.plaster, {
            freeWall,
            presentation: this.presentation,
          });
        const nameText = plaster ? `${labelText} · ${plaster}` : labelText;
        // Its bands and beams, top to bottom by height (D1b).
        const lines = wallBeamLines(wall, this.wallBeams, (metres) =>
          formatLength(metres, this.presentation)
        );
        // A free wall's name beside its body (off "This side" in its own entry).
        wall._labelRect = freeWall
          ? this.drawSelectedName(
              nameText,
              start,
              end,
              wall.roomId,
              ((wall.thickness ?? 0) * this.gridSize) / 2,
              sideMiddle,
              lines
            )
          : this.drawSelectedName(nameText, lineStart, lineEnd, wall.roomId, 0, null, lines);
      } else if (labelText && lineStart && lineEnd) {
        const anchor = {
          x: (lineStart.x + lineEnd.x) / 2,
          y: (lineStart.y + lineEnd.y) / 2,
        };
        const offset = ctx.lineWidth / 2 + 6;
        const labelRect = this.drawLabelBadge(
          labelText,
          { x: anchor.x, y: anchor.y - offset },
          { position: 'top', theme: tones }
        );
        if (labelRect) {
          wall._labelRect = labelRect;
        }
      }
    } else {
      wall._labelRect = null;
    }
  }

  getOpeningCollection(type) {
    if (type === 'door') return Array.isArray(this.doors) ? this.doors : [];
    if (type === 'window') return Array.isArray(this.windows) ? this.windows : [];
    return [];
  }

  getOpeningById(type, id) {
    if (!id) return null;
    const collection = this.getOpeningCollection(type);
    return collection.find((entry) => entry && entry.id === id) || null;
  }

  getOpeningGeometry(opening, overrides = {}) {
    if (!opening) return null;
    const wall = this.walls.find((entry) => entry.id === opening.wallId);
    if (!wall) return null;

    const wallPoints =
      opening.physical && wall.axisPoints ? wall.axisPoints : this.getRenderedWallPoints(wall);
    if (!Array.isArray(wallPoints) || wallPoints.length < 2) {
      return null;
    }

    const segmentIndexRaw =
      overrides.segmentIndex !== undefined ? overrides.segmentIndex : opening.segmentIndex || 0;
    const segment = getSegmentPoints(wallPoints, segmentIndexRaw);
    if (!segment) {
      return null;
    }

    const startRatioRaw =
      overrides.startRatio !== undefined ? overrides.startRatio : opening.startRatio || 0;
    const endRatioRaw =
      overrides.endRatio !== undefined ? overrides.endRatio : opening.endRatio || 0;

    const startRatio = clamp(startRatioRaw, 0, 1);
    const endRatio = clamp(Math.max(endRatioRaw, startRatio), 0, 1);
    const spanRatio = clamp(endRatio - startRatio, 0, 1);

    const segmentLength = distance(segment.start, segment.end);
    const widthPixels = segmentLength * spanRatio;
    const computedWidthMeters = lengthToMeters(widthPixels, this.gridSize);
    const widthMeters = Number.isFinite(opening.width) ? opening.width : computedWidthMeters;

    const startPoint = {
      x: segment.start.x + (segment.end.x - segment.start.x) * startRatio,
      y: segment.start.y + (segment.end.y - segment.start.y) * startRatio,
    };
    const endPoint = {
      x: segment.start.x + (segment.end.x - segment.start.x) * endRatio,
      y: segment.start.y + (segment.end.y - segment.start.y) * endRatio,
    };
    const centerPoint = {
      x: (startPoint.x + endPoint.x) / 2,
      y: (startPoint.y + endPoint.y) / 2,
    };

    const unit =
      segmentLength === 0
        ? { x: 0, y: 0 }
        : {
            x: (segment.end.x - segment.start.x) / segmentLength,
            y: (segment.end.y - segment.start.y) / segmentLength,
          };
    const perpendicular = { x: -unit.y, y: unit.x };

    return {
      opening,
      wall,
      segmentIndex: clamp(segmentIndexRaw, 0, wallPoints.length - 2),
      startRatio,
      endRatio,
      spanRatio,
      segmentLength,
      widthPixels,
      widthMeters,
      computedWidthMeters,
      startPoint,
      endPoint,
      centerPoint,
      unit,
      perpendicular,
    };
  }

  drawOpening(opening, type) {
    opening._labelRect = null;
    let overrides;
    if (
      this.openingDragState &&
      this.openingDragState.type === type &&
      this.openingDragState.openingId === opening.id &&
      this.openingDragState.preview
    ) {
      overrides = this.openingDragState.preview;
    }
    const geometry = this.getOpeningGeometry(opening, overrides);
    if (!geometry) return;

    const ctx = this.ctx;
    const isDoor = type === 'door';
    const isSelected = isDoor
      ? this.selectedDoorId === opening.id
      : this.selectedWindowId === opening.id;
    const lineWidth = isDoor ? DOOR_LINE_WIDTH : WINDOW_LINE_WIDTH;
    const isDimmed = Boolean(opening.isDimmed);

    ctx.save();
    // The opening occupies its host's full band when the wall is physical.
    const thickness =
      opening.physical?.thickness > 0 ? opening.physical.thickness * this.gridSize : lineWidth;
    (isDoor ? drawDoorSymbol : drawWindowSymbol)(ctx, geometry, {
      thickness,
      theme: levelTheme(this.planTheme, this.levelOf(isDoor ? 'doors' : 'windows', opening)),
      selected: isSelected,
      pixel: 1 / this.zoomLevel,
      // Its leaf or sashes and swing (door swing and windows, 2026-12-17): core's, in this
      // drawn opening's frame; a window's only with `windowSwing` (`FormRenderer`'s
      // `buildingPlanWindowSwing`, off by default), a double casement's middle line either way.
      swing: opening.swing || null,
      showSwing: isDoor || this.windowSwing === true,
    });
    ctx.restore();

    const labelType = isDoor ? 'doors' : 'windows';
    // While dragged, its chain of lengths takes the place beside it (3-L1), not its name.
    const chained = Boolean(
      this.openingDragState?.moved && this.openingDragState.openingId === opening.id
    );
    if ((this.shouldShowLabel(labelType) || isSelected) && !isDimmed && !chained) {
      // Its own short name, from core's snapshot (3b, 2026-12-11).
      const labelText = opening.displayLabel || opening.label;
      if (labelText && isSelected) {
        opening._labelRect = this.drawSelectedName(
          labelText,
          geometry.startPoint,
          geometry.endPoint,
          opening.roomId,
          opening.physical ? thickness / 2 : 0
        );
      } else if (labelText) {
        const labelOffset = lineWidth / 2 + 6;
        const labelAnchor = {
          x: geometry.centerPoint.x,
          y: geometry.centerPoint.y - labelOffset,
        };
        const labelRect = this.drawLabelBadge(labelText, labelAnchor, { position: 'top' });
        if (labelRect) {
          opening._labelRect = labelRect;
        }
      }
    } else {
      opening._labelRect = null;
    }

    if (isSelected) {
      this.drawOpeningHandles(geometry, opening.id);
    }
  }

  /**
   * A selected door's or window's handles, where the canvas allows them: its two ends (resize)
   * and the capsule that slides it (move).
   */
  drawOpeningHandles(geometry, openingId) {
    const style = { theme: this.planTheme, pixel: this.px(1) };
    const key = (handle) => `opening:${openingId}:${handle}`;
    if (this.showsHandles('canResize')) {
      drawHandle(this.ctx, geometry.startPoint, { ...style, hot: this.isHot(key('start')) });
      drawHandle(this.ctx, geometry.endPoint, { ...style, hot: this.isHot(key('end')) });
    }
    if (!this.showsHandles('canMove')) return;
    const direction = {
      x: geometry.endPoint.x - geometry.startPoint.x,
      y: geometry.endPoint.y - geometry.startPoint.y,
    };
    drawCapsule(this.ctx, geometry.centerPoint, direction, {
      ...style,
      hot: this.isHot(key('center')),
    });
  }

  snapPointToWall(point, roomId = null) {
    const hit = this.findWallNearPoint(point, roomId);
    if (!hit || hit.distance > this.px(STRUCTURAL_SNAP_TOLERANCE)) {
      return null;
    }
    return {
      point: hit.closestPoint,
      wall: hit.wall,
      wallId: hit.wall.id,
      segmentIndex: hit.segmentIndex,
      ratio: hit.ratio,
      distance: hit.distance,
    };
  }

  findOpeningHandle(point) {
    const priority = [];
    if (this.selectedDoorId) {
      const door = this.getOpeningById('door', this.selectedDoorId);
      if (door && !door.isDimmed) priority.push({ type: 'door', opening: door });
    }
    if (this.selectedWindowId) {
      const window = this.getOpeningById('window', this.selectedWindowId);
      if (window && !window.isDimmed) priority.push({ type: 'window', opening: window });
    }
    this.doors.forEach((door) => {
      if (door?.isDimmed) return;
      if (!priority.find((entry) => entry.opening.id === door.id)) {
        priority.push({ type: 'door', opening: door });
      }
    });
    this.windows.forEach((window) => {
      if (window?.isDimmed) return;
      if (!priority.find((entry) => entry.opening.id === window.id)) {
        priority.push({ type: 'window', opening: window });
      }
    });

    for (let i = 0; i < priority.length; i += 1) {
      const { type, opening } = priority[i];
      if (opening?.isDimmed) continue;
      const geometry = this.getOpeningGeometry(opening);
      if (!geometry) continue;
      // The nearest of the three in reach (2026-12-17): where they overlap (a narrow opening,
      // zoomed out) its middle moves it rather than resizing it from its start.
      const reach = this.px(OPENING_HANDLE_RADIUS);
      const nearest = [
        ['center', geometry.centerPoint],
        ['start', geometry.startPoint],
        ['end', geometry.endPoint],
      ]
        .map(([handle, at]) => ({ handle, gap: distance(point, at) }))
        .filter(({ gap }) => gap <= reach)
        .sort((a, b) => a.gap - b.gap)[0];
      if (nearest) {
        return { type, openingId: opening.id, handle: nearest.handle, geometry };
      }
    }

    return null;
  }

  /** Selects an opening and starts dragging it: `handle` is move, start or end. */
  grabOpening({ type, openingId, geometry }, handle, point) {
    this.selectedDoorId = type === 'door' ? openingId : null;
    this.selectedWindowId = type === 'door' ? null : openingId;
    this.selectedWallId = geometry.wall?.id || null;
    this.openingDragState = {
      type,
      handle,
      openingId,
      pointerStart: point,
      originalStart: geometry.startRatio,
      originalEnd: geometry.endRatio,
      originalSegmentIndex: geometry.segmentIndex,
      spanRatio: geometry.spanRatio,
      grabCenter: geometry.centerPoint,
      moved: false,
    };
    this.setHoverState(null);
    const focusFn = type === 'door' ? this.controller?.focusDoor : this.controller?.focusWindow;
    if (typeof focusFn === 'function') {
      this.pendingFocus = () => focusFn.call(this.controller, openingId);
    }
    this.updateButtonStates();
    this.updateCursor();
    this.render();
  }

  /** What a dragged opening's row becomes: the live preview and the drop send the same. */
  openingDragUpdates(state) {
    const opening = this.getOpeningById(state.type, state.openingId);
    if (!opening || !state.preview) return null;
    const geometry = this.getOpeningGeometry(opening, state.preview);
    if (!geometry) return null;
    const updates = {
      segmentIndex: geometry.segmentIndex,
      startRatio: geometry.startRatio,
      endRatio: geometry.endRatio,
      width: roundCoordinate(geometry.computedWidthMeters),
      height: opening.height,
    };
    if (state.type === 'window') updates.distanceFromFloor = opening.distanceFromFloor;
    return updates;
  }

  findOpeningNearPoint(point) {
    const candidates = [];
    if (this.selectedDoorId) {
      const door = this.getOpeningById('door', this.selectedDoorId);
      if (door && !door.isDimmed) candidates.push({ type: 'door', opening: door });
    }
    if (this.selectedWindowId) {
      const window = this.getOpeningById('window', this.selectedWindowId);
      if (window && !window.isDimmed) candidates.push({ type: 'window', opening: window });
    }
    this.doors.forEach((door) => {
      if (door?.isDimmed) return;
      if (!candidates.find((entry) => entry.opening.id === door.id)) {
        candidates.push({ type: 'door', opening: door });
      }
    });
    this.windows.forEach((window) => {
      if (window?.isDimmed) return;
      if (!candidates.find((entry) => entry.opening.id === window.id)) {
        candidates.push({ type: 'window', opening: window });
      }
    });

    let bestMatch = null;
    let bestDistance = Infinity;
    const reach = this.px(OPENING_REACH);

    candidates.forEach(({ type, opening }) => {
      if (opening?.isDimmed) return;
      const geometry = this.getOpeningGeometry(opening);
      if (!geometry || geometry.segmentLength === 0) return;
      if (opening._labelRect && pointInRect(point, opening._labelRect)) {
        bestDistance = -Infinity;
        bestMatch = { type, openingId: opening.id, geometry };
        return;
      }
      // The opening's band runs along its axis, as thick as the wall (drawOpening): anywhere on
      // it, or a few pixels around it, is a hit; inside, the nearest axis wins.
      const halfBand =
        opening.physical?.thickness > 0 ? (opening.physical.thickness * this.gridSize) / 2 : 0;
      const dist = pointToSegmentDistance(point, geometry.startPoint, geometry.endPoint) - halfBand;
      if (dist <= reach && dist < bestDistance) {
        bestDistance = dist;
        bestMatch = { type, openingId: opening.id, geometry };
      }
    });

    return bestMatch;
  }

  async placeOpening(type, wallHit) {
    const wall = wallHit?.wall;
    if (!wall) return null;

    const renderedPoints = this.getRenderedWallPoints(wall);
    const segment = getSegmentPoints(renderedPoints, wallHit.segmentIndex || 0);
    if (!segment) return null;

    const segmentLength = distance(segment.start, segment.end);
    if (segmentLength === 0) return null;

    const defaultWidthMeters = type === 'door' ? DEFAULT_DOOR_WIDTH_M : DEFAULT_WINDOW_WIDTH_M;

    const desiredSpanPixels = metersToLength(defaultWidthMeters, this.gridSize);
    let spanRatio = desiredSpanPixels / segmentLength;
    if (!Number.isFinite(spanRatio) || spanRatio <= 0) {
      spanRatio = MIN_OPENING_RATIO;
    }
    spanRatio = clamp(spanRatio, MIN_OPENING_RATIO, 0.9);
    const appliedWidthMeters = lengthToMeters(segmentLength * spanRatio, this.gridSize);

    const rawCenter = wallHit.ratio || 0.5;
    const minCenter = spanRatio / 2;
    const maxCenter = 1 - spanRatio / 2;
    const centerRatio = clamp(rawCenter, minCenter, maxCenter);
    // Whole centimetres from the wall start, and the default width.
    const placed = snapOpeningRatios(
      wall.bindings?.[wallHit.segmentIndex || 0],
      clamp(centerRatio - spanRatio / 2, 0, 1 - spanRatio),
      clamp(centerRatio + spanRatio / 2, spanRatio, 1),
      { keepWidth: true, step: this.lengthStep }
    );
    const { startRatio, endRatio } = placed;
    const width = placed.width ?? appliedWidthMeters;

    if (type === 'door' && this.controller && typeof this.controller.createDoor === 'function') {
      const result = await this.controller.createDoor(wall.id, {
        segmentIndex: wallHit.segmentIndex || 0,
        startRatio,
        endRatio,
        width,
      });
      if (result) {
        this.selectedDoorId = result.id;
        this.selectedWindowId = null;
        this.selectedWallId = wall.id;
      }
      return result;
    }

    if (
      type === 'window' &&
      this.controller &&
      typeof this.controller.createWindow === 'function'
    ) {
      const result = await this.controller.createWindow(wall.id, {
        segmentIndex: wallHit.segmentIndex || 0,
        startRatio,
        endRatio,
        width,
      });
      if (result) {
        this.selectedWindowId = result.id;
        this.selectedDoorId = null;
        this.selectedWallId = wall.id;
      }
      return result;
    }

    return null;
  }

  drawDraftWall(start, end) {
    const ctx = this.ctx;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = this.planTheme.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.restore();
  }

  getRenderedWallPoints(wall) {
    if (!wall) return [];

    if (Array.isArray(wall.previewPoints) && wall.previewPoints.length > 0) {
      return clonePoints(wall.previewPoints);
    }

    const basePoints = Array.isArray(wall.points) ? wall.points : [];
    const room = this.rooms.find((r) => r.id === wall.roomId);
    if (!room || !room.previewRect || !room.rect) {
      return basePoints;
    }

    const deltaX = room.previewRect.x - room.rect.x;
    const deltaY = room.previewRect.y - room.rect.y;
    return basePoints.map((point) => ({ x: point.x + deltaX, y: point.y + deltaY }));
  }
}
