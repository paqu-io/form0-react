/**
 * Helpers between the canvas host and the form: the plan metadata a section uses, and the floor
 * tabs an entry shows.
 */

export function pickMetaEntry(buildingPlanMeta, dataName) {
  if (!Array.isArray(buildingPlanMeta)) return null;
  if (dataName) {
    const match = buildingPlanMeta.find((entry) => entry?.dataName === dataName);
    if (match) return match;
  }
  return buildingPlanMeta[0] || null;
}

/**
 * The tabs a canvas shows: in an entry only its own floor's (decided 2026-11-22), on the plan page
 * (no floor) all of them; all too if none is the entry's (a tab row is never empty by mistake).
 * @param {Array<{ id?: string | null }>} tabs
 * @param {string | null | undefined} floorId the entry's floor
 */
export function entryFloorTabs(tabs, floorId) {
  const own = floorId ? tabs.filter((tab) => tab.id === floorId) : [];
  return own.length ? own : tabs;
}
