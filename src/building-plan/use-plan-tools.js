import { useCallback } from 'react';

/**
 * The toolbar's and the zoom pill's handlers for a plan canvas (moved out of
 * `canvas-host.jsx`).
 * @param {{ canvasRef: { current: object }, waitingRef?: { current: Record<string, string> } }} options
 *   `waitingRef`: the commands waiting for a selection, with their hints
 */
export function usePlanTools({ canvasRef, waitingRef = { current: {} } }) {
  // The toolbar shows the tool the canvas says it has (its `tool` report).
  const handleModeChange = useCallback((newMode) => canvasRef.current?.setTool(newMode), []);

  // Handle clear selection action
  const handleClearSelection = useCallback(() => {
    canvasRef.current?.clearSelection();
  }, []);

  // Zoom control handlers
  const handleZoomIn = useCallback(() => {
    canvasRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    canvasRef.current?.zoomOut();
  }, []);

  // The pill's last button fits the plan (the floor, or the room in scope).
  const handleZoomReset = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!canvas.fit()) canvas.resetZoom();
  }, []);

  // "Add door", "Add window", "Add column" (3b): adds, or says what to select first.
  const handleCommand = useCallback((button) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hint = waitingRef.current?.[button.id];
    if (hint) canvas.showHint(hint);
    else canvas.addElement(button.command);
  }, []);

  return {
    handleModeChange,
    handleClearSelection,
    handleCommand,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
  };
}
