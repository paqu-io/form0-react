import { useEffect, useLayoutEffect, useState } from 'react';

/** Whether this browser can draw it: Three.js needs WebGL 2. Asked without making a context. */
export const canShow3d = () => typeof globalThis.WebGL2RenderingContext === 'function';

/**
 * The renderer in `hostRef`'s element, loaded with its library when a 3D view is first shown,
 * and drawn again whenever what it shows changes.
 * @param {{ current: HTMLElement | null }} hostRef
 * @param {{ view: object, base: object | null, camera: object, box: object }} shown `base`: the
 *   colours, null until read
 * @returns {'loading' | 'ready' | 'failed'}
 */
export function useView3dScene(hostRef, { view, base, camera, box }) {
  const [scene, setScene] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let made = null;
    let gone = false;
    import('./view-3d-scene.js')
      .then(({ createView3dScene }) => {
        if (gone) return;
        made = createView3dScene(hostRef.current);
        setScene(made);
      })
      // The library didn't load, or the browser gave no context: the view says so.
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      made?.dispose();
      setScene(null);
    };
  }, [hostRef]);
  // Before the browser paints, so the names over the view and what is under them move as one.
  useLayoutEffect(() => {
    if (scene && base) scene.setView(view, base);
  }, [scene, view, base]);
  useLayoutEffect(() => {
    if (scene && base) scene.draw(camera, box);
  }, [scene, view, base, camera, box]);
  if (failed) return 'failed';
  return scene ? 'ready' : 'loading';
}
