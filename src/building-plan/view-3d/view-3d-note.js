import { planText } from '../plan-text.js';

const MOST_NAMED = 3;

/**
 * What the 3D view leaves out for want of a height, said once in the status line however many
 * there are: "D1 isn't drawn until its height is known", "D1, W2 aren't …", "5 doors, windows or
 * beams aren't …".
 * @param {Array<{ name: string }>} notDrawn core's
 * @returns {string | null}
 */
export function view3dNote(notDrawn) {
  if (!notDrawn.length) return null;
  if (notDrawn.length === 1) return planText('plan.front.notDrawn', { name: notDrawn[0].name });
  if (notDrawn.length > MOST_NAMED)
    return planText('plan.view3d.notDrawnMany', { count: notDrawn.length });
  const names = notDrawn.map(({ name }) => name).join(', ');
  return planText('plan.view3d.notDrawnSome', { names });
}
