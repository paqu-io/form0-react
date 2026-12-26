import React, { useMemo } from 'react';
import { expandBuildingPlanSchema, findNewerBuildingPlanVersion } from 'form0-core';
import { prepareSchema } from '../utils/schema.js';
import { planText } from 'form0-core/building-plan/canvas';
import { planTokens } from './plan-tokens.css.js';
import * as styles from './newer-plan.css.js';

/**
 * A plan saved by a newer version of the app than this one's core reads (step 6, 2, unit 7,
 * 2026-12-12). The record opens read-only, with a dialog saying why; the plan shows a message in
 * its canvas's place, without its tools, floor tabs or Floors list. Core refuses to read or save
 * such a plan, so nothing is written over it.
 */

/**
 * The first plan in a record tree saved by a newer version, else null.
 * @returns {{ version: number, supportedVersion: number } | null}
 */
export function findNewerPlan(buildingPlanMeta, repeatable) {
  for (const meta of buildingPlanMeta || []) {
    const found = findNewerBuildingPlanVersion({ meta, record: { values: {}, repeatable } });
    if (found) return found;
  }
  return null;
}

const hasPlan = (elements) =>
  (elements || []).some(
    (field) => field?.type === 'BuildingPlanSection' || hasPlan(field?.elements)
  );

/**
 * Before the engine starts (the record's mode is chosen from it): whether the record a renderer
 * opens holds a newer plan. Its plans are expanded here as the engine expands them (same keys).
 */
export function useNewerPlanAtOpen(schema, initialSnapshot) {
  return useMemo(() => {
    const repeatable = initialSnapshot?.repeatable;
    if (!repeatable || !hasPlan(schema?.form?.elements)) return null;
    try {
      const { buildingPlanMeta } = expandBuildingPlanSchema(prepareSchema(schema));
      return findNewerPlan(buildingPlanMeta, repeatable);
    } catch {
      // A schema the engine refuses says so itself.
      return null;
    }
  }, [schema, initialSnapshot]);
}

const versionLine = (newer) =>
  planText('plan.version.numbers', {
    version: newer.version,
    supported: newer.supportedVersion,
  });

/** Why the record can't be edited (the Edit button's tooltip). */
export const newerPlanReason = () => planText('plan.version.newer');

/** The dialog the record opens with (the form's managed message box). */
export function newerPlanDialog(newer) {
  return {
    title: planText('plan.version.readOnly'),
    message: (
      <>
        <p className={styles.message}>{planText('plan.version.newer')}</p>
        <p className={styles.versions}>{versionLine(newer)}</p>
      </>
    ),
    buttons: [{ id: 'OK', label: 'OK' }],
  };
}

/** The message in the canvas's box: the same container, so the page keeps its layout. */
function NewerPlanPanel({ newer }) {
  return (
    <div
      className={`building-plan-canvas-host building-plan-canvas-host--view ${planTokens}`}
      data-newer-plan="true"
    >
      <div className="building-plan-canvas-panel-wrapper">
        <div className={`building-plan-canvas-container ${styles.panel}`} role="status">
          <p className={styles.message}>{planText('plan.version.newer')}</p>
          <p className={styles.versions}>{versionLine(newer)}</p>
        </div>
      </div>
    </div>
  );
}

/** A canvas host that shows the message instead of a newer plan (no canvas is created). */
export function withNewerPlanMessage(Host) {
  return function NewerPlanCheck(props) {
    const { buildingPlanMeta, repeatableState } = props;
    const newer = useMemo(
      () => findNewerPlan(buildingPlanMeta, repeatableState),
      [buildingPlanMeta, repeatableState]
    );
    return newer ? <NewerPlanPanel newer={newer} /> : <Host {...props} />;
  };
}
