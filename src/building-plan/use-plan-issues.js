import { useMemo, useState } from 'react';
import { planIssues } from 'form0-core/building-plan/canvas';
import { usePlanFindings } from './plan-findings-context.jsx';
import { pickMetaEntry } from './canvas-adapters.js';

const NO_PROBLEMS = Object.freeze([]);

/**
 * What a plan canvas lists in its "n issues" and marks on its elements: the plan's problems to
 * fix before saving (bands 4a), live from the canvas snapshot and listed first, then the root
 * form's validation findings in its scope (1e, M2), minus those a dialog's draft has fixed since.
 * @param {{
 *   findingScope: Array<{ key: string, id: string }> | null,
 *   buildingPlanMeta: object[],
 *   section: object,
 *   floorTabs: { tabs: Array<{ active: boolean, rowId: string | null }> },
 *   repeatable: object,
 *   draft: boolean,
 * }} input `findingScope`: an entry's floor or room (without it, the floor shown); `repeatable`:
 *   the record the canvas shows; `draft`: a dialog's, whose edits the root hasn't validated yet
 * @returns {{ items: object[], markers: object[], reportProblems: (problems: object[]) => void }}
 *   `reportProblems` takes the canvas's `problems` report
 */
export function usePlanIssues({
  findingScope,
  buildingPlanMeta,
  section,
  floorTabs,
  repeatable,
  draft,
}) {
  const findings = usePlanFindings();
  const [problems, reportProblems] = useState(NO_PROBLEMS);
  const floorsKey = useMemo(
    () =>
      pickMetaEntry(buildingPlanMeta, section?.data_name)?.repeatablesByNodeKey?.floors
        ?.preferredKey || null,
    [buildingPlanMeta, section]
  );
  const shownFloor = floorTabs.floors.find((tab) => tab.active);
  const scopePath =
    findingScope ||
    (floorsKey && shownFloor?.rowId ? [{ key: floorsKey, id: shownFloor.rowId }] : null);
  const scopeKey = JSON.stringify(scopePath);
  const view = useMemo(
    () => planIssues({ problems, findings, scopePath, readRepeatable: () => repeatable, draft }),
    // scopePath is compared by value (scopeKey).
    [findings, scopeKey, repeatable, draft, problems]
  );
  return useMemo(() => ({ ...view, reportProblems }), [view, reportProblems]);
}
