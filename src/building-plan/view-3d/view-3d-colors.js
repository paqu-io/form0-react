import { resolvePlanTheme } from '../resolve-plan-theme.js';
import { planVars } from '../plan-tokens.css.js';

/** @typedef {{ ink: number[], card: number[], ground: number[], accent: number[] }} View3dBase */

/** A CSS colour as numbers, whatever its notation (a theme may use `oklch`): one painted pixel. */
function rgbOf(color, context) {
  if (context && typeof context.getImageData === 'function') {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const data = context.getImageData(0, 0, 1, 1)?.data;
    if (data?.length >= 3) return [data[0], data[1], data[2]];
  }
  // No canvas to paint on (tests): "#rrggbb" or "rgb(…)".
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color);
  if (hex) return hex.slice(1).map((part) => parseInt(part, 16));
  const numbers = String(color).match(/[\d.]+/g) || [];
  return [0, 1, 2].map((index) => Number(numbers[index]) || 0);
}

/**
 * The four colours at an element inside the plan's host, read from the form theme.
 * @param {HTMLElement | null} element
 * @returns {View3dBase}
 */
export function view3dBase(element) {
  const { symbol, room, ground, accent } = planVars;
  const theme = resolvePlanTheme(element, { symbol, room, ground, accent });
  const canvas = element?.ownerDocument?.createElement('canvas');
  if (canvas) canvas.width = canvas.height = 1;
  const context = canvas?.getContext?.('2d', { willReadFrequently: true }) || null;
  return {
    ink: rgbOf(theme.symbol, context),
    card: rgbOf(theme.room, context),
    ground: rgbOf(theme.ground, context),
    accent: rgbOf(theme.accent, context),
  };
}
