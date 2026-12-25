import { DEFAULT_PLAN_THEME } from 'form0-core/building-plan/canvas';

/**
 * Resolves CSS colour expressions (custom properties, color-mix) to computed colours, as
 * `element` sees them, through one hidden probe.
 * @param {Element | null} element
 * @param {Record<string, string>} tokens key → CSS colour expression, for example `var(--x)`
 * @returns {Readonly<typeof DEFAULT_PLAN_THEME>}
 */
export function resolvePlanTheme(element, tokens) {
  const view = element?.ownerDocument?.defaultView;
  if (!element || !view || typeof view.getComputedStyle !== 'function') return DEFAULT_PLAN_THEME;
  const probe = element.ownerDocument.createElement('span');
  probe.style.display = 'none';
  element.appendChild(probe);
  const theme = { ...DEFAULT_PLAN_THEME };
  try {
    for (const [key, value] of Object.entries(tokens || {})) {
      probe.style.color = '';
      probe.style.color = value;
      const computed = view.getComputedStyle(probe).color;
      // An environment that doesn't resolve custom properties returns the expression itself.
      if (computed && !/var\(/.test(computed)) theme[key] = computed;
    }
  } finally {
    probe.remove();
  }
  return Object.freeze(theme);
}
