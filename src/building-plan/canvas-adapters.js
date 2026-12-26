/** The plan metadata a section uses. */
export function pickMetaEntry(buildingPlanMeta, dataName) {
  if (!Array.isArray(buildingPlanMeta)) return null;
  if (dataName) {
    const match = buildingPlanMeta.find((entry) => entry?.dataName === dataName);
    if (match) return match;
  }
  return buildingPlanMeta[0] || null;
}
