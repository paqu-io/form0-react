// The only file that uses Three.js, loaded when 3D is first shown (`use-view-3d-scene.js` imports
// it on demand): nothing else may import it, or the library joins the form's own bundle.
import {
  Color,
  DoubleSide,
  Float32BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { buildingPlan3dCamera, buildingPlan3dShownParts } from 'form0-core';
import { fadedTo, linePaint, surfacePaint } from 'form0-core/building-plan/canvas/internals';

/**
 * The renderer under the 3D view (2026-12-24): core's parts as meshes and lines, in the colours
 * core mixes from the plan's own (`surfacePaint`), drawn when something changes (no loop). Core says how much of each part
 * shows from where the camera stands, and where it stands.
 */

const SHADES = 20; // steps a fading wall goes through: each is a material of its own
const MOST_PIXELS = 2; // drawn at up to twice the screen's own pixels: a phone's three cost more

const colorOf = (rgb) => new Color().setRGB(...rgb.map((value) => value / 255), SRGBColorSpace);

function geometryOf(positions) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return geometry;
}

/** One material per colour and step of fading, so a floor of many walls needs a handful. */
function materialsFor(base) {
  const made = new Map();
  const once = (key, make) => {
    if (!made.has(key)) made.set(key, make());
    return made.get(key);
  };
  return {
    surface(surface, shown) {
      const paint = surfacePaint(surface, base);
      const { rgb } = paint;
      const opacity = paint.opacity * fadedTo(shown, surface.tone);
      return once(`${rgb}/${opacity}`, () => {
        const clear = opacity < 1;
        return new MeshBasicMaterial({
          color: colorOf(rgb),
          side: DoubleSide,
          transparent: clear,
          opacity,
          depthWrite: !clear,
          // Behind the lines on their edges.
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        });
      });
    },
    line(line, shown) {
      const rgb = linePaint(line, base);
      const opacity = fadedTo(shown, null);
      const clear = opacity < 1;
      return once(
        `line ${rgb}/${opacity}`,
        () =>
          new LineBasicMaterial({
            color: colorOf(rgb),
            transparent: clear,
            opacity,
            depthWrite: !clear,
          })
      );
    },
    dispose: () => made.forEach((material) => material.dispose()),
  };
}

/** A part drawn as much as core says, in steps; 0: not at all. */
function showAt(group, part) {
  const shown = Math.round(part * SHADES) / SHADES;
  group.visible = shown > 0;
  if (!group.visible || group.userData.shown === shown) return;
  group.userData.shown = shown;
  for (const drawn of group.children) drawn.material = drawn.userData.materialAt(shown);
}

/**
 * @param {HTMLElement} container the canvas fills it
 * @returns {{
 *   setView: (view: object, base: import('./view-3d-colors.js').View3dBase) => void,
 *   draw: (camera: object, box: { width: number, height: number }) => void,
 *   dispose: () => void,
 * }}
 * @throws when the browser gives no WebGL context
 */
export function createView3dScene(container) {
  const canvas = container.ownerDocument.createElement('canvas');
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  container.append(canvas);
  const eye = new PerspectiveCamera(buildingPlan3dCamera.FIELD_OF_VIEW);
  eye.matrixAutoUpdate = false;
  const scene = new Scene();
  let shown = { view: null, groups: [], dispose: () => {} };
  let last = null;

  const setView = (view, base) => {
    shown.dispose();
    const materials = materialsFor(base);
    const geometries = [];
    const add = (group, Kind, positions, materialAt) => {
      if (!positions.length) return;
      geometries.push(geometryOf(positions));
      const drawn = new Kind(geometries.at(-1), materialAt(1));
      drawn.userData.materialAt = materialAt;
      group.add(drawn);
    };
    const groups = view.parts.map((part) => {
      const group = new Group();
      group.userData.shown = 1;
      for (const surface of part.surfaces)
        add(group, Mesh, surface.positions, (shown) => materials.surface(surface, shown));
      for (const line of part.lines)
        add(group, LineSegments, line.positions, (shown) => materials.line(line, shown));
      return group;
    });
    scene.background = colorOf(base.ground);
    if (groups.length) scene.add(...groups);
    shown = {
      view,
      groups,
      dispose() {
        scene.clear();
        geometries.forEach((geometry) => geometry.dispose());
        materials.dispose();
      },
    };
  };

  const draw = (camera, box) => {
    last = [camera, box];
    if (!shown.view) return;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, MOST_PIXELS);
    const [width, height] = [box.width, box.height].map((side) => Math.floor(side * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(box.width, box.height, false);
    }
    const { right, up, back } = buildingPlan3dCamera.axes(camera);
    const { near, far } = buildingPlan3dCamera.depths(camera, shown.view.bounds);
    Object.assign(eye, { aspect: box.width / box.height, near, far });
    eye.updateProjectionMatrix();
    eye.matrix
      .makeBasis(new Vector3(...right), new Vector3(...up), new Vector3(...back))
      .setPosition(...buildingPlan3dCamera.eye(camera));
    eye.matrixWorldNeedsUpdate = true;
    const parts = buildingPlan3dShownParts(shown.view, camera);
    shown.groups.forEach((group, index) => showAt(group, parts[index]));
    renderer.render(scene, eye);
  };

  // A context the browser took back (many views open, a phone asleep) and gave again.
  canvas.addEventListener('webglcontextrestored', () => last && draw(...last));

  return {
    setView,
    draw,
    dispose() {
      last = null;
      shown.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // browsers keep few contexts: this one now, not when collected
      canvas.remove();
    },
  };
}
