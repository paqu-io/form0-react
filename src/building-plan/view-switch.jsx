import React from 'react';
import { planText } from 'form0-core/building-plan/canvas';
import * as styles from './view-switch.css.js';

/**
 * Plan | Front | 3D in the floor row (A2, decided 2026-11-26; 3D and each option disabled on its
 * own, 2026-12-24): all three always there, one that doesn't work here disabled, its tooltip
 * saying where it does, so nothing appears or disappears.
 * @param {{
 *   view: 'plan' | 'front' | '3d',
 *   unavailable: { front?: string | null, '3d'?: string | null },
 *   onChange: (view: 'plan' | 'front' | '3d') => void,
 * }} props `unavailable`: why a view doesn't work here, in place of its tooltip
 */
export function ViewSwitch({ view, unavailable, onChange }) {
  const options = [
    { id: 'plan', name: planText('plan.view.plan') },
    { id: 'front', name: planText('plan.view.front'), hint: planText('plan.view.frontHint') },
    { id: '3d', name: planText('plan.view.threeD'), hint: planText('plan.view.threeDHint') },
  ];
  return (
    <div className={styles.viewSwitch} role="group" aria-label={planText('plan.view.label')}>
      {options.map(({ id, name, hint }) => {
        const why = unavailable[id] || null;
        return (
          // A disabled button takes no pointer: what holds it shows the tooltip.
          <span key={id} className={styles.viewOption} data-tooltip={why || hint}>
            <button
              type="button"
              className={styles.viewButton}
              aria-pressed={view === id}
              disabled={Boolean(why)}
              onClick={() => onChange(id)}
            >
              {name}
            </button>
          </span>
        );
      })}
    </div>
  );
}
