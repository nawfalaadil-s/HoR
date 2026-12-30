import { useEffect, useRef } from "react";
import type { VisionEvent, VisionState } from "./visionState";
import { VisionThreeEngine } from "./visionThreeEngine";

export interface VisionScene3DProps {
  state: VisionState;
  isReducedMotion: boolean;
  isInView: boolean;
  onDispatch: (event: VisionEvent) => void;
  onWebGLError: () => void;
}

export default function VisionScene3D({
  state,
  isReducedMotion,
  isInView,
  onDispatch,
  onWebGLError,
}: VisionScene3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VisionThreeEngine | null>(null);
  const latestStateRef = useRef(state);
  const latestReducedRef = useRef(isReducedMotion);
  const dispatchRef = useRef(onDispatch);
  const errorRef = useRef(onWebGLError);

  latestStateRef.current = state;
  latestReducedRef.current = isReducedMotion;
  dispatchRef.current = onDispatch;
  errorRef.current = onWebGLError;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: VisionThreeEngine | null = null;
    try {
      engine = new VisionThreeEngine(
        canvas,
        latestStateRef.current,
        {
          onDispatch: (ev) => dispatchRef.current(ev),
          onContextLost: () => errorRef.current(),
        },
        latestReducedRef.current
      );
      engineRef.current = engine;
    } catch {
      errorRef.current();
      return;
    }

    return () => {
      engineRef.current = null;
      engine?.dispose();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.syncState(state, isReducedMotion);
  }, [state, isReducedMotion]);

  useEffect(() => {
    engineRef.current?.setInView(isInView);
  }, [isInView]);

  return (
    <canvas
      ref={canvasRef}
      className="vision-monolith__canvas"
      aria-hidden="true"
      data-testid="vision-3d-canvas"
    />
  );
}
