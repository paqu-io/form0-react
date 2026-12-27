import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PLAN_LAYERS } from 'form0-core/building-plan/canvas';

const PlanLayersContext = createContext(null);

function useLayersState() {
  const [layers, setLayers] = useState(DEFAULT_PLAN_LAYERS);
  return useMemo(
    () => ({
      layers,
      setLayer: (key, on) =>
        setLayers((current) => (current[key] === on ? current : { ...current, [key]: on })),
    }),
    [layers]
  );
}

/**
 * One setting for every plan canvas of a form (S3): the plan page's and every entry dialog's,
 * kept for the form's life and not stored. Mounted once by the form renderer, so two forms on
 * one page keep their own.
 * @param {{ children: React.ReactNode }} props
 */
export function PlanLayersProvider({ children }) {
  const value = useLayersState();
  return <PlanLayersContext.Provider value={value}>{children}</PlanLayersContext.Provider>;
}

/**
 * The layers a plan canvas shows, the setter the Show menu calls, and a ref for mounting. A
 * canvas outside a provider (tests, a host without the form renderer) keeps its own. Changes
 * reach the canvas.
 * @param {{ canvasRef: { current: any } }} refs
 */
export function usePlanLayers({ canvasRef }) {
  const shared = useContext(PlanLayersContext);
  const own = useLayersState();
  const { layers, setLayer } = shared || own;
  const layersRef = useRef(layers);
  layersRef.current = layers;
  useEffect(() => {
    canvasRef.current?.setLayers(layers);
  }, [layers]);
  return { layers, setLayer, layersRef };
}
