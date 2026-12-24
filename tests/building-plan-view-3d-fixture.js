import { screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { mockCanvas } from './building-plan-front-fixture.js';

// A WebGL 2 context that draws nothing, enough for Three.js to run whole in jsdom: the 3D view's
// tests go through the real renderer, its library loaded on demand.

const ANSWERS = {
  getContextAttributes: () => ({ alpha: false, antialias: true }),
  getExtension: () => null,
  getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
  getParameter: (name) =>
    ({
      VERSION: 'WebGL 2.0',
      SHADING_LANGUAGE_VERSION: 'WebGL GLSL ES 3.00',
      SCISSOR_BOX: [0, 0, 1, 1],
      VIEWPORT: [0, 0, 1, 1],
    })[name] ?? 16,
  getShaderParameter: () => true,
  getProgramParameter: (program, name) => (name === 'LINK_STATUS' ? true : 0),
  getShaderInfoLog: () => '',
  getProgramInfoLog: () => '',
  getError: () => 0,
  checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE',
};

/** @returns {{ drawn: number }} how many draws were asked of it */
function contextFor(canvas) {
  const context = { canvas, drawn: 0 };
  return new Proxy(context, {
    get(target, name) {
      if (name in target) return target[name];
      if (name in ANSWERS) return ANSWERS[name];
      if (typeof name === 'string' && /^[A-Z][A-Z\d_]*$/.test(name)) return name;
      if (/^draw(Arrays|Elements)$/.test(String(name))) return () => void (target.drawn += 1);
      return () => ({});
    },
  });
}

/**
 * jsdom with WebGL 2, or, with `broken`, a browser that has it but gives no context.
 * @returns {{ contexts: object[] }} the contexts given
 */
export function mockWebGl({ broken = false } = {}) {
  mockCanvas();
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
  const flat = spy.getMockImplementation();
  const contexts = [];
  vi.stubGlobal('WebGL2RenderingContext', class WebGL2RenderingContext {});
  spy.mockImplementation(function (kind, ...rest) {
    if (!/^webgl/.test(kind)) return flat.call(this, kind, ...rest);
    if (broken || kind !== 'webgl2') return null;
    contexts.push(contextFor(this));
    return contexts.at(-1);
  });
  return { contexts };
}

/** A canvas host's 3D view, read as a person would: inside a dialog, or on the page. */
export function view3dIn(entry) {
  const views = within(entry.getByRole('group', { name: 'View' }));
  const button = (name) => views.getByRole('button', { name, exact: true });
  const root = () => entry.getByRole('img', { name: '3D view' });
  return {
    button,
    root,
    /** Why a view is off, as its tooltip says. */
    why: (name) => (button(name).disabled ? button(name).parentElement.dataset.tooltip : null),
    ready: () =>
      waitFor(() => expect(root().querySelector('[data-scene]').dataset.scene).toBe('ready'), {
        timeout: 5000,
      }),
    names: () => [...root().querySelectorAll('[data-name]')].map((name) => name.textContent),
    /** Where the first name stands: it moves with the camera. */
    place: () => root().querySelector('[data-name]').style.transform,
    level: () => entry.getByText(/^\d+%$/).textContent,
    status: () =>
      entry
        .getAllByRole('status')
        .map((line) => line.textContent)
        .join(' '),
  };
}

export const lastDialog = () => within(screen.getAllByRole('dialog').at(-1));
