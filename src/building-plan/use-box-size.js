import { useLayoutEffect, useState } from 'react';

// jsdom measures nothing: a 16:9 panel.
const FALLBACK = Object.freeze({ width: 864, height: 486 });

/**
 * An element's inner size in pixels, followed while it changes: the drawing area of the views over
 * the plan canvas (Front, 3D).
 * @param {{ current: HTMLElement | null }} ref
 * @returns {{ width: number, height: number }}
 */
export function useBoxSize(ref) {
  const [size, setSize] = useState(FALLBACK);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (width > 0 && height > 0)
        setSize((current) =>
          current.width === width && current.height === height ? current : { width, height }
        );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
