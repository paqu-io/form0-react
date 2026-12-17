import React, { useMemo } from 'react';
import { useBuildingPlanController } from './controller.js';
import { BuildingPlanCanvasHost } from './canvas-host.jsx';
import { findNewerPlan } from './newer-plan.jsx';
import * as styles from '../form-renderer.css.js';
import * as layoutStyles from './section-view.css.js';
import {
  RepeatableCount,
  RepeatableEmptyState,
  RepeatableEntryRows,
} from '../repeatable-list-parts.jsx';

/**
 * Parent-level BuildingPlanSection renderer (standard page view).
 * For now it renders a placeholder canvas while we wire the full canvas.
 */
export function BuildingPlanSectionView({
  section,
  buildingPlanMeta,
  repeatableState,
  repeatableApi,
  mode = 'parent',
  onViewFloor,
  onRemoveFloor,
  readOnly = false,
  lockedSelection = false,
  windowSwing = false,
}) {
  const dataName = section?.data_name || null;

  const controller = useBuildingPlanController({
    sectionDataName: dataName,
    buildingPlanMeta,
    repeatableState,
    mode,
    scope: { floorId: null, roomId: null },
    onViewFloor,
    onRemoveFloor,
  });

  // A plan saved by a newer version: its message in the canvas's place, no Floors list (unit 7).
  const newer = useMemo(
    () => findNewerPlan(buildingPlanMeta, repeatableState),
    [buildingPlanMeta, repeatableState]
  );

  const headerStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    marginBottom: '8px',
  };

  return (
    <div className={styles.section} data-type="building-plan-section">
      <div className={layoutStyles.frame}>
        <div className={layoutStyles.layout}>
          <BuildingPlanCanvasHost
            section={section}
            buildingPlanMeta={buildingPlanMeta}
            repeatableState={repeatableState}
            repeatableApi={repeatableApi}
            mode={mode}
            toolbarState={controller?.toolbarState || {}}
            scope={controller?.scope || {}}
            readOnly={readOnly}
            lockedSelection={lockedSelection}
            windowSwing={windowSwing}
          />

          {/* The floors' list panel, as every repeatable list: adding stays in the page header
              ("Add Floor") and in the empty state. */}
          {!newer && (
            <div className={styles.repeatableList}>
              <div className={styles.repeatableListHeader}>
                <div className={styles.repeatableListHeaderText}>
                  <h3 className={styles.repeatableListTitle}>
                    {controller?.floorField?.label || 'Floors'}{' '}
                    <RepeatableCount count={controller?.floors?.length || 0} />
                  </h3>
                  {controller?.floorField?.description ? (
                    <p className={styles.repeatableListDescription}>
                      {controller.floorField.description}
                    </p>
                  ) : null}
                </div>
              </div>
              {(controller?.floors?.length || 0) === 0 ? (
                <RepeatableEmptyState readOnly={readOnly} onAdd={repeatableApi.addFloor} />
              ) : (
                <RepeatableEntryRows
                  label={controller?.floorField?.label || 'Floors'}
                  entries={(controller.floorsByLevel || controller.floors).map((floor, idx) => ({
                    id: floor.id,
                    // In level order; unnamed floors fall back to the title any entry gets
                    // ("Floors 1"), numbered as stored.
                    title:
                      floor.label ||
                      `${controller?.floorField?.label || 'Floors'} ${(floor.position ?? idx) + 1}`,
                  }))}
                  readOnly={readOnly}
                  onOpen={(id) => controller.onViewFloor?.(id)}
                  onRemove={(id) => controller.onRemoveFloor?.(id)}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
