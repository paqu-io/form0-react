import {
  BuildingPlanPresentationProvider,
  BuildingPlanFieldLabel,
  useBuildingPlanPresentation,
} from './building-plan/presentation.jsx';
import {
  buildingPlanIssueFocus,
  buildingPlanRowTitle,
  getBuildingPlanMetadata,
  settleBuildingPlanQuestions,
} from 'form0-core';
import { createSubmissionReporter } from './utils/submission-diagnostics.js';
import { createInstancePathLabeler } from './utils/submission-presentation.js';
import { useSubmissionReview } from './use-submission-review.js';
import { SubmissionReview, submissionMessages } from './submission-review.jsx';
import { useContext } from 'react';
import { RecordCoordinatorContext } from './record-context.jsx';
import { RecordCoordinatorProvider } from './record-context.jsx';
import { RecordSummary } from './record-summary.jsx';
import {
  RepeatableCount,
  RepeatableEmptyState,
  RepeatableEntryRows,
} from './repeatable-list-parts.jsx';
import { buildStructuredSubmission, buildStructuredSubmissionAsync } from './utils/submission.js';
import { useEventSession, useManagedEventScope } from './use-managed-events.js';
import { mergeCustomValidation, repeatableChangeMetadata } from './utils/managed-events.js';
import { buildDiagnosticInstancePath } from './utils/engine-diagnostics.js';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFormEngine } from './use-form-engine';
import { FieldRenderer } from './field-renderer';
import { NavigationTree } from './navigation-tree';
import { ThemeProvider } from './theme-context';
import { useFocusTrap } from './use-focus-trap.js';
import { isRemoveEntryDialogEvent } from './remove-entry-dialog.jsx';
import { warnIfOverlayConfined } from './overlay-confinement.js';
import { isDropdownEvent, isOpenDropdownEvent } from './field-components/choice-dropdown.jsx';
import { ManagedAlertDialog } from './managed-alert-dialog.jsx';
import * as styles from './form-renderer.css.js';
import * as planEntry from './plan-entry-layout.css.js';
import { BuildingPlanSectionView } from './building-plan/section-view.jsx';
import { PlanFindingsProvider } from './building-plan/plan-findings-context.jsx';
import { PlanLayersProvider } from './building-plan/plan-layers.jsx';
import { buildingPlanFindings, planSideStates } from './building-plan/plan-findings.js';
import { floorPlanProblems, planProblemIssues } from './building-plan/plan-problems.js';
import {
  NO_PLAN_REFUSALS,
  nextPlanRefusals,
  planRefusalIssues,
  withPlanRefusals,
} from './building-plan/plan-refusals.js';
import { PLAN_WIDE_WIDTH } from './building-plan/plan-width.js';
import { BuildingPlanCanvasHost } from './building-plan/canvas-host.jsx';
import {
  newerPlanDialog,
  newerPlanReason,
  useNewerPlanAtOpen,
} from './building-plan/newer-plan.jsx';
import { isElsewhere, nextEntryStep } from './building-plan/entry-chain.js';
import { DialogPath } from './dialog-path.jsx';
import { dialogPathParts } from './dialog-path-parts.js';
import { engineWrittenNames, sameEntryData } from './utils/entry-data.js';
import { useDialogStepUp } from './use-dialog-step-up.js';
import { useBuildingPlanController } from './building-plan/controller.js';
import { pickOwnedValues } from './utils/value-updates.js';
import {
  standardThemeLight,
  standardThemeDark,
  modalThemeLight,
  modalThemeDark,
  simplifiedThemeLight,
  simplifiedThemeDark,
  spotlightThemeLight,
  spotlightThemeDark,
} from './theme.css.js';
import { flattenFormElements } from './helpers/flatten-form-elements';
import { isFieldValueEmpty } from './helpers/is-field-value-empty.js';
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Pencil,
  Plus,
  Save,
  SendHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { uuidv7 } from './utils/uuid.js';
import { useRepeatableInstanceEngine } from './use-repeatable-instance.js';
import {
  buildDatasetDescriptors,
  createStructuredRecord,
  flattenFields,
  resolveDatasetRowTitle,
  createBuildingPlanEditor,
  createRecordEvaluator,
  resolveBuildingPlanRow,
  isBuildingPlanInternalCollection,
  buildingPlanIssueMessages,
} from 'form0-core';

const SECTION_LIKE_TYPES = new Set(['Section', 'RepeatableSection', 'BuildingPlanSection']);
const SPECIAL_SECTION_TYPES = new Set(['RepeatableSection', 'BuildingPlanSection']);
const EXIT_CAPABLE_PLACEMENTS = new Set(['form-modal', 'form-spotlight']);
const MIN_TITLE_PADDING_PX = 32;
const ROOT_NAV_NODE_ID = '__form_root';
const MODAL_ROOT_NAV_NODE_ID = '__modal_form_root';
const ROOT_NAV_LABEL = 'Root';
const BODY_SCROLL_LOCK_ATTR = 'data-form0-scroll-lock';

const ModeBanner = ({ mode }) => {
  const isViewMode = mode === 'readonly';
  const className = isViewMode
    ? `${styles.modeBanner} ${styles.modeBannerView}`
    : `${styles.modeBanner} ${styles.modeBannerEdit}`;
  const label = isViewMode ? 'You are in View mode' : 'You are in Edit mode';
  return (
    <div className={className} role="status" aria-live="polite">
      {label}
    </div>
  );
};

// The mode shown as a small pill beside the title. The full sentence stays available to
// screen readers and to tests.
// Marks the sticky header as stuck (data-stuck) once a sentinel placed just above it scrolls
// out of view, so the header can show its bottom edge only while content passes under it.
// Works for any scroll container, including a host dialog.
function observeStickyHeader(sentinel) {
  if (!sentinel || typeof IntersectionObserver === 'undefined') return;
  const header = sentinel.nextElementSibling;
  if (!header) return;
  const top = parseFloat(getComputedStyle(header).top) || 0;
  const observer = new IntersectionObserver(
    ([entry]) => {
      // React 18 does not run ref cleanups: stop once the sentinel has left the document.
      if (!sentinel.isConnected) {
        observer.disconnect();
        sizer?.disconnect();
        return;
      }
      const stuck =
        !entry.isIntersecting && entry.boundingClientRect.top < entry.rootBounds?.bottom;
      header.dataset.stuck = stuck ? 'true' : 'false';
    },
    { rootMargin: `-${Math.round(top) + 1}px 0px 0px 0px` }
  );
  observer.observe(sentinel);
  // The header's height, for content that sticks below it (the navigation panel).
  const root = header.closest('[data-form0-presentation]');
  const sizer =
    root && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() =>
          root.style.setProperty('--form0-sticky-header-height', `${header.offsetHeight}px`)
        )
      : null;
  sizer?.observe(header);
  // Disconnect when React detaches the node (React 19 runs the returned cleanup).
  return () => {
    observer.disconnect();
    sizer?.disconnect();
  };
}

const ModePill = ({ mode }) => {
  const isViewMode = mode === 'readonly';
  return (
    <span
      className={styles.modePill}
      data-mode={isViewMode ? 'readonly' : 'edit'}
      role="status"
      aria-live="polite"
    >
      <span className={styles.srOnly}>
        {isViewMode ? 'You are in View mode' : 'You are in Edit mode'}
      </span>
      <span aria-hidden="true">{isViewMode ? 'Viewing' : 'Editing'}</span>
    </span>
  );
};

// A nested section's header: its parents first, then its own label. Long paths keep the two
// nearest parents.
const SectionHeading = ({ trail = [], children }) => (
  <>
    {trail.length > 0 && (
      <span className={styles.sectionHeaderPath}>
        {trail.length > 2 ? '… › ' : ''}
        {trail.slice(-2).join(' › ')} ›
      </span>
    )}
    <span>{children}</span>
  </>
);

const cloneDeepSafe = (value) => {
  if (value == null) return value;
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
};

const buildSubmissionTimestampSnapshot = (timestamps, updatedAtClientOverride = null) => ({
  created_at_client: timestamps?.created_at_client ?? null,
  updated_at_client: updatedAtClientOverride ?? timestamps?.updated_at_client ?? null,
  created_at_server: timestamps?.created_at_server ?? null,
  updated_at_server: timestamps?.updated_at_server ?? null,
});

const buildSubmissionRawValues = ({ values, timestampSnapshot, statusFieldName, statusValue }) => {
  const submissionWithTimestamps = {
    ...cloneDeepSafe(values || {}),
    created_at: timestampSnapshot.created_at_client ?? null,
    updated_at: timestampSnapshot.updated_at_server ?? null,
    created_at_client: timestampSnapshot.created_at_client ?? null,
    updated_at_client: timestampSnapshot.updated_at_client ?? null,
    created_at_server: timestampSnapshot.created_at_server ?? null,
    updated_at_server: timestampSnapshot.updated_at_server ?? null,
  };

  if (!statusFieldName || statusFieldName.length === 0) {
    return submissionWithTimestamps;
  }

  return {
    ...submissionWithTimestamps,
    [statusFieldName]: statusValue ?? null,
  };
};

const isObjectLike = (value) => value !== null && typeof value === 'object';

function deepEqual(a, b) {
  if (a === b) {
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) {
        return false;
      }
    }
    return true;
  }
  if (isObjectLike(a) && isObjectLike(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) {
      return false;
    }
    for (const key of aKeys) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) {
        return false;
      }
      if (!deepEqual(a[key], b[key])) {
        return false;
      }
    }
    return true;
  }
  return false;
}

// Parity guard: ignore echoed snapshot seeds that only mirror the renderer's live state.
// Keep this isolated so it is easy to remove if form0-react moves to an explicit reset key.
function buildSnapshotSeedSignature(rawValues = {}, repeatable = {}) {
  return JSON.stringify({
    raw_values: rawValues || {},
    repeatable: repeatable || {},
  });
}

function snapshotSeedMatchesLiveState(rawValues = {}, repeatable = {}, snapshot) {
  if (!snapshot || typeof snapshot !== 'object') {
    return false;
  }

  return (
    deepEqual(snapshot.raw_values || {}, rawValues || {}) &&
    deepEqual(snapshot.repeatable || {}, repeatable || {})
  );
}

// ---- Building Plan helpers ----
const BP_NODE_KEYS = {
  floors: 'floors',
  rooms: 'rooms',
  walls: 'walls',
  columns: 'columns',
  beams: 'beams',
  doors: 'doors',
  windows: 'windows',
  objects: 'objects',
};

const BP_MODAL_TARGET_NODE_KEYS = new Set([
  BP_NODE_KEYS.floors,
  BP_NODE_KEYS.rooms,
  BP_NODE_KEYS.columns,
  BP_NODE_KEYS.beams,
  BP_NODE_KEYS.objects,
  BP_NODE_KEYS.windows,
  BP_NODE_KEYS.doors,
]);

function getBuildingPlanMetaEntry(metaList, dataName) {
  if (!Array.isArray(metaList) || metaList.length === 0) return null;
  if (dataName) {
    const match = metaList.find((entry) => entry?.dataName === dataName);
    if (match) return match;
  }
  return metaList[0] || null;
}

function getBuildingPlanRepeatableKey(metaEntry, nodeKey) {
  if (!metaEntry) return null;
  const byKey = metaEntry.repeatablesByNodeKey?.[nodeKey];
  if (byKey?.preferredKey || byKey?.key) {
    return byKey.preferredKey || byKey.key;
  }
  const fromList = Array.isArray(metaEntry.repeatables)
    ? metaEntry.repeatables.find((entry) => entry?.nodeKey === nodeKey)
    : null;
  if (fromList?.preferredKey || fromList?.key) {
    return fromList.preferredKey || fromList.key;
  }
  return null;
}

function isBuildingPlanModalTarget(repeatableKey, buildingPlanMeta) {
  if (!repeatableKey || !Array.isArray(buildingPlanMeta)) return false;
  for (const entry of buildingPlanMeta) {
    if (!entry) continue;
    for (const nodeKey of BP_MODAL_TARGET_NODE_KEYS) {
      const key = getBuildingPlanRepeatableKey(entry, nodeKey);
      if (key && key === repeatableKey) {
        return true;
      }
    }
  }
  return false;
}

function getBuildingPlanFieldDataName(metaEntry, nodeKey, originalDataName, fallback) {
  const nodeMeta = metaEntry?.repeatablesByNodeKey?.[nodeKey];
  if (!nodeMeta) return fallback;
  if (nodeMeta.fieldsByOriginalDataName?.[originalDataName]?.dataName) {
    return nodeMeta.fieldsByOriginalDataName[originalDataName].dataName;
  }
  const match = Array.isArray(nodeMeta.fields)
    ? nodeMeta.fields.find((f) => f?.originalDataName === originalDataName && f?.dataName)
    : null;
  return match?.dataName || fallback;
}

function findMetaByRepeatableKey(buildingPlanMeta, repeatableKey) {
  if (!Array.isArray(buildingPlanMeta) || !repeatableKey) return null;
  for (const entry of buildingPlanMeta) {
    if (!entry) continue;
    const list = Array.isArray(entry.repeatables) ? entry.repeatables : [];
    const match = list.find((r) => r?.preferredKey === repeatableKey || r?.key === repeatableKey);
    if (match) return entry;
  }
  return buildingPlanMeta[0] || null;
}

function buildDefaultRoomInstance(buildingPlanMeta, repeatableKey) {
  const metaEntry = findMetaByRepeatableKey(buildingPlanMeta, repeatableKey);
  if (!metaEntry) return null;

  const roomsKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.rooms);
  if (!roomsKey || roomsKey !== repeatableKey) return null;

  const wallsKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.walls);
  const roomVerticesField = getBuildingPlanFieldDataName(
    metaEntry,
    BP_NODE_KEYS.rooms,
    'room_vertices',
    'room_vertices'
  );
  const wallGeometryField = wallsKey
    ? getBuildingPlanFieldDataName(metaEntry, BP_NODE_KEYS.walls, 'wall_geometry', 'wall_geometry')
    : null;
  const wallLabelField = wallsKey
    ? getBuildingPlanFieldDataName(metaEntry, BP_NODE_KEYS.walls, 'wall_label', 'wall_label')
    : null;

  const defaultGrid = 20;
  const v0 = { x: 0, y: 0 };
  const v1 = { x: 4, y: 0 };
  const v2 = { x: 4, y: 3 };
  const v3 = { x: 0, y: 3 };
  const defaultRoomPayload = {
    unit: 'meters',
    gridSize: defaultGrid,
    vertices: [v0, v1, v2, v3],
  };

  const walls = [];
  if (wallsKey && wallGeometryField) {
    const wallVertices = [
      [v0, v1],
      [v1, v2],
      [v2, v3],
      [v3, v0],
    ];
    wallVertices.forEach((pair, idx) => {
      const payload = {
        unit: 'meters',
        gridSize: defaultGrid,
        vertices: pair,
      };
      walls.push({
        id: uuidv7(),
        values: {
          [wallGeometryField]: JSON.stringify(payload),
          ...(wallLabelField ? { [wallLabelField]: `W#${idx + 1}` } : {}),
        },
        repeatable: {},
      });
    });
  }

  return {
    id: uuidv7(),
    values: {
      [roomVerticesField]: JSON.stringify(defaultRoomPayload),
    },
    repeatable: wallsKey && walls.length > 0 ? { [wallsKey]: walls } : {},
  };
}

function buildPerimeterWallsFromRoomValues(buildingPlanMeta, repeatableKey, roomValues = {}) {
  const metaEntry = findMetaByRepeatableKey(buildingPlanMeta, repeatableKey);
  if (!metaEntry) return null;
  const wallsKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.walls);
  if (!wallsKey) return null;

  const roomVerticesField = getBuildingPlanFieldDataName(
    metaEntry,
    BP_NODE_KEYS.rooms,
    'room_vertices',
    'room_vertices'
  );
  const wallGeometryField = getBuildingPlanFieldDataName(
    metaEntry,
    BP_NODE_KEYS.walls,
    'wall_geometry',
    'wall_geometry'
  );
  const wallLabelField = getBuildingPlanFieldDataName(
    metaEntry,
    BP_NODE_KEYS.walls,
    'wall_label',
    'wall_label'
  );

  const raw = roomValues?.[roomVerticesField];
  if (!raw) return null;
  let parsed = null;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    parsed = null;
  }
  if (!parsed || !Array.isArray(parsed.vertices) || parsed.vertices.length < 3) {
    return null;
  }

  const verts = parsed.vertices;
  const gridSize = Number(parsed.gridSize) || 20;
  const unit = parsed.unit || 'meters';
  const walls = [];
  for (let i = 0; i < verts.length; i += 1) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    if (!a || !b) continue;
    const payload = { unit, gridSize, vertices: [a, b] };
    const values = {
      [wallGeometryField]: JSON.stringify(payload),
    };
    if (wallLabelField) {
      values[wallLabelField] = `W#${i + 1}`;
    }
    walls.push({
      id: uuidv7(),
      values,
      repeatable: {},
    });
  }

  return { wallsKey, walls };
}

function rectFromVerticesList(vertices = []) {
  if (!Array.isArray(vertices) || vertices.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const xs = vertices.map((p) => Number(p?.x) || 0);
  const ys = vertices.map((p) => Number(p?.y) || 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function findBuildingPlanSection(elements = [], dataName) {
  for (const el of elements || []) {
    if (!el || typeof el !== 'object') continue;
    if (el.type === 'BuildingPlanSection' && (!dataName || el.data_name === dataName)) {
      return el;
    }
    if (el.type === 'Section' || el.type === 'RepeatableSection') {
      const found = findBuildingPlanSection(el.elements, dataName);
      if (found) return found;
    }
  }
  return null;
}

function parseVertexPayload(raw, { defaultUnit = 'meters', defaultGrid = 20 } = {}) {
  if (!raw) return { unit: defaultUnit, gridSize: defaultGrid, vertices: [] };
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { unit: defaultUnit, gridSize: defaultGrid, vertices: [] };
  }
  const vertices = Array.isArray(parsed.vertices) ? parsed.vertices : [];
  return {
    unit: parsed.unit || defaultUnit,
    gridSize: parsed.gridSize || defaultGrid,
    vertices,
  };
}

function toCanvasVertices(payload) {
  const grid = Number(payload.gridSize) || 20;
  if (!Array.isArray(payload.vertices)) return [];
  if (payload.unit && String(payload.unit).toLowerCase().startsWith('meter')) {
    return payload.vertices.map((p) => ({
      x: Number(p?.x) * grid,
      y: Number(p?.y) * grid,
    }));
  }
  return payload.vertices.map((p) => ({ x: Number(p?.x) || 0, y: Number(p?.y) || 0 }));
}

function fromCanvasVertices(canvasVertices, payloadTemplate) {
  const grid = Number(payloadTemplate.gridSize) || 20;
  const unit = payloadTemplate.unit || 'meters';
  if (unit && String(unit).toLowerCase().startsWith('meter')) {
    return canvasVertices.map((p) => ({
      x: Number(p?.x) / grid,
      y: Number(p?.y) / grid,
    }));
  }
  return canvasVertices.map((p) => ({ x: Number(p?.x) || 0, y: Number(p?.y) || 0 }));
}

function transformVerticesByRect(vertices, oldRect, newRect) {
  const deltaX = newRect.x - oldRect.x;
  const deltaY = newRect.y - oldRect.y;
  return (vertices || []).map((point) => {
    if (!point) return { x: 0, y: 0 };
    if (oldRect.width === 0 || oldRect.height === 0) {
      return {
        x: Number(point.x) + deltaX,
        y: Number(point.y) + deltaY,
      };
    }
    const relX = (Number(point.x) - oldRect.x) / oldRect.width;
    const relY = (Number(point.y) - oldRect.y) / oldRect.height;
    return {
      x: newRect.x + relX * newRect.width,
      y: newRect.y + relY * newRect.height,
    };
  });
}

const TIMESTAMP_METADATA_FIELD_DEFS = [
  {
    type: 'TextField',
    data_name: 'created_at_client',
    label: 'Created at (client)',
    read_only: true,
    key: '__metadata_created_at_client',
  },
  {
    type: 'TextField',
    data_name: 'updated_at_client',
    label: 'Updated at (client)',
    read_only: true,
    key: '__metadata_updated_at_client',
  },
  {
    type: 'TextField',
    data_name: 'created_at_server',
    label: 'Created at (server)',
    read_only: true,
    key: '__metadata_created_at_server',
  },
  {
    type: 'TextField',
    data_name: 'updated_at_server',
    label: 'Updated at (server)',
    read_only: true,
    key: '__metadata_updated_at_server',
  },
];

const createTimestampMetadataFields = (keySuffix = '') =>
  TIMESTAMP_METADATA_FIELD_DEFS.map((field) => ({
    ...field,
    key: keySuffix ? `${field.key}_${keySuffix}` : field.key,
  }));

const getTimestampSourceValue = (source, key) => {
  if (!source || typeof source !== 'object') {
    return undefined;
  }
  if (!Object.prototype.hasOwnProperty.call(source, key)) {
    return undefined;
  }
  return source[key];
};

function deriveInitialTimestamps(initialValues, overrideValues, mode = 'edit') {
  const now = mode === 'readonly' ? null : new Date().toISOString();
  const resolveValue = (key, fallback) => {
    const overrideValue = getTimestampSourceValue(overrideValues, key);
    if (overrideValue !== undefined) {
      return overrideValue;
    }
    const initialValue = getTimestampSourceValue(initialValues, key);
    if (initialValue !== undefined) {
      return initialValue;
    }
    return fallback;
  };
  return {
    created_at_client: resolveValue('created_at_client', now),
    //updated_at_client: now, //this is previous setting for reference
    updated_at_client: resolveValue('updated_at_client', now),
    created_at_server: resolveValue('created_at_server', null),
    updated_at_server: resolveValue('updated_at_server', null),
  };
}

function areTimestampValuesEqual(a, b) {
  if (a === b) {
    return true;
  }
  if (!a || !b) {
    return false;
  }
  return (
    a.created_at_client === b.created_at_client &&
    a.updated_at_client === b.updated_at_client &&
    a.created_at_server === b.created_at_server &&
    a.updated_at_server === b.updated_at_server
  );
}

const isPathPrefix = (candidate = [], target = []) => {
  if (!Array.isArray(candidate) || candidate.length === 0) {
    return false;
  }
  if (!Array.isArray(target) || candidate.length > target.length) {
    return false;
  }
  return candidate.every((id, idx) => target[idx] === id);
};

function collectValidatableFields(elements, { includeRepeatableChildren = false } = {}, acc = []) {
  if (!Array.isArray(elements)) {
    return acc;
  }
  elements.forEach((element) => {
    if (!element || typeof element !== 'object') {
      return;
    }
    if (element.type === 'Section' || element.type === 'BuildingPlanSection') {
      collectValidatableFields(element.elements || [], { includeRepeatableChildren }, acc);
      return;
    }
    if (element.type === 'RepeatableSection') {
      if (includeRepeatableChildren) {
        collectValidatableFields(element.elements || [], { includeRepeatableChildren }, acc);
      }
      return;
    }
    acc.push(element);
  });
  return acc;
}

function buildValidationSummary(fields, { getValue, isVisible, isRequired, getError }) {
  const requiredFieldErrors = [];
  const generalErrors = [];

  fields.forEach((field) => {
    if (!field || !field.data_name) {
      return;
    }
    if (typeof isVisible === 'function' && !isVisible(field)) {
      return;
    }
    const dataName = field.data_name;
    const errorMessage = typeof getError === 'function' ? getError(field, dataName) : null;
    if (errorMessage) {
      generalErrors.push({
        field,
        fieldName: dataName,
        message: errorMessage,
      });
    }
    if (!isRequired || !isRequired(field)) {
      return;
    }
    const value = typeof getValue === 'function' ? getValue(field, dataName) : undefined;
    if (isFieldValueEmpty(field, value)) {
      requiredFieldErrors.push({
        field,
        fieldName: dataName,
        message: 'This field is required',
      });
    }
  });

  return {
    hasErrors: requiredFieldErrors.length > 0 || generalErrors.length > 0,
    requiredFieldErrors,
    generalErrors,
  };
}

const truncateLabel = (label = '', maxLength = 32) => {
  if (typeof label !== 'string') {
    return '';
  }
  if (label.length <= maxLength) {
    return label;
  }
  return `${label.slice(0, maxLength)}…`;
};

function buildFieldLookup(elements) {
  const byKey = new Map();
  const byDataName = new Map();

  const collect = (nodes) => {
    if (!Array.isArray(nodes)) {
      return;
    }
    nodes.forEach((element) => {
      if (!element || typeof element !== 'object') {
        return;
      }
      if (
        element.type === 'Section' ||
        element.type === 'RepeatableSection' ||
        element.type === 'BuildingPlanSection'
      ) {
        collect(element.elements || []);
        return;
      }
      if (element.key) {
        byKey.set(element.key, element);
      }
      if (element.data_name) {
        byDataName.set(element.data_name, element);
      }
    });
  };

  collect(elements);
  return { byKey, byDataName };
}

/**
 * The canvas element a plan entry is about, to mark it: a wall by its face, a door, window or
 * wall beam by its face and its own id, a column or room beam by its own id. Objects are not
 * drawn.
 * @returns {{ collection: string, id: string } | null}
 */
function buildingPlanEntryHighlight(nodeKey, selected) {
  const id = selected?.model?.id;
  if (!id) return null;
  if (nodeKey === 'walls') return { collection: 'walls', id };
  if (nodeKey === 'doors' || nodeKey === 'face_doors')
    return selected.faceId ? { collection: 'doors', id: `${selected.faceId}:${id}` } : null;
  if (nodeKey === 'windows' || nodeKey === 'face_windows')
    return selected.faceId ? { collection: 'windows', id: `${selected.faceId}:${id}` } : null;
  if (nodeKey === 'columns' || nodeKey === 'beams') return { collection: nodeKey, id };
  // A wall beam or band (D1c), by its face as doors and windows.
  if (nodeKey === 'wall_beams' || nodeKey === 'face_beams')
    return selected.faceId ? { collection: 'wallBeams', id: `${selected.faceId}:${id}` } : null;
  return null;
}

function buildTitleDatasetIndex(schema) {
  const descriptors = buildDatasetDescriptors(schema);
  const byRepeatableKey = new Map();
  descriptors.forEach((descriptor) => {
    if (descriptor.kind !== 'repeatable') return;
    [descriptor.repeatable_field_id, descriptor.repeatable_output_key].forEach((reference) => {
      if (reference) byRepeatableKey.set(reference, descriptor);
    });
  });
  return {
    root: descriptors.find((descriptor) => descriptor.kind === 'root') || null,
    byRepeatableKey,
  };
}

/** `presentField` shows plan fields as the canvas does ("Height [m]"); plan fields' generated
 * data names are not shown. */
function formatValidationIssues(
  summary,
  fieldLookup,
  fieldToSectionPath,
  pathLabeler,
  { presentField, planFields, fieldTag } = {}
) {
  if (!summary || !summary.hasErrors) {
    return [];
  }
  const combined = summary.orderedIssues || [
    ...(Array.isArray(summary.requiredFieldErrors) ? summary.requiredFieldErrors : []),
    ...(Array.isArray(summary.generalErrors) ? summary.generalErrors : []),
    ...(Array.isArray(summary.scopeIssues) ? summary.scopeIssues : []),
  ];

  const grouped = new Map();

  combined.forEach((issue, issueIndex) => {
    if (!issue) {
      return;
    }
    const dataName =
      typeof issue.field?.data_name === 'string' && issue.field.data_name.length > 0
        ? issue.field.data_name
        : typeof issue.fieldName === 'string' && issue.fieldName.length > 0
          ? issue.fieldName
          : null;
    if (!dataName) {
      if (issue.kind === 'custom')
        grouped.set(`custom-${issueIndex}`, {
          id: `custom-${issueIndex}`,
          fieldName: null,
          instancePath: issue.instancePath || [],
          label: 'Record',
          recordPathLabel: pathLabeler?.(issue.instancePath || []),
          messages: new Set([issue.message]),
          sectionPath: [],
        });
      return;
    }
    const key = `${JSON.stringify(issue.instancePath || [])}:${dataName}`;
    let entry = grouped.get(key);
    if (!entry) {
      const fieldDef = fieldLookup?.byDataName?.get(dataName) || issue.field;
      const label =
        (fieldDef && presentField ? presentField(fieldDef)?.label : fieldDef?.label) ||
        dataName ||
        'Field';
      const tag = fieldTag?.(dataName, issue.instancePath || []);
      entry = {
        id: key,
        fieldName: dataName,
        instancePath: issue.instancePath || [],
        label: tag ? `${truncateLabel(label)} · ${tag}` : truncateLabel(label),
        recordPathLabel: pathLabeler?.(issue.instancePath || []),
        planField: planFields?.has(dataName) === true,
        messages: new Set(),
        hidden: issue.hidden === true,
        sectionPath: fieldToSectionPath?.[dataName] || [],
      };
      grouped.set(key, entry);
    }
    if (issue.message) {
      entry.messages.add(issue.message);
    }
  });

  return Array.from(grouped.values()).map((entry, index) => ({
    id: `${entry.id}-${index}`,
    fieldName: entry.fieldName,
    hidden: entry.hidden === true,
    instancePath: entry.instancePath || [],
    label: entry.label,
    recordPathLabel: entry.recordPathLabel,
    planField: entry.planField === true,
    sectionPath: entry.sectionPath,
    messages: Array.from(entry.messages),
  }));
}

function useRecordTimestamps({ initialValues, overrideValues, values, mode = 'edit' }) {
  const [timestamps, setTimestamps] = useState(() =>
    deriveInitialTimestamps(initialValues, overrideValues, mode)
  );
  const timestampsRef = useRef(timestamps);
  const sourcesRef = useRef({ initialValues, overrideValues });
  const valuesRef = useRef(values);
  const updateTimerRef = useRef(null);

  const cancelScheduledUpdate = useCallback(() => {
    if (updateTimerRef.current) {
      clearTimeout(updateTimerRef.current);
      updateTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelScheduledUpdate(), [cancelScheduledUpdate]);

  useEffect(() => {
    const prevSources = sourcesRef.current;
    if (
      prevSources.initialValues === initialValues &&
      prevSources.overrideValues === overrideValues
    ) {
      return;
    }
    sourcesRef.current = { initialValues, overrideValues };
    cancelScheduledUpdate();
    const next = deriveInitialTimestamps(initialValues, overrideValues, mode);
    setTimestamps((prev) => (areTimestampValuesEqual(prev, next) ? prev : next));
  }, [initialValues, overrideValues, cancelScheduledUpdate]);

  useEffect(() => {
    timestampsRef.current = timestamps;
  }, [timestamps]);

  useEffect(() => {
    if (valuesRef.current === values) {
      return undefined;
    }
    valuesRef.current = values;
    cancelScheduledUpdate();
    if (mode === 'readonly') return undefined;
    updateTimerRef.current = setTimeout(() => {
      updateTimerRef.current = null;
      setTimestamps((prev) => {
        const nextUpdatedAt = new Date().toISOString();
        if (prev.updated_at_client === nextUpdatedAt) {
          return prev;
        }
        return { ...prev, updated_at_client: nextUpdatedAt };
      });
    }, 500);
    return cancelScheduledUpdate;
  }, [values, mode, cancelScheduledUpdate]);

  const touchUpdatedAt = useCallback((nextTimestamp = new Date().toISOString()) => {
    const update = (prev) => {
      if (prev.updated_at_client === nextTimestamp) {
        return prev;
      }
      const next = { ...prev, updated_at_client: nextTimestamp };
      timestampsRef.current = next;
      return next;
    };
    setTimestamps(update);
  }, []);

  return { timestamps, timestampsRef, touchUpdatedAt };
}

function buildSectionHierarchy(elements = [], resolveRepeatableKey, isVisible = () => true) {
  const metadata = {};
  const fieldPathMap = {};

  const traverse = (nodes, sectionPath = [], drilldownPath = []) => {
    if (!Array.isArray(nodes)) {
      return [];
    }

    const treeNodes = [];

    nodes.forEach((el) => {
      if (!el) {
        return;
      }
      if (!isVisible(el)) {
        return;
      }

      if (SECTION_LIKE_TYPES.has(el.type)) {
        const sectionId = el.data_name || el.key;
        const hasSectionId = typeof sectionId === 'string' && sectionId.length > 0;
        const display =
          el.type === 'RepeatableSection' || el.type === 'BuildingPlanSection'
            ? 'drilldown'
            : el.display || 'inline';
        const nextSectionPath = hasSectionId ? [...sectionPath, sectionId] : sectionPath;
        const shouldExtendDrilldown = display === 'drilldown' && hasSectionId;
        const nextDrilldownPath = shouldExtendDrilldown
          ? [...drilldownPath, sectionId]
          : drilldownPath;

        if (hasSectionId) {
          const repeatableKey =
            el.type === 'RepeatableSection' && typeof resolveRepeatableKey === 'function'
              ? resolveRepeatableKey(el)
              : null;
          metadata[sectionId] = {
            id: sectionId,
            label: el.label || el.data_name || 'Unnamed Section',
            type: el.type,
            display,
            path: nextSectionPath,
            drilldownPath: nextDrilldownPath,
            repeatableKey,
            field: el,
          };
        }

        // For BuildingPlanSection we intentionally hide its inner repeatables from navigation
        // (canvas handles them via drilldowns), so do not descend for nav tree purposes.
        const shouldDescend = el.type !== 'BuildingPlanSection';
        const childNodes = shouldDescend
          ? traverse(el.elements || [], nextSectionPath, nextDrilldownPath)
          : [];

        if (
          hasSectionId &&
          (el.type === 'Section' ||
            el.type === 'RepeatableSection' ||
            el.type === 'BuildingPlanSection')
        ) {
          treeNodes.push({
            id: sectionId,
            label: el.label || el.data_name || 'Unnamed Section',
            display,
            type: el.type,
            children: childNodes,
          });
        } else {
          treeNodes.push(...childNodes);
        }
      } else if (el.data_name) {
        fieldPathMap[el.data_name] = sectionPath;
      }
    });

    return treeNodes;
  };

  const sectionTree = traverse(elements);
  return { sectionTree, sectionMetadata: metadata, fieldToSectionPath: fieldPathMap };
}

// In the validation lists, only the outside copy of a wall field is tagged ("Finish · Exterior
// side"): it has the same label as the face's own field, and the lists show no other tag.
function buildingPlanSideTag(propertyState, presentation) {
  return propertyState?.outside || propertyState?.opposite
    ? presentation.fieldTag(propertyState)
    : null;
}

// The side tags of the root form's findings, read through an editor of each plan.
function buildingPlanFindingTags(metadata, record, presentation) {
  const states = planSideStates({
    metadata,
    record,
    createEditor: (meta, repeatable) =>
      createBuildingPlanEditor({
        meta,
        locale: presentation.locale,
        measurementSystem: presentation.measurementSystem,
        record: { values: {}, repeatable },
      }),
  });
  return (dataName, instancePath) =>
    buildingPlanSideTag(states(dataName, instancePath), presentation);
}

// How a building plan field presents its position and the source of its value: a tag after
// the label, and inside the control the inherited source or the reset button, as core words them
// in the plan's language (`presentation.fieldTag`, `fieldSource`, `fieldNote`, G35). A value the
// plan refused shows no source (2026-11-25): the source is the plan's, not the typed value's,
// and Reset only ever returns an inherited value.
function buildingPlanFieldPresentation(
  propertyState,
  readOnly,
  controller,
  presentation,
  refused = false
) {
  if (!propertyState) return null;
  const labelTag = presentation.fieldTag(propertyState);
  // A shared wall's whole-wall field: the note its tag opens.
  const labelTagNote = presentation.fieldNote(propertyState);
  const source = refused ? null : presentation.fieldSource(propertyState, { readOnly });
  if (!labelTag && !source) return null;
  return {
    labelTag,
    labelTagNote,
    ...(source && {
      sourceMode: source.mode,
      sourceLabel: source.label,
      sourceDescription: source.description,
      onResetSource:
        source.mode === 'reset'
          ? () => controller.resetBuildingPlanProperty(propertyState.dataName)
          : null,
    }),
  };
}

// Labels of the inline sections that visibly enclose a section, outermost first. Stops at the
// nearest drill-down ancestor, because that one is a page of its own, not an enclosing card.
function inlineSectionTrail(parentSectionPath = [], sectionMetadata = {}) {
  const trail = [];
  for (let index = parentSectionPath.length - 1; index >= 0; index -= 1) {
    const info = sectionMetadata[parentSectionPath[index]];
    if (!info || info.type !== 'Section' || info.display === 'drilldown') break;
    trail.unshift(info.label);
  }
  return trail;
}

function buildNavigationNodes(nodes = []) {
  return nodes
    .map((node) => {
      if (!node) {
        return null;
      }
      if (node.type === 'RepeatableSection') {
        return { ...node, children: [] };
      }
      const children = node.children ? buildNavigationNodes(node.children) : [];
      return {
        ...node,
        children,
      };
    })
    .filter(Boolean);
}

function findSectionNodeById(nodes = [], targetId) {
  for (const node of nodes) {
    if (!node) {
      continue;
    }
    if (node.id === targetId) {
      return node;
    }
    if (node.children && node.children.length > 0) {
      const found = findSectionNodeById(node.children, targetId);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

/**
 * Render a schema-driven form.
 *
 * Consumer-owned UI can be placed below the summary with `headerAccessory`. A render function
 * receives the renderer's live interaction mode, including internal readonly-to-edit transitions.
 * `externalDirty` joins renderer-owned changes in overlay discard confirmation, while
 * `submitBlockedReason` disables and guards submission until the consumer clears the reason.
 * Metadata descriptors with their own `displayValue` are always read-only display data; the value
 * is never copied into engine values, snapshots, or submitted form values.
 *
 * @param {object} props
 * @param {React.ReactNode | ((context: { mode: 'edit' | 'readonly' }) => React.ReactNode)} [props.headerAccessory]
 * @param {boolean} [props.externalDirty=false]
 * @param {string | null} [props.submitBlockedReason=null]
 * @param {Array<object & { displayValue?: React.ReactNode }>} [props.recordMetadataFields]
 */
/**
 * @typedef {Object} FormRendererEngineOptions
 * @property {Object<string, Function>} [helpers] Construction-time helpers (main thread only for functions).
 * @property {Object} [security] Construction-time core security configuration.
 * @property {(warning: Object) => void} [onWarning] Legacy warning observer.
 * @property {(state: Object, engine: Object) => void} [onUpdate] Execution-specific state observer.
 * @property {(operations: Array<Object>, meta: Object, applyDefault: Function) => void | Promise<void>} [onOperations] Non-dialog operation delegation.
 * @property {(question: Object, lifetime: Object) => Promise<Object>} [onMessageBox] Presenter for standalone hooks; FormRenderer supplies its managed dialog.
 * @property {{lifecycle?: boolean, recordKind?: 'new' | 'existing', fieldInteractions?: Array<'focus' | 'blur' | 'click'>}} [events] Session-fixed integration; lifecycle and field interactions default on. Lifecycle requires explicit recordKind.
 * @property {(controller: {dispatch: (request: Object) => Promise<Object>, prepareSave: (request: Object) => Promise<Object>} | null) => void | Promise<void>} [onEventController] Current generation after initialization; null on retirement.
 * @property {{console?: boolean}} [diagnostics] Calculation console reporting (default true).
 * @property {(snapshot: Array<Object>, meta: {scopeId: string, instancePath: Array<Object>, evaluationId: number, kind: 'evaluation' | 'scope-ended'}) => void | Promise<void>} [onDiagnostics] Defensive snapshots from active evaluated scopes.
 */
/**
 * @param {Object} props
 * @param {string} [props.locale='en'] Dynamic EN/FR/IT/ES presentation locale.
 * @param {FormRendererEngineOptions} [props.engineOptions] Construction settings, host observers and operation delegation.
 * @param {{failures?: boolean}} [props.eventDiagnostics] Managed event failure console reporting, enabled by default.
 * @param {{saveFailures?: boolean, validationBlocks?: boolean}} [props.submissionDiagnostics] Console-only save reporting: failures on, validation blocks off.
 */
function FormRendererContent({
  schema,
  engineOptions: consumerEngineOptions,
  initialValues,
  initialSnapshot,
  overrideValues,
  recordMetadataFields = [],
  headerAccessory = null,
  externalDirty = false,
  submitBlockedReason = null,
  onSubmit,
  onResolveHiddenValue,
  submissionOptions,
  submissionDiagnostics,
  eventDiagnostics,
  initialFreshness,
  onSnapshotChange,
  mode = 'edit',
  repeatableEntryMode,
  debug = false,
  onSchemaReady,
  theme = 'standard',
  colorMode = 'light',
  className = '',
  labelPosition = 'top',
  labelWidthPercent = 30,
  formWidth = '30vw', //Accepts 30vw or 50%
  simplifiedMode = false,
  onSimplifiedNavigation,
  formPlacement = 'form-page',
  interactionPresentations: _interactionPresentations = null,
  onRequestClose,
  autoCloseOverlayOnSubmit = false,
  engineMode = 'main-thread',
  engineStoreMode = 'snapshot',
  showPrimaryActionsInViewMode = true,
  forceShowNavigationPanel = false,
  allowReadOnlyEditToggle = true,
  readOnlyEditToggleDisabledReason = null,
  fieldKeyMode = 'prefer-key',
  buildingPlanModalWidthOverride = null,
  // The BuildingPlanSection page's width; by default as wide as the plan dialogs (PLAN_WIDE_WIDTH).
  buildingPlanPageWidthOverride = null,
  // OPTION, off by default (decided 2026-11-26): true makes a click select on locked plan canvases
  // (view-only entries, read-only records) as in a room's entry, Front included; off, a click there
  // selects nothing, as before (a selectable element looked openable). Code only, no UI; the test
  // page turns it on with `&lockedSelection=on`. See `building-plan/canvas-selection.js`.
  buildingPlanLockedSelection = false,
  // OPTION, off by default (decided 2026-12-17): true shows how windows open, on the plan (their
  // sashes and quarter arcs, with the flip buttons) and in Front (their marks); off, a window
  // draws without them, a double casement's middle line either way. The fields stay in the form
  // and the export. Code only, no UI (the CLI's Settings has its own); the test page turns it on
  // with `&windowSwing=on`.
  buildingPlanWindowSwing = false,
  ...rest
}) {
  // Automatic names of new plan rows (Room 1, Door 1) follow the renderer's language; the plan's
  // questions are worded in it, their values in the form's measurement system (G33).
  const buildingPlanPresentation = useBuildingPlanPresentation();
  const buildingPlanLocale = buildingPlanPresentation.locale;
  const buildingPlanMeasurementSystem = buildingPlanPresentation.measurementSystem;
  const submissionDiagnosticsRef = useRef(submissionDiagnostics);
  submissionDiagnosticsRef.current = submissionDiagnostics;
  const submissionReporter = useMemo(
    () => createSubmissionReporter('form0-react', () => submissionDiagnosticsRef.current),
    []
  );
  const [activeDrilldownPath, setActiveDrilldownPath] = useState([]);
  const sectionRefs = useRef(new Map());
  const fieldRefs = useRef(new Map());
  const [currentFieldIndex, setCurrentFieldIndex] = useState(0);
  const touchedFieldsRef = useRef(new Set());
  const [, setTouchVersion] = useState(0);
  const [submitCount, setSubmitCount] = useState(0);
  // Submits that validation stopped: the Validation tab opens on each (4a hand test, 2026-11-25).
  const [failedSubmits, setFailedSubmits] = useState(0);
  const [hiddenValueRecoveryError, setHiddenValueRecoveryError] = useState(null);
  const [alertQueue, setAlertQueue] = useState([]);
  const [activeAlert, setActiveAlert] = useState(null);
  // A record holding a plan saved by a newer version of the app opens read-only (unit 7).
  const newerPlan = useNewerPlanAtOpen(schema, initialSnapshot);
  const [messageBoxInput, setMessageBoxInput] = useState('');
  const pendingQuestions = useRef(new Set());
  const requestMessageBox = useCallback(
    (options, lifetime = {}) =>
      new Promise((resolve) => {
        const finish = (response) => {
          pendingQuestions.current.delete(finish);
          resolve(response);
        };
        pendingQuestions.current.add(finish);
        setAlertQueue((queue) => [
          ...queue,
          { ...options, isCurrent: lifetime.isCurrent, resolve: finish },
        ]);
      }),
    []
  );
  useEffect(
    () => () => {
      for (const finish of pendingQuestions.current) finish({ cancelled: true });
    },
    []
  );
  useEffect(() => {
    setMessageBoxInput('');
  }, [activeAlert]);
  // Said once each time such a record opens; the dialog covers the page, which doesn't move.
  useEffect(() => {
    if (newerPlan) requestMessageBox(newerPlanDialog(newerPlan));
  }, [newerPlan, requestMessageBox]);
  useEffect(() => {
    if (activeAlert?.resolve && activeAlert.isCurrent && !activeAlert.isCurrent()) {
      activeAlert.resolve({ cancelled: true });
      setActiveAlert(null);
    }
  });
  const loadEventTriggeredRef = useRef(false);
  const previousInteractionModeRef = useRef(null);
  const alertOkButtonRef = useRef(null);
  const alertDialogRef = useRef(null);
  const previousAlertFocusRef = useRef(null);
  const insideSpecialSectionRef = useRef(false);
  const leftActionRef = useRef(null);
  const rightActionRef = useRef(null);
  const [actionPadding, setActionPadding] = useState({
    left: MIN_TITLE_PADDING_PX,
    right: MIN_TITLE_PADDING_PX,
  });
  const actionPaddingRef = useRef({
    left: MIN_TITLE_PADDING_PX,
    right: MIN_TITLE_PADDING_PX,
  });
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const discardDialogRef = useRef(null);
  const discardCancelButtonRef = useRef(null);
  const [repeatableModals, setRepeatableModals] = useState([]);
  // Each open dialog's row title, as it is now, for the header path of the dialogs over it.
  const [modalRecordTitles, setModalRecordTitles] = useState({});
  const reportModalRecordTitle = useCallback(
    (modalId, title) =>
      setModalRecordTitles((current) =>
        current[modalId] === title ? current : { ...current, [modalId]: title }
      ),
    []
  );
  // A part of a dialog's header path pressed (2026-11-22): { id, to, list } until dialog `to`
  // shows `list` (or its page), or a dialog on the way keeps its changes.
  const [dialogStepUp, setDialogStepUp] = useState(null);
  const dialogStepUps = useRef(0);
  const requestDialogStepUp = useCallback((target) => {
    dialogStepUps.current += 1;
    setDialogStepUp({ ...target, id: dialogStepUps.current });
  }, []);
  const endDialogStepUp = useCallback(() => setDialogStepUp(null), []);
  useEffect(() => {
    if (dialogStepUp && (!repeatableModals.length || dialogStepUp.to >= repeatableModals.length))
      setDialogStepUp(null);
  }, [dialogStepUp, repeatableModals.length]);
  const [hasRootChanges, setHasRootChanges] = useState(false);
  const rootChangesRef = useRef(false);
  const snapshotBaselineRef = useRef(null);
  const onSnapshotChangeRef = useRef(onSnapshotChange);
  const appliedSnapshotSeedSignatureRef = useRef(null);
  const appliedSchemaRef = useRef(schema);
  const submissionSnapshotRef = useRef(null);
  const formRendererRootRef = useRef(null);
  const repeatableModalPortalRef = useRef(
    typeof document !== 'undefined' ? document.createElement('div') : null
  );
  const blockingPortalTarget = typeof document !== 'undefined' ? document.body : null;
  const overlayPortalTarget =
    typeof document !== 'undefined' ? formRendererRootRef.current || document.body : null;
  // A record holding a newer plan (above) opens read-only.
  const normalizedInitialMode = mode === 'readonly' || newerPlan ? 'readonly' : 'edit';
  const [interactionMode, setInteractionMode] = useState(normalizedInitialMode);
  const presentation = useMemo(() => {
    if (simplifiedMode) return 'simplified';
    if (formPlacement === 'form-modal') return 'modal';
    if (formPlacement === 'form-spotlight') return 'spotlight';
    return 'standard';
  }, [formPlacement, simplifiedMode]);
  const initialSnapshotRawValues = useMemo(() => {
    if (!initialSnapshot) {
      return null;
    }
    return isObjectLike(initialSnapshot.raw_values) ? initialSnapshot.raw_values : {};
  }, [initialSnapshot]);
  const initialSnapshotRepeatable = useMemo(() => {
    if (!initialSnapshot) {
      return {};
    }
    return isObjectLike(initialSnapshot.repeatable) ? initialSnapshot.repeatable : {};
  }, [initialSnapshot]);
  const initialTimestampSeedValues = useMemo(() => {
    if (!initialSnapshot) {
      return initialValues;
    }
    const timestampValues = isObjectLike(initialSnapshot.timestamps)
      ? initialSnapshot.timestamps
      : {};
    return {
      ...(initialSnapshotRawValues || {}),
      ...timestampValues,
    };
  }, [initialSnapshot, initialSnapshotRawValues, initialValues]);
  const rendererInitialValues = initialSnapshot ? initialSnapshotRawValues || {} : initialValues;
  const [appliedRendererInitialValues, setAppliedRendererInitialValues] = useState(() =>
    cloneDeepSafe(rendererInitialValues || {})
  );
  const [appliedInitialTimestampSeedValues, setAppliedInitialTimestampSeedValues] = useState(() =>
    cloneDeepSafe(initialTimestampSeedValues || {})
  );
  const [appliedInitialRepeatableSeed, setAppliedInitialRepeatableSeed] = useState(() =>
    cloneDeepSafe(initialSnapshotRepeatable || {})
  );
  const [altShortcutPrefix, setAltShortcutPrefix] = useState('Alt');

  useEffect(() => {
    if (typeof navigator === 'undefined') {
      return undefined;
    }
    const platform =
      (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/mac|ip(hone|ad|od)/i.test(platform)) {
      setAltShortcutPrefix('⌥');
    }
    return undefined;
  }, []);

  const getAltShortcutLabel = useCallback(
    (key) => {
      if (!key) {
        return null;
      }
      return `${altShortcutPrefix}+${key.toUpperCase()}`;
    },
    [altShortcutPrefix]
  );

  useEffect(() => {
    setInteractionMode(normalizedInitialMode);
  }, [normalizedInitialMode]);

  useEffect(() => {
    onSnapshotChangeRef.current = onSnapshotChange;
  }, [onSnapshotChange]);

  // Release any stale scroll lock left behind by an unmounted overlay.
  useEffect(() => {
    if (!blockingPortalTarget) return undefined;
    const staleLock =
      blockingPortalTarget.hasAttribute(BODY_SCROLL_LOCK_ATTR) &&
      blockingPortalTarget.style.overflow === 'hidden';
    if (staleLock && !discardDialogVisible && !activeAlert) {
      const prev = blockingPortalTarget.getAttribute(BODY_SCROLL_LOCK_ATTR) || '';
      blockingPortalTarget.style.overflow = prev;
      blockingPortalTarget.removeAttribute(BODY_SCROLL_LOCK_ATTR);
    }
    return undefined;
  }, [blockingPortalTarget, discardDialogVisible, activeAlert]);

  useEffect(() => {
    // Avoid locking scroll on full-page rendering; only lock when the form is in an overlay.
    const scrollLockEnabled = formPlacement === 'form-modal' || formPlacement === 'form-spotlight';
    if (!scrollLockEnabled || !blockingPortalTarget) return undefined;
    const shouldLockScroll = discardDialogVisible || Boolean(activeAlert);
    if (!shouldLockScroll) return undefined;
    const previousOverflow = blockingPortalTarget.style.overflow;
    blockingPortalTarget.setAttribute(BODY_SCROLL_LOCK_ATTR, previousOverflow || '');
    blockingPortalTarget.style.overflow = 'hidden';
    return () => {
      const prev = blockingPortalTarget.getAttribute(BODY_SCROLL_LOCK_ATTR);
      blockingPortalTarget.style.overflow = prev || '';
      blockingPortalTarget.removeAttribute(BODY_SCROLL_LOCK_ATTR);
    };
  }, [blockingPortalTarget, discardDialogVisible, activeAlert, formPlacement]);

  const discardDialogActive = discardDialogVisible && typeof document !== 'undefined';
  useFocusTrap(discardDialogActive, discardDialogRef, { initialFocusRef: discardCancelButtonRef });
  useFocusTrap(Boolean(activeAlert), alertDialogRef, { initialFocusRef: alertOkButtonRef });

  const enterEditMode = useCallback(() => {
    setInteractionMode('edit');
  }, []);

  useEffect(() => {
    const host = overlayPortalTarget;
    const node = repeatableModalPortalRef.current;
    if (!host || !node) {
      return undefined;
    }
    node.style.display = 'contents';
    host.appendChild(node);
    return () => {
      if (host.contains(node)) {
        host.removeChild(node);
      }
    };
  }, [overlayPortalTarget]);

  const markRootDirty = useCallback(() => {
    if (!rootChangesRef.current) {
      rootChangesRef.current = true;
      setHasRootChanges(true);
    }
  }, []);

  const resetRootChanges = useCallback(() => {
    if (rootChangesRef.current) {
      rootChangesRef.current = false;
      setHasRootChanges(false);
    }
  }, []);

  useEffect(() => {
    resetRootChanges();
  }, [
    appliedInitialRepeatableSeed,
    appliedRendererInitialValues,
    overrideValues,
    schema,
    resetRootChanges,
  ]);

  useEffect(() => {
    snapshotBaselineRef.current = null;
  }, [appliedInitialRepeatableSeed, appliedRendererInitialValues, overrideValues, schema]);

  useEffect(() => {
    const nextInitialValues = cloneDeepSafe(rendererInitialValues || {});
    const nextTimestampSeedValues = cloneDeepSafe(initialTimestampSeedValues || {});
    const nextRepeatableSeed = cloneDeepSafe(initialSnapshotRepeatable || {});
    const nextSeedSignature = buildSnapshotSeedSignature(nextInitialValues, nextRepeatableSeed);
    const schemaChanged = appliedSchemaRef.current !== schema;

    if (!schemaChanged && appliedSnapshotSeedSignatureRef.current === nextSeedSignature) {
      return;
    }

    if (
      !schemaChanged &&
      appliedSnapshotSeedSignatureRef.current !== null &&
      snapshotSeedMatchesLiveState(
        nextInitialValues,
        nextRepeatableSeed,
        submissionSnapshotRef.current
      )
    ) {
      appliedSnapshotSeedSignatureRef.current = nextSeedSignature;
      return;
    }

    appliedSchemaRef.current = schema;
    appliedSnapshotSeedSignatureRef.current = nextSeedSignature;
    setAppliedRendererInitialValues(nextInitialValues);
    setAppliedInitialTimestampSeedValues(nextTimestampSeedValues);
    setAppliedInitialRepeatableSeed(nextRepeatableSeed);
  }, [initialSnapshotRepeatable, initialTimestampSeedValues, rendererInitialValues, schema]);

  const resolveRepeatableKey = useCallback((field) => {
    if (!field) return null;
    if (field.key && typeof field.key === 'string' && field.key.trim().length > 0) {
      return field.key;
    }
    return field.data_name || null;
  }, []);

  const closeRepeatableModal = useCallback((modalId = null) => {
    setRepeatableModals((prev) => {
      if (prev.length === 0) return prev;
      if (!modalId || prev[prev.length - 1].modalId === modalId) {
        return prev.slice(0, -1);
      }
      const index = prev.findIndex((modal) => modal.modalId === modalId);
      if (index === -1) {
        return prev;
      }
      return [...prev.slice(0, index), ...prev.slice(index + 1)];
    });
  }, []);

  const markFieldTouched = useCallback(
    (dataName) => {
      if (!dataName) return;
      if (!touchedFieldsRef.current.has(dataName)) {
        touchedFieldsRef.current.add(dataName);
        setTouchVersion((version) => version + 1);
      }
    },
    [setTouchVersion]
  );

  const isFieldTouched = useCallback((dataName) => touchedFieldsRef.current.has(dataName), []);

  const handleOperations = useCallback(
    (operations, meta, fallback) => {
      if (!Array.isArray(operations) || operations.length === 0) {
        return;
      }

      const deferredOperations = [];

      operations.forEach((operation) => {
        if (!operation || typeof operation !== 'object') {
          return;
        }

        if (operation.type === 'UI_OPERATION' && operation.operation === 'ALERT') {
          const rawTitle = operation.params?.title ?? '';
          const rawMessage = operation.params?.message ?? '';
          setAlertQueue((queue) => [
            ...queue,
            {
              title: String(rawTitle || '').trim() || 'Alert',
              message: String(rawMessage || ''),
            },
          ]);
        } else {
          deferredOperations.push(operation);
        }
      });

      if (deferredOperations.length > 0) {
        if (typeof consumerEngineOptions?.onOperations === 'function') {
          return consumerEngineOptions.onOperations(deferredOperations, meta, fallback);
        } else if (typeof fallback === 'function') {
          return fallback(deferredOperations, meta);
        } else {
          console.warn(
            'form0-react: onOperations handler received operations but fallback handler was not provided.',
            deferredOperations
          );
        }
      }
    },
    [setAlertQueue, consumerEngineOptions?.onOperations]
  );

  const { session: eventSession, announce: announceEventController } = useEventSession(
    consumerEngineOptions,
    schema,
    eventDiagnostics
  );
  const eventDispatchRef = useRef(null);
  const managedSaveBusyRef = useRef(false);
  const engineOptions = useMemo(
    () => ({
      ...(consumerEngineOptions || {}),
      onOperations: handleOperations,
      onMessageBox: requestMessageBox,
      engineMode,
      engineStoreMode,
    }),
    [consumerEngineOptions, engineMode, engineStoreMode, handleOperations, requestMessageBox]
  );

  const closeAlert = useCallback(() => {
    activeAlert?.resolve?.({ cancelled: true });
    setActiveAlert(null);
  }, [activeAlert]);

  const answerAlert = useCallback(
    (button) => {
      activeAlert?.resolve?.({ value: button.id, input: messageBoxInput });
      setActiveAlert(null);
    },
    [activeAlert, messageBoxInput]
  );

  const {
    values,
    visible,
    read_only,
    required,
    errors,
    setValue,
    submit,
    triggerEvent,
    schema: finalSchema,
    engine,
    engineStore,
    engineStoreMode: currentEngineStoreMode,
    engineReadyVersion,
    getEventBinding,
    repeatable,
    repeatableMetadata,
    addRepeatableInstance,
    updateRepeatableInstance,
    removeRepeatableInstance,
    setRepeatableInstances,
    getRepeatableInstances,
    getRepeatableInstance,
    buildingPlanMeta,
  } = useFormEngine(
    schema,
    appliedRendererInitialValues,
    overrideValues,
    engineOptions,
    appliedInitialRepeatableSeed,
    interactionMode,
    recordMetadataFields
  );

  const flattenedSchemaFields = useMemo(
    () => flattenFields(finalSchema?.form?.elements || []),
    [finalSchema]
  );

  const buildParentValuesForPath = useCallback(
    (path = []) => {
      let merged = { ...values };
      if (!Array.isArray(path) || path.length === 0) {
        return merged;
      }
      const traversePath = [];
      path.forEach(({ key, id }) => {
        const instance = getRepeatableInstance(key, id, traversePath);
        if (instance?.values) {
          merged = { ...merged, ...instance.values };
        }
        traversePath.push({ key, id });
      });
      return merged;
    },
    [getRepeatableInstance, values]
  );

  const formRepeatableController = useMemo(
    () => ({
      eventDispatch: (...args) => eventDispatchRef.current?.dispatch(...args),
      metadata: repeatableMetadata,
      getInstances: (repeatableKey, parentPath = []) =>
        getRepeatableInstances(repeatableKey, parentPath),
      setInstances: (repeatableKey, instances = [], parentPath = []) =>
        setRepeatableInstances(repeatableKey, instances, parentPath),
      getInstance: (repeatableKey, instanceId, parentPath = []) =>
        getRepeatableInstance(repeatableKey, instanceId, parentPath),
      buildParentValues: buildParentValuesForPath,
    }),
    [
      buildParentValuesForPath,
      getRepeatableInstance,
      getRepeatableInstances,
      repeatableMetadata,
      setRepeatableInstances,
    ]
  );

  const buildModalLayoutOverrides = useCallback(
    (repeatableKey) => {
      if (
        buildingPlanModalWidthOverride &&
        isBuildingPlanModalTarget(repeatableKey, buildingPlanMeta)
      ) {
        return { formWidth: buildingPlanModalWidthOverride };
      }
      return null;
    },
    [buildingPlanMeta, buildingPlanModalWidthOverride]
  );

  const diagnosticSeedSignature = JSON.stringify([
    appliedRendererInitialValues || {},
    appliedInitialRepeatableSeed || {},
  ]);
  const diagnosticGeneration = useMemo(() => ({}), [finalSchema, diagnosticSeedSignature]);

  const openRepeatableModal = useCallback(
    (config, controller = formRepeatableController) => {
      if (!controller) {
        console.warn('form0-react: repeatable modal controller is missing');
        return;
      }
      const repeatableKey = config.repeatableKey;
      if (!repeatableKey) {
        console.warn('form0-react: repeatable modal missing repeatableKey');
        return;
      }
      const repInfo =
        config.repInfo ||
        controller.metadata?.byPreferredKey?.get(repeatableKey) ||
        repeatableMetadata.byPreferredKey?.get(repeatableKey);
      if (!repInfo) {
        console.warn(`form0-react: unable to find repeatable metadata for "${repeatableKey}"`);
        return;
      }
      const modalId = config.modalId || uuidv7();
      const instanceId = config.instanceId ?? config.initialInstance?.id ?? uuidv7();
      const parentPath = Array.isArray(config.parentPath) ? config.parentPath : [];

      const computeInstanceIndex = () => {
        if (!controller || typeof controller.getInstances !== 'function') {
          return null;
        }
        const instances = controller.getInstances(repeatableKey, parentPath) || [];
        const idx = instances.findIndex((inst) => inst && inst.id === instanceId);
        return idx >= 0 ? idx : null;
      };

      const computeParentIndices = () => {
        if (!controller || typeof controller.getInstances !== 'function') {
          return [];
        }
        const indices = [];
        let cursorPath = [];
        parentPath.forEach((segment) => {
          if (!segment?.key || segment?.id == null) {
            indices.push(-1);
            return;
          }
          const list = controller.getInstances(segment.key, cursorPath) || [];
          indices.push(list.findIndex((inst) => inst && inst.id === segment.id));
          cursorPath = [...cursorPath, { key: segment.key, id: segment.id }];
        });
        return indices;
      };

      let initialInstance = config.initialInstance || {
        id: instanceId,
        values: config.initialValues || {},
        repeatable: config.initialRepeatable || {},
      };
      const instanceIndex =
        config.instanceIndex != null ? config.instanceIndex : computeInstanceIndex();
      const parentIndices =
        config.parentIndices && Array.isArray(config.parentIndices)
          ? config.parentIndices
          : computeParentIndices();
      let buildingPlan = null;
      const planMeta = buildingPlanMeta.find(
        (entry) =>
          entry.version === 2 &&
          entry.repeatables.some((node) => node.preferredKey === repeatableKey)
      );
      if (planMeta) {
        const floorsKey = planMeta.repeatablesByNodeKey.floors.preferredKey;
        const editor =
          controller.buildingPlan?.editor ||
          createBuildingPlanEditor({
            editingPolicy: { copyCustomAnswersAutomatically: true },
            locale: buildingPlanLocale,
            measurementSystem: buildingPlanMeasurementSystem,
            meta: planMeta,
            record: {
              values: {},
              repeatable: { [floorsKey]: controller.getInstances(floorsKey, parentPath) || [] },
            },
          });
        const path = controller.buildingPlan
          ? [...controller.buildingPlan.path, ...parentPath, { key: repeatableKey, id: instanceId }]
          : [{ key: repeatableKey, id: instanceId }];
        const opened = editor.openRow({
          path,
          scopeId: modalId,
          parentScopeId: controller.buildingPlan?.scopeId || null,
          row: { ...initialInstance, id: instanceId },
        });
        if (opened.issues.length) throw new TypeError(opened.issues[0].message);
        initialInstance = opened.row;
        buildingPlan = {
          editor,
          path,
          scopeId: modalId,
          meta: planMeta,
          evaluator:
            controller.buildingPlan?.evaluator ||
            createRecordEvaluator({
              schema: finalSchema,
              ...engineOptions,
              diagnostics: { console: false },
            }),
          evaluationValues:
            controller.buildingPlan?.evaluationValues || controller.buildParentValues(parentPath),
        };
      }
      setRepeatableModals((prev) => [
        ...prev,
        {
          ...config,
          modalId,
          instanceId,
          parentPath,
          instanceIndex,
          parentIndices,
          diagnosticGeneration,
          diagnosticInstancePath: buildDiagnosticInstancePath({
            parentInstancePath: controller.diagnosticInstancePath || [],
            parentPath,
            parentIndices,
            repeatableKey,
            instance: initialInstance,
            index: instanceIndex,
          }),
          repInfo,
          controller,
          initialInstance,
          buildingPlan,
          buildingPlanMeta,
          buildingPlanLockedSelection,
          buildingPlanWindowSwing,
          layoutOverrides: buildModalLayoutOverrides(repeatableKey),
        },
      ]);
    },
    [
      buildModalLayoutOverrides,
      buildingPlanMeta,
      buildingPlanLockedSelection,
      buildingPlanWindowSwing,
      buildingPlanLocale,
      buildingPlanMeasurementSystem,
      formRepeatableController,
      repeatableMetadata,
      diagnosticGeneration,
    ]
  );

  const handleRepeatableAdd = useCallback(
    (field, repeatableKey, parentPath = [], controller = formRepeatableController) => {
      if (!controller) {
        console.warn('form0-react: repeatable controller is unavailable');
        return;
      }
      const label = field?.label || 'Repeatable Section';

      // If adding a BuildingPlan room via modal, seed default vertices so the canvas has geometry
      const initialInstance = buildDefaultRoomInstance(buildingPlanMeta, repeatableKey);

      openRepeatableModal(
        {
          repeatableKey,
          field,
          sectionId: field?.data_name || field?.key || repeatableKey,
          label,
          description: field?.description || '',
          parentPath,
          mode: 'create',
          schema: finalSchema,
          engineOptions,
          parentValues: controller.buildParentValues(parentPath),
          initialInstance,
        },
        controller
      );
    },
    [engineOptions, finalSchema, formRepeatableController, openRepeatableModal, buildingPlanMeta]
  );

  const handleRepeatableEdit = useCallback(
    (
      field,
      repeatableKey,
      instanceId,
      parentPath = [],
      controller = formRepeatableController,
      buildingPlanFocusPath = null
    ) => {
      if (!controller) {
        console.warn('form0-react: repeatable controller is unavailable');
        return;
      }
      const existing = controller.getInstance(repeatableKey, instanceId, parentPath);
      if (!existing) {
        console.warn('form0-react: repeatable instance not found for editing');
        return;
      }
      const label = field?.label || 'Repeatable Section';
      openRepeatableModal(
        {
          repeatableKey,
          field,
          sectionId: field?.data_name || field?.key || repeatableKey,
          label,
          description: field?.description || '',
          parentPath,
          mode: 'edit',
          schema: finalSchema,
          engineOptions,
          parentValues: controller.buildParentValues(parentPath),
          instanceId,
          initialInstance: cloneDeepSafe(existing),
          buildingPlanFocusPath,
        },
        controller
      );
    },
    [engineOptions, finalSchema, formRepeatableController, openRepeatableModal]
  );

  const handleRepeatableRemove = useCallback(
    (repeatableKey, instanceId, parentPath = [], controller = formRepeatableController) => {
      if (!controller) {
        return;
      }
      const instances = controller.getInstances(repeatableKey, parentPath);
      const planMeta = buildingPlanMeta.find(
        (entry) =>
          entry.version === 2 && entry.repeatablesByNodeKey.floors.preferredKey === repeatableKey
      );
      if (planMeta) {
        const editor = createBuildingPlanEditor({
          editingPolicy: { copyCustomAnswersAutomatically: true },
          locale: buildingPlanLocale,
          measurementSystem: buildingPlanMeasurementSystem,
          meta: planMeta,
          record: { values: {}, repeatable: { [repeatableKey]: instances } },
        });
        const result = editor.removeRow([{ key: repeatableKey, id: instanceId }]);
        if (result.issues.length) return;
      }

      const next = instances.filter((instance) => instance.id !== instanceId);
      controller.setInstances(repeatableKey, next, parentPath);
      if (eventSession.config.lifecycle) {
        const fieldName = controller.metadata?.byPreferredKey?.get(repeatableKey)?.field?.data_name;
        controller.eventDispatch?.(
          'change',
          repeatableChangeMetadata(
            controller,
            repeatableKey,
            instanceId,
            parentPath,
            'remove',
            instances.findIndex((row) => row.id === instanceId)
          ),
          fieldName
        );
      }
      if (controller === formRepeatableController) {
        markRootDirty();
      }
    },
    [
      formRepeatableController,
      markRootDirty,
      eventSession,
      buildingPlanMeta,
      buildingPlanLocale,
      buildingPlanMeasurementSystem,
    ]
  );

  const persistRepeatableEntry = useCallback(
    async (modalConfig, payload) => {
      const { controller, repeatableKey, parentPath, mode } = modalConfig;
      if (!controller) {
        return;
      }
      if (modalConfig.buildingPlan) {
        const { editor, scopeId, path } = modalConfig.buildingPlan;
        const updated = await settleBuildingPlanQuestions(
          editor,
          editor.updateRow(scopeId, payload),
          modalConfig.engineOptions?.onMessageBox
        );
        if (updated.status !== 'applied')
          throw new TypeError('Resolve or cancel the pending BuildingPlan edit before saving.');
        if (updated.issues.length) {
          console.warn('[form0-react] BuildingPlan save refused.', updated.issues[0]);
          throw new TypeError(updated.issues[0].message);
        }
        payload = {
          ...resolveBuildingPlanRow(editor.getRecord(), path),
          ...payload,
          values: resolveBuildingPlanRow(editor.getRecord(), path).values,
          repeatable: resolveBuildingPlanRow(editor.getRecord(), path).repeatable,
        };
        const accepted = editor.acceptRow(scopeId);
        if (accepted.issues.length) {
          console.warn('[form0-react] BuildingPlan save refused.', accepted.issues[0]);
          throw new TypeError(accepted.issues[0].message);
        }
        // Child data is already accepted into the shared parent draft by the adapter.
        if (controller.buildingPlan) {
          if (eventSession.config.lifecycle)
            controller.eventDispatch?.(
              'change',
              repeatableChangeMetadata(
                controller,
                repeatableKey,
                payload.id,
                parentPath,
                mode === 'edit' ? 'edit' : 'add'
              ),
              modalConfig.repInfo?.field?.data_name
            );
          return;
        }
      }
      const existing = controller.getInstances(repeatableKey, parentPath);
      let next = [];
      if (mode === 'edit') {
        next = existing.map((instance) => (instance.id === payload.id ? payload : instance));
      } else {
        next = [...existing, payload];
      }
      controller.setInstances(repeatableKey, next, parentPath);
      if (eventSession.config.lifecycle)
        controller.eventDispatch?.(
          'change',
          repeatableChangeMetadata(
            controller,
            repeatableKey,
            payload.id,
            parentPath,
            mode === 'edit' ? 'edit' : 'add',
            next.findIndex((row) => row.id === payload.id)
          ),
          modalConfig.repInfo?.field?.data_name
        );
      if (controller === formRepeatableController) {
        markRootDirty();
      }
    },
    [formRepeatableController, markRootDirty, eventSession]
  );

  const handleRepeatableModalSave = useCallback(
    async (modalConfig, entryPayload, beforeClose) => {
      await persistRepeatableEntry(modalConfig, entryPayload);
      if (beforeClose && (await beforeClose()).status !== 'completed') return;
      closeRepeatableModal(modalConfig.modalId);
    },
    [closeRepeatableModal, persistRepeatableEntry]
  );

  const handleRepeatableModalCancel = useCallback(
    (modalConfig) => {
      if (modalConfig?.buildingPlan) {
        const { editor, scopeId } = modalConfig.buildingPlan;
        const result = editor.cancelRow(scopeId);
        if (result.issues.length) {
          // The whole issue to the console: a refused cancel names the edit in the way.
          console.warn('[form0-react] BuildingPlan cancel refused.', result.issues[0]);
          throw new TypeError(result.issues[0].message);
        }
      }
      closeRepeatableModal(modalConfig?.modalId);
    },
    [closeRepeatableModal]
  );

  useEffect(() => {
    if (onSchemaReady) onSchemaReady(finalSchema, buildingPlanMeta);
  }, [finalSchema, buildingPlanMeta, onSchemaReady]);

  useEffect(() => {
    loadEventTriggeredRef.current = false;
    previousInteractionModeRef.current = null;
  }, [engineReadyVersion]);

  useEffect(() => {
    if (eventSession.config.lifecycle || loadEventTriggeredRef.current || !engineReadyVersion) {
      return;
    }
    triggerEvent('load-record');
    loadEventTriggeredRef.current = true;
  }, [engineReadyVersion, triggerEvent]);

  useEffect(() => {
    if (!engineReadyVersion) {
      return;
    }
    if (eventSession.config.lifecycle) return;
    const previousMode = previousInteractionModeRef.current;
    const enteringEdit = interactionMode === 'edit' && previousMode !== 'edit';
    if (enteringEdit) {
      triggerEvent('edit-record');
    }
    previousInteractionModeRef.current = interactionMode;
  }, [engineReadyVersion, interactionMode, triggerEvent]);

  useEffect(() => {
    if (activeAlert || alertQueue.length === 0) {
      return;
    }
    setActiveAlert(alertQueue[0]);
    setAlertQueue((prev) => prev.slice(1));
  }, [alertQueue, activeAlert, setAlertQueue, setActiveAlert]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }
    if (!activeAlert) {
      return undefined;
    }

    previousAlertFocusRef.current = document.activeElement;
    const focusTimer = setTimeout(() => {
      alertOkButtonRef.current?.focus?.();
    }, 0);

    return () => {
      clearTimeout(focusTimer);
      previousAlertFocusRef.current?.focus?.();
      previousAlertFocusRef.current = null;
    };
  }, [activeAlert]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }
    if (!activeAlert) {
      return undefined;
    }
    const handler = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAlert();
      }
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [activeAlert, closeAlert]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }

    const anyOverlayOpen =
      Boolean(activeAlert) ||
      discardDialogVisible ||
      repeatableModals.length > 0 ||
      presentation === 'modal' ||
      presentation === 'spotlight';

    if (!anyOverlayOpen) {
      return undefined;
    }

    // Calculate scrollbar width to prevent content shift
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [activeAlert, discardDialogVisible, repeatableModals.length, presentation]);

  // Flatten form elements for simplified mode
  const schemaForRender = finalSchema || schema;
  const titleField = schemaForRender?.form?.title_field || null;
  const statusField = schemaForRender?.form?.status_field || null;
  const baseElements = schemaForRender?.form?.elements || [];
  const titleDatasets = useMemo(() => buildTitleDatasetIndex(schemaForRender), [schemaForRender]);

  const headerFields = useMemo(() => {
    const fields = createTimestampMetadataFields();
    if (Array.isArray(recordMetadataFields)) {
      recordMetadataFields.forEach((field) => {
        if (field && typeof field === 'object') {
          fields.push(field);
        }
      });
    }
    if (statusField && statusField.enabled !== false) {
      fields.push(statusField);
    }
    return fields;
  }, [recordMetadataFields, statusField]);

  const statusFieldName = statusField?.data_name || null;

  const overrideStatusSignature = useMemo(() => {
    if (!statusFieldName || !overrideValues) {
      return '__no_override__';
    }
    if (!Object.prototype.hasOwnProperty.call(overrideValues, statusFieldName)) {
      return '__no_override__';
    }
    return JSON.stringify(overrideValues[statusFieldName]);
  }, [statusFieldName, overrideValues]);

  const initialStatusSignature = useMemo(() => {
    if (!statusFieldName || !appliedRendererInitialValues) {
      return '__no_initial__';
    }
    if (!Object.prototype.hasOwnProperty.call(appliedRendererInitialValues, statusFieldName)) {
      return '__no_initial__';
    }
    return JSON.stringify(appliedRendererInitialValues[statusFieldName]);
  }, [appliedRendererInitialValues, statusFieldName]);

  const computeStatusSourceValue = () => {
    if (!statusField || !statusFieldName) {
      return null;
    }
    if (overrideValues && Object.prototype.hasOwnProperty.call(overrideValues, statusFieldName)) {
      return overrideValues[statusFieldName];
    }
    if (
      appliedRendererInitialValues &&
      Object.prototype.hasOwnProperty.call(appliedRendererInitialValues, statusFieldName)
    ) {
      return appliedRendererInitialValues[statusFieldName];
    }
    if (statusField.default_value !== undefined) {
      return statusField.default_value;
    }
    return null;
  };

  const [statusValue, setStatusValue] = useState(() => computeStatusSourceValue());

  const { timestamps, timestampsRef, touchUpdatedAt } = useRecordTimestamps({
    mode: interactionMode,
    initialValues: appliedInitialTimestampSeedValues,
    overrideValues,
    values,
  });

  useEffect(() => {
    if (!statusField || !statusFieldName) {
      if (statusValue !== null) {
        setStatusValue(null);
      }
      return;
    }
    const next = computeStatusSourceValue();
    setStatusValue((prev) => (Object.is(prev, next) ? prev : next));
  }, [statusField, statusFieldName, overrideStatusSignature, initialStatusSignature]);

  const handleFieldValueChange = useCallback(
    (fieldDef, nextValue) => {
      if (!fieldDef?.data_name) return;
      const dataName = fieldDef.data_name;
      markFieldTouched(dataName);
      markRootDirty();
      const update = () => {
        if (fieldDef.type === 'StatusField') {
          setStatusValue(nextValue ?? null);
          if (eventSession.config.lifecycle) setValue(dataName, nextValue);
        } else setValue(dataName, nextValue);
      };
      if (eventSession.config.lifecycle)
        eventDispatchRef.current.change(
          fieldDef.type === 'StatusField' ? 'change-status' : 'change',
          dataName,
          { value: nextValue, field: fieldDef },
          update
        );
      else {
        update();
        triggerEvent('change', dataName, { value: nextValue, field: fieldDef });
      }
    },
    [markFieldTouched, markRootDirty, setStatusValue, setValue, triggerEvent, eventSession]
  );

  const fieldLookup = useMemo(() => buildFieldLookup(baseElements), [baseElements]);

  const titleValue = useMemo(
    () => resolveDatasetRowTitle(titleDatasets.root, values) || '',
    [titleDatasets, values]
  );

  const recordTitleDisplay = useMemo(() => {
    if (!titleField) {
      return null;
    }
    const cleaned = typeof titleValue === 'string' ? titleValue.trim() : '';
    if (cleaned.length > 0) {
      return cleaned;
    }
    return 'Untitled';
  }, [titleField, titleValue]);

  const displayValues = useMemo(() => {
    let next = values;
    if (statusFieldName) {
      next = {
        ...next,
        [statusFieldName]: statusValue ?? null,
      };
    }
    if (titleField) {
      const titleValueForDisplay = recordTitleDisplay ?? 'Untitled';
      next = {
        ...next,
        [titleField.data_name]: titleValueForDisplay,
      };
    }
    // Add timestamp values for display in Record Metadata
    next = {
      ...next,
      created_at_client: timestamps.created_at_client,
      updated_at_client: timestamps.updated_at_client,
      created_at_server: timestamps.created_at_server,
      updated_at_server: timestamps.updated_at_server,
    };
    return next;
  }, [statusFieldName, statusValue, titleField, recordTitleDisplay, values, timestamps]);

  // Accepted collection updates replace this owned tree. Public snapshots are cloned below;
  // avoid another complete copy during the render that installs a prepared selection.
  const snapshotRepeatable = repeatable;
  const submissionSnapshot = useMemo(() => {
    const timestampSnapshot = buildSubmissionTimestampSnapshot(timestamps);
    return {
      raw_values: buildSubmissionRawValues({
        values,
        timestampSnapshot,
        statusFieldName,
        statusValue,
      }),
      repeatable: snapshotRepeatable,
      timestamps: timestampSnapshot,
    };
  }, [snapshotRepeatable, statusFieldName, statusValue, timestamps, values]);

  useEffect(() => {
    submissionSnapshotRef.current = submissionSnapshot;
  }, [submissionSnapshot]);

  useEffect(() => {
    const handleSnapshotChange = onSnapshotChangeRef.current;
    if (typeof handleSnapshotChange !== 'function') {
      return;
    }

    const nextSnapshot = cloneDeepSafe(submissionSnapshot);
    const hasUserChanges = rootChangesRef.current || touchedFieldsRef.current.size > 0;

    if (!hasUserChanges || snapshotBaselineRef.current === null) {
      snapshotBaselineRef.current = nextSnapshot;
      handleSnapshotChange(nextSnapshot, {
        kind: 'seed',
        dirty: false,
      });
      return;
    }

    handleSnapshotChange(nextSnapshot, {
      kind: 'change',
      dirty: !deepEqual(snapshotBaselineRef.current, nextSnapshot),
    });
  }, [submissionSnapshot]);

  const recordStatusInfo = useMemo(() => {
    if (!statusField) {
      return null;
    }
    const fieldEnabled = statusField.enabled !== false;
    const choices = Array.isArray(statusField.choices) ? statusField.choices : [];
    const getChoice = (val) => choices.find((choice) => choice.value === val) || null;
    const effectiveValue =
      statusValue != null
        ? statusValue
        : statusField.default_value != null
          ? statusField.default_value
          : null;
    const selectedChoice = effectiveValue != null ? getChoice(effectiveValue) : null;
    const color = selectedChoice?.color || '#d4d4d8';
    const label = selectedChoice?.label || selectedChoice?.value || effectiveValue || '';
    return { color, label, disabled: !fieldEnabled };
  }, [statusField, statusValue]);

  const elementsForFlattening = baseElements;

  const flattenedElements = simplifiedMode ? flattenFormElements(elementsForFlattening) : [];
  const flattenedElementsLength = flattenedElements.length;

  const resolveFieldVisibility = useCallback(
    (field) => {
      if (!field || !field.data_name) {
        return false;
      }
      const key = field.data_name;
      if (Object.prototype.hasOwnProperty.call(visible, key)) {
        return visible[key] !== false;
      }
      return field.visible !== false;
    },
    [visible]
  );

  const resolveFieldReadOnly = useCallback(
    (field) => {
      if (!field || !field.data_name) {
        return false;
      }
      const key = field.data_name;
      if (Object.prototype.hasOwnProperty.call(read_only, key)) {
        return read_only[key] === true;
      }
      return field.read_only === true;
    },
    [read_only]
  );

  const resolveFieldRequired = useCallback(
    (field) => {
      if (!field || !field.data_name) {
        return false;
      }
      const key = field.data_name;
      if (Object.prototype.hasOwnProperty.call(required, key)) {
        return required[key];
      }
      return !!field.required;
    },
    [required]
  );

  const computeFieldError = useCallback(
    (field, fieldValue, fieldRequired) => {
      if (!field || !field.data_name) {
        return null;
      }
      const dataName = field.data_name;
      const engineError = errors[dataName];
      if (engineError) {
        return engineError;
      }
      if (!fieldRequired) {
        return null;
      }
      const shouldShowRequired =
        (isFieldTouched(dataName) || submitCount > 0) && isFieldValueEmpty(field, fieldValue);
      return shouldShowRequired ? 'This field is required' : null;
    },
    [errors, isFieldTouched, submitCount]
  );

  const validatableRootFields = useMemo(
    () =>
      collectValidatableFields(baseElements, {
        includeRepeatableChildren: false,
      }),
    [baseElements]
  );

  const buildRootValidationSummary = useCallback(
    () =>
      buildValidationSummary(validatableRootFields, {
        getValue: (field) => {
          if (!field?.data_name) {
            return null;
          }
          if (field.data_name === statusFieldName) {
            return statusValue ?? null;
          }
          return values[field.data_name];
        },
        isVisible: (field) => resolveFieldVisibility(field),
        isRequired: (field) => resolveFieldRequired(field),
        getError: (field) => errors[field.data_name],
      }),
    [
      errors,
      resolveFieldRequired,
      resolveFieldVisibility,
      statusFieldName,
      statusValue,
      validatableRootFields,
      values,
    ]
  );

  const rootEvents = useManagedEventScope({
    session: eventSession,
    announce: announceEventController,
    getBinding: getEventBinding,
    mode: interactionMode,
    recordKind: eventSession.config.recordKind,
    data: repeatable,
    initialEventValues: statusFieldName ? { [statusFieldName]: statusValue } : undefined,
    validate: (state) =>
      buildValidationSummary(validatableRootFields, {
        getValue: (field) =>
          field.data_name === statusFieldName
            ? (state.values[statusFieldName] ?? statusValue)
            : state.values[field.data_name],
        isVisible: (field) => state.visible[field.data_name] !== false,
        isRequired: (field) => Boolean(state.required[field.data_name]),
        getError: (field) => state.errors[field.data_name],
      }),
    serialize: async (state, intent, validationSummary, scheduling) => {
      const now = new Date().toISOString();
      touchUpdatedAt(now);
      const timestampSnapshot = buildSubmissionTimestampSnapshot(timestampsRef.current, now);
      const rawValues = buildSubmissionRawValues({
        values: state.values,
        timestampSnapshot,
        statusFieldName,
        statusValue:
          statusFieldName && Object.prototype.hasOwnProperty.call(state.values, statusFieldName)
            ? state.values[statusFieldName]
            : statusValue,
      });
      const currentRepeatable = state.repeatable || repeatable;
      if (intent === 'draft')
        return {
          payload: {
            raw_values: rawValues,
            repeatable: cloneDeepSafe(currentRepeatable),
            timestamps: timestampSnapshot,
          },
          meta: { validationSummary, dirty: hasRootChanges },
        };
      const submission = await buildStructuredSubmissionAsync(
        {
          schema: finalSchema,
          values: rawValues,
          repeatable: currentRepeatable,
          fieldKeyMode,
          timestamps: timestampSnapshot,
        },
        scheduling
      );
      return {
        payload: submission.structuredRecord,
        meta: {
          repeatable: submission.repeatable,
          rawValues: submission.rawValues,
          validationSummary,
          timestamps: submission.timestamps,
        },
      };
    },
  });
  eventDispatchRef.current = rootEvents;
  useEffect(() => {
    if (
      eventSession.config.lifecycle &&
      statusFieldName &&
      Object.prototype.hasOwnProperty.call(values, statusFieldName)
    )
      setStatusValue(values[statusFieldName]);
  }, [eventSession, statusFieldName, values[statusFieldName]]);

  const submissionReview = useSubmissionReview(rootEvents);
  const recordCoordinator = useContext(RecordCoordinatorContext);
  const [persistedFreshness, setPersistedFreshness] = useState(initialFreshness || null);
  useEffect(() => {
    setPersistedFreshness(recordCoordinator?.freshness() || null);
    return recordCoordinator?.subscribe((event) => {
      if (event?.type === 'selection') markRootDirty();
      if (event?.type === 'acknowledged') {
        resetRootChanges();
        touchedFieldsRef.current.clear();
        if (submissionSnapshotRef.current) {
          snapshotBaselineRef.current = cloneDeepSafe(submissionSnapshotRef.current);
          onSnapshotChangeRef.current?.(cloneDeepSafe(submissionSnapshotRef.current), {
            kind: 'seed',
            dirty: false,
          });
        }
      }
      setPersistedFreshness(recordCoordinator.freshness());
    });
  }, [recordCoordinator, markRootDirty, resetRootChanges]);
  const rootValidationSummary = useMemo(
    () =>
      rootEvents.summary ||
      mergeCustomValidation(buildRootValidationSummary(), rootEvents.findings),
    [buildRootValidationSummary, rootEvents.findings, rootEvents.summary]
  );

  // Get current field in simplified mode
  const currentField =
    simplifiedMode && flattenedElementsLength > 0 ? flattenedElements[currentFieldIndex] : null;

  // Check if current field is visible
  const isCurrentFieldVisible = currentField ? resolveFieldVisibility(currentField) : true;

  const currentFieldRequired = currentField ? resolveFieldRequired(currentField) : false;
  const currentFieldValue = currentField ? displayValues[currentField.data_name] : null;
  const currentFieldError = currentField
    ? computeFieldError(currentField, currentFieldValue, currentFieldRequired)
    : null;
  const hasCurrentFieldError = currentField ? currentFieldError != null : false;
  const isCurrentFieldValid = currentField ? !hasCurrentFieldError : true;
  const currentFieldKey = currentField?.data_name ?? null;
  const debugIsLastField =
    simplifiedMode && flattenedElementsLength > 0
      ? currentFieldIndex === flattenedElementsLength - 1
      : false;

  const debugData = useMemo(
    () => ({
      values: displayValues,
      visible,
      read_only,
      required,
      errors,
      currentFieldIndex,
      currentField: currentFieldKey,
      isLastField: debugIsLastField,
      isCurrentFieldValid,
      hasCurrentFieldError,
      flattenedElementsLength,
    }),
    [
      displayValues,
      visible,
      read_only,
      required,
      errors,
      currentFieldIndex,
      currentFieldKey,
      debugIsLastField,
      isCurrentFieldValid,
      hasCurrentFieldError,
      flattenedElementsLength,
    ]
  );

  const debugText = useMemo(
    () =>
      JSON.stringify(
        debugData,
        (key, value) => {
          if (typeof value === 'string' && value.length > 160) {
            const visiblePart = value.slice(0, 120);
            const remaining = value.length - 120;
            return `${visiblePart}… (${remaining} more chars)`;
          }
          return value;
        },
        2
      ),
    [debugData]
  );

  const placementAllowsExit = EXIT_CAPABLE_PLACEMENTS.has(formPlacement);
  const isReadOnlyMode = interactionMode === 'readonly';
  const hasSubmitHandler = typeof onSubmit === 'function';
  const normalizedSubmitBlockedReason =
    typeof submitBlockedReason === 'string' && submitBlockedReason.trim().length > 0
      ? submitBlockedReason.trim()
      : null;
  const canSubmitForm =
    !isReadOnlyMode && hasSubmitHandler && normalizedSubmitBlockedReason === null;
  const discardPromptEnabled = placementAllowsExit && typeof onRequestClose === 'function';
  const isOverlayNonRoot = placementAllowsExit && activeDrilldownPath.length > 0;

  const closeOverlayAfterSubmit = useCallback(
    async (closeTarget = rootEvents.captureClose()) => {
      if (
        !autoCloseOverlayOnSubmit ||
        interactionMode === 'readonly' ||
        !placementAllowsExit ||
        typeof onRequestClose !== 'function'
      ) {
        return;
      }
      const result = await closeTarget();
      if (result.status === 'completed') onRequestClose({ reason: 'submit-success' });
    },
    [
      autoCloseOverlayOnSubmit,
      interactionMode,
      onRequestClose,
      placementAllowsExit,
      rootEvents.close,
      rootEvents.captureClose,
      rootEvents.controller,
      rootEvents.record,
      recordCoordinator,
      submissionReview.prepare,
    ]
  );

  const handleSubmit = useCallback(
    async (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }
      if (normalizedSubmitBlockedReason) {
        return;
      }
      setSubmitCount((count) => count + 1);
      if (rootEvents.record || rootEvents.lifecycle) {
        if (managedSaveBusyRef.current) return;
        managedSaveBusyRef.current = true;
        const closeTarget = rootEvents.captureClose();
        let stage = 'preparation';
        try {
          const prepared = await submissionReview.prepare('submit');
          submissionReporter.result('Submit', stage, prepared);
          // Validation stopped it (a cancelled or failed preparation is not that).
          if (!prepared.eligible && prepared.validationSummary?.hasErrors)
            setFailedSubmits((count) => count + 1);
          if (!prepared.eligible || typeof onSubmit !== 'function') return;
          stage = 'onSubmit';
          await onSubmit(prepared.payload, prepared.meta);
          stage = 'acknowledgement';
          const acknowledged = rootEvents.controller?.acknowledgeSave({
            preparationId: prepared.preparationId,
          });
          submissionReporter.result('Submit', stage, acknowledged);
          if (!acknowledged || acknowledged.status === 'completed') {
            stage = 'close';
            await closeOverlayAfterSubmit(closeTarget);
          }
        } catch (error) {
          submissionReporter.failure('Submit', stage, error);
          recordCoordinator?.cancelPreparation();
          /* Persistence is application-owned; retain the editor for retry. */
        } finally {
          managedSaveBusyRef.current = false;
        }
        return;
      }
      const validationSummary = rootValidationSummary;
      if (validationSummary?.hasErrors) {
        submissionReporter.blocked('Submit');
        setFailedSubmits((count) => count + 1);
        return;
      }
      if (onSubmit) {
        const submissionTimestamp = new Date().toISOString();
        touchUpdatedAt(submissionTimestamp);
        const submission = submit();
        const timestampSnapshot = buildSubmissionTimestampSnapshot(
          timestampsRef.current,
          submissionTimestamp
        );
        const rawValues = buildSubmissionRawValues({
          values: submission,
          timestampSnapshot,
          statusFieldName,
          statusValue,
        });

        let structuredRecord = rawValues;
        try {
          structuredRecord = createStructuredRecord(
            { values: rawValues, repeatable: cloneDeepSafe(repeatable) },
            flattenedSchemaFields,
            {
              fieldKeyMode,
              originalElements: finalSchema?.form?.elements || [],
              title_field: finalSchema?.form?.title_field || null,
              status_field: finalSchema?.form?.status_field || null,
              '@status': statusFieldName ? (statusValue ?? null) : undefined,
            }
          );
        } catch (err) {
          console.error(
            'form0-react: failed to build structured record, falling back to raw values',
            err
          );
          structuredRecord = rawValues;
        }
        const meta = {
          repeatable: cloneDeepSafe(repeatable),
          timestamps: {
            created_at_client: timestampSnapshot?.created_at_client ?? null,
            updated_at_client: timestampSnapshot?.updated_at_client ?? null,
            created_at_server: timestampSnapshot?.created_at_server ?? null,
            updated_at_server: timestampSnapshot?.updated_at_server ?? null,
          },
          validationSummary,
          rawValues,
        };
        let stage = 'onSubmit';
        try {
          await onSubmit(structuredRecord, meta);
          stage = 'close';
          await closeOverlayAfterSubmit();
        } catch (error) {
          submissionReporter.failure('Submit', stage, error);
        }
      }
    },
    [
      rootValidationSummary,
      onSubmit,
      repeatable,
      statusFieldName,
      statusValue,
      submit,
      timestampsRef,
      touchUpdatedAt,
      closeOverlayAfterSubmit,
      flattenedSchemaFields,
      finalSchema,
      fieldKeyMode,
      normalizedSubmitBlockedReason,
      rootEvents.lifecycle,
      rootEvents.prepare,
      rootEvents.captureClose,
      rootEvents.record,
      rootEvents.controller,
      recordCoordinator,
      submissionReview.prepare,
      submissionReporter,
    ]
  );

  // Simplified mode navigation handlers
  const handleNext = () => {
    if (currentFieldIndex < flattenedElementsLength - 1) {
      const nextIndex = currentFieldIndex + 1;
      setCurrentFieldIndex(nextIndex);
      if (onSimplifiedNavigation) {
        onSimplifiedNavigation({
          type: 'next',
          currentIndex: currentFieldIndex,
          nextIndex,
          currentField,
          nextField: flattenedElements[nextIndex],
        });
      }
    }
  };

  const handleBack = () => {
    if (currentFieldIndex > 0) {
      const prevIndex = currentFieldIndex - 1;
      setCurrentFieldIndex(prevIndex);
      if (onSimplifiedNavigation) {
        onSimplifiedNavigation({
          type: 'back',
          currentIndex: currentFieldIndex,
          prevIndex,
          currentField,
          prevField: flattenedElements[prevIndex],
        });
      }
    }
  };

  // Handle Enter key for navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && simplifiedMode) {
      e.preventDefault();
      if (isCurrentFieldValid && !hasCurrentFieldError) {
        if (currentFieldIndex === flattenedElementsLength - 1) {
          // Submit on last field
          handleSubmit(e);
        } else {
          // Go to next field
          handleNext();
        }
      }
    }
  };

  // Global keyboard listener for simplified mode
  useEffect(() => {
    if (simplifiedMode) {
      const handleGlobalKeyDown = (e) => {
        // A dropdown opens on Enter (it was a <select> before).
        if (
          e.key === 'Enter' &&
          !e.target.matches('input, textarea, select') &&
          !isDropdownEvent(e)
        ) {
          e.preventDefault();
          if (isCurrentFieldValid && !hasCurrentFieldError) {
            if (currentFieldIndex === flattenedElementsLength - 1) {
              // Submit on last field
              handleSubmit(e);
            } else {
              // Go to next field
              handleNext();
            }
          }
        }
      };

      document.addEventListener('keydown', handleGlobalKeyDown);
      return () => document.removeEventListener('keydown', handleGlobalKeyDown);
    }
  }, [
    simplifiedMode,
    currentFieldIndex,
    isCurrentFieldValid,
    hasCurrentFieldError,
    flattenedElementsLength,
  ]);

  const themeMap = {
    'standard-light': standardThemeLight,
    'standard-dark': standardThemeDark,
    'modal-light': modalThemeLight,
    'modal-dark': modalThemeDark,
    'simplified-light': simplifiedThemeLight,
    'simplified-dark': simplifiedThemeDark,
    'spotlight-light': spotlightThemeLight,
    'spotlight-dark': spotlightThemeDark,
  };

  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    if (colorMode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      setSystemDark(mq.matches);
      const handler = (e) => setSystemDark(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [colorMode]);

  const effectiveColorMode = colorMode === 'system' ? (systemDark ? 'dark' : 'light') : colorMode;

  // If theme is a string, check if it's a named theme or a custom class name.
  let themeClass;
  if (typeof theme === 'string') {
    const effectiveThemeKey = `${theme}-${effectiveColorMode}`;
    // Check if it's a named theme (exists in themeMap)
    if (themeMap[effectiveThemeKey]) {
      themeClass = themeMap[effectiveThemeKey];
    } else {
      // Not a named theme, assume it's a custom theme class name
      themeClass = theme;
    }
  } else {
    // Assume it's a class name (custom theme)
    themeClass = theme;
  }

  const { sectionTree, sectionMetadata, fieldToSectionPath } = useMemo(
    () => buildSectionHierarchy(baseElements, resolveRepeatableKey, resolveFieldVisibility),
    [baseElements, resolveFieldVisibility, resolveRepeatableKey]
  );

  useEffect(() => {
    if (
      activeDrilldownPath.length > 0 &&
      activeDrilldownPath.some((sectionId) => !sectionMetadata[sectionId])
    ) {
      setActiveDrilldownPath([]);
      setHighlightedSections([ROOT_NAV_NODE_ID]);
    }
  }, [activeDrilldownPath, sectionMetadata]);

  const [highlightedSections, setHighlightedSections] = useState([ROOT_NAV_NODE_ID]);
  const [navigationClickTimestamp, setNavigationClickTimestamp] = useState(0);
  const activeNavigationSectionId =
    highlightedSections.length > 0
      ? highlightedSections[highlightedSections.length - 1]
      : ROOT_NAV_NODE_ID;

  const activeDrilldownSectionId =
    activeDrilldownPath.length > 0 ? activeDrilldownPath[activeDrilldownPath.length - 1] : null;
  const activeDrilldownFullPath =
    activeDrilldownSectionId && sectionMetadata[activeDrilldownSectionId]
      ? sectionMetadata[activeDrilldownSectionId].path || []
      : [];
  const activeDrilldownSectionInfo = activeDrilldownSectionId
    ? sectionMetadata[activeDrilldownSectionId]
    : null;
  const isSpecialSectionActive =
    activeDrilldownSectionInfo && SPECIAL_SECTION_TYPES.has(activeDrilldownSectionInfo.type);
  // A BuildingPlanSection page is as wide as the plan dialogs: the host's form width is for forms.
  const pageWidth =
    activeDrilldownSectionInfo?.type === 'BuildingPlanSection'
      ? buildingPlanPageWidthOverride || PLAN_WIDE_WIDTH
      : formWidth;
  const drilldownDepth = activeDrilldownPath.length;
  const isRootPage = drilldownDepth === 0;
  const isFirstSpecialPage = drilldownDepth === 1 && isSpecialSectionActive;
  const isRepeatableFirstPage =
    isFirstSpecialPage && activeDrilldownSectionInfo?.type === 'RepeatableSection';
  const navigationSections = useMemo(() => {
    if (!sectionTree || sectionTree.length === 0) {
      return [];
    }

    const isRepeatableContextActive = activeDrilldownSectionInfo?.type === 'RepeatableSection';
    const shouldUseRootNavigation =
      !activeDrilldownSectionId || isRepeatableFirstPage || !isRepeatableContextActive;

    const contextNodes = shouldUseRootNavigation
      ? sectionTree
      : findSectionNodeById(sectionTree, activeDrilldownSectionId)?.children || [];
    const childNodes = buildNavigationNodes(contextNodes);

    return [
      {
        id: ROOT_NAV_NODE_ID,
        label: ROOT_NAV_LABEL,
        type: 'Root',
        children: childNodes,
      },
    ];
  }, [
    sectionTree,
    activeDrilldownSectionId,
    activeDrilldownSectionInfo?.type,
    isRepeatableFirstPage,
  ]);
  const showRootValidationList = submitCount > 0 && rootValidationSummary?.hasErrors;
  const rootValidationIssues = useMemo(
    () =>
      showRootValidationList
        ? formatValidationIssues(
            rootValidationSummary,
            fieldLookup,
            fieldToSectionPath,
            createInstancePathLabeler(finalSchema, recordCoordinator?.capture(), {
              rowTitle: (repeatableKey, row) =>
                buildingPlanRowTitle({ metadata: buildingPlanMeta, repeatableKey, row }),
            }),
            {
              presentField: buildingPlanPresentation.field,
              planFields: new Set(
                buildingPlanMeta.flatMap((meta) =>
                  meta.repeatables.flatMap((node) => node.fields.map((entry) => entry.dataName))
                )
              ),
              fieldTag: buildingPlanFindingTags(
                buildingPlanMeta,
                recordCoordinator?.capture(),
                buildingPlanPresentation
              ),
            }
          )
        : [],
    [
      fieldLookup,
      fieldToSectionPath,
      rootValidationSummary,
      showRootValidationList,
      buildingPlanMeta,
      buildingPlanPresentation,
    ]
  );
  // The plan canvases list and mark the findings on plan rows (1e, M2): the Validation tab's.
  const planFindings = useMemo(
    () =>
      rootValidationIssues.length
        ? buildingPlanFindings({
            metadata: buildingPlanMeta,
            record: recordCoordinator.capture(),
            issues: rootValidationIssues,
          })
        : [],
    [rootValidationIssues, buildingPlanMeta, recordCoordinator]
  );
  // Always shown (review of 2026-11-17): sections and the issues tab stay reachable, and the
  // layout does not change when the first error appears. Before, it needed sections,
  // forceShowNavigationPanel or a failed submit.
  const showNavigationPanel = true;

  const activeRepeatableListContext = useMemo(() => {
    // Standard RepeatableSection first page
    if (isRepeatableFirstPage) {
      const field = activeDrilldownSectionInfo?.field;
      const repeatableKey =
        activeDrilldownSectionInfo?.repeatableKey || resolveRepeatableKey(field);
      if (!field || !repeatableKey) {
        return null;
      }
      return {
        field,
        repeatableKey,
        parentPath: activeDrilldownSectionInfo?.repeatableParentPath || [],
        kind: 'repeatable',
      };
    }

    // BuildingPlanSection first page: map header Add to the Floors repeatable
    if (
      isFirstSpecialPage &&
      activeDrilldownSectionInfo?.type === 'BuildingPlanSection' &&
      activeDrilldownSectionInfo?.field
    ) {
      const bpField = activeDrilldownSectionInfo.field;
      const metaEntry = getBuildingPlanMetaEntry(buildingPlanMeta, bpField.data_name);
      const floorRepeatableKey = getBuildingPlanRepeatableKey(metaEntry, 'floors');

      const findFirstRepeatable = (nodes = []) => {
        for (const el of nodes || []) {
          if (!el) continue;
          if (el.type === 'RepeatableSection') return el;
          const found = findFirstRepeatable(el.elements || []);
          if (found) return found;
        }
        return null;
      };

      const floorField = findFirstRepeatable(bpField.elements || []);
      const repeatableKey = floorRepeatableKey || resolveRepeatableKey(floorField);

      if (!floorField || !repeatableKey) {
        return null;
      }

      return {
        field: floorField,
        repeatableKey,
        parentPath: [], // Floors live at the top of BuildingPlanSection
        kind: 'building-plan-floor',
      };
    }

    return null;
  }, [
    activeDrilldownSectionInfo,
    buildingPlanMeta,
    isFirstSpecialPage,
    isRepeatableFirstPage,
    resolveRepeatableKey,
  ]);

  const handleRepeatableListAddFromHeader = useCallback(() => {
    if (!activeRepeatableListContext) {
      return;
    }
    const { field, repeatableKey, parentPath = [] } = activeRepeatableListContext;
    handleRepeatableAdd(field, repeatableKey, parentPath);
  }, [activeRepeatableListContext, handleRepeatableAdd]);

  const registerSectionNode = useCallback((sectionId, node) => {
    if (!sectionId) {
      return;
    }
    if (node) {
      sectionRefs.current.set(sectionId, node);
    } else {
      sectionRefs.current.delete(sectionId);
    }
  }, []);

  const registerFieldNode = useCallback((dataName, node) => {
    if (!dataName) {
      return;
    }
    if (node) {
      fieldRefs.current.set(dataName, node);
    } else {
      fieldRefs.current.delete(dataName);
    }
  }, []);

  const scrollSectionIntoView = useCallback((sectionId) => {
    const node = sectionRefs.current.get(sectionId);
    if (!node || typeof node.scrollIntoView !== 'function') {
      return false;
    }
    node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof node.focus === 'function') {
      try {
        node.focus({ preventScroll: true });
      } catch {
        node.focus();
      }
    }
    return true;
  }, []);

  const scrollFieldIntoView = useCallback((dataName) => {
    if (!dataName) {
      return false;
    }
    const node = fieldRefs.current.get(dataName);
    if (!node) {
      return false;
    }
    if (typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (typeof node.focus === 'function') {
      try {
        node.focus({ preventScroll: true });
      } catch {
        node.focus();
      }
    }
    return true;
  }, []);

  const focusFieldByDataName = useCallback(
    (dataName) => {
      if (!dataName) return;
      const schedule =
        typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame
          : (cb) => setTimeout(cb, 16);
      schedule(() => {
        if (scrollFieldIntoView(dataName)) {
          return;
        }
        setTimeout(() => {
          scrollFieldIntoView(dataName);
        }, 120);
      });
    },
    [scrollFieldIntoView]
  );

  const focusSectionAfterNavigation = useCallback(
    (sectionId) => {
      if (!sectionId) return;

      const attemptFocus = () => scrollSectionIntoView(sectionId);

      const schedule =
        typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame
          : (cb) => setTimeout(cb, 16);

      schedule(() => {
        if (attemptFocus()) return;
        setTimeout(attemptFocus, 80);
      });
    },
    [scrollSectionIntoView]
  );

  const setHighlightedPath = useCallback((path = []) => {
    const normalizedPath =
      Array.isArray(path) && path.length > 0
        ? [ROOT_NAV_NODE_ID, ...path.filter((id) => id && id !== ROOT_NAV_NODE_ID)]
        : [ROOT_NAV_NODE_ID];
    setHighlightedSections(normalizedPath);
  }, []);

  const markNavigationInteraction = useCallback(() => {
    setNavigationClickTimestamp(Date.now());
  }, []);

  const setActiveDrilldownForSection = useCallback(
    (sectionId) => {
      const section = sectionMetadata[sectionId];
      if (!section) return;
      setActiveDrilldownPath(section.drilldownPath);
      setHighlightedPath(section.path);
    },
    [sectionMetadata, setHighlightedPath]
  );

  const handleNavigate = useCallback(
    (sectionId) => {
      if (sectionId === ROOT_NAV_NODE_ID) {
        setActiveDrilldownPath([]);
        setHighlightedPath([ROOT_NAV_NODE_ID]);
        markNavigationInteraction();
        return;
      }
      const section = sectionMetadata[sectionId];
      if (!section) {
        return;
      }
      if (section.display === 'drilldown') {
        setActiveDrilldownForSection(sectionId);
      } else {
        setActiveDrilldownPath(section.drilldownPath);
        setHighlightedPath(section.path);
      }
      markNavigationInteraction();
      focusSectionAfterNavigation(sectionId);
    },
    [
      focusSectionAfterNavigation,
      sectionMetadata,
      setActiveDrilldownForSection,
      setHighlightedPath,
      markNavigationInteraction,
    ]
  );

  const navigateToSectionForField = useCallback(
    (sectionPath = []) => {
      if (!Array.isArray(sectionPath) || sectionPath.length === 0) {
        return;
      }
      const targetSectionId = sectionPath[sectionPath.length - 1];
      if (!targetSectionId) {
        return;
      }
      const sectionInfo = sectionMetadata[targetSectionId];
      if (!sectionInfo) {
        return;
      }
      setActiveDrilldownPath(sectionInfo.drilldownPath);
      setHighlightedPath(sectionPath);
      focusSectionAfterNavigation(targetSectionId);
    },
    [focusSectionAfterNavigation, sectionMetadata, setActiveDrilldownPath, setHighlightedPath]
  );

  const handleFieldFocus = useCallback(
    (fieldDataName) => {
      const timeSinceNavClick = Date.now() - navigationClickTimestamp;
      if (timeSinceNavClick < 500) {
        return;
      }

      const sectionPath = fieldToSectionPath[fieldDataName];
      if (sectionPath && sectionPath.length > 0) {
        setHighlightedPath(sectionPath);
      } else {
        setHighlightedPath([]);
      }
    },
    [fieldToSectionPath, navigationClickTimestamp, setHighlightedPath]
  );

  const handleValidationIssueSelect = useCallback(
    (issue) => {
      if (issue?.hidden) return;
      if (issue?.instancePath?.length) {
        let row = recordCoordinator.capture();
        // An issue below a BuildingPlan floor opens the floor, whose canvas opens the issue's row.
        const planFocus = buildingPlanIssueFocus({
          metadata: buildingPlanMeta,
          record: row,
          instancePath: issue.instancePath,
        });
        const openPath = planFocus
          ? issue.instancePath.slice(0, planFocus.floorDepth + 1)
          : issue.instancePath;
        const parentPath = [];
        for (const [index, part] of openPath.entries()) {
          const rows = row.repeatable?.[part.repeatableKey] || [];
          row =
            part.identity === 'id'
              ? rows.find((item) => (item.id ?? item.record_id) === part.instanceId)
              : rows[part.index];
          if (!row) return;
          if (index < openPath.length - 1)
            parentPath.push({ key: part.repeatableKey, id: row.id ?? row.record_id });
        }
        const part = openPath.at(-1);
        const repInfo = repeatableMetadata.byPreferredKey?.get(part.repeatableKey);
        if (!repInfo) return;
        openRepeatableModal(
          {
            repeatableKey: part.repeatableKey,
            field: repInfo.field,
            repInfo,
            label: repInfo.field.label,
            parentPath,
            mode: 'edit',
            schema: finalSchema,
            engineOptions,
            parentValues: formRepeatableController.buildParentValues(parentPath),
            instanceId: row.id ?? row.record_id,
            instanceIndex: part.index,
            initialInstance: cloneDeepSafe(row),
            ...(planFocus
              ? { buildingPlanFocusPath: planFocus.focusPath, buildingPlanFocusIssue: issue }
              : { validationFocus: issue }),
          },
          formRepeatableController
        );
        return;
      }
      if (!issue || !issue.fieldName) {
        if (formRendererRootRef.current) {
          formRendererRootRef.current.tabIndex = -1;
          formRendererRootRef.current.focus();
        }
        return;
      }
      if (Array.isArray(issue.sectionPath) && issue.sectionPath.length > 0) {
        navigateToSectionForField(issue.sectionPath);
      }
      focusFieldByDataName(issue.fieldName);
    },
    [
      focusFieldByDataName,
      navigateToSectionForField,
      recordCoordinator,
      repeatableMetadata,
      openRepeatableModal,
      finalSchema,
      engineOptions,
      formRepeatableController,
      buildingPlanMeta,
    ]
  );

  const handleDrilldownBack = useCallback(
    (sectionId) => {
      const info = sectionMetadata[sectionId];
      if (!info) {
        setActiveDrilldownPath([]);
        setHighlightedPath([]);
        return;
      }
      const nextDrilldownPath = info.drilldownPath.slice(0, -1);
      setActiveDrilldownPath(nextDrilldownPath);
      const nextHighlightPath = info.path && info.path.length > 1 ? info.path.slice(0, -1) : [];
      setHighlightedPath(nextHighlightPath);
      markNavigationInteraction();
      const parentSectionId =
        info.path && info.path.length > 1 ? info.path[info.path.length - 2] : null;
      if (parentSectionId) {
        focusSectionAfterNavigation(parentSectionId);
      }
    },
    [focusSectionAfterNavigation, sectionMetadata, setHighlightedPath, markNavigationInteraction]
  );

  const submitFromHeader = useCallback(() => {
    handleSubmit({ preventDefault: () => {} });
  }, [handleSubmit]);

  const goBackFromDrilldown = useCallback(() => {
    if (activeDrilldownSectionId) {
      handleDrilldownBack(activeDrilldownSectionId);
    }
  }, [activeDrilldownSectionId, handleDrilldownBack]);

  const handleRootCancel = useCallback(async () => {
    if (placementAllowsExit && typeof onRequestClose === 'function') {
      const result = await rootEvents.close(true);
      if (result.status === 'completed') onRequestClose({ reason: 'root-cancel' });
    }
  }, [onRequestClose, placementAllowsExit, rootEvents.close]);

  const openDiscardDialog = useCallback(() => {
    if (!discardPromptEnabled) {
      return;
    }
    setDiscardDialogVisible(true);
  }, [discardPromptEnabled]);

  const shouldPromptOnRootCancel = useCallback(
    () =>
      discardPromptEnabled &&
      (externalDirty || hasRootChanges || touchedFieldsRef.current.size > 0),
    [discardPromptEnabled, externalDirty, hasRootChanges]
  );

  const requestRootCancel = useCallback(() => {
    if (shouldPromptOnRootCancel()) {
      openDiscardDialog();
      return;
    }
    handleRootCancel();
  }, [handleRootCancel, openDiscardDialog, shouldPromptOnRootCancel]);

  const closeDiscardDialog = useCallback(() => {
    setDiscardDialogVisible(false);
  }, []);

  const confirmDiscard = useCallback(() => {
    setDiscardDialogVisible(false);
    handleRootCancel();
  }, [handleRootCancel]);

  const rootSubmitFailed = failedSubmits > 0 && rootValidationIssues.length > 0;
  const headerActions = useMemo(() => {
    const disableRootCancel = !discardPromptEnabled;
    const primaryActionsAllowed = showPrimaryActionsInViewMode || !isReadOnlyMode;

    let leftAction = null;
    let rightAction = null;
    let secondaryRightAction = null;

    // Every drill-down page goes Back (a BuildingPlanSection's too); only the root submits.
    if (!isRootPage) {
      leftAction = {
        id: 'back',
        label: 'Back',
        icon: ChevronLeft,
        onClick: goBackFromDrilldown,
        disabled: !activeDrilldownSectionId,
        shortcutLabel: getAltShortcutLabel('b'),
      };
    } else {
      leftAction = {
        id: 'cancel-root',
        label: 'Cancel',
        icon: XCircle,
        onClick: disableRootCancel ? undefined : requestRootCancel,
        disabled: disableRootCancel,
        shortcutLabel: disableRootCancel ? null : getAltShortcutLabel('q'),
      };
    }

    const canShowRepeatableAdd =
      primaryActionsAllowed &&
      isFirstSpecialPage &&
      Boolean(activeRepeatableListContext) &&
      (activeRepeatableListContext.kind === 'repeatable' ||
        activeRepeatableListContext.kind === 'building-plan-floor');

    if (canShowRepeatableAdd) {
      const addLabel =
        activeRepeatableListContext?.kind === 'building-plan-floor' ? 'Add Floor' : 'Add';
      rightAction = {
        id: 'add-repeatable',
        label: addLabel,
        icon: Plus,
        variant: 'primary',
        onClick: isReadOnlyMode ? undefined : handleRepeatableListAddFromHeader,
        disabled: isReadOnlyMode,
        shortcutLabel: getAltShortcutLabel('a'),
      };
    } else if (primaryActionsAllowed && isRootPage && hasSubmitHandler) {
      rightAction = {
        id: 'submit',
        label: 'Submit',
        icon: rootSubmitFailed ? CircleAlert : SendHorizontal,
        failed: rootSubmitFailed,
        variant: 'primary',
        disabled: !canSubmitForm,
        onClick: canSubmitForm ? submitFromHeader : undefined,
        title: normalizedSubmitBlockedReason || undefined,
        shortcutLabel: getAltShortcutLabel('s'),
      };
    }

    // A newer plan: Edit stays in its place, disabled, its tooltip saying why (unit 7).
    const editBlockedReason = newerPlan ? newerPlanReason() : readOnlyEditToggleDisabledReason;
    if (
      (mode === 'readonly' || newerPlan) &&
      isReadOnlyMode &&
      (allowReadOnlyEditToggle || editBlockedReason)
    ) {
      secondaryRightAction = {
        id: 'enter-edit-mode',
        label: 'Edit',
        icon: Pencil,
        variant: 'edit',
        onClick: editBlockedReason ? undefined : enterEditMode,
        disabled: Boolean(editBlockedReason),
        title: editBlockedReason || undefined,
        shortcutLabel: getAltShortcutLabel('m'),
      };
    }

    return { leftAction, rightAction, secondaryRightAction };
  }, [
    activeDrilldownSectionId,
    activeRepeatableListContext,
    canSubmitForm,
    enterEditMode,
    getAltShortcutLabel,
    discardPromptEnabled,
    goBackFromDrilldown,
    handleRepeatableListAddFromHeader,
    hasSubmitHandler,
    isFirstSpecialPage,
    isRootPage,
    isReadOnlyMode,
    mode,
    newerPlan,
    normalizedSubmitBlockedReason,
    allowReadOnlyEditToggle,
    readOnlyEditToggleDisabledReason,
    showPrimaryActionsInViewMode,
    requestRootCancel,
    rootSubmitFailed,
    submitFromHeader,
  ]);

  useLayoutEffect(() => {
    const measurePadding = () => {
      const leftWidth =
        leftActionRef.current && leftActionRef.current.offsetWidth
          ? leftActionRef.current.offsetWidth
          : 0;
      const rightWidth =
        rightActionRef.current && rightActionRef.current.offsetWidth
          ? rightActionRef.current.offsetWidth
          : 0;
      const next = {
        left: Math.max(leftWidth, 0),
        right: Math.max(rightWidth, 0),
      };
      const previous = actionPaddingRef.current;
      if (previous.left === next.left && previous.right === next.right) {
        return;
      }
      actionPaddingRef.current = next;
      setActionPadding(next);
    };

    if (typeof window === 'undefined') {
      return undefined;
    }

    measurePadding();

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measurePadding);
      if (leftActionRef.current) {
        observer.observe(leftActionRef.current);
      }
      if (rightActionRef.current) {
        observer.observe(rightActionRef.current);
      }
      window.addEventListener('resize', measurePadding);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', measurePadding);
      };
    }

    window.addEventListener('resize', measurePadding);
    return () => {
      window.removeEventListener('resize', measurePadding);
    };
  }, [headerActions]);

  const currentLeftAction = headerActions.leftAction;
  const currentRightAction = headerActions.rightAction;
  const currentSecondaryRightAction = headerActions.secondaryRightAction;

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const isPlainAlt = (event) =>
      event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

    const matchesKey = (event, code, fallbackKey) => {
      const eventCode = typeof event.code === 'string' ? event.code : '';
      if (eventCode) {
        return eventCode === code;
      }
      if (!fallbackKey) {
        return false;
      }
      const normalizedKey = typeof event.key === 'string' ? event.key.toLowerCase() : '';
      return normalizedKey === fallbackKey;
    };

    const handleKeyDown = (event) => {
      // An open dropdown handles its own keys (Escape closes it, not the form).
      if (event.defaultPrevented || isRemoveEntryDialogEvent(event) || isOpenDropdownEvent(event)) {
        return;
      }

      if (discardDialogVisible) {
        if (isPlainAlt(event) && matchesKey(event, 'KeyQ', 'q')) {
          event.preventDefault();
          event.stopPropagation();
          closeDiscardDialog();
          return;
        }
        if (isPlainAlt(event) && matchesKey(event, 'KeyY', 'y')) {
          event.preventDefault();
          confirmDiscard();
          return;
        }
        if (event.key === 'Escape' && placementAllowsExit) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      if (event.key === 'Escape') {
        if (placementAllowsExit) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      if (repeatableModals.length > 0) {
        return;
      }

      const plainAlt = isPlainAlt(event);

      if (
        plainAlt &&
        matchesKey(event, 'KeyQ', 'q') &&
        currentLeftAction &&
        currentLeftAction.id === 'cancel-root' &&
        !currentLeftAction.disabled
      ) {
        event.preventDefault();
        event.stopPropagation();
        requestRootCancel();
        return;
      }

      if (!plainAlt) {
        return;
      }

      if (
        matchesKey(event, 'KeyB', 'b') &&
        currentLeftAction &&
        currentLeftAction.id === 'back' &&
        !currentLeftAction.disabled
      ) {
        event.preventDefault();
        goBackFromDrilldown();
        return;
      }

      if (
        matchesKey(event, 'KeyS', 's') &&
        currentRightAction &&
        currentRightAction.id === 'submit' &&
        !currentRightAction.disabled
      ) {
        event.preventDefault();
        submitFromHeader();
        return;
      }

      if (
        matchesKey(event, 'KeyA', 'a') &&
        currentRightAction &&
        currentRightAction.id === 'add-repeatable' &&
        !currentRightAction.disabled
      ) {
        event.preventDefault();
        if (typeof currentRightAction.onClick === 'function') {
          currentRightAction.onClick();
        }
        return;
      }

      if (
        matchesKey(event, 'KeyM', 'm') &&
        currentSecondaryRightAction &&
        currentSecondaryRightAction.id === 'enter-edit-mode' &&
        !currentSecondaryRightAction.disabled
      ) {
        event.preventDefault();
        if (typeof currentSecondaryRightAction.onClick === 'function') {
          currentSecondaryRightAction.onClick();
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [
    closeDiscardDialog,
    confirmDiscard,
    currentLeftAction,
    currentRightAction,
    currentSecondaryRightAction,
    discardDialogVisible,
    goBackFromDrilldown,
    requestRootCancel,
    placementAllowsExit,
    repeatableModals.length,
    submitFromHeader,
  ]);

  const renderFormName = useCallback(() => {
    const formName = schemaForRender?.form?.name;
    if (!formName) {
      return null;
    }

    const { leftAction, rightAction } = headerActions;
    // Reserve the wider side on both sides, so the title is centred in the form and does not
    // move when a button appears on one side only.
    const widestSide = Math.max(actionPadding.left, actionPadding.right);
    const paddingLeft = Math.max(widestSide + 12, MIN_TITLE_PADDING_PX);
    const paddingRight = paddingLeft;
    const titlePaddingStyle = {
      '--form-name-title-padding-left': `${paddingLeft}px`,
      '--form-name-title-padding-right': `${paddingRight}px`,
    };

    const renderActionButtons = (actions, position, slotRef) => {
      const items = Array.isArray(actions) ? actions.filter(Boolean) : actions ? [actions] : [];
      const slotClassName =
        position === 'left'
          ? `${styles.formNameActionSlot} ${styles.formNameActionSlotLeft}`
          : `${styles.formNameActionSlot} ${styles.formNameActionSlotRight}`;
      return (
        <div
          ref={slotRef}
          className={slotClassName}
          aria-hidden={items.length === 0 ? 'true' : undefined}
        >
          {items.map((action) => {
            const IconComponent = action.icon;
            return (
              <span
                key={action.id || action.label}
                title={action.title || undefined}
                style={{ display: 'inline-flex' }}
              >
                <button
                  type="button"
                  className={styles.formNameActionButton}
                  data-variant={action.variant || 'ghost'}
                  data-action={action.id}
                  data-failed={action.failed ? 'true' : undefined}
                  onClick={action.onClick}
                  disabled={action.disabled}
                  title={action.title || undefined}
                >
                  {IconComponent && (
                    <span className={styles.formNameActionIcon} aria-hidden="true">
                      <IconComponent size={16} strokeWidth={1.8} />
                    </span>
                  )}
                  <span className={styles.formNameActionLabel}>
                    <span>{action.label}</span>
                    {action.shortcutLabel ? (
                      <span className={styles.shortcutBadge} aria-hidden="true">
                        {action.shortcutLabel}
                      </span>
                    ) : null}
                  </span>
                </button>
              </span>
            );
          })}
        </div>
      );
    };

    return (
      <div className={styles.formNameContainer} role="heading" aria-level="2">
        {renderActionButtons(leftAction, 'left', leftActionRef)}
        <div
          className={styles.formNameTitle}
          title={formName}
          aria-label={formName}
          style={titlePaddingStyle}
        >
          <span className={styles.formNameTitleText}>{formName}</span>
          <ModePill mode={interactionMode} />
        </div>
        {renderActionButtons(
          [headerActions.secondaryRightAction, rightAction],
          'right',
          rightActionRef
        )}
      </div>
    );
  }, [actionPadding, headerActions, schemaForRender, interactionMode]);

  const renderRecordSummary = useCallback(() => {
    if (!recordTitleDisplay && !recordStatusInfo) {
      return null;
    }
    return (
      <RecordSummary
        title={recordTitleDisplay || 'Untitled'}
        statusInfo={recordStatusInfo}
        ariaLabel="Record summary"
      />
    );
  }, [recordStatusInfo, recordTitleDisplay]);

  const renderRecordMetadata = useCallback(() => {
    if (!headerFields || headerFields.length === 0) {
      return null;
    }
    if (activeDrilldownPath.length > 0 || insideSpecialSectionRef.current) {
      return null;
    }

    const metadataFields = headerFields
      .map((field) => {
        if (!field || !field.data_name) {
          return null;
        }
        if (!resolveFieldVisibility(field)) {
          return null;
        }
        const fieldRequired = resolveFieldRequired(field);
        const hasDirectDisplayValue = Object.prototype.hasOwnProperty.call(field, 'displayValue');
        const fieldValue = hasDirectDisplayValue
          ? field.displayValue
          : displayValues[field.data_name];
        const fieldReadOnly =
          hasDirectDisplayValue ||
          isReadOnlyMode ||
          resolveFieldReadOnly(field) ||
          field.type === 'TitleField';
        const fieldError = hasDirectDisplayValue
          ? null
          : computeFieldError(field, fieldValue, fieldRequired);
        const handleFieldChange =
          hasDirectDisplayValue || field.type === 'TitleField'
            ? undefined
            : (val) => handleFieldValueChange(field, val);

        return (
          <FieldRenderer
            key={field.key || field.data_name}
            ref={field.data_name ? (node) => registerFieldNode(field.data_name, node) : null}
            field={field}
            value={fieldValue}
            readOnly={fieldReadOnly}
            required={fieldRequired}
            error={fieldError}
            showError={false}
            onChange={handleFieldChange}
            eventInteractions={(type, name) => rootEvents.interaction(type, name)}
            onFocus={() => handleFieldFocus(field.data_name)}
            labelPosition={labelPosition}
            labelWidthPercent={labelWidthPercent}
          />
        );
      })
      .filter(Boolean);

    if (metadataFields.length === 0) {
      return null;
    }

    return (
      <section
        className={`${styles.recordMetadataSection} ${styles.recordMetadata}`}
        aria-label="Record Metadata"
      >
        <h3 className={styles.sectionHeader}>Record Metadata</h3>
        <div className={styles.recordMetadataFields}>{metadataFields}</div>
      </section>
    );
  }, [
    headerFields,
    resolveFieldVisibility,
    resolveFieldRequired,
    displayValues,
    isReadOnlyMode,
    resolveFieldReadOnly,
    computeFieldError,
    handleFieldValueChange,
    handleFieldFocus,
    labelWidthPercent,
    labelPosition,
    activeDrilldownPath.length,
  ]);

  const formNameNode = renderFormName();
  const recordSummaryNode = renderRecordSummary();
  const stickyHeaderContent =
    formNameNode || recordSummaryNode ? (
      <>
        {/* Leaves the scroll area when the header below sticks; see observeStickyHeader. */}
        <div ref={observeStickyHeader} aria-hidden="true" style={{ height: 1, marginBottom: -1 }} />
        <div className={styles.stickyHeader} role="region" aria-label="Form summary">
          <div className={`${styles.headerSection} ${themeClass}`}>
            {formNameNode}
            {recordSummaryNode}
          </div>
        </div>
      </>
    ) : null;
  const headerAccessoryNode =
    typeof headerAccessory === 'function'
      ? headerAccessory({ mode: interactionMode })
      : headerAccessory;
  const recordMetadataSection = simplifiedMode ? null : renderRecordMetadata();
  const modeBannerNode = <ModeBanner mode={interactionMode} />;

  const discardDialogNode =
    discardDialogVisible && blockingPortalTarget
      ? createPortal(
          <div
            className={styles.alertOverlay}
            role="dialog"
            aria-modal="true"
            aria-labelledby="form0-react-discard-title"
            aria-describedby="form0-react-discard-message"
          >
            <div
              className={`${styles.alertDialog} ${themeClass}`}
              ref={discardDialogRef}
              tabIndex={-1}
            >
              <h3 id="form0-react-discard-title" className={styles.alertTitle}>
                This record has unsaved changes
              </h3>
              <p id="form0-react-discard-message" className={styles.alertMessage}>
                Are you sure you want to discard any changes?
              </p>
              <div className={styles.confirmDialogActions}>
                <button
                  type="button"
                  className={styles.confirmSecondaryButton}
                  ref={discardCancelButtonRef}
                  onClick={closeDiscardDialog}
                >
                  Cancel
                  <span className={styles.shortcutBadge} aria-hidden="true">
                    {getAltShortcutLabel('q')}
                  </span>
                </button>
                <button
                  type="button"
                  className={styles.confirmPrimaryButton}
                  onClick={confirmDiscard}
                >
                  Yes, discard
                  <span className={styles.shortcutBadge} aria-hidden="true">
                    {getAltShortcutLabel('y')}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          blockingPortalTarget
        )
      : null;

  // Simplified mode rendering
  if (simplifiedMode) {
    if (!currentField) {
      return (
        <div className={`${styles.form} ${themeClass} ${className}`} {...rest}>
          <p>No fields to display</p>
        </div>
      );
    }

    const isLastField = currentFieldIndex === flattenedElementsLength - 1;

    const currentFieldValue = displayValues[currentField.data_name];
    const currentFieldReadOnly =
      isReadOnlyMode || resolveFieldReadOnly(currentField) || currentField.type === 'TitleField';
    const currentFieldChangeHandler =
      currentField.type === 'TitleField'
        ? undefined
        : (val) => handleFieldValueChange(currentField, val);

    return (
      <ThemeProvider themeClass={themeClass}>
        <form
          onSubmit={handleSubmit}
          className={`${styles.form} ${themeClass} ${className}`}
          onKeyDown={handleKeyDown}
          style={{ maxWidth: formWidth, width: '100%' }}
          {...rest}
        >
          {rootEvents.issues?.length ? (
            <p role="alert">{buildingPlanIssueMessages(rootEvents.issues).join('\n')}</p>
          ) : null}
          <SubmissionReview
            state={submissionReview}
            schema={finalSchema}
            snapshot={recordCoordinator?.capture()}
            messages={submissionOptions?.messages}
          />
          {persistedFreshness?.status === 'pending' ? (
            <p role="status">
              {submissionOptions?.messages?.pending || submissionMessages.pending}
            </p>
          ) : null}
          {modeBannerNode}
          {stickyHeaderContent}
          {/* Progress indicator */}
          <div className={styles.simplifiedProgress}>
            Question {currentFieldIndex + 1} of {flattenedElementsLength}
          </div>

          {/* Current field */}
          {isCurrentFieldVisible && (
            <FieldRenderer
              key={currentField.key || currentField.data_name}
              ref={
                currentField.data_name
                  ? (node) => registerFieldNode(currentField.data_name, node)
                  : null
              }
              field={currentField}
              value={currentFieldValue}
              readOnly={currentFieldReadOnly}
              required={currentFieldRequired}
              error={currentFieldError}
              onChange={currentFieldChangeHandler}
              onKeyDown={handleKeyDown}
              eventInteractions={(type, name) => rootEvents.interaction(type, name)}
              labelPosition="top"
              labelWidthPercent={100}
            />
          )}

          {/* Navigation buttons */}
          <div className={styles.simplifiedNavigation}>
            <button
              type="button"
              onClick={handleBack}
              disabled={currentFieldIndex === 0}
              className={`${styles.simplifiedButton} ${currentFieldIndex === 0 ? styles.simplifiedButtonDisabled : ''}`}
            >
              ← Back
            </button>

            {isLastField ? (
              <button
                type="submit"
                className={`${styles.simplifiedButton} ${!isCurrentFieldValid || hasCurrentFieldError ? styles.simplifiedButtonDisabled : ''}`}
                disabled={!isCurrentFieldValid || hasCurrentFieldError}
              >
                Submit
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                disabled={!isCurrentFieldValid || hasCurrentFieldError}
                className={`${styles.simplifiedButton} ${!isCurrentFieldValid || hasCurrentFieldError ? styles.simplifiedButtonDisabled : ''}`}
              >
                Next →
              </button>
            )}
          </div>

          {debug && <pre className={styles.debugPanel}>{debugText}</pre>}
        </form>

        <ManagedAlertDialog
          alert={activeAlert}
          portalTarget={blockingPortalTarget}
          themeClass={themeClass}
          dialogRef={alertDialogRef}
          firstButtonRef={alertOkButtonRef}
          input={messageBoxInput}
          onInputChange={setMessageBoxInput}
          onClose={closeAlert}
          onAnswer={answerAlert}
        />
        {discardDialogNode}
      </ThemeProvider>
    );
  }

  const pathsEqual = useCallback((a = [], b = []) => {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      return false;
    }
    if (a.length !== b.length) {
      return false;
    }
    return a.every(
      (segment, index) =>
        segment && b[index] && segment.key === b[index].key && segment.id === b[index].id
    );
  }, []);

  const renderRepeatableSectionNode = useCallback(
    (field, parentSectionPath, repeatableContextPath) => {
      const sectionId = field.data_name || field.key;
      const repeatableKey = resolveRepeatableKey(field);
      if (!sectionId || !repeatableKey) {
        return null;
      }

      const sectionInfo = sectionMetadata[sectionId];
      const drilldownPath = sectionInfo?.drilldownPath ?? [];
      const isDescendantOfActive =
        activeDrilldownPath.length > 0 ? isPathPrefix(activeDrilldownPath, drilldownPath) : false;
      const isOnActivePath = isPathPrefix(drilldownPath, activeDrilldownPath);
      const isCurrentLevelActive =
        isOnActivePath && drilldownPath.length === activeDrilldownPath.length;

      if (activeDrilldownPath.length > 0 && !isOnActivePath && !isDescendantOfActive) {
        return null;
      }

      const instances = formRepeatableController.getInstances(repeatableKey, repeatableContextPath);
      const overlayActive = repeatableModals.some(
        (modal) =>
          modal.sectionId === sectionId && pathsEqual(modal.parentPath || [], repeatableContextPath)
      );

      if (!isCurrentLevelActive) {
        const label = field.label || 'Repeatable Section';
        const instanceCount = Array.isArray(instances) ? instances.length : 0;
        const countLabel = `${instanceCount} item${instanceCount === 1 ? '' : 's'}`;
        const countPillClass =
          instanceCount === 0
            ? `${styles.repeatableCountPill} ${styles.repeatableCountPillEmpty}`
            : `${styles.repeatableCountPill} ${styles.repeatableCountPillFilled}`;
        return (
          <div key={sectionId} className={styles.drilldownInactive}>
            <div className={styles.drilldownInfo}>
              <span className={styles.drilldownLabel}>{label}</span>
              <span className={countPillClass}>{countLabel}</span>
            </div>
            <button
              type="button"
              className={`${styles.formNameActionButton} ${styles.drilldownActionButton}`}
              onClick={() => {
                setActiveDrilldownForSection(sectionId);
                markNavigationInteraction();
                focusSectionAfterNavigation(sectionId);
              }}
            >
              <span>View</span>
              <span className={styles.formNameActionIcon} aria-hidden="true">
                <ChevronRight size={16} strokeWidth={1.8} />
              </span>
            </button>
          </div>
        );
      }

      return (
        <RepeatableSectionList
          key={sectionId}
          field={field}
          titleDescriptor={titleDatasets.byRepeatableKey.get(repeatableKey) || null}
          rowTitle={(row) =>
            buildingPlanRowTitle({ metadata: buildingPlanMeta, repeatableKey, row })
          }
          instances={instances}
          readOnly={isReadOnlyMode}
          overlayActive={overlayActive}
          onAdd={() => handleRepeatableAdd(field, repeatableKey, repeatableContextPath)}
          onEdit={(instanceId) =>
            handleRepeatableEdit(field, repeatableKey, instanceId, repeatableContextPath)
          }
          onRemove={(instanceId) =>
            handleRepeatableRemove(repeatableKey, instanceId, repeatableContextPath)
          }
        />
      );
    },
    [
      activeDrilldownPath,
      focusSectionAfterNavigation,
      formRepeatableController,
      handleRepeatableAdd,
      handleRepeatableEdit,
      handleRepeatableRemove,
      markNavigationInteraction,
      isReadOnlyMode,
      pathsEqual,
      repeatableModals,
      resolveRepeatableKey,
      sectionMetadata,
      setActiveDrilldownForSection,
      titleDatasets,
    ]
  );

  function renderBuildingPlanSectionNode(field, parentSectionPath, repeatableContextPath) {
    const sectionId = field.data_name || field.key;
    if (!sectionId) return null;

    const sectionInfo = sectionMetadata[sectionId];
    const drilldownPath = sectionInfo?.drilldownPath ?? [];
    const isDescendantOfActive =
      activeDrilldownPath.length > 0 ? isPathPrefix(activeDrilldownPath, drilldownPath) : false;
    const isOnActivePath = isPathPrefix(drilldownPath, activeDrilldownPath);
    const isCurrentLevelActive =
      isOnActivePath && drilldownPath.length === activeDrilldownPath.length;

    if (activeDrilldownPath.length > 0 && !isOnActivePath && !isDescendantOfActive) {
      return null;
    }

    const metaEntry = getBuildingPlanMetaEntry(buildingPlanMeta, field.data_name);
    const floorKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.floors);
    const floorInstances =
      floorKey && repeatable?.[floorKey] && Array.isArray(repeatable[floorKey])
        ? repeatable[floorKey]
        : [];
    const floorCount = floorInstances.length;
    const countLabel = `${floorCount} floor${floorCount === 1 ? '' : 's'}`;
    const countPillClass =
      floorCount === 0
        ? `${styles.repeatableCountPill} ${styles.repeatableCountPillEmpty}`
        : `${styles.repeatableCountPill} ${styles.repeatableCountPillFilled}`;

    if (!isCurrentLevelActive) {
      const label = field.label || 'Building Plan';
      return (
        <div key={sectionId} className={styles.drilldownInactive}>
          <div className={styles.drilldownInfo}>
            <span className={styles.drilldownLabel}>{label}</span>
            <span className={countPillClass}>{countLabel}</span>
          </div>
          <button
            type="button"
            className={`${styles.formNameActionButton} ${styles.drilldownActionButton}`}
            onClick={() => {
              setActiveDrilldownForSection(sectionId);
              markNavigationInteraction();
              focusSectionAfterNavigation(sectionId);
            }}
          >
            <span>View</span>
            <span className={styles.formNameActionIcon} aria-hidden="true">
              <ChevronRight size={16} strokeWidth={1.8} />
            </span>
          </button>
        </div>
      );
    }

    // Resolve floor repeatable for actions (reuse metaEntry/floorKey above)
    const findFirstRepeatable = (nodes = []) => {
      for (const el of nodes || []) {
        if (!el) continue;
        if (el.type === 'RepeatableSection') return el;
        const found = findFirstRepeatable(el.elements || []);
        if (found) return found;
      }
      return null;
    };
    const floorField = findFirstRepeatable(field.elements || []);

    const handleViewFloor = (floorId) => {
      if (!floorField || !floorKey) return;
      handleRepeatableEdit(floorField, floorKey, floorId, repeatableContextPath);
    };

    const handleRemoveFloor = (floorId) => {
      if (!floorKey) return;
      handleRepeatableRemove(floorKey, floorId, repeatableContextPath);
    };

    const repeatableApi = {
      addFloor: () => handleRepeatableAdd(floorField, floorKey, repeatableContextPath),
      focusRow: (path) => {
        const selected = floorInstances[path[0]?.index];
        if (!selected) return;
        handleRepeatableEdit(
          floorField,
          floorKey,
          selected.id,
          repeatableContextPath,
          formRepeatableController,
          path
        );
      },
      addInstance: (repeatableKey, options = {}) => addRepeatableInstance(repeatableKey, options),
      updateInstance: (repeatableKey, instanceId, updater, parentPath = []) =>
        updateRepeatableInstance(repeatableKey, instanceId, updater, parentPath),
      removeInstance: (repeatableKey, instanceId, parentPath = []) =>
        removeRepeatableInstance(repeatableKey, instanceId, parentPath),
      setInstances: (repeatableKey, instances = [], parentPath = []) =>
        setRepeatableInstances(repeatableKey, instances, parentPath),
      getInstances: (repeatableKey, parentPath = []) =>
        getRepeatableInstances(repeatableKey, parentPath),
    };

    return (
      <BuildingPlanSectionView
        key={sectionId}
        section={field}
        buildingPlanMeta={buildingPlanMeta}
        repeatableState={repeatable}
        repeatableApi={repeatableApi}
        onViewFloor={handleViewFloor}
        onRemoveFloor={handleRemoveFloor}
        readOnly={isReadOnlyMode}
        lockedSelection={buildingPlanLockedSelection}
        windowSwing={buildingPlanWindowSwing}
      />
    );
  }

  function renderElements(
    elements = [],
    parentSectionPath = [],
    insideSpecialSection = false,
    repeatableContextPath = []
  ) {
    // Update the ref based on whether we're inside a special section
    insideSpecialSectionRef.current = insideSpecialSection;

    return elements.map((field) => {
      if (!field) return null;
      if (!resolveFieldVisibility(field)) return null;

      if (activeDrilldownSectionId) {
        if (
          field.type === 'Section' ||
          field.type === 'RepeatableSection' ||
          field.type === 'BuildingPlanSection'
        ) {
          const sectionId = field.data_name || field.key;
          if (!sectionId) {
            return null;
          }
          const sectionPath = [...parentSectionPath, sectionId];
          const isAncestorOfActive =
            sectionId !== activeDrilldownSectionId && activeDrilldownFullPath.includes(sectionId);
          const isWithinActiveBranch = sectionPath.includes(activeDrilldownSectionId);

          if (!isAncestorOfActive && !isWithinActiveBranch) {
            return null;
          }

          if (isAncestorOfActive) {
            const isSpecialType =
              field.type === 'RepeatableSection' || field.type === 'BuildingPlanSection';
            return (
              <React.Fragment key={sectionId}>
                {renderElements(
                  field.elements || [],
                  sectionPath,
                  insideSpecialSection || isSpecialType,
                  repeatableContextPath
                )}
              </React.Fragment>
            );
          }

          // fall through to normal section rendering when within active branch
        } else if (!parentSectionPath.includes(activeDrilldownSectionId)) {
          return null;
        }
      }

      if (field.type === 'RepeatableSection') {
        return renderRepeatableSectionNode(field, parentSectionPath, repeatableContextPath);
      }

      // Handle BuildingPlanSection
      if (field.type === 'BuildingPlanSection') {
        return renderBuildingPlanSectionNode(field, parentSectionPath, repeatableContextPath);
      }

      if (field.type === 'Section') {
        const sectionId = field.data_name || field.key;
        const display = field.display || 'inline';

        if (!sectionId) {
          return (
            <React.Fragment key={field.key || Math.random()}>
              {renderElements(
                field.elements || [],
                parentSectionPath,
                insideSpecialSection,
                repeatableContextPath
              )}
            </React.Fragment>
          );
        }

        const sectionPath = [...parentSectionPath, sectionId];
        const sectionInfo = sectionMetadata[sectionId];
        const drilldownPath = sectionInfo?.drilldownPath ?? [];
        const isDescendantOfActive =
          activeDrilldownPath.length > 0 ? isPathPrefix(activeDrilldownPath, drilldownPath) : false;

        if (display === 'drilldown') {
          const isOnActivePath = isPathPrefix(drilldownPath, activeDrilldownPath);
          const isCurrentLevelActive =
            isOnActivePath && drilldownPath.length === activeDrilldownPath.length;

          if (activeDrilldownPath.length > 0 && !isOnActivePath && !isDescendantOfActive) {
            return null;
          }

          const shouldRenderPreviewState =
            !isOnActivePath && (!activeDrilldownPath.length || isDescendantOfActive);

          if (shouldRenderPreviewState) {
            return (
              <div key={sectionId} className={styles.drilldownInactive}>
                <span className={styles.drilldownLabel}>
                  <BuildingPlanFieldLabel field={field} />
                </span>
                <button
                  type="button"
                  className={`${styles.formNameActionButton} ${styles.drilldownActionButton}`}
                  onClick={() => {
                    setActiveDrilldownForSection(sectionId);
                    markNavigationInteraction();
                    focusSectionAfterNavigation(sectionId);
                  }}
                >
                  <span>View</span>
                  <span className={styles.formNameActionIcon} aria-hidden="true">
                    <ChevronRight size={16} strokeWidth={1.8} />
                  </span>
                </button>
              </div>
            );
          }

          if (!isCurrentLevelActive) {
            return (
              <React.Fragment key={sectionId}>
                {renderElements(
                  field.elements || [],
                  sectionPath,
                  insideSpecialSection,
                  repeatableContextPath
                )}
              </React.Fragment>
            );
          }

          return (
            <div
              key={sectionId}
              className={styles.drilldownActive}
              ref={(node) => registerSectionNode(sectionId, node)}
              tabIndex={-1}
            >
              <h3 className={styles.sectionHeader}>
                <BuildingPlanFieldLabel field={field} />
              </h3>
              {renderElements(
                field.elements || [],
                sectionPath,
                insideSpecialSection,
                repeatableContextPath
              )}
            </div>
          );
        }

        return (
          <div
            key={sectionId}
            className={styles.section}
            ref={(node) => registerSectionNode(sectionId, node)}
            tabIndex={-1}
          >
            <h3 className={styles.sectionHeader}>
              <SectionHeading trail={inlineSectionTrail(parentSectionPath, sectionMetadata)}>
                <BuildingPlanFieldLabel field={field} />
              </SectionHeading>
            </h3>
            {renderElements(
              field.elements || [],
              sectionPath,
              insideSpecialSection,
              repeatableContextPath
            )}
          </div>
        );
      }

      if (!resolveFieldVisibility(field)) {
        return null;
      }

      const fieldRequired = resolveFieldRequired(field);
      const fieldValue = displayValues[field.data_name];
      const fieldReadOnly =
        isReadOnlyMode || resolveFieldReadOnly(field) || field.type === 'TitleField';
      const fieldError = computeFieldError(field, fieldValue, fieldRequired);
      const handleFieldChange =
        field.type === 'TitleField' ? undefined : (val) => handleFieldValueChange(field, val);

      return (
        <FieldRenderer
          key={field.key || field.data_name}
          ref={field.data_name ? (node) => registerFieldNode(field.data_name, node) : null}
          field={field}
          value={fieldValue}
          readOnly={fieldReadOnly}
          required={fieldRequired}
          error={fieldError}
          onChange={handleFieldChange}
          eventInteractions={(type, name) => rootEvents.interaction(type, name)}
          onFocus={() => handleFieldFocus(field.data_name)}
          labelPosition={labelPosition}
          labelWidthPercent={labelWidthPercent}
          engineStore={engineStore}
          storeMode={currentEngineStoreMode}
        />
      );
    });
  }

  const page = (
    <ThemeProvider themeClass={themeClass}>
      <div
        ref={formRendererRootRef}
        className={`${styles.formRendererRoot} ${themeClass}`}
        data-form0-presentation={presentation}
        style={{ maxWidth: pageWidth, width: '100%' }}
      >
        {rootEvents.issues?.length ? (
          <p role="alert">{buildingPlanIssueMessages(rootEvents.issues).join('\n')}</p>
        ) : null}
        {hiddenValueRecoveryError ? <p role="alert">{hiddenValueRecoveryError}</p> : null}
        <SubmissionReview
          state={submissionReview}
          schema={finalSchema}
          snapshot={recordCoordinator?.capture()}
          messages={submissionOptions?.messages}
        />
        {persistedFreshness?.status === 'pending' ? (
          <p role="status">{submissionOptions?.messages?.pending || submissionMessages.pending}</p>
        ) : null}
        {stickyHeaderContent}
        {headerAccessoryNode ? (
          <div className={styles.headerAccessory}>{headerAccessoryNode}</div>
        ) : null}
        <div className={styles.bodySection}>
          {showNavigationPanel && (
            <NavigationTree
              sections={navigationSections}
              highlightedSections={highlightedSections}
              activeSectionId={activeNavigationSectionId}
              onNavigate={handleNavigate}
              validationIssues={rootValidationIssues}
              failedAttempt={failedSubmits}
              onResolveHiddenValue={
                interactionMode === 'edit' && typeof onResolveHiddenValue === 'function'
                  ? async (issue) => {
                      setHiddenValueRecoveryError(null);
                      try {
                        await recordCoordinator.resolveHiddenValue(issue, onResolveHiddenValue);
                      } catch (error) {
                        setHiddenValueRecoveryError(
                          error.message || 'The value could not be resolved.'
                        );
                      }
                    }
                  : undefined
              }
              validationEnabled={submitCount > 0}
              onSelectValidationIssue={handleValidationIssueSelect}
              forceRender
            />
          )}
          <div className={styles.formColumn}>
            <form
              onSubmit={handleSubmit}
              className={`${styles.form} ${themeClass} ${className}`}
              {...rest}
            >
              {recordMetadataSection}
              {renderElements(baseElements, [], false, [])}
              {debug && <pre className={styles.debugPanel}>{debugText}</pre>}
            </form>
          </div>
        </div>
      </div>

      {repeatableModals.length > 0 && repeatableModalPortalRef.current
        ? createPortal(
            repeatableModals.map((modal, index) => (
              <RepeatableEntryModal
                key={modal.modalId}
                modal={{
                  ...modal,
                  stackIndex: index,
                  eventSession,
                  engineOptions,
                  diagnosticsActive: modal.diagnosticGeneration === diagnosticGeneration,
                }}
                isTopModal={index === repeatableModals.length - 1}
                // The dialogs under this one, for its header path (2026-11-22).
                pathAbove={repeatableModals.slice(0, index).map((below) => ({
                  list: below.label,
                  row: modalRecordTitles[below.modalId] || '',
                  key: below.repeatableKey,
                }))}
                onRecordTitle={reportModalRecordTitle}
                stepUp={dialogStepUp}
                onStepUp={requestDialogStepUp}
                onStepUpEnd={endDialogStepUp}
                themeClass={themeClass}
                labelPosition={labelPosition}
                labelWidthPercent={labelWidthPercent}
                // Existing rows open in the record's current mode unless the host asks otherwise.
                initialMode={
                  modal.mode === 'create' || (repeatableEntryMode ?? interactionMode) === 'edit'
                    ? 'edit'
                    : 'readonly'
                }
                parentReadOnly={isReadOnlyMode || modal.parentReadOnly === true}
                allowEditToggle={allowReadOnlyEditToggle && modal.mode !== 'create'}
                readOnlyEditToggleDisabledReason={readOnlyEditToggleDisabledReason}
                forceShowNavigationPanel={forceShowNavigationPanel}
                onSave={handleRepeatableModalSave}
                submissionReporter={submissionReporter}
                onCancel={handleRepeatableModalCancel}
                openNestedModal={openRepeatableModal}
                resolveRepeatableKey={resolveRepeatableKey}
                recordStatusInfo={recordStatusInfo}
                getAltShortcutLabel={getAltShortcutLabel}
                showPrimaryActionsInViewMode={showPrimaryActionsInViewMode}
              />
            )),
            repeatableModalPortalRef.current
          )
        : null}

      <ManagedAlertDialog
        alert={activeAlert}
        portalTarget={blockingPortalTarget}
        themeClass={themeClass}
        dialogRef={alertDialogRef}
        firstButtonRef={alertOkButtonRef}
        input={messageBoxInput}
        onInputChange={setMessageBoxInput}
        onClose={closeAlert}
        onAnswer={answerAlert}
      />
      {discardDialogNode}
    </ThemeProvider>
  );
  // Every plan canvas below lists and marks the findings on plan rows (1e, M2).
  return <PlanFindingsProvider findings={planFindings}>{page}</PlanFindingsProvider>;
}

function RepeatableSectionList({
  field,
  titleDescriptor,
  // A row's own name, when it has one (BuildingPlan rows: floor and room names, wall labels).
  rowTitle = null,
  instances = [],
  onAdd,
  onEdit,
  onRemove,
  onBack,
  readOnly,
  overlayActive = false,
  variant = 'drilldown',
  // Building plan lists: hovered rows mark their element on the canvas, and the element
  // selected on the canvas marks its row.
  onHighlightRow,
  markedRowId = null,
}) {
  const showInlineAddButton = variant !== 'drilldown';
  const showInlineBackButton = variant !== 'drilldown' && typeof onBack === 'function';
  const addLabel =
    field?.add_label ||
    (field?.label ? `Add ${String(field.label).replace(/s\\b/i, '').trim()}` : 'Add');
  return (
    <div
      className={`${styles.repeatableList} ${overlayActive ? styles.repeatableListBlurred : ''}`}
    >
      <div className={styles.repeatableListHeader}>
        <div className={styles.repeatableListHeaderText}>
          {showInlineBackButton && (
            <button type="button" className={styles.repeatableBackButton} onClick={onBack}>
              <ChevronLeft size={16} strokeWidth={1.8} />
              Back
            </button>
          )}
          <h3 className={styles.repeatableListTitle}>
            {field?.label || 'Repeatable Section'} <RepeatableCount count={instances.length} />
          </h3>
          {field?.description ? (
            <p className={styles.repeatableListDescription}>{field.description}</p>
          ) : null}
        </div>
        {showInlineAddButton && !readOnly && (
          <button type="button" className={styles.repeatableAddButton} onClick={onAdd}>
            <Plus size={16} strokeWidth={1.8} />
            {addLabel}
          </button>
        )}
      </div>
      {instances.length === 0 ? (
        <RepeatableEmptyState readOnly={readOnly} onAdd={onAdd} />
      ) : (
        <RepeatableEntryRows
          label={field?.label || undefined}
          entries={instances.map((instance, index) => ({
            id: instance.id,
            title:
              rowTitle?.(instance) ||
              getRepeatableEntryTitle(field, instance, index, titleDescriptor),
          }))}
          readOnly={readOnly}
          onOpen={onEdit}
          onRemove={onRemove}
          onHighlight={onHighlightRow}
          markedId={markedRowId}
        />
      )}
    </div>
  );
}

function RepeatableEntryModal({
  modal,
  isTopModal = true,
  themeClass,
  labelPosition,
  labelWidthPercent,
  initialMode = 'edit',
  parentReadOnly = false,
  allowEditToggle = false,
  readOnlyEditToggleDisabledReason = null,
  forceShowNavigationPanel = false,
  onSave,
  submissionReporter,
  onCancel,
  openNestedModal,
  resolveRepeatableKey,
  recordStatusInfo,
  getAltShortcutLabel = () => null,
  showPrimaryActionsInViewMode = true,
  pathAbove = [],
  onRecordTitle,
  stepUp = null,
  onStepUp,
  onStepUpEnd,
}) {
  const normalizedEntryMode = initialMode === 'readonly' ? 'readonly' : 'edit';
  const [entryMode, setEntryMode] = useState(normalizedEntryMode);
  const effectiveEntryMode = parentReadOnly ? 'readonly' : entryMode;
  const isEntryReadOnly = effectiveEntryMode === 'readonly';
  const {
    values: entryValues,
    visible: entryVisible,
    required: entryRequired,
    read_only: entryReadOnlyState,
    errors: entryErrors,
    setValue: setRawEntryValue,
    getEventBinding,
    setValues: setEntryValues,
    repeatable: entryRepeatable,
    setRepeatableInstances: setEntryRepeatableInstances,
    getRepeatableInstances: getEntryRepeatableInstances,
    getRepeatableInstance: getEntryRepeatableInstance,
    updateRepeatableInstance: updateEntryRepeatableInstance,
    repeatableMetadata: entryRepeatableMetadata,
    engineStore: entryEngineStore,
    engineStoreMode: entryEngineStoreMode,
  } = useRepeatableInstanceEngine({
    mode: effectiveEntryMode,
    schema: modal.schema,
    repInfo: modal.repInfo,
    baseValues: modal.parentValues,
    initialInstance: modal.initialInstance,
    engineOptions: modal.engineOptions,
    diagnosticInstancePath: modal.diagnosticInstancePath,
    diagnosticsActive: modal.diagnosticsActive,
  });
  const modalTitleDatasets = useMemo(() => buildTitleDatasetIndex(modal.schema), [modal.schema]);
  const modalPlanMetadata = useMemo(() => getBuildingPlanMetadata(modal.schema), [modal.schema]);

  const entryInitialTimestampValues = useMemo(
    () => ({
      created_at_client: modal.initialInstance?.created_at_client,
      updated_at_client: modal.initialInstance?.updated_at_client,
      created_at_server: modal.initialInstance?.created_at_server,
      updated_at_server: modal.initialInstance?.updated_at_server,
    }),
    [
      modal.initialInstance?.created_at_client,
      modal.initialInstance?.updated_at_client,
      modal.initialInstance?.created_at_server,
      modal.initialInstance?.updated_at_server,
    ]
  );

  const {
    timestamps: entryTimestamps,
    timestampsRef: entryTimestampsRef,
    touchUpdatedAt: touchEntryUpdatedAt,
  } = useRecordTimestamps({
    mode: effectiveEntryMode,
    initialValues: entryInitialTimestampValues,
    overrideValues: undefined,
    values: entryValues,
  });

  const [entrySubmitCount, setEntrySubmitCount] = useState(0);
  // Saves that validation stopped: the Validation tab opens on each (4a hand test, 2026-11-25).
  const [entryFailedSaves, setEntryFailedSaves] = useState(0);
  const failSave = useCallback(() => setEntryFailedSaves((count) => count + 1), []);
  const [buildingPlanRevision, setBuildingPlanRevision] = useState(0);
  const [buildingPlanIssues, setBuildingPlanIssues] = useState([]);
  // Typed values the plan refused, by field (refused values as field errors, 2026-11-25).
  const [planRefusals, setPlanRefusals] = useState(NO_PLAN_REFUSALS);
  const planIncomingValues = useRef(null);
  const domainRevision = modal.buildingPlan?.editor.getState().revision;
  useEffect(() => {
    const context = modal.buildingPlan;
    if (context)
      context.editor
        .evaluate(context.evaluator, context.evaluationValues)
        .catch((error) => setBuildingPlanIssues([{ message: error.message }]));
  }, [domainRevision, modal.buildingPlan]);
  // The plan's values in the form: after each plan change, and after a plan question cancelled
  // (bands 4b, 2026-11-25: Cancel puts a typed value back).
  const adoptPlanRow = useCallback(() => {
    const context = modal.buildingPlan;
    // Opening a child also publishes; browsing a readonly row is not a value write.
    if (!context || isEntryReadOnly || !context.editor.hasEditor(context.scopeId)) return;
    const row = resolveBuildingPlanRow(context.editor.getRecord(), context.path);
    if (!row) return;
    const own = pickOwnedValues(modal.repInfo?.fields, row.values);
    planIncomingValues.current = JSON.stringify(own);
    setEntryValues(own);
    for (const [key, rows] of Object.entries(row.repeatable || {}))
      setEntryRepeatableInstances(key, rows, []);
  }, [
    modal.buildingPlan,
    modal.repInfo,
    setEntryValues,
    setEntryRepeatableInstances,
    isEntryReadOnly,
  ]);
  useEffect(() => {
    const context = modal.buildingPlan;
    if (!context) return;
    return context.editor.subscribe(() => {
      setBuildingPlanRevision(context.editor.getRevision());
      setBuildingPlanIssues([]);
      // The plan's values replace the form's below, a refused one included.
      setPlanRefusals(NO_PLAN_REFUSALS);
      adoptPlanRow();
    });
  }, [modal.buildingPlan, adoptPlanRow]);
  useEffect(() => {
    const editor = modal.buildingPlan?.editor;
    if (isEntryReadOnly) editor?.cancelUIRequests();
    return () => editor?.cancelUIRequests();
  }, [modal.buildingPlan?.editor, modal.buildingPlan?.scopeId, isEntryReadOnly]);
  const pendingPlanCompletion = useRef(Promise.resolve());
  const pendingPlanValueChange = useRef(Promise.resolve());
  const planDraft = useRef(null);
  planDraft.current = {
    initialInstance: modal.initialInstance,
    repeatable: entryRepeatable,
    readOnly: isEntryReadOnly,
  };
  const completePlanRow = useCallback(
    (fieldName = null, finishAll = false) => {
      const context = modal.buildingPlan;
      if (!context) return Promise.resolve(null);
      const run = async () => {
        try {
          await pendingPlanValueChange.current;
          const binding = getEventBinding();
          if (!binding || !context.editor.hasEditor(context.scopeId) || planDraft.current.readOnly)
            return null;
          const state = await binding.read();
          if (
            !binding.isCurrent() ||
            !context.editor.hasEditor(context.scopeId) ||
            planDraft.current.readOnly
          )
            return null;
          const row = {
            ...planDraft.current.initialInstance,
            ...state,
            repeatable: planDraft.current.repeatable,
          };
          const asked = context.editor.completeRow(context.scopeId, row, { fieldName, finishAll });
          const result = await settleBuildingPlanQuestions(
            context.editor,
            asked,
            modal.engineOptions?.onMessageBox
          );
          // A plan question cancelled leaves the plan as it was: the form takes its values back.
          if (asked.status === 'pending' && result.status === 'unchanged') adoptPlanRow();
          setPlanRefusals((current) => nextPlanRefusals(current, result));
          if (!['draft', 'unchanged', 'invalid'].includes(result.status))
            setBuildingPlanIssues(result.issues);
          return result;
        } catch (error) {
          if (context.editor.hasEditor(context.scopeId) && !planDraft.current.readOnly)
            setBuildingPlanIssues([{ message: error.message }]);
          return { status: 'invalid', issues: [{ message: error.message }] };
        }
      };
      pendingPlanCompletion.current = pendingPlanCompletion.current.then(run, run);
      return pendingPlanCompletion.current;
    },
    [modal.buildingPlan, modal.engineOptions, getEventBinding, adoptPlanRow]
  );
  // A worker engine sends new value objects with every reply, reads included, and completing
  // reads: complete when the values change, not when they are only new copies (2026-12-13).
  const entryValuesSignature = useMemo(() => JSON.stringify(entryValues ?? null), [entryValues]);
  useEffect(() => {
    completePlanRow();
  }, [entryValuesSignature, entryRepeatable, completePlanRow]);

  useEffect(() => {
    setEntrySubmitCount(0);
  }, [modal.modalId]);

  useEffect(() => {
    setEntryMode(normalizedEntryMode);
  }, [normalizedEntryMode, modal.modalId]);

  const enterEntryEditMode = useCallback(() => {
    if (!parentReadOnly) setEntryMode('edit');
  }, [parentReadOnly]);

  const repeatableModalStyle = modal?.layoutOverrides?.formWidth
    ? { width: modal.layoutOverrides.formWidth, maxWidth: '100%' }
    : undefined;

  const entryValidationFields = useMemo(
    () =>
      collectValidatableFields(modal.repInfo?.field?.elements || [], {
        includeRepeatableChildren: false,
      }),
    [modal.repInfo]
  );

  const buildEntryValidationSummary = useCallback(
    () =>
      buildValidationSummary(entryValidationFields, {
        getValue: (field) => (field?.data_name ? entryValues?.[field.data_name] : null),
        isVisible: (field) => !field?.data_name || entryVisible?.[field.data_name] !== false,
        isRequired: (field) => Boolean(field?.data_name && entryRequired?.[field.data_name]),
        getError: (field) => (field?.data_name ? entryErrors?.[field.data_name] : null),
      }),
    [entryErrors, entryRequired, entryValidationFields, entryValues, entryVisible]
  );

  const rowEvents = useManagedEventScope({
    session: modal.eventSession,
    getBinding: getEventBinding,
    mode: isEntryReadOnly ? 'readonly' : 'edit',
    recordKind: modal.mode === 'create' ? 'new' : 'existing',
    fieldKey: modal.repInfo?.field?.data_name,
    active: modal.diagnosticsActive,
    data: entryRepeatable,
    validate: (state) =>
      buildValidationSummary(entryValidationFields, {
        getValue: (field) => state.values[field.data_name],
        isVisible: (field) => state.visible[field.data_name] !== false,
        isRequired: (field) => Boolean(state.required[field.data_name]),
        getError: (field) => state.errors[field.data_name],
      }),
    serialize: (state) => {
      const now = new Date().toISOString();
      touchEntryUpdatedAt(now);
      const timestampSnapshot = { ...entryTimestampsRef.current, updated_at_client: now };
      return {
        payload: {
          id: modal.instanceId,
          values: cloneDeepSafe(state.values),
          repeatable: cloneDeepSafe(entryRepeatable),
          created_at_client: timestampSnapshot.created_at_client ?? null,
          updated_at_client: timestampSnapshot.updated_at_client ?? null,
          created_at_server: timestampSnapshot.created_at_server ?? null,
          updated_at_server: timestampSnapshot.updated_at_server ?? null,
        },
      };
    },
  });
  const setEntryValue = useCallback(
    (name, value) => {
      pendingPlanValueChange.current = Promise.resolve(
        rowEvents.lifecycle
          ? rowEvents.change('change', name, { value }, () => setRawEntryValue(name, value))
          : setRawEntryValue(name, value)
      );
    },
    [setRawEntryValue, rowEvents.lifecycle, rowEvents.change]
  );
  const cancelEntry = useCallback(async () => {
    modal.buildingPlan?.editor.cancelUIRequests();
    const result = await rowEvents.close(true);
    if (result.status !== 'completed') return false;
    onCancel(modal);
    return true;
  }, [rowEvents.close, onCancel, modal]);

  const entryValidationSummary = useMemo(
    () => mergeCustomValidation(buildEntryValidationSummary(), rowEvents.findings),
    [buildEntryValidationSummary, rowEvents.findings]
  );

  const initialEntrySnapshot = useRef({
    values: modal.initialInstance?.values || {},
    repeatable: modal.initialInstance?.repeatable || {},
  });

  useEffect(() => {
    initialEntrySnapshot.current = {
      values: modal.initialInstance?.values || {},
      repeatable: modal.initialInstance?.repeatable || {},
    };
  }, [modal.modalId]);

  // An existing row asks on Cancel only when its data changed: a plan draft's display state and
  // the spelling of empty values don't count (2026-11-22). A new row compares as before.
  // What only the engine writes (a calculated field) isn't an edit (2026-12-14).
  const engineWritten = useMemo(
    () => engineWrittenNames(modal.repInfo?.field),
    [modal.repInfo?.field]
  );
  const hasEntryChanges = useMemo(() => {
    const snapshot = initialEntrySnapshot.current;
    if (modal.mode === 'create')
      return (
        !deepEqual(entryValues, snapshot.values) || !deepEqual(entryRepeatable, snapshot.repeatable)
      );
    return !sameEntryData({ values: entryValues, repeatable: entryRepeatable }, snapshot, {
      ignore: engineWritten,
    });
  }, [engineWritten, entryRepeatable, entryValues, modal.mode]);

  const buildEntryParentValues = useCallback(
    (path = []) => {
      let merged = { ...(modal.parentValues || {}), ...entryValues };
      const traversePath = [];
      path.forEach(({ key, id }) => {
        const instance = getEntryRepeatableInstance(key, id, traversePath);
        if (instance?.values) {
          merged = { ...merged, ...instance.values };
        }
        traversePath.push({ key, id });
      });
      return merged;
    },
    [entryValues, getEntryRepeatableInstance, modal.parentValues]
  );

  // "Reset to inheritance" on a plan row: the reset may ask which value applies (a shared wall
  // whose rooms disagree) and may be refused, like any plan edit (2026-11-16 web retest).
  const resetPlanProperty = useCallback(
    async (dataName) => {
      const context = modal.buildingPlan;
      if (!context || isEntryReadOnly) return null;
      try {
        await pendingPlanValueChange.current;
        const row = resolveBuildingPlanRow(context.editor.getRecord(), context.path);
        const result = await settleBuildingPlanQuestions(
          context.editor,
          context.editor.updateRow(context.scopeId, row, { resetProperties: [dataName] }),
          modal.engineOptions?.onMessageBox
        );
        if (result.status !== 'applied') setBuildingPlanIssues(result.issues || []);
        return result;
      } catch (error) {
        setBuildingPlanIssues([{ message: error.message }]);
        return { status: 'invalid', issues: [{ message: error.message }] };
      }
    },
    [modal.buildingPlan, modal.engineOptions, isEntryReadOnly]
  );

  const entryController = useMemo(
    () => ({
      buildingPlan: modal.buildingPlan,
      resetBuildingPlanProperty: resetPlanProperty,
      diagnosticInstancePath: modal.diagnosticInstancePath,
      eventDispatch: rowEvents.dispatch,
      eventInteraction: (type, name, event) => {
        const interaction = rowEvents.interaction(type, name);
        if (type === 'blur' && event?.relatedTarget?.dataset?.action !== 'cancel')
          Promise.resolve(interaction).then(
            () => completePlanRow(name),
            () => {}
          );
      },
      // A choice's Other box left: the plan takes what was typed, as when a text field is left;
      // choices send no blur event, here as elsewhere (2026-12-12).
      finishTyping: modal.buildingPlan
        ? (name, event) => {
            if (event?.relatedTarget?.dataset?.action !== 'cancel') completePlanRow(name);
          }
        : null,
      metadata: entryRepeatableMetadata,
      getInstances: (repeatableKey, parentPath = []) =>
        getEntryRepeatableInstances(repeatableKey, parentPath),
      setInstances: (repeatableKey, instances = [], parentPath = []) =>
        setEntryRepeatableInstances(repeatableKey, instances, parentPath),
      getInstance: (repeatableKey, instanceId, parentPath = []) =>
        getEntryRepeatableInstance(repeatableKey, instanceId, parentPath),
      // Use functional update for batching compatibility
      updateInstance: (repeatableKey, instanceId, updater, parentPath = []) =>
        updateEntryRepeatableInstance(repeatableKey, instanceId, updater, parentPath),
      buildParentValues: buildEntryParentValues,
    }),
    [
      modal.diagnosticInstancePath,
      completePlanRow,
      modal.buildingPlan,
      resetPlanProperty,
      buildEntryParentValues,
      entryRepeatableMetadata,
      getEntryRepeatableInstance,
      getEntryRepeatableInstances,
      setEntryRepeatableInstances,
      updateEntryRepeatableInstance,
    ]
  );

  // Set below, once the list helpers exist: shows the list towards a row on the way (focusRow).
  const planChainRef = useRef(null);
  // Building Plan modal canvas context (scoped to current floor/room)
  const buildingPlanModalContext = useMemo(() => {
    if (modal.buildingPlan) {
      const { editor, meta, path, scopeId } = modal.buildingPlan;
      const selected = editor.resolveRow(path);
      // Floors and rooms edit on their canvas; any other plan entry (a wall, a door, a column…)
      // shows its room's canvas view only, with its own element marked.
      const nodeKey = selected.node.nodeKey;
      const editsPlan = nodeKey === 'floors' || nodeKey === 'rooms';
      const floorNode = meta.repeatablesByNodeKey.floors;
      const roomNode = meta.repeatablesByNodeKey.rooms;
      return {
        metaEntry: meta,
        section: findBuildingPlanSection(modal.schema?.form?.elements || [], meta.dataName),
        repeatableState: editor.getRecord().repeatable,
        repeatableApi: {
          writeBuildingPlan: (_record, { operation }) =>
            settleBuildingPlanQuestions(
              editor,
              editor.apply(operation, { scopeId }),
              modal.engineOptions?.onMessageBox
            ),
          // A question the canvas asks itself (the door cut, G34), in the same dialog.
          askQuestion: modal.engineOptions?.onMessageBox
            ? (question) => modal.engineOptions.onMessageBox(question, { internal: true })
            : undefined,
          // `view`: double-clicked in Front, every dialog on the way opens on Front (2026-11-26).
          focusRow: (indexPath, { validationFocus = null, view = null } = {}) => {
            const record = editor.getRecord();
            let row = record;
            const rows = [];
            const idPath = indexPath.map((part) => {
              row = row.repeatable[part.key][part.index];
              rows.push(row);
              return { key: part.key, id: row.id };
            });
            // Only this entry's own rows open from its canvas (not a wall of another room); one
            // outside its reach says where it opens (its row's parent, 2026-11-26).
            const step = nextEntryStep(path, idPath);
            if (!step) {
              if (!isElsewhere(path, idPath) || rows.length < 2) return undefined;
              const title = (depth) =>
                buildingPlanRowTitle({
                  metadata: [meta],
                  repeatableKey: indexPath[depth].key,
                  row: rows[depth],
                });
              return {
                elsewhere: { name: title(rows.length - 1), owner: title(rows.length - 2) },
              };
            }
            const info = entryController.metadata?.byPreferredKey?.get(step.next.key);
            if (!info) return;
            // Every level opens as a real dialog (2026-11-22): the row one level below, which
            // opens the rest when it mounts. This dialog shows the list towards that row, the
            // row selected, so closing it lands there: the dialog double-clicked in as well as
            // each opened on the way (DL1, 2026-12-01; it used to stay as it was).
            planChainRef.current?.(step.next, indexPath.slice(0, step.depth + 1));
            openNestedModal(
              {
                repeatableKey: step.next.key,
                field: info.field,
                label: info.field.label,
                mode: 'edit',
                instanceId: step.next.id,
                parentPath: [],
                schema: modal.schema,
                engineOptions: modal.engineOptions,
                parentValues: entryController.buildParentValues([]),
                initialInstance: cloneDeepSafe(rows[step.depth]),
                ...(view ? { buildingPlanView: view } : {}),
                ...(step.more
                  ? { buildingPlanFocusPath: indexPath, buildingPlanFocusIssue: validationFocus }
                  : validationFocus
                    ? { validationFocus }
                    : {}),
              },
              entryController
            );
          },
          editor,
          scopeId,
        },
        scope: {
          floorId: selected.floorId,
          roomId: nodeKey === 'rooms' ? selected.model.id : selected.roomId || null,
        },
        mode: nodeKey === 'floors' ? 'floor-modal' : 'room-modal',
        // The canvas lists the findings of the floor of a floor entry, of the room of any other.
        findingScope: (() => {
          const idPath = path.map((part) => ({
            key: part.key || part.repeatableKey,
            id: part.id || part.instanceId,
          }));
          const roomDepth = idPath.findIndex((part) => part.key === roomNode.preferredKey);
          return roomDepth >= 0 ? idPath.slice(0, roomDepth + 1) : idPath;
        })(),
        viewOnly: !editsPlan,
        highlight: editsPlan ? null : buildingPlanEntryHighlight(nodeKey, selected),
        floorsKey: floorNode.preferredKey,
        roomsKey: roomNode.preferredKey,
        wallsKey: meta.repeatablesByNodeKey.walls.preferredKey,
      };
    }
    if (!modal.buildingPlanMeta || !modal.repInfo?.preferredKey) return null;
    const metaEntry = findMetaByRepeatableKey(modal.buildingPlanMeta, modal.repInfo.preferredKey);
    if (!metaEntry) return null;

    const bpSection =
      findBuildingPlanSection(modal.schema?.form?.elements || [], metaEntry.dataName) || null;

    const floorsKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.floors);
    const roomsKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.rooms);
    const wallsKey = getBuildingPlanRepeatableKey(metaEntry, BP_NODE_KEYS.walls);
    if (!floorsKey || !roomsKey) return null;

    const isRoomModal = modal.repInfo.preferredKey === roomsKey;
    const isFloorModal = modal.repInfo.preferredKey === floorsKey;
    if (!isRoomModal && !isFloorModal) return null;

    const floorId =
      (isRoomModal && modal.parentValues?.id) ||
      (isRoomModal && modal.parentValues?.floor_id) ||
      modal.instanceId ||
      `__bp_floor_${modal.modalId}`;

    // Preserve the original floor index so floor tabs render the correct number
    let floorIndex = null;
    if (Array.isArray(modal.parentIndices) && modal.parentIndices.length > 0) {
      floorIndex = modal.parentIndices[0];
    }
    if (!Number.isInteger(floorIndex) && Number.isInteger(modal.instanceIndex)) {
      floorIndex = modal.instanceIndex;
    }
    if (!Number.isInteger(floorIndex) && modal.controller?.getInstances) {
      const floorList = modal.controller.getInstances(floorsKey, []) || [];
      const found = floorList.findIndex((floor) => floor && floor.id === floorId);
      if (found >= 0) {
        floorIndex = found;
      } else if (modal.mode === 'create') {
        floorIndex = floorList.length;
      }
    }

    const roomInstance = {
      id: modal.instanceId,
      values: entryValues,
      repeatable: entryRepeatable,
    };

    // Gather the full floor + its rooms so the room modal can render sibling rooms dimmed.
    // Falls back to the current room only when parent data is unavailable.
    const parentPath = Array.isArray(modal.parentPath) ? modal.parentPath : [];
    const existingRooms =
      isRoomModal && typeof modal.controller?.getInstances === 'function'
        ? modal.controller.getInstances(roomsKey, parentPath)
        : null;

    const floorFromController =
      isRoomModal && typeof modal.controller?.getInstance === 'function'
        ? modal.controller.getInstance(floorsKey, floorId, [])
        : null;

    const roomsForFloor = (() => {
      if (!isRoomModal) return null;
      const list = [];
      let activeFound = false;
      if (Array.isArray(existingRooms) && existingRooms.length > 0) {
        existingRooms.forEach((room) => {
          if (!room) return;
          if (room.id === modal.instanceId) {
            activeFound = true;
            // Use live values for the active room
            list.push({ ...cloneDeepSafe(room), values: entryValues, repeatable: entryRepeatable });
          } else {
            list.push(cloneDeepSafe(room));
          }
        });
      }
      if (!activeFound) {
        // Ensure the active room is present even if not yet in the parent controller state (newly created)
        list.push(roomInstance);
      }
      return list;
    })();

    const floorInstance = {
      id: floorId,
      values: isRoomModal ? floorFromController?.values || modal.parentValues || {} : entryValues,
      repeatable: (() => {
        const base = isRoomModal
          ? cloneDeepSafe(floorFromController?.repeatable) || {}
          : entryRepeatable || {};
        if (isRoomModal && roomsForFloor) {
          base[roomsKey] = roomsForFloor;
        }
        return base;
      })(),
      ...(Number.isInteger(floorIndex)
        ? { _bpOriginalIndex: floorIndex }
        : floorFromController?._bpOriginalIndex != null
          ? { _bpOriginalIndex: floorFromController._bpOriginalIndex }
          : {}),
    };

    const repeatableState = {
      [floorsKey]: [floorInstance],
    };

    const toLocalPath = (path = []) => {
      const normalized = Array.isArray(path) ? [...path] : [];
      if (isRoomModal) {
        if (normalized[0]?.key === floorsKey) {
          normalized.shift();
        }
        if (normalized[0]?.key === roomsKey) {
          normalized.shift();
        }
      } else if (isFloorModal) {
        if (normalized[0]?.key === floorsKey) {
          normalized.shift();
        }
      }
      return normalized;
    };

    const repeatableApi = {
      addInstance: (repeatableKey, { parentPath = [], seedValues = {}, instanceId } = {}) => {
        const localPath = toLocalPath(parentPath);
        const instances = entryController.getInstances(repeatableKey, localPath) || [];
        const created = {
          id: instanceId || uuidv7(),
          values: { ...(seedValues || {}) },
          repeatable: {},
        };
        entryController.setInstances(repeatableKey, [...instances, created], localPath);
        return created;
      },
      updateInstance: (repeatableKey, instanceId, updater, parentPath = []) => {
        const localPath = toLocalPath(parentPath);
        const isRoomRootUpdate =
          isRoomModal &&
          repeatableKey === roomsKey &&
          localPath.length === 0 &&
          instanceId === modal.instanceId;

        if (isRoomRootUpdate) {
          const currentRoom = {
            id: modal.instanceId,
            values: entryValues,
            repeatable: entryRepeatable,
          };
          const nextRoom =
            typeof updater === 'function'
              ? updater(cloneDeepSafe(currentRoom))
              : { ...currentRoom, ...updater };

          if (nextRoom && nextRoom.values && typeof setEntryValues === 'function') {
            setEntryValues(nextRoom.values);
          } else if (nextRoom && nextRoom.values) {
            Object.entries(nextRoom.values).forEach(([key, value]) => setEntryValue(key, value));
          }
          return;
        }

        // Use functional update for proper React state batching.
        // This ensures multiple wall updates don't overwrite each other.
        entryController.updateInstance(repeatableKey, instanceId, updater, localPath);
      },
      removeInstance: (repeatableKey, instanceId, parentPath = []) => {
        const localPath = toLocalPath(parentPath);
        const instances = entryController.getInstances(repeatableKey, localPath) || [];
        const next = instances.filter((inst) => inst.id !== instanceId);
        entryController.setInstances(repeatableKey, next, localPath);
      },
      setInstances: (repeatableKey, instances = [], parentPath = []) =>
        entryController.setInstances(repeatableKey, instances, toLocalPath(parentPath)),
      getInstances: (repeatableKey, parentPath = []) =>
        entryController.getInstances(repeatableKey, toLocalPath(parentPath)),
    };

    const scope = {
      floorId: floorId || null,
      roomId: isRoomModal ? modal.instanceId : null,
    };

    const mode = isRoomModal ? 'room-modal' : 'floor-modal';

    return {
      metaEntry,
      repeatableState,
      repeatableApi,
      scope,
      mode,
      floorsKey,
      roomsKey,
      wallsKey,
      section: bpSection,
    };
  }, [
    entryController,
    entryRepeatable,
    entryValues,
    setEntryValue,
    setEntryValues,
    modal.buildingPlanMeta,
    modal.instanceId,
    modal.instanceIndex,
    modal.parentIndices,
    modal.controller,
    modal.modalId,
    modal.parentValues,
    modal.repInfo?.preferredKey,
    modal.schema?.form?.elements,
    modal.mode,
    buildingPlanRevision,
  ]);

  const buildingPlanModalController = useBuildingPlanController({
    sectionDataName: buildingPlanModalContext?.metaEntry?.dataName,
    buildingPlanMeta: modal.buildingPlanMeta,
    repeatableState: buildingPlanModalContext?.repeatableState || {},
    mode: buildingPlanModalContext?.mode || 'parent',
    scope: buildingPlanModalContext?.scope || {},
  });

  const entryElements = modal.repInfo?.field?.elements || [];
  const modalFieldLookup = useMemo(() => buildFieldLookup(entryElements), [entryElements]);
  const {
    sectionTree: modalSectionTree,
    sectionMetadata: modalSectionMetadata,
    fieldToSectionPath: modalFieldToSectionPath,
  } = useMemo(
    () =>
      buildSectionHierarchy(entryElements, resolveRepeatableKey, (field) => {
        if (!field?.data_name) return false;
        if (isBuildingPlanInternalCollection(modal.buildingPlan?.meta, field.data_name))
          return false;
        return Object.prototype.hasOwnProperty.call(entryVisible, field.data_name)
          ? entryVisible[field.data_name] !== false
          : field.visible !== false;
      }),
    [entryElements, entryVisible, resolveRepeatableKey, modal.buildingPlan?.meta]
  );
  const showModalValidationList = entrySubmitCount > 0 && entryValidationSummary?.hasErrors;
  const modalPresentation = useBuildingPlanPresentation();
  const modalValidationIssues = useMemo(
    () =>
      showModalValidationList
        ? formatValidationIssues(
            entryValidationSummary,
            modalFieldLookup,
            modalFieldToSectionPath,
            undefined,
            {
              presentField: modalPresentation.field,
              planFields: new Set(
                (modal.buildingPlan?.meta?.repeatables || []).flatMap((node) =>
                  node.fields.map((entry) => entry.dataName)
                )
              ),
              // The entry's own fields: the dialog's editor knows their row.
              fieldTag: (dataName, instancePath) => {
                const context = modal.buildingPlan;
                if (!context || instancePath.length) return null;
                try {
                  return buildingPlanSideTag(
                    context.editor.fieldState(context.path, dataName),
                    modalPresentation
                  );
                } catch {
                  return null;
                }
              },
            }
          )
        : [],
    [
      entryValidationSummary,
      modalFieldLookup,
      modalFieldToSectionPath,
      showModalValidationList,
      modalPresentation,
      modal.buildingPlan,
    ]
  );
  // A floor entry's problems to fix in the plan (bands 4a): listed first once Save was tried, in
  // the plan's language and units (refusals unit).
  const floorProblems = useMemo(
    () => floorPlanProblems(buildingPlanModalContext, modalPresentation),
    [buildingPlanModalContext, buildingPlanRevision, modalPresentation]
  );
  const modalIssues = useMemo(
    () =>
      entrySubmitCount > 0
        ? [
            ...planProblemIssues(floorProblems),
            ...planRefusalIssues(planRefusals, {
              fieldLookup: modalFieldLookup,
              presentField: modalPresentation.field,
              fieldToSectionPath: modalFieldToSectionPath,
            }),
            ...modalValidationIssues,
          ]
        : modalValidationIssues,
    [
      entrySubmitCount,
      floorProblems,
      planRefusals,
      modalFieldLookup,
      modalPresentation,
      modalFieldToSectionPath,
      modalValidationIssues,
    ]
  );

  // Auto-seed perimeter walls for BuildingPlan rooms inside the modal if missing
  useEffect(() => {
    if (modal.buildingPlan) return;
    if (!modal.buildingPlanMeta || !entryController || !modal.repInfo?.preferredKey) return;
    const wallsInfo = buildPerimeterWallsFromRoomValues(
      modal.buildingPlanMeta,
      modal.repInfo.preferredKey,
      entryValues
    );
    if (!wallsInfo) return;
    const { wallsKey, walls } = wallsInfo;
    const existing = entryController.getInstances(wallsKey, []);
    if (Array.isArray(existing) && existing.length > 0) {
      return;
    }
    if (Array.isArray(walls) && walls.length > 0) {
      entryController.setInstances(wallsKey, walls, []);
    }
  }, [entryController, entryValues, modal.buildingPlanMeta, modal.repInfo?.preferredKey]);

  // Wall geometry updates now rely on legacy canvas/controller behavior; no extra syncing here.
  const modalNavigationSections = useMemo(() => {
    if (!modalSectionTree || modalSectionTree.length === 0) {
      return [];
    }
    return [
      {
        id: MODAL_ROOT_NAV_NODE_ID,
        label: ROOT_NAV_LABEL,
        type: 'Root',
        children: buildNavigationNodes(modalSectionTree),
      },
    ];
  }, [modalSectionTree]);
  const [modalHighlightedSections, setModalHighlightedSections] = useState([
    MODAL_ROOT_NAV_NODE_ID,
  ]);
  const [modalActiveDrilldownPath, setModalActiveDrilldownPath] = useState([]);
  const modalActiveDrilldownSectionId =
    modalActiveDrilldownPath.length > 0
      ? modalActiveDrilldownPath[modalActiveDrilldownPath.length - 1]
      : null;
  const modalSectionRefs = useRef(new Map());
  const modalFieldRefs = useRef(new Map());
  const modalActiveSectionId =
    modalHighlightedSections.length > 0
      ? modalHighlightedSections[modalHighlightedSections.length - 1]
      : MODAL_ROOT_NAV_NODE_ID;
  const setModalHighlightedPath = useCallback((path = []) => {
    const normalizedPath =
      Array.isArray(path) && path.length > 0
        ? [MODAL_ROOT_NAV_NODE_ID, ...path.filter((id) => id && id !== MODAL_ROOT_NAV_NODE_ID)]
        : [MODAL_ROOT_NAV_NODE_ID];
    setModalHighlightedSections(normalizedPath);
  }, []);

  useEffect(() => {
    if (
      modalActiveDrilldownPath.length > 0 &&
      modalActiveDrilldownPath.some((sectionId) => !modalSectionMetadata[sectionId])
    ) {
      setModalActiveDrilldownPath([]);
      setModalHighlightedSections([MODAL_ROOT_NAV_NODE_ID]);
    }
  }, [modalActiveDrilldownPath, modalSectionMetadata]);

  useEffect(() => {
    modalSectionRefs.current = new Map();
    setModalHighlightedPath([MODAL_ROOT_NAV_NODE_ID]);
    setModalActiveDrilldownPath([]);
  }, [modal.modalId, setModalActiveDrilldownPath, setModalHighlightedPath]);

  const registerModalSectionNode = useCallback((sectionId, node) => {
    if (!sectionId) {
      return;
    }
    if (node) {
      modalSectionRefs.current.set(sectionId, node);
    } else {
      modalSectionRefs.current.delete(sectionId);
    }
  }, []);

  const registerModalFieldNode = useCallback((dataName, node) => {
    if (!dataName) {
      return;
    }
    if (node) {
      modalFieldRefs.current.set(dataName, node);
    } else {
      modalFieldRefs.current.delete(dataName);
    }
  }, []);

  const scrollModalSectionIntoView = useCallback((sectionId) => {
    const node = modalSectionRefs.current.get(sectionId);
    if (!node) {
      return false;
    }
    if (typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (typeof node.focus === 'function') {
      try {
        node.focus({ preventScroll: true });
      } catch {
        node.focus();
      }
    }
    return true;
  }, []);

  const focusModalSectionAfterNavigation = useCallback(
    (sectionId) => {
      if (!sectionId || sectionId === MODAL_ROOT_NAV_NODE_ID) {
        return;
      }
      const schedule =
        typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame
          : (cb) => setTimeout(cb, 16);
      schedule(() => {
        if (scrollModalSectionIntoView(sectionId)) {
          return;
        }
        setTimeout(() => {
          scrollModalSectionIntoView(sectionId);
        }, 80);
      });
    },
    [scrollModalSectionIntoView]
  );

  const scrollModalFieldIntoView = useCallback((dataName) => {
    if (!dataName) {
      return false;
    }
    const node = modalFieldRefs.current.get(dataName);
    if (!node) {
      return false;
    }
    if (typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (typeof node.focus === 'function') {
      try {
        node.focus({ preventScroll: true });
      } catch {
        node.focus();
      }
    }
    return true;
  }, []);

  const focusModalFieldByDataName = useCallback(
    (dataName) => {
      if (!dataName) return;
      const schedule =
        typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame
          : (cb) => setTimeout(cb, 16);
      schedule(() => {
        if (scrollModalFieldIntoView(dataName)) {
          return;
        }
        setTimeout(() => {
          scrollModalFieldIntoView(dataName);
        }, 120);
      });
    },
    [scrollModalFieldIntoView]
  );

  const [activeNestedRepeatable, setActiveNestedRepeatable] = useState(null);

  // A plan entry's list (a floor's Rooms, a room's Walls) and its canvas mark each other: the
  // hovered or focused row marks its element, the element selected on the canvas its row.
  const planListKey =
    buildingPlanModalContext && modal.buildingPlan && activeNestedRepeatable
      ? activeNestedRepeatable.repeatableKey
      : null;
  const [planRowHighlight, setPlanRowHighlight] = useState(null);
  const [planMarkedRowId, setPlanMarkedRowId] = useState(null);
  // A list shown on the way to a row (planChainRef) opens with that row marked.
  const planChainMarkRef = useRef(null);
  // The element a dialog opened on the way selects on its canvas: an index path.
  const [planChainSelect, setPlanChainSelect] = useState(null);
  // Once per list shown: run again (StrictMode, in development) it took the mark before the
  // jump's list was on screen (2026-12-13).
  const planListSeen = useRef(undefined);
  useEffect(() => {
    if (planListSeen.current === planListKey) return;
    planListSeen.current = planListKey;
    setPlanRowHighlight(null);
    const pending = planChainMarkRef.current;
    planChainMarkRef.current = null;
    setPlanMarkedRowId(pending?.listKey === planListKey ? pending.rowId : null);
  }, [planListKey]);
  const highlightPlanRow = useCallback(
    (rowId) => {
      const context = modal.buildingPlan;
      if (!rowId || !context || !planListKey) {
        setPlanRowHighlight(null);
        return;
      }
      try {
        const selected = context.editor.resolveRow([
          ...context.path,
          { key: planListKey, id: rowId },
        ]);
        const nodeKey = selected.node.nodeKey;
        setPlanRowHighlight(
          nodeKey === 'rooms'
            ? { collection: 'rooms', id: selected.model.id }
            : buildingPlanEntryHighlight(nodeKey, selected)
        );
      } catch {
        setPlanRowHighlight(null);
      }
    },
    [modal.buildingPlan, planListKey]
  );
  const markPlanRow = useCallback(
    (selection) => {
      const context = modal.buildingPlan;
      const indexPath = selection?.entry?.path;
      if (!context || !planListKey || !Array.isArray(indexPath)) {
        setPlanMarkedRowId(null);
        return;
      }
      let row = context.editor.getRecord();
      const idPath = [];
      for (const part of indexPath) {
        row = row?.repeatable?.[part.key]?.[part.index];
        if (!row) {
          setPlanMarkedRowId(null);
          return;
        }
        idPath.push({ key: part.key, id: row.id });
      }
      const inEntry = context.path.every(
        (part, index) =>
          idPath[index]?.key === (part.key || part.repeatableKey) &&
          idPath[index]?.id === (part.id || part.instanceId)
      );
      // The list's own row, or for an element one level below it (a window under the Walls
      // list), the nearest row the list holds (its wall).
      const listed = inEntry ? idPath[context.path.length] : null;
      // The entry's own element marks none of its rows (a click on nothing in a view-only entry;
      // its pick now stays through updates, 2026-11-26, so nothing reselects it on the way).
      // Without picks a view-only entry selects its element again on every update, which would
      // drop the row marked on the way: it keeps it, as before.
      if (inEntry && !listed && modal.buildingPlanLockedSelection !== true) return;
      setPlanMarkedRowId(listed?.key === planListKey ? listed.id : null);
    },
    [modal.buildingPlan, modal.buildingPlanLockedSelection, planListKey]
  );

  // A dialog opens on its own fields, once: run again (StrictMode runs effects twice in
  // development) it hid the list a jump had just shown, and closing the next level landed on these
  // fields, not that list (2026-12-13).
  const listResetFor = useRef(null);
  useEffect(() => {
    if (listResetFor.current === modal.modalId) return;
    listResetFor.current = modal.modalId;
    setActiveNestedRepeatable(null);
  }, [modal.modalId]);

  const setModalActiveDrilldownForSection = useCallback(
    (sectionId) => {
      const info = sectionId ? modalSectionMetadata[sectionId] : null;
      if (!info) {
        return;
      }
      setModalActiveDrilldownPath(info.drilldownPath);
      setModalHighlightedPath(info.path || []);
    },
    [modalSectionMetadata, setModalActiveDrilldownPath, setModalHighlightedPath]
  );

  const handleModalDrilldownBack = useCallback(() => {
    const sectionId = modalActiveDrilldownSectionId;
    if (!sectionId) {
      setModalActiveDrilldownPath([]);
      setModalHighlightedPath([MODAL_ROOT_NAV_NODE_ID]);
      return;
    }
    const info = modalSectionMetadata[sectionId];
    if (!info) {
      setModalActiveDrilldownPath([]);
      setModalHighlightedPath([MODAL_ROOT_NAV_NODE_ID]);
      return;
    }
    const nextDrilldownPath = info.drilldownPath.slice(0, -1);
    setModalActiveDrilldownPath(nextDrilldownPath);
    const nextHighlightPath =
      info.path && info.path.length > 1 ? info.path.slice(0, -1) : [MODAL_ROOT_NAV_NODE_ID];
    setModalHighlightedPath(nextHighlightPath);
    const parentSectionId =
      info.path && info.path.length > 1 ? info.path[info.path.length - 2] : null;
    if (parentSectionId) {
      focusModalSectionAfterNavigation(parentSectionId);
    }
  }, [
    focusModalSectionAfterNavigation,
    modalActiveDrilldownSectionId,
    modalSectionMetadata,
    setModalActiveDrilldownPath,
    setModalHighlightedPath,
  ]);

  const handleEnterNestedRepeatable = useCallback(
    (config = {}) => {
      const { field, repeatableKey, contextPath = [], sectionId, highlightPath } = config;
      if (!field || !repeatableKey) {
        return;
      }
      const metadata = sectionId ? modalSectionMetadata[sectionId] : null;
      const nextHighlightPath = highlightPath || metadata?.path || [];
      setModalHighlightedPath(nextHighlightPath);
      setModalActiveDrilldownPath([]);
      setActiveNestedRepeatable({
        field,
        repeatableKey,
        contextPath,
        sectionId,
      });
    },
    [modalSectionMetadata, setModalActiveDrilldownPath, setModalHighlightedPath]
  );

  const handleExitNestedRepeatable = useCallback(() => {
    setActiveNestedRepeatable(null);
    setModalHighlightedPath([MODAL_ROOT_NAV_NODE_ID]);
    setModalActiveDrilldownPath([]);
  }, [setModalActiveDrilldownPath, setModalHighlightedPath]);

  // Opening a row below this dialog (2026-11-22; also from this dialog's canvas since DL1,
  // 2026-12-01): it shows the list that holds the next row, as a click on that list would, with
  // the row selected on the canvas and marked in the list.
  // One of this dialog's lists, shown as a click on it in the navigation does.
  const showNestedList = (key) => {
    const info = Object.values(modalSectionMetadata).find(
      (entry) =>
        entry.type === 'RepeatableSection' &&
        (entry.repeatableKey || resolveRepeatableKey(entry.field)) === key
    );
    if (!info?.field) return false;
    handleEnterNestedRepeatable({
      field: info.field,
      repeatableKey: key,
      contextPath: info.repeatableParentPath || [],
      sectionId: info.id,
      highlightPath: info.path || [],
    });
    return true;
  };
  planChainRef.current = (next, indexPath) => {
    planChainMarkRef.current = { listKey: next.key, rowId: next.id };
    if (!showNestedList(next.key)) {
      planChainMarkRef.current = null;
      return;
    }
    setPlanChainSelect(indexPath);
  };

  // Opened on the way to a row (the plan page, a validation issue, a level of a chain): this
  // dialog opens the next level, which carries on. After the reset of the list on open above.
  const initialPlanFocus = useRef(null);
  useEffect(() => {
    if (
      !modal.buildingPlanFocusPath ||
      !buildingPlanModalContext ||
      initialPlanFocus.current === modal.modalId
    )
      return;
    initialPlanFocus.current = modal.modalId;
    // Opened for a validation issue: the last row focuses the issue's field.
    buildingPlanModalContext.repeatableApi.focusRow?.(modal.buildingPlanFocusPath, {
      validationFocus: modal.buildingPlanFocusIssue || null,
      view: modal.buildingPlanView || null,
    });
  }, [
    modal.modalId,
    modal.buildingPlanFocusPath,
    modal.buildingPlanFocusIssue,
    buildingPlanModalContext,
  ]);

  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const discardDialogRef = useRef(null);
  const discardCancelButtonRef = useRef(null);
  const discardDialogActive = discardDialogVisible && typeof document !== 'undefined';
  useFocusTrap(discardDialogActive, discardDialogRef, { initialFocusRef: discardCancelButtonRef });

  const openDiscardDialog = useCallback(() => {
    setDiscardDialogVisible(true);
  }, []);

  // Asked on the way up a header path (useDialogStepUp): keeping the changes stops there.
  const stepUpAskedRef = useRef(false);
  const closeDiscardDialog = useCallback(() => {
    setDiscardDialogVisible(false);
    if (stepUpAskedRef.current) onStepUpEnd?.();
    stepUpAskedRef.current = false;
  }, [onStepUpEnd]);

  const confirmDiscard = useCallback(async () => {
    setDiscardDialogVisible(false);
    const asked = stepUpAskedRef.current;
    stepUpAskedRef.current = false;
    if (!(await cancelEntry()) && asked) onStepUpEnd?.();
  }, [cancelEntry, onStepUpEnd]);

  const handleCancelRequest = useCallback(() => {
    if (activeNestedRepeatable) {
      handleExitNestedRepeatable();
      return;
    }
    if (!hasEntryChanges) {
      cancelEntry();
      return;
    }
    openDiscardDialog();
  }, [
    activeNestedRepeatable,
    handleExitNestedRepeatable,
    hasEntryChanges,
    modal,
    onCancel,
    openDiscardDialog,
    cancelEntry,
  ]);

  // A part of a header path pressed (2026-11-22): above its level this dialog closes as Back
  // then Cancel would; at its level it shows the list asked for, or its own page.
  useDialogStepUp({
    stepUp,
    isTop: isTopModal,
    index: modal.stackIndex,
    close: async () => {
      if (activeNestedRepeatable) handleExitNestedRepeatable();
      if (hasEntryChanges) {
        stepUpAskedRef.current = true;
        openDiscardDialog();
        return;
      }
      if (!(await cancelEntry())) onStepUpEnd?.();
    },
    land: (list) => {
      if (list) showNestedList(list);
      else if (activeNestedRepeatable) handleExitNestedRepeatable();
      onStepUpEnd?.();
    },
  });

  const repeatableMetadataFields = useMemo(
    () => createTimestampMetadataFields(`repeatable_${modal.modalId}`),
    [modal.modalId]
  );

  // A plan entry's form sits in a narrow column beside the canvas (plan-entry-layout).
  const planEntryLabels = buildingPlanModalContext ? 'top' : null;
  const repeatableMetadataSection = useMemo(() => {
    if (modalActiveDrilldownPath.length > 0) {
      return null;
    }

    const metadataFields = repeatableMetadataFields.map((field) => {
      const fieldValue = entryTimestamps[field.data_name] || null;
      return (
        <FieldRenderer
          key={field.key || field.data_name}
          field={field}
          value={fieldValue}
          readOnly
          required={false}
          error={null}
          showError={false}
          // Plan entries put the form in a narrow column: labels go on top there.
          labelPosition={planEntryLabels || labelPosition}
          labelWidthPercent={labelWidthPercent}
        />
      );
    });

    return (
      <section
        className={`${styles.recordMetadataSection} ${styles.recordMetadata}`}
        aria-label="Record Metadata"
      >
        <h3 className={styles.sectionHeader}>Record Metadata</h3>
        <div className={styles.recordMetadataFields}>{metadataFields}</div>
      </section>
    );
  }, [
    entryTimestamps,
    labelPosition,
    planEntryLabels,
    labelWidthPercent,
    modalActiveDrilldownPath.length,
    repeatableMetadataFields,
  ]);

  const handleSave = useCallback(async () => {
    if (isEntryReadOnly) return;
    await pendingPlanCompletion.current;
    const completion = await completePlanRow(null, true);
    if (completion && !['applied', 'unchanged'].includes(completion.status)) {
      // A field the plan can't take yet (a required one cleared, an invalid number): the form's
      // own validation says why, so the attempt counts and its errors show (hand test
      // 2026-11-22: Save did nothing, and showed nothing).
      // A value the form rejects ('invalid') or the plan refused ('conflict'): stopped.
      if (['invalid', 'conflict'].includes(completion.status)) {
        setEntrySubmitCount((count) => count + 1);
        failSave();
      }
      return;
    }
    setEntrySubmitCount((count) => count + 1);
    // Problems to fix in the plan (bands 4a) keep a floor entry open; read after its values.
    if (floorPlanProblems(buildingPlanModalContext, modalPresentation).length) {
      submissionReporter.blocked('Row save');
      failSave();
      return;
    }
    if (rowEvents.record || rowEvents.lifecycle) {
      const closeTarget = rowEvents.captureClose();
      let stage = 'preparation';
      try {
        const prepared = await rowEvents.prepare('submit');
        submissionReporter.result('Row save', stage, prepared);
        if (!prepared.eligible && prepared.validationSummary?.hasErrors) failSave();
        if (prepared.eligible) {
          stage = 'row acceptance';
          await onSave(modal, prepared.payload, closeTarget);
        }
      } catch (error) {
        submissionReporter.failure('Row save', stage, error);
      }
      return;
    }
    const validationSummary = entryValidationSummary;
    if (validationSummary?.hasErrors) {
      submissionReporter.blocked('Row save');
      failSave();
      return;
    }
    const submissionTimestamp = new Date().toISOString();
    touchEntryUpdatedAt(submissionTimestamp);
    const timestampSnapshot = {
      ...entryTimestampsRef.current,
      updated_at_client: submissionTimestamp,
    };
    onSave(modal, {
      id: modal.instanceId,
      values: cloneDeepSafe(entryValues),
      repeatable: cloneDeepSafe(entryRepeatable),
      created_at_client: timestampSnapshot?.created_at_client ?? null,
      updated_at_client: timestampSnapshot?.updated_at_client ?? null,
      created_at_server: timestampSnapshot?.created_at_server ?? null,
      updated_at_server: timestampSnapshot?.updated_at_server ?? null,
    });
  }, [
    buildingPlanModalContext,
    failSave,
    entryRepeatable,
    entryTimestampsRef,
    entryValidationSummary,
    entryValues,
    modal,
    onSave,
    touchEntryUpdatedAt,
    rowEvents.lifecycle,
    rowEvents.prepare,
    rowEvents.captureClose,
    rowEvents.record,
    submissionReporter,
    isEntryReadOnly,
  ]);

  const handleModalNavigate = useCallback(
    (sectionId) => {
      if (sectionId === MODAL_ROOT_NAV_NODE_ID) {
        handleExitNestedRepeatable();
        setModalHighlightedPath([MODAL_ROOT_NAV_NODE_ID]);
        setModalActiveDrilldownPath([]);
        return;
      }
      const info = modalSectionMetadata[sectionId];
      if (!info) {
        return;
      }

      if (info.type === 'RepeatableSection') {
        const field = info.field;
        const repeatableKey = info.repeatableKey || resolveRepeatableKey(field);
        if (!field || !repeatableKey) {
          return;
        }
        setModalActiveDrilldownPath([]);
        handleEnterNestedRepeatable({
          field,
          repeatableKey,
          contextPath: info.repeatableParentPath || [],
          sectionId: info.id,
          highlightPath: info.path || [],
        });
        return;
      }

      if (info.display === 'drilldown') {
        setModalActiveDrilldownForSection(sectionId);
      } else {
        setModalActiveDrilldownPath(info.drilldownPath);
        setModalHighlightedPath(info.path || []);
      }
      if (activeNestedRepeatable) {
        handleExitNestedRepeatable();
        setTimeout(() => {
          scrollModalSectionIntoView(sectionId);
        }, 0);
      } else {
        scrollModalSectionIntoView(sectionId);
      }
    },
    [
      modalSectionMetadata,
      resolveRepeatableKey,
      handleEnterNestedRepeatable,
      activeNestedRepeatable,
      handleExitNestedRepeatable,
      scrollModalSectionIntoView,
      setModalHighlightedPath,
      setModalActiveDrilldownForSection,
      setModalActiveDrilldownPath,
    ]
  );

  const handleModalFieldFocus = useCallback(
    (fieldDataName) => {
      const sectionPath = modalFieldToSectionPath[fieldDataName];
      setModalHighlightedPath(sectionPath || []);
    },
    [modalFieldToSectionPath, setModalHighlightedPath]
  );

  const navigateModalToSection = useCallback(
    (sectionPath = []) => {
      if (!Array.isArray(sectionPath) || sectionPath.length === 0) {
        return;
      }
      const targetSectionId = sectionPath[sectionPath.length - 1];
      if (!targetSectionId || targetSectionId === MODAL_ROOT_NAV_NODE_ID) {
        return;
      }
      const sectionInfo = modalSectionMetadata[targetSectionId];
      if (!sectionInfo) {
        return;
      }
      setModalActiveDrilldownPath(sectionInfo.drilldownPath);
      setModalHighlightedPath(sectionPath);
      focusModalSectionAfterNavigation(targetSectionId);
    },
    [
      focusModalSectionAfterNavigation,
      modalSectionMetadata,
      setModalActiveDrilldownPath,
      setModalHighlightedPath,
    ]
  );

  const handleModalValidationIssueSelect = useCallback(
    (issue) => {
      // A problem in the plan (bands 4a): its element selected on the canvas.
      if (issue?.planProblem?.paths?.length) setPlanChainSelect([...issue.planProblem.paths[0]]);
      if (!issue || !issue.fieldName) {
        return;
      }
      if (Array.isArray(issue.sectionPath) && issue.sectionPath.length > 0) {
        navigateModalToSection(issue.sectionPath);
      }
      focusModalFieldByDataName(issue.fieldName);
    },
    [focusModalFieldByDataName, navigateModalToSection]
  );
  useEffect(() => {
    if (modal.validationFocus?.fieldName)
      focusModalFieldByDataName(modal.validationFocus.fieldName);
  }, [modal.validationFocus, focusModalFieldByDataName]);

  const handleNestedAdd = useCallback(
    (field, repeatableKey, parentPath = []) => {
      const initialInstance = buildDefaultRoomInstance(modal.buildingPlanMeta, repeatableKey);
      openNestedModal(
        {
          repeatableKey,
          field,
          sectionId: field?.data_name || field?.key || repeatableKey,
          label: field?.label || 'Repeatable Section',
          description: field?.description || '',
          parentPath,
          mode: 'create',
          schema: modal.schema,
          engineOptions: modal.engineOptions,
          parentValues: entryController.buildParentValues(parentPath),
          initialInstance,
        },
        entryController
      );
    },
    [entryController, modal.buildingPlanMeta, modal.engineOptions, modal.schema, openNestedModal]
  );

  const handleNestedEdit = useCallback(
    (field, repeatableKey, instanceId, parentPath = []) => {
      const existing = entryController.getInstance(repeatableKey, instanceId, parentPath);
      if (!existing) {
        return;
      }
      openNestedModal(
        {
          repeatableKey,
          field,
          sectionId: field?.data_name || field?.key || repeatableKey,
          label: field?.label || 'Repeatable Section',
          description: field?.description || '',
          parentPath,
          mode: 'edit',
          schema: modal.schema,
          parentReadOnly: isEntryReadOnly,
          engineOptions: modal.engineOptions,
          parentValues: entryController.buildParentValues(parentPath),
          instanceId,
          initialInstance: cloneDeepSafe(existing),
        },
        entryController
      );
    },
    [entryController, modal.engineOptions, modal.schema, openNestedModal, isEntryReadOnly]
  );

  const handleNestedRemove = useCallback(
    async (repeatableKey, instanceId, parentPath = []) => {
      const instances = entryController.getInstances(repeatableKey, parentPath);
      const next = instances.filter((instance) => instance.id !== instanceId);
      if (modal.buildingPlan) {
        const { editor, path, scopeId } = modal.buildingPlan;
        const targetPath = [...path, ...parentPath, { key: repeatableKey, id: instanceId }];
        const result = await settleBuildingPlanQuestions(
          editor,
          editor.removeRow(targetPath, { scopeId }),
          modal.engineOptions?.onMessageBox
        );
        if (result.status !== 'applied') {
          setBuildingPlanIssues(result.issues);
          return;
        }
        if (result.issues.length) {
          setBuildingPlanIssues(result.issues);
          return;
        }
      } else entryController.setInstances(repeatableKey, next, parentPath);
      if (rowEvents.lifecycle)
        entryController.eventDispatch?.(
          'change',
          repeatableChangeMetadata(
            entryController,
            repeatableKey,
            instanceId,
            parentPath,
            'remove',
            instances.findIndex((row) => row.id === instanceId)
          ),
          entryRepeatableMetadata.byPreferredKey?.get(repeatableKey)?.field?.data_name
        );
    },
    [entryController, rowEvents.lifecycle, entryRepeatableMetadata]
  );

  const triggerNestedAdd = useCallback(() => {
    if (!activeNestedRepeatable) {
      return;
    }
    const { field, repeatableKey, contextPath = [] } = activeNestedRepeatable;
    handleNestedAdd(field, repeatableKey, contextPath);
  }, [activeNestedRepeatable, handleNestedAdd]);

  const triggerNestedEdit = useCallback(
    (instanceId) => {
      if (!activeNestedRepeatable) {
        return;
      }
      const { field, repeatableKey, contextPath = [] } = activeNestedRepeatable;
      handleNestedEdit(field, repeatableKey, instanceId, contextPath);
    },
    [activeNestedRepeatable, handleNestedEdit]
  );

  const triggerNestedRemove = useCallback(
    (instanceId) => {
      if (!activeNestedRepeatable) {
        return;
      }
      const { repeatableKey, contextPath = [] } = activeNestedRepeatable;
      handleNestedRemove(repeatableKey, instanceId, contextPath);
    },
    [activeNestedRepeatable, handleNestedRemove]
  );

  const readOnly = isEntryReadOnly;
  const nestedListActive = Boolean(activeNestedRepeatable);
  const modalDrilldownActive = modalActiveDrilldownPath.length > 0;
  const modalTitle = activeNestedRepeatable?.field?.label || modal.label || 'Repeatable Entry';
  const modalTitleDescriptor = modalTitleDatasets.byRepeatableKey.get(modal.repeatableKey) || null;
  // A plan entry's header reads like its list row ("Upper floor 2": a floor's number with it).
  const modalRecordTitle =
    (modal.buildingPlanMeta &&
      buildingPlanRowTitle({
        metadata: modal.buildingPlanMeta,
        repeatableKey: modal.repeatableKey,
        row: { values: entryValues },
      })) ||
    resolveDatasetRowTitle(modalTitleDescriptor, entryValues) ||
    `${modal.label || 'Entry'} ${(modal.instanceIndex ?? 0) + 1}`;
  useEffect(() => {
    onRecordTitle?.(modal.modalId, modalRecordTitle);
  }, [onRecordTitle, modal.modalId, modalRecordTitle]);
  // Where this dialog is: the lists and rows under it, then its own list (or its row and the
  // list it shows), in place of the list's label alone.
  const modalPathParts = dialogPathParts({
    above: pathAbove,
    list: modal.label || modalTitle,
    listKey: modal.repeatableKey,
    row: modalRecordTitle,
    nestedList: activeNestedRepeatable?.field?.label || null,
  });
  // Always shown, as on the root (see showNavigationPanel).
  const showModalNavigationPanel = true;

  const modalLeftAction = nestedListActive
    ? {
        id: 'back',
        label: 'Back',
        icon: ChevronLeft,
        onClick: handleExitNestedRepeatable,
        shortcutLabel: getAltShortcutLabel('b'),
      }
    : modalDrilldownActive
      ? {
          id: 'drilldown-back',
          label: 'Back',
          icon: ChevronLeft,
          onClick: handleModalDrilldownBack,
          shortcutLabel: getAltShortcutLabel('b'),
        }
      : {
          id: 'cancel',
          label: 'Cancel',
          icon: XCircle,
          onClick: handleCancelRequest,
          shortcutLabel: getAltShortcutLabel('q'),
        };

  let modalRightAction = null;
  const modalPrimaryActionsAllowed = showPrimaryActionsInViewMode || !readOnly;

  if (modalPrimaryActionsAllowed && nestedListActive) {
    modalRightAction = {
      id: 'add',
      label: 'Add',
      icon: Plus,
      onClick: readOnly ? undefined : triggerNestedAdd,
      shortcutLabel: getAltShortcutLabel('a'),
      variant: 'primary',
      disabled: readOnly,
    };
  } else if (modalPrimaryActionsAllowed && !modalDrilldownActive) {
    const saveFailed = entryFailedSaves > 0 && modalIssues.length > 0;
    modalRightAction = {
      id: 'save',
      label: 'Save',
      icon: saveFailed ? CircleAlert : Save,
      failed: saveFailed,
      onClick: readOnly ? undefined : handleSave,
      shortcutLabel: getAltShortcutLabel('s'),
      variant: 'primary',
      disabled: readOnly,
    };
  }

  const modalSecondaryRightAction =
    !parentReadOnly && (allowEditToggle || readOnlyEditToggleDisabledReason) && isEntryReadOnly
      ? {
          id: 'modal-enter-edit-mode',
          label: 'Edit',
          icon: Pencil,
          onClick: readOnlyEditToggleDisabledReason ? undefined : enterEntryEditMode,
          disabled: Boolean(readOnlyEditToggleDisabledReason),
          title: readOnlyEditToggleDisabledReason || undefined,
          shortcutLabel: getAltShortcutLabel('m'),
          variant: 'edit',
        }
      : null;

  const ownerDocument =
    typeof window !== 'undefined' && window.document ? window.document : undefined;

  useLayoutEffect(() => {
    if (!ownerDocument || !isTopModal) {
      return undefined;
    }

    const isPlainAlt = (event) =>
      event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

    const matchesKey = (event, code, fallbackKey) => {
      const eventCode = typeof event.code === 'string' ? event.code : '';
      if (eventCode) {
        return eventCode === code;
      }
      if (!fallbackKey) {
        return false;
      }
      const normalizedKey = typeof event.key === 'string' ? event.key.toLowerCase() : '';
      return normalizedKey === fallbackKey;
    };

    const haltEvent = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') {
        event.stopImmediatePropagation();
      }
    };

    const handleKeyDown = (event) => {
      // An open dropdown handles its own keys (Escape closes it, not the form).
      if (event.defaultPrevented || isRemoveEntryDialogEvent(event) || isOpenDropdownEvent(event)) {
        return;
      }

      const plainAlt = isPlainAlt(event);

      if (discardDialogVisible) {
        if (plainAlt && matchesKey(event, 'KeyQ', 'q')) {
          haltEvent(event);
          closeDiscardDialog();
          return;
        }
        if (plainAlt && matchesKey(event, 'KeyY', 'y')) {
          haltEvent(event);
          confirmDiscard();
          return;
        }
        if (event.key === 'Escape') {
          haltEvent(event);
        }
        return;
      }

      if (event.key === 'Escape') {
        haltEvent(event);
        return;
      }

      if (!plainAlt) {
        return;
      }

      if (matchesKey(event, 'KeyQ', 'q')) {
        haltEvent(event);
        if (!nestedListActive) {
          handleCancelRequest();
        }
        return;
      }
      if (matchesKey(event, 'KeyB', 'b')) {
        if (nestedListActive) {
          haltEvent(event);
          handleExitNestedRepeatable();
          return;
        }
        if (modalDrilldownActive) {
          haltEvent(event);
          handleModalDrilldownBack();
          return;
        }
      }
      if (
        matchesKey(event, 'KeyM', 'm') &&
        modalSecondaryRightAction &&
        modalSecondaryRightAction.id === 'modal-enter-edit-mode' &&
        !modalSecondaryRightAction.disabled
      ) {
        haltEvent(event);
        if (typeof modalSecondaryRightAction.onClick === 'function') {
          modalSecondaryRightAction.onClick();
        }
        return;
      }
      if (
        matchesKey(event, 'KeyA', 'a') &&
        modalRightAction &&
        modalRightAction.id === 'add' &&
        !modalRightAction.disabled
      ) {
        haltEvent(event);
        if (typeof modalRightAction.onClick === 'function') {
          modalRightAction.onClick();
        }
        return;
      }
      if (
        matchesKey(event, 'KeyS', 's') &&
        modalRightAction &&
        modalRightAction.id === 'save' &&
        !modalRightAction.disabled
      ) {
        haltEvent(event);
        if (typeof modalRightAction.onClick === 'function') {
          modalRightAction.onClick();
        }
      }
    };

    ownerDocument.addEventListener('keydown', handleKeyDown, true);
    return () => {
      ownerDocument.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [
    ownerDocument,
    closeDiscardDialog,
    confirmDiscard,
    discardDialogVisible,
    handleCancelRequest,
    handleExitNestedRepeatable,
    handleModalDrilldownBack,
    nestedListActive,
    modalDrilldownActive,
    isTopModal,
    modalRightAction,
    modalSecondaryRightAction,
  ]);

  const nestedRepeatableInstances = activeNestedRepeatable
    ? entryController.getInstances(
        activeNestedRepeatable.repeatableKey,
        activeNestedRepeatable.contextPath || []
      )
    : null;

  const renderHeaderActionButtons = (actions, position) => {
    const slotClass =
      position === 'right'
        ? `${styles.repeatableModalHeaderSlot} ${styles.repeatableModalHeaderSlotRight}`
        : styles.repeatableModalHeaderSlot;
    const items = Array.isArray(actions) ? actions.filter(Boolean) : actions ? [actions] : [];
    return (
      <div className={slotClass} aria-hidden={items.length === 0 ? 'true' : undefined}>
        {items.map((action) => {
          const IconComponent = action.icon;
          const disabled = Boolean(action.disabled) || !isTopModal;
          return (
            <span
              key={action.id || action.label}
              title={action.title || undefined}
              style={{ display: 'inline-flex' }}
            >
              <button
                type="button"
                className={styles.formNameActionButton}
                data-variant={action.variant || 'ghost'}
                data-action={action.id}
                data-failed={action.failed ? 'true' : undefined}
                onClick={disabled ? undefined : action.onClick}
                disabled={disabled}
              >
                {IconComponent && (
                  <span className={styles.formNameActionIcon} aria-hidden="true">
                    <IconComponent size={16} strokeWidth={1.8} />
                  </span>
                )}
                <span className={styles.formNameActionLabel}>
                  <span>{action.label}</span>
                  {action.shortcutLabel ? (
                    <span className={styles.shortcutBadge} aria-hidden="true">
                      {action.shortcutLabel}
                    </span>
                  ) : null}
                </span>
              </button>
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div
        ref={warnIfOverlayConfined}
        className={styles.repeatableModalOverlay}
        style={{ zIndex: 60 + (modal.stackIndex || 0) * 2 }}
      >
        <div
          className={`${styles.repeatableModal} ${
            buildingPlanModalContext ? planEntry.dialog : ''
          } ${themeClass}`}
          style={repeatableModalStyle}
          role="dialog"
          aria-modal={isTopModal ? 'true' : undefined}
          aria-label={modalTitle}
        >
          {/* An entry with a canvas shows them in its status line (wall beams, 2026-11-24). */}
          {buildingPlanIssues.length > 0 && !buildingPlanModalContext && (
            <div role="status" className={styles.buildingPlanConflict}>
              {buildingPlanIssueMessages(buildingPlanIssues).join(' ')}
            </div>
          )}
          <div className={`${styles.repeatableModalHeader} ${styles.headerSection} ${themeClass}`}>
            <div className={styles.repeatableModalHeaderTopRow}>
              {renderHeaderActionButtons(modalLeftAction, 'left')}
              <div className={styles.repeatableModalTitle}>
                <DialogPath
                  parts={modalPathParts}
                  className={styles.formNameTitleText}
                  onSelect={onStepUp}
                />
                <ModePill mode={isEntryReadOnly ? 'readonly' : 'edit'} />
              </div>
              {renderHeaderActionButtons([modalSecondaryRightAction, modalRightAction], 'right')}
            </div>
            {/* Kept while one of its lists shows, as the form's own header keeps it: the
                panels below don't move (2026-12-01). */}
            <div className={styles.repeatableModalSummaryRow}>
              <RecordSummary
                title={modalRecordTitle}
                statusInfo={recordStatusInfo}
                ariaLabel="Repeatable entry summary"
                className={styles.repeatableModalSummaryCard}
              />
            </div>
          </div>
          <div
            className={`${styles.repeatableModalBody} ${
              buildingPlanModalContext ? planEntry.body : ''
            }`}
          >
            <div
              className={`${styles.repeatableModalContent} ${
                buildingPlanModalContext ? planEntry.content : ''
              }`}
            >
              {showModalNavigationPanel && (
                <div className={styles.repeatableModalNavigation}>
                  <NavigationTree
                    sections={modalNavigationSections}
                    highlightedSections={modalHighlightedSections}
                    activeSectionId={modalActiveSectionId}
                    onNavigate={handleModalNavigate}
                    validationIssues={modalIssues}
                    failedAttempt={entryFailedSaves}
                    validationEnabled={entrySubmitCount > 0}
                    onSelectValidationIssue={handleModalValidationIssueSelect}
                    forceRender
                  />
                </div>
              )}
              {buildingPlanModalContext && (
                // Plan entries: the canvas between navigation and the form (plan-entry-layout).
                <div className={planEntry.canvasColumn}>
                  <BuildingPlanCanvasHost
                    section={
                      buildingPlanModalContext.section || {
                        data_name:
                          buildingPlanModalContext.metaEntry?.dataName ||
                          buildingPlanModalContext.metaEntry?.key,
                        label: modal.label || 'Building Plan',
                        elements: [],
                      }
                    }
                    buildingPlanMeta={modal.buildingPlanMeta}
                    repeatableState={buildingPlanModalContext.repeatableState}
                    repeatableApi={buildingPlanModalContext.repeatableApi}
                    mode={buildingPlanModalContext.mode}
                    scope={buildingPlanModalContext.scope}
                    toolbarState={buildingPlanModalController?.toolbarState}
                    readOnly={readOnly}
                    lockedSelection={modal.buildingPlanLockedSelection === true}
                    windowSwing={modal.buildingPlanWindowSwing === true}
                    viewOnly={buildingPlanModalContext.viewOnly === true}
                    initialView={modal.buildingPlanView || null}
                    highlight={planRowHighlight || buildingPlanModalContext.highlight || null}
                    focus={buildingPlanModalContext.highlight || null}
                    onSelectElement={planListKey ? markPlanRow : undefined}
                    select={planChainSelect}
                    findingScope={buildingPlanModalContext.findingScope || null}
                    issues={buildingPlanIssues}
                  />
                </div>
              )}
              <div className={styles.repeatableModalFormColumn}>
                {nestedListActive ? (
                  <RepeatableSectionList
                    key={activeNestedRepeatable.repeatableKey}
                    field={activeNestedRepeatable.field}
                    titleDescriptor={
                      modalTitleDatasets.byRepeatableKey.get(
                        activeNestedRepeatable.repeatableKey
                      ) || null
                    }
                    rowTitle={(row) =>
                      buildingPlanRowTitle({
                        metadata: modalPlanMetadata,
                        repeatableKey: activeNestedRepeatable.repeatableKey,
                        row,
                      })
                    }
                    instances={nestedRepeatableInstances || []}
                    readOnly={readOnly}
                    variant="drilldown"
                    onAdd={triggerNestedAdd}
                    onEdit={triggerNestedEdit}
                    onRemove={triggerNestedRemove}
                    onHighlightRow={planListKey ? highlightPlanRow : undefined}
                    markedRowId={planListKey ? planMarkedRowId : null}
                  />
                ) : (
                  <>
                    {repeatableMetadataSection}
                    {buildingPlanModalContext ? (
                      <div className={styles.repeatableModalPlanFormColumn}>
                        <RepeatableEntryForm
                          elements={modal.repInfo?.field?.elements || []}
                          contextPath={[]}
                          state={{
                            values: entryValues,
                            visible: entryVisible,
                            required: entryRequired,
                            read_only: entryReadOnlyState,
                            errors: withPlanRefusals(entryErrors, planRefusals),
                            refused: planRefusals,
                          }}
                          setValue={setEntryValue}
                          engineStore={entryEngineStore}
                          engineStoreMode={entryEngineStoreMode}
                          labelPosition={planEntryLabels}
                          labelWidthPercent={labelWidthPercent}
                          controller={entryController}
                          onAddRepeatable={handleNestedAdd}
                          onEditRepeatable={handleNestedEdit}
                          onRemoveRepeatable={handleNestedRemove}
                          resolveRepeatableKey={resolveRepeatableKey}
                          readOnly={readOnly}
                          onEnterRepeatable={handleEnterNestedRepeatable}
                          registerSectionNode={registerModalSectionNode}
                          onFieldFocus={handleModalFieldFocus}
                          highlightedSections={modalHighlightedSections}
                          submitCount={entrySubmitCount}
                          registerFieldNode={registerModalFieldNode}
                          sectionMetadata={modalSectionMetadata}
                          activeDrilldownPath={modalActiveDrilldownPath}
                          activeDrilldownSectionId={modalActiveDrilldownSectionId}
                          activateDrilldownSection={setModalActiveDrilldownForSection}
                          focusSection={focusModalSectionAfterNavigation}
                        />
                      </div>
                    ) : (
                      <RepeatableEntryForm
                        elements={modal.repInfo?.field?.elements || []}
                        contextPath={[]}
                        state={{
                          values: entryValues,
                          visible: entryVisible,
                          required: entryRequired,
                          read_only: entryReadOnlyState,
                          errors: entryErrors,
                        }}
                        setValue={setEntryValue}
                        engineStore={entryEngineStore}
                        engineStoreMode={entryEngineStoreMode}
                        labelPosition={labelPosition}
                        labelWidthPercent={labelWidthPercent}
                        controller={entryController}
                        onAddRepeatable={handleNestedAdd}
                        onEditRepeatable={handleNestedEdit}
                        onRemoveRepeatable={handleNestedRemove}
                        resolveRepeatableKey={resolveRepeatableKey}
                        readOnly={readOnly}
                        onEnterRepeatable={handleEnterNestedRepeatable}
                        registerSectionNode={registerModalSectionNode}
                        onFieldFocus={handleModalFieldFocus}
                        highlightedSections={modalHighlightedSections}
                        submitCount={entrySubmitCount}
                        registerFieldNode={registerModalFieldNode}
                        sectionMetadata={modalSectionMetadata}
                        activeDrilldownPath={modalActiveDrilldownPath}
                        activeDrilldownSectionId={modalActiveDrilldownSectionId}
                        activateDrilldownSection={setModalActiveDrilldownForSection}
                        focusSection={focusModalSectionAfterNavigation}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {discardDialogVisible && typeof document !== 'undefined' && (
        <div
          className={styles.alertOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="form0-react-repeatable-discard-title"
          aria-describedby="form0-react-repeatable-discard-message"
          style={{ zIndex: 70 + (modal.stackIndex || 0) * 2 }}
        >
          <div
            className={`${styles.alertDialog} ${themeClass}`}
            ref={discardDialogRef}
            tabIndex={-1}
          >
            <h3 id="form0-react-repeatable-discard-title" className={styles.alertTitle}>
              This record has unsaved changes
            </h3>
            <p id="form0-react-repeatable-discard-message" className={styles.alertMessage}>
              Are you sure you want to discard any changes?
            </p>
            <div className={styles.confirmDialogActions}>
              <button
                type="button"
                className={styles.confirmSecondaryButton}
                ref={discardCancelButtonRef}
                onClick={closeDiscardDialog}
              >
                Cancel
                <span className={styles.shortcutBadge} aria-hidden="true">
                  {getAltShortcutLabel('q')}
                </span>
              </button>
              <button
                type="button"
                className={styles.confirmPrimaryButton}
                onClick={confirmDiscard}
              >
                Yes, discard
                <span className={styles.shortcutBadge} aria-hidden="true">
                  {getAltShortcutLabel('y')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RepeatableEntryForm({
  elements,
  contextPath,
  state,
  setValue,
  engineStore = null,
  engineStoreMode = 'snapshot',
  labelPosition,
  labelWidthPercent,
  controller,
  onAddRepeatable,
  onEditRepeatable,
  onRemoveRepeatable,
  resolveRepeatableKey,
  readOnly,
  onEnterRepeatable = () => {},
  registerSectionNode,
  onFieldFocus,
  highlightedSections,
  sectionMetadata = {},
  activeDrilldownPath = [],
  activeDrilldownSectionId = null,
  activateDrilldownSection = () => {},
  focusSection = () => {},
  parentSectionPath = [],
  parentSectionLabels = [],
  submitCount = 0,
  registerFieldNode = () => {},
}) {
  // The plan's words for its fields' tags and sources, in its language.
  const presentation = useBuildingPlanPresentation();
  if (!Array.isArray(elements) || elements.length === 0) {
    return null;
  }

  const hasActiveDrilldown = Array.isArray(activeDrilldownPath) && activeDrilldownPath.length > 0;
  const activeDrilldownFullPath =
    activeDrilldownSectionId && sectionMetadata[activeDrilldownSectionId]
      ? sectionMetadata[activeDrilldownSectionId].path || []
      : [];

  return elements.map((field) => {
    if (!field) {
      return null;
    }
    if (isBuildingPlanInternalCollection(controller?.buildingPlan?.meta, field.data_name))
      return null;
    if (field.data_name) {
      const resolvedVisible = Object.prototype.hasOwnProperty.call(
        state.visible || {},
        field.data_name
      )
        ? state.visible[field.data_name] !== false
        : field.visible !== false;
      if (!resolvedVisible) return null;
    } else if (field.visible === false) {
      return null;
    }

    if (hasActiveDrilldown) {
      if (
        field.type === 'Section' ||
        field.type === 'RepeatableSection' ||
        field.type === 'BuildingPlanSection'
      ) {
        const sectionId = field.data_name || field.key;
        if (!sectionId) {
          return null;
        }
        const sectionPath = [...parentSectionPath, sectionId];
        const isAncestorOfActive =
          sectionId !== activeDrilldownSectionId && activeDrilldownFullPath.includes(sectionId);
        const isWithinActiveBranch = sectionPath.includes(activeDrilldownSectionId);

        if (!isAncestorOfActive && !isWithinActiveBranch) {
          return null;
        }

        if (isAncestorOfActive) {
          return (
            <React.Fragment key={sectionId}>
              <RepeatableEntryForm
                elements={field.elements || []}
                contextPath={contextPath}
                state={state}
                setValue={setValue}
                labelPosition={labelPosition}
                labelWidthPercent={labelWidthPercent}
                controller={controller}
                onAddRepeatable={onAddRepeatable}
                onEditRepeatable={onEditRepeatable}
                onRemoveRepeatable={onRemoveRepeatable}
                resolveRepeatableKey={resolveRepeatableKey}
                readOnly={readOnly}
                onEnterRepeatable={onEnterRepeatable}
                registerSectionNode={registerSectionNode}
                onFieldFocus={onFieldFocus}
                highlightedSections={highlightedSections}
                sectionMetadata={sectionMetadata}
                activeDrilldownPath={activeDrilldownPath}
                activeDrilldownSectionId={activeDrilldownSectionId}
                activateDrilldownSection={activateDrilldownSection}
                focusSection={focusSection}
                parentSectionPath={sectionPath}
                submitCount={submitCount}
                registerFieldNode={registerFieldNode}
              />
            </React.Fragment>
          );
        }
        // Continue to normal rendering when on the active branch
      } else if (!parentSectionPath.includes(activeDrilldownSectionId)) {
        return null;
      }
    }

    if (field.type === 'Section') {
      const rawSectionId = field.data_name || field.key;
      const sectionId = rawSectionId || Math.random().toString(36);
      const display = field.display || 'inline';
      const nextSectionPath =
        rawSectionId && rawSectionId !== ''
          ? [...parentSectionPath, rawSectionId]
          : parentSectionPath;

      if (!rawSectionId || display !== 'drilldown') {
        const isHighlighted = rawSectionId
          ? Boolean(highlightedSections && highlightedSections.includes(rawSectionId))
          : false;
        const sectionClassName = `${styles.repeatableModalSection}${
          isHighlighted ? ` ${styles.repeatableModalSectionHighlighted}` : ''
        }`;

        return (
          <div
            key={sectionId}
            className={sectionClassName}
            ref={rawSectionId ? (node) => registerSectionNode?.(rawSectionId, node) : undefined}
            tabIndex={rawSectionId ? -1 : undefined}
          >
            {field.label ? (
              <h4 className={styles.repeatableModalSectionTitle}>
                <SectionHeading trail={parentSectionLabels}>
                  <BuildingPlanFieldLabel field={field} />
                </SectionHeading>
              </h4>
            ) : null}
            <RepeatableEntryForm
              elements={field.elements || []}
              contextPath={contextPath}
              state={state}
              setValue={setValue}
              engineStore={engineStore}
              engineStoreMode={engineStoreMode}
              labelPosition={labelPosition}
              labelWidthPercent={labelWidthPercent}
              controller={controller}
              onAddRepeatable={onAddRepeatable}
              onEditRepeatable={onEditRepeatable}
              onRemoveRepeatable={onRemoveRepeatable}
              resolveRepeatableKey={resolveRepeatableKey}
              readOnly={readOnly}
              onEnterRepeatable={onEnterRepeatable}
              registerSectionNode={registerSectionNode}
              onFieldFocus={onFieldFocus}
              highlightedSections={highlightedSections}
              sectionMetadata={sectionMetadata}
              activeDrilldownPath={activeDrilldownPath}
              activeDrilldownSectionId={activeDrilldownSectionId}
              activateDrilldownSection={activateDrilldownSection}
              focusSection={focusSection}
              parentSectionPath={nextSectionPath}
              parentSectionLabels={
                field.label ? [...parentSectionLabels, field.label] : parentSectionLabels
              }
              submitCount={submitCount}
              registerFieldNode={registerFieldNode}
            />
          </div>
        );
      }

      const sectionInfo = sectionMetadata[rawSectionId];
      const drilldownPath = sectionInfo?.drilldownPath ?? [];
      const isDescendantOfActive = hasActiveDrilldown
        ? isPathPrefix(activeDrilldownPath, drilldownPath)
        : false;
      const isOnActivePath = isPathPrefix(drilldownPath, activeDrilldownPath);
      const isCurrentLevelActive =
        isOnActivePath && drilldownPath.length === activeDrilldownPath.length;

      if (hasActiveDrilldown && !isOnActivePath && !isDescendantOfActive) {
        return null;
      }

      const shouldRenderPreviewState =
        !isOnActivePath && (!hasActiveDrilldown || isDescendantOfActive);

      if (shouldRenderPreviewState) {
        return (
          <div key={sectionId} className={styles.drilldownInactive}>
            <span className={styles.drilldownLabel}>
              <BuildingPlanFieldLabel field={field} />
            </span>
            <button
              type="button"
              className={`${styles.formNameActionButton} ${styles.drilldownActionButton}`}
              onClick={() => {
                activateDrilldownSection(rawSectionId);
                focusSection(rawSectionId);
              }}
            >
              <span>View</span>
              <span className={styles.formNameActionIcon} aria-hidden="true">
                <ChevronRight size={16} strokeWidth={1.8} />
              </span>
            </button>
          </div>
        );
      }

      if (!isCurrentLevelActive) {
        return (
          <React.Fragment key={sectionId}>
            <RepeatableEntryForm
              elements={field.elements || []}
              contextPath={contextPath}
              state={state}
              setValue={setValue}
              labelPosition={labelPosition}
              labelWidthPercent={labelWidthPercent}
              controller={controller}
              onAddRepeatable={onAddRepeatable}
              onEditRepeatable={onEditRepeatable}
              onRemoveRepeatable={onRemoveRepeatable}
              resolveRepeatableKey={resolveRepeatableKey}
              readOnly={readOnly}
              onEnterRepeatable={onEnterRepeatable}
              registerSectionNode={registerSectionNode}
              onFieldFocus={onFieldFocus}
              highlightedSections={highlightedSections}
              sectionMetadata={sectionMetadata}
              activeDrilldownPath={activeDrilldownPath}
              activeDrilldownSectionId={activeDrilldownSectionId}
              activateDrilldownSection={activateDrilldownSection}
              focusSection={focusSection}
              parentSectionPath={nextSectionPath}
              submitCount={submitCount}
              registerFieldNode={registerFieldNode}
            />
          </React.Fragment>
        );
      }

      return (
        <div
          key={sectionId}
          className={styles.drilldownActive}
          ref={(node) => registerSectionNode?.(rawSectionId, node)}
          tabIndex={-1}
        >
          <h3 className={styles.sectionHeader}>
            <BuildingPlanFieldLabel field={field} />
          </h3>
          <RepeatableEntryForm
            elements={field.elements || []}
            contextPath={contextPath}
            state={state}
            setValue={setValue}
            engineStore={engineStore}
            engineStoreMode={engineStoreMode}
            labelPosition={labelPosition}
            labelWidthPercent={labelWidthPercent}
            controller={controller}
            onAddRepeatable={onAddRepeatable}
            onEditRepeatable={onEditRepeatable}
            onRemoveRepeatable={onRemoveRepeatable}
            resolveRepeatableKey={resolveRepeatableKey}
            readOnly={readOnly}
            onEnterRepeatable={onEnterRepeatable}
            registerSectionNode={registerSectionNode}
            onFieldFocus={onFieldFocus}
            highlightedSections={highlightedSections}
            sectionMetadata={sectionMetadata}
            activeDrilldownPath={activeDrilldownPath}
            activeDrilldownSectionId={activeDrilldownSectionId}
            activateDrilldownSection={activateDrilldownSection}
            focusSection={focusSection}
            parentSectionPath={nextSectionPath}
            submitCount={submitCount}
            registerFieldNode={registerFieldNode}
          />
        </div>
      );
    }

    if (field.type === 'RepeatableSection') {
      const repeatableKey = resolveRepeatableKey(field);
      if (!repeatableKey) {
        return null;
      }
      const sectionId = field.data_name || field.key || repeatableKey;
      const label = field.label || 'Repeatable Section';
      const nestedInstances =
        controller && typeof controller.getInstances === 'function'
          ? controller.getInstances(repeatableKey, contextPath) || []
          : [];
      const nestedCount = Array.isArray(nestedInstances) ? nestedInstances.length : 0;
      const nestedLabel = `${nestedCount} item${nestedCount === 1 ? '' : 's'}`;
      const nestedPillClass =
        nestedCount === 0
          ? `${styles.repeatableCountPill} ${styles.repeatableCountPillEmpty}`
          : `${styles.repeatableCountPill} ${styles.repeatableCountPillFilled}`;
      // One card, as at the root: the nested list is not a section of the entry (review of
      // 2026-11-18; it was a card inside a section card).
      return (
        <div key={sectionId} className={styles.drilldownInactive}>
          <div className={styles.drilldownInfo}>
            <span className={styles.drilldownLabel}>{label}</span>
            <span className={nestedPillClass}>{nestedLabel}</span>
          </div>
          <button
            type="button"
            className={`${styles.formNameActionButton} ${styles.drilldownActionButton}`}
            onClick={() =>
              onEnterRepeatable?.({
                field,
                repeatableKey,
                contextPath,
                sectionId,
              })
            }
          >
            <span>View</span>
            <span className={styles.formNameActionIcon} aria-hidden="true">
              <ChevronRight size={16} strokeWidth={1.8} />
            </span>
          </button>
        </div>
      );
    }

    const dataName = field.data_name;
    const planContext = controller?.buildingPlan;
    const propertyState = planContext?.editor.fieldState(planContext.path, dataName);
    if (propertyState?.managed || propertyState?.applicable === false) return null;
    if (dataName && state.visible && state.visible[dataName] === false) {
      return null;
    }
    const fieldValue = dataName ? state.values?.[dataName] : null;
    const fieldRequired = dataName ? Boolean(state.required?.[dataName]) : false;
    const fieldReadOnly =
      readOnly || (dataName ? state.read_only?.[dataName] : false) || field.type === 'TitleField';
    let fieldError = null;
    if (dataName) {
      const engineError = state.errors?.[dataName];
      if (engineError) {
        fieldError = engineError;
      } else if (fieldRequired && submitCount > 0 && isFieldValueEmpty(field, fieldValue)) {
        fieldError = 'This field is required';
      }
    }

    const handleChange =
      field.type === 'TitleField'
        ? undefined
        : (value) => {
            if (dataName) {
              setValue(dataName, value);
            }
          };
    // A plan value core explains for this row (a band row's read-only place, 2026-11-24).
    const shownField = propertyState?.description
      ? { ...field, description: propertyState.description, description_mode: 'subtext' }
      : field;

    return (
      <React.Fragment key={field.key || dataName}>
        <FieldRenderer
          key={field.key || dataName}
          ref={dataName ? (node) => registerFieldNode(dataName, node) : null}
          {...buildingPlanFieldPresentation(
            propertyState,
            fieldReadOnly,
            controller,
            presentation,
            Boolean(state.refused?.[dataName])
          )}
          field={shownField}
          value={fieldValue}
          readOnly={fieldReadOnly}
          required={fieldRequired}
          error={fieldError}
          onChange={handleChange}
          labelPosition={labelPosition}
          labelWidthPercent={labelWidthPercent}
          eventInteractions={controller?.eventInteraction}
          onFinishTyping={controller?.finishTyping}
          onFocus={dataName ? () => onFieldFocus?.(dataName) : undefined}
          engineStore={engineStore}
          storeMode={engineStoreMode}
        />
      </React.Fragment>
    );
  });
}

function getRepeatableEntryTitle(field, instance, index, titleDescriptor) {
  return (
    resolveDatasetRowTitle(titleDescriptor, instance?.values || {}) ||
    `${field?.label || 'Entry'} ${index + 1}`
  );
}

export function FormRenderer({ locale = 'en', ...props }) {
  return (
    <BuildingPlanPresentationProvider schema={props.schema} locale={locale}>
      {/* What every plan canvas of the form shows (step 2, the Show menu). */}
      <PlanLayersProvider>
        <RecordCoordinatorProvider {...props}>
          <FormRendererContent {...props} />
        </RecordCoordinatorProvider>
      </PlanLayersProvider>
    </BuildingPlanPresentationProvider>
  );
}
