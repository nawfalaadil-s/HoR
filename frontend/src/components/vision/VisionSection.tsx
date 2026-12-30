import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReduceMotion";
import {
  INITIAL_VISION_STATE,
  countCompletedActions,
  visionReducer,
  type ConduitId,
} from "./visionState";
import "./VisionSection.css";

const SVG_WIDTH = 800;
const SVG_HEIGHT = 550;

const FRAGMENT_ORIGIN = { x: 155, y: 295 };
const FRAGMENT_TARGET = { x: 400, y: 148 };
const MAGNETIC_RADIUS = 72;
const SNAP_THRESHOLD = 84;

const CONDUIT_COORDS: Record<ConduitId, { x: number; y: number }> = {
  origin: { x: 215, y: 392 },
  resonance: { x: 585, y: 392 },
};

function clientToSvgPoint(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number
): { x: number; y: number } {
  if (!svg) return { x: FRAGMENT_ORIGIN.x, y: FRAGMENT_ORIGIN.y };

  if (typeof svg.getScreenCTM === "function") {
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return { x: pt.x, y: pt.y };
    }
  }

  const rect = svg.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / (rect.width || 1)) * SVG_WIDTH,
    y: ((clientY - rect.top) / (rect.height || 1)) * SVG_HEIGHT,
  };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function VisionSection() {
  const [state, dispatch] = useReducer(visionReducer, INITIAL_VISION_STATE);
  const [isInView, setIsInView] = useState(true);
  const [isMagneticNear, setIsMagneticNear] = useState(false);
  const [pointerSvgPos, setPointerSvgPos] = useState<{ x: number; y: number } | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const atmoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fragmentGroupRef = useRef<SVGGElement | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  const framerReduced = useReducedMotion();
  const isReducedMotion =
    Boolean(framerReduced) ||
    (typeof document !== "undefined" &&
      document.documentElement.classList.contains("a11y-reduced-motion"));

  // Pause ambient motion when outside the viewport
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsInView(entries[0].isIntersecting);
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Subtle 2D atmospheric Sandalwood & Ivory light-field (non-3D)
  useEffect(() => {
    const canvas = atmoCanvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    const completedTotal = countCompletedActions(state.completedActions);

    const draw = () => {
      if (!ctx) return;
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 440;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + Math.sin(phase * 0.6) * (isReducedMotion ? 0 : 14);
      const cy = h * 0.42 + Math.cos(phase * 0.45) * (isReducedMotion ? 0 : 8);
      const radius = Math.max(w, h) * (0.42 + completedTotal * 0.06);

      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius);
      grad.addColorStop(0, `rgba(198, 146, 85, ${0.14 + completedTotal * 0.04})`);
      grad.addColorStop(0.55, "rgba(244, 239, 230, 0.04)");
      grad.addColorStop(1, "rgba(11, 11, 13, 0)");

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (!isReducedMotion && isInView) {
        phase += 0.015;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isInView, isReducedMotion, state.completedActions]);

  // Combining -> Completed transition
  useEffect(() => {
    if (state.phase !== "combining") return;
    if (isReducedMotion) {
      dispatch({ type: "FINISH_COMBINING" });
      return;
    }
    const timer = window.setTimeout(() => {
      dispatch({ type: "FINISH_COMBINING" });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [state.phase, isReducedMotion]);

  const isInteractive = state.phase !== "ambient";
  const isCompleted = state.phase === "completed";
  const isUnified = state.phase === "combining" || state.phase === "completed";
  const completedCount = countCompletedActions(state.completedActions);

  const applyFragmentTransform = useCallback((x: number, y: number) => {
    const el = fragmentGroupRef.current;
    if (!el) return;
    const dx = x - FRAGMENT_ORIGIN.x;
    const dy = y - FRAGMENT_ORIGIN.y;
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  }, []);

  const resetFragmentTransform = useCallback(() => {
    const el = fragmentGroupRef.current;
    if (!el) return;
    el.style.transform = "translate(0px, 0px)";
  }, []);

  const handleFragmentPointerDown = useCallback(
    (e: ReactPointerEvent<SVGGElement>) => {
      if (!isInteractive || state.completedActions.create || isCompleted) return;
      e.preventDefault();
      e.stopPropagation();

      const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY);
      dragSessionRef.current = {
        pointerId: e.pointerId,
        offsetX: FRAGMENT_ORIGIN.x - pt.x,
        offsetY: FRAGMENT_ORIGIN.y - pt.y,
        currentX: FRAGMENT_ORIGIN.x,
        currentY: FRAGMENT_ORIGIN.y,
      };

      e.currentTarget.setPointerCapture?.(e.pointerId);
      dispatch({ type: "START_CREATE" });
    },
    [isInteractive, state.completedActions.create, isCompleted]
  );

  const handleFragmentPointerMove = useCallback(
    (e: ReactPointerEvent<SVGGElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== e.pointerId) return;

      const raw = clientToSvgPoint(svgRef.current, e.clientX, e.clientY);
      let nextX = Math.max(60, Math.min(SVG_WIDTH - 60, raw.x + session.offsetX));
      let nextY = Math.max(60, Math.min(SVG_HEIGHT - 60, raw.y + session.offsetY));

      const dist = distance({ x: nextX, y: nextY }, FRAGMENT_TARGET);
      const near = dist <= MAGNETIC_RADIUS;
      setIsMagneticNear(near);

      if (near && !isReducedMotion) {
        nextX = nextX + (FRAGMENT_TARGET.x - nextX) * 0.45;
        nextY = nextY + (FRAGMENT_TARGET.y - nextY) * 0.45;
      }

      session.currentX = nextX;
      session.currentY = nextY;
      applyFragmentTransform(nextX, nextY);
    },
    [applyFragmentTransform, isReducedMotion]
  );

  const finishDragSession = useCallback(
    (e: ReactPointerEvent<SVGGElement>, cancelled = false) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== e.pointerId) return;

      dragSessionRef.current = null;
      setIsMagneticNear(false);

      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }

      const dist = distance(
        { x: session.currentX, y: session.currentY },
        FRAGMENT_TARGET
      );

      resetFragmentTransform();

      if (!cancelled && dist <= SNAP_THRESHOLD) {
        dispatch({ type: "COMPLETE_CREATE" });
      } else {
        dispatch({ type: "CANCEL_CREATE" });
      }
    },
    [resetFragmentTransform]
  );

  const handleStagePointerMove = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (state.phase !== "connecting") return;
      const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY);
      setPointerSvgPos(pt);
    },
    [state.phase]
  );

  const handleStagePointerDown = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (state.phase !== "connecting") return;
      const target = e.target as Element | null;
      if (target?.closest("[data-conduit-id]")) return;
      setPointerSvgPos(null);
      dispatch({
        type: "INVALID_CONNECT",
        reason: "Connection cancelled — select the opposite conduit anchor.",
      });
    },
    [state.phase]
  );

  const handleConduitSelect = useCallback(
    (conduit: ConduitId) => {
      if (!isInteractive || state.completedActions.connect || isCompleted) return;
      setPointerSvgPos(CONDUIT_COORDS[conduit]);
      dispatch({ type: "SELECT_CONDUIT", conduit });
    },
    [isInteractive, state.completedActions.connect, isCompleted]
  );

  const handleDiscoverTrigger = useCallback(() => {
    if (!isInteractive || state.completedActions.discover || isCompleted) return;
    dispatch({ type: "TRIGGER_DISCOVER" });
  }, [isInteractive, state.completedActions.discover, isCompleted]);

  const handleReplay = useCallback(() => {
    dragSessionRef.current = null;
    setIsMagneticNear(false);
    setPointerSvgPos(null);
    resetFragmentTransform();
    dispatch({ type: "REPLAY" });
  }, [resetFragmentTransform]);

  const handleSvgKeyDown = useCallback(
    (e: ReactKeyboardEvent<SVGGElement>, action: () => void) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        action();
      }
    },
    []
  );

  const activeConduitStart = state.selectedConduit
    ? CONDUIT_COORDS[state.selectedConduit]
    : null;
  const liveLineEnd = pointerSvgPos ?? activeConduitStart;

  return (
    <section
      ref={sectionRef}
      id="vision"
      className="vision-monolith"
      aria-labelledby="vision-title"
      data-in-view={isInView ? "true" : "false"}
      data-phase={state.phase}
    >
      <div className="vision-monolith__container">
        {/* Zone A — Editorial Introduction */}
        <div className="vision-monolith__intro">
          <p className="vision-monolith__label">VISION</p>
          <h2 className="vision-monolith__heading" id="vision-title">
            The world responds.
          </h2>
          <p className="vision-monolith__supporting">
            What will you leave behind?
          </p>
          <p className="vision-monolith__description">
            Explore what happens when ideas take shape and separate things come together.
          </p>

          <div className="vision-monolith__explore-row">
            {!isInteractive ? (
              <button
                type="button"
                className="vision-monolith__btn-primary"
                onClick={() => dispatch({ type: "EXPLORE" })}
              >
                <span>Explore</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <ul className="vision-monolith__progress-list" aria-label="Vision interactions progress">
                <li className={`vision-monolith__progress-chip ${state.completedActions.create ? "is-done" : ""}`}>
                  <span className="vision-monolith__progress-mark" aria-hidden="true" />
                  <span>Create</span>
                </li>
                <li className={`vision-monolith__progress-chip ${state.completedActions.connect ? "is-done" : ""}`}>
                  <span className="vision-monolith__progress-mark" aria-hidden="true" />
                  <span>Connect</span>
                </li>
                <li className={`vision-monolith__progress-chip ${state.completedActions.discover ? "is-done" : ""}`}>
                  <span className="vision-monolith__progress-mark" aria-hidden="true" />
                  <span>Discover</span>
                </li>
              </ul>
            )}
          </div>
        </div>

        {/* Zone B — Dimensional 2D Sculptural Environment */}
        <div className="vision-monolith__stage-wrap">
          <div
            className="vision-monolith__stage"
            data-completed={isCompleted ? "true" : "false"}
          >
            <canvas
              ref={atmoCanvasRef}
              className="vision-monolith__atmo-canvas"
              aria-hidden="true"
            />
            <svg
              ref={svgRef}
              className="vision-monolith__svg"
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              role="group"
              aria-label="Interactive Monolith and Sandalwood architectural composition: seat the loose keystone fragment, bridge the two conduit anchors, and unfold the concealed stone seal."
              onPointerMove={handleStagePointerMove}
              onPointerDown={handleStagePointerDown}
            >
              <defs>
                <linearGradient id="vm-monolith-face" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#26262C" />
                  <stop offset="55%" stopColor="#17171B" />
                  <stop offset="100%" stopColor="#0B0B0D" />
                </linearGradient>
                <linearGradient id="vm-ivory-plane" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#F4EFE6" />
                  <stop offset="100%" stopColor="#C69255" />
                </linearGradient>
                <linearGradient id="vm-sandalwood-bevel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E8D1B5" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#8B5A2B" stopOpacity="0.06" />
                </linearGradient>
                <linearGradient id="vm-crimson-axis" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#A81830" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#E8D1B5" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#A81830" stopOpacity="0.25" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width="800" height="550" fill="transparent" />
              <line x1="70" y1="458" x2="730" y2="458" stroke="#C69255" strokeOpacity="0.24" strokeWidth="1" />
              <line x1="120" y1="482" x2="680" y2="482" stroke="#9E9A95" strokeOpacity="0.16" strokeWidth="1" />
              <line
                x1="400"
                y1="42"
                x2="400"
                y2="458"
                stroke={isUnified ? "#E8D1B5" : "#C69255"}
                strokeOpacity={isUnified ? "0.4" : "0.14"}
                strokeDasharray={isUnified ? "none" : "4 8"}
                strokeWidth="1"
              />

              {/* Stepped Architectural Plinth */}
              <polygon points="240,458 560,458 540,432 260,432" fill="#18181D" stroke="#C69255" strokeOpacity="0.28" strokeWidth="1" />
              <polygon points="282,432 518,432 504,412 296,412" fill="#1F1F25" stroke="#C69255" strokeOpacity="0.38" strokeWidth="1" />

              {/* Central Folded Monolith */}
              <g>
                <polygon
                  points="336,412 356,184 400,198 444,184 464,412"
                  fill="url(#vm-monolith-face)"
                  stroke="#9E9A95"
                  strokeOpacity={state.completedActions.create ? "0.6" : "0.34"}
                  strokeWidth="1.2"
                />
                <polygon
                  points="356,184 400,198 400,412 336,412"
                  fill="url(#vm-sandalwood-bevel)"
                />
                <path
                  d="M366 238 L400 256 L434 238 M360 318 L400 338 L440 318"
                  fill="none"
                  stroke={state.completedActions.connect ? "#E8D1B5" : "#9E9A95"}
                  strokeOpacity={state.completedActions.connect ? "0.8" : "0.28"}
                  strokeWidth={state.completedActions.connect ? "1.8" : "1"}
                />

                {!state.completedActions.create && (
                  <g>
                    <polygon
                      points="366,178 400,124 434,178 400,192"
                      fill={isMagneticNear || state.phase === "creating" ? "rgba(232, 209, 181, 0.14)" : "rgba(198, 146, 85, 0.05)"}
                      stroke={isMagneticNear ? "#F4EFE6" : "#C69255"}
                      strokeOpacity={isMagneticNear ? "0.95" : state.phase === "creating" ? "0.7" : "0.38"}
                      strokeDasharray="5 5"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx="400"
                      cy="158"
                      r={isMagneticNear ? 7 : 4}
                      fill={isMagneticNear ? "#A81830" : "#C69255"}
                      fillOpacity={isMagneticNear ? "0.95" : "0.55"}
                    />
                  </g>
                )}

                {state.completedActions.create && (
                  <g data-testid="seated-keystone">
                    <polygon
                      points="356,184 400,104 444,184 400,198"
                      fill="url(#vm-ivory-plane)"
                      stroke="#F4EFE6"
                      strokeWidth="1.4"
                    />
                    <polygon
                      points="400,104 444,184 400,198"
                      fill="#141417"
                      fillOpacity="0.24"
                    />
                    <line x1="400" y1="104" x2="400" y2="198" stroke="#0B0B0D" strokeOpacity="0.45" strokeWidth="1.2" />
                    <circle cx="400" cy="156" r="4.5" fill="#A81830" />
                  </g>
                )}
              </g>

              {/* Interaction 1 — Loose Keystone Fragment */}
              {!state.completedActions.create && (
                <g>
                  <polygon points="108,360 202,360 190,342 120,342" fill="#18181D" stroke="#C69255" strokeOpacity="0.32" strokeWidth="1" />
                  <g
                    ref={fragmentGroupRef}
                    role="button"
                    tabIndex={isInteractive ? 0 : -1}
                    aria-label="Loose keystone fragment. Drag to the monolith crown or press Enter to place it."
                    aria-disabled={!isInteractive}
                    data-testid="vision-fragment"
                    className={`vision-monolith__drag-handle vision-monolith__svg-interactive ${
                      state.phase === "creating" ? "is-dragging" : ""
                    }`}
                    onPointerDown={handleFragmentPointerDown}
                    onPointerMove={handleFragmentPointerMove}
                    onPointerUp={(e) => finishDragSession(e, false)}
                    onPointerCancel={(e) => finishDragSession(e, true)}
                    onKeyDown={(e) =>
                      handleSvgKeyDown(e, () => dispatch({ type: "COMPLETE_CREATE" }))
                    }
                  >
                    <circle cx={FRAGMENT_ORIGIN.x} cy={FRAGMENT_ORIGIN.y} r="40" fill="transparent" />
                    <g className={state.phase === "creating" ? "" : "vision-monolith__ambient-drift"}>
                      <polygon
                        points={`${FRAGMENT_ORIGIN.x},${FRAGMENT_ORIGIN.y - 42} ${FRAGMENT_ORIGIN.x + 34},${FRAGMENT_ORIGIN.y + 18} ${FRAGMENT_ORIGIN.x},${FRAGMENT_ORIGIN.y + 32} ${FRAGMENT_ORIGIN.x - 34},${FRAGMENT_ORIGIN.y + 18}`}
                        fill="url(#vm-ivory-plane)"
                        stroke={state.phase === "creating" ? "#A81830" : "#F4EFE6"}
                        strokeWidth={state.phase === "creating" ? "2" : "1.2"}
                      />
                      <polygon
                        points={`${FRAGMENT_ORIGIN.x},${FRAGMENT_ORIGIN.y - 42} ${FRAGMENT_ORIGIN.x + 34},${FRAGMENT_ORIGIN.y + 18} ${FRAGMENT_ORIGIN.x},${FRAGMENT_ORIGIN.y + 32}`}
                        fill="#141417"
                        fillOpacity="0.22"
                      />
                      <circle cx={FRAGMENT_ORIGIN.x} cy={FRAGMENT_ORIGIN.y + 2} r="3.5" fill="#A81830" />
                    </g>
                  </g>
                </g>
              )}

              {/* Interaction 2 — Connection Bridge & Conduit Anchors */}
              {state.phase === "connecting" && activeConduitStart && liveLineEnd && (
                <line
                  x1={activeConduitStart.x}
                  y1={activeConduitStart.y}
                  x2={liveLineEnd.x}
                  y2={liveLineEnd.y}
                  stroke="#E8D1B5"
                  strokeOpacity="0.88"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                  pointerEvents="none"
                />
              )}

              {state.completedActions.connect && (
                <g data-testid="conduit-bridge">
                  <path
                    d={`M ${CONDUIT_COORDS.origin.x} ${CONDUIT_COORDS.origin.y} Q 400 344 ${CONDUIT_COORDS.resonance.x} ${CONDUIT_COORDS.resonance.y}`}
                    fill="none"
                    stroke="url(#vm-crimson-axis)"
                    strokeWidth="2.4"
                  />
                  <line
                    x1={CONDUIT_COORDS.origin.x}
                    y1={CONDUIT_COORDS.origin.y}
                    x2={CONDUIT_COORDS.resonance.x}
                    y2={CONDUIT_COORDS.resonance.y}
                    stroke="#E8D1B5"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  <circle cx="400" cy="368" r="5" fill="#0B0B0D" stroke="#E8D1B5" strokeWidth="1.5" />
                  <circle cx="400" cy="368" r="2" fill="#A81830" />
                </g>
              )}

              <g
                role="button"
                tabIndex={isInteractive && !state.completedActions.connect ? 0 : -1}
                aria-label="Origin conduit pillar. Select to start or complete a connection."
                aria-pressed={state.selectedConduit === "origin"}
                aria-disabled={!isInteractive || state.completedActions.connect}
                data-conduit-id="origin"
                data-testid="conduit-origin"
                className="vision-monolith__svg-interactive"
                onClick={() => handleConduitSelect("origin")}
                onKeyDown={(e) => handleSvgKeyDown(e, () => handleConduitSelect("origin"))}
              >
                <circle cx={CONDUIT_COORDS.origin.x} cy={CONDUIT_COORDS.origin.y} r="32" fill="transparent" />
                <polygon
                  points="196,432 234,432 228,376 202,376"
                  fill="#1C1C22"
                  stroke={
                    state.selectedConduit === "origin"
                      ? "#A81830"
                      : state.completedActions.connect
                        ? "#E8D1B5"
                        : "#C69255"
                  }
                  strokeWidth={state.selectedConduit === "origin" ? "2" : "1.2"}
                />
                <circle
                  cx={CONDUIT_COORDS.origin.x}
                  cy={CONDUIT_COORDS.origin.y}
                  r="7"
                  fill={state.completedActions.connect || state.selectedConduit === "origin" ? "#E8D1B5" : "#141417"}
                  stroke={state.selectedConduit === "origin" ? "#A81830" : "#E8D1B5"}
                  strokeWidth="1.5"
                />
              </g>

              <g
                role="button"
                tabIndex={isInteractive && !state.completedActions.connect ? 0 : -1}
                aria-label="Resonance conduit obelisk. Select to start or complete a connection."
                aria-pressed={state.selectedConduit === "resonance"}
                aria-disabled={!isInteractive || state.completedActions.connect}
                data-conduit-id="resonance"
                data-testid="conduit-resonance"
                className="vision-monolith__svg-interactive"
                onClick={() => handleConduitSelect("resonance")}
                onKeyDown={(e) => handleSvgKeyDown(e, () => handleConduitSelect("resonance"))}
              >
                <circle cx={CONDUIT_COORDS.resonance.x} cy={CONDUIT_COORDS.resonance.y} r="32" fill="transparent" />
                <polygon
                  points="566,432 604,432 598,376 572,376"
                  fill="#1C1C22"
                  stroke={
                    state.selectedConduit === "resonance"
                      ? "#A81830"
                      : state.completedActions.connect
                        ? "#E8D1B5"
                        : "#C69255"
                  }
                  strokeWidth={state.selectedConduit === "resonance" ? "2" : "1.2"}
                />
                <circle
                  cx={CONDUIT_COORDS.resonance.x}
                  cy={CONDUIT_COORDS.resonance.y}
                  r="7"
                  fill={state.completedActions.connect || state.selectedConduit === "resonance" ? "#E8D1B5" : "#141417"}
                  stroke={state.selectedConduit === "resonance" ? "#A81830" : "#E8D1B5"}
                  strokeWidth="1.5"
                />
              </g>

              {/* Interaction 3 — Concealed Discovery Seal */}
              <g
                role="button"
                tabIndex={isInteractive && !state.completedActions.discover ? 0 : -1}
                aria-label={
                  state.completedActions.discover
                    ? "Concealed seal unfolded, revealing inner compass."
                    : "Concealed stone seal. Select to unfold its inner structure."
                }
                aria-expanded={state.completedActions.discover}
                aria-disabled={!isInteractive || state.completedActions.discover}
                data-testid="vision-seal"
                className="vision-monolith__svg-interactive"
                onClick={handleDiscoverTrigger}
                onKeyDown={(e) => handleSvgKeyDown(e, handleDiscoverTrigger)}
              >
                <circle cx="645" cy="242" r="44" fill="transparent" />
                <polygon
                  points={
                    state.completedActions.discover
                      ? "645,192 670,214 645,232 620,214"
                      : "645,208 674,242 645,276 616,242"
                  }
                  fill="#1C1C22"
                  stroke={state.completedActions.discover ? "#E8D1B5" : "#C69255"}
                  strokeOpacity={state.completedActions.discover ? "0.8" : "0.45"}
                  strokeWidth="1.2"
                />
                <polygon
                  points={
                    state.completedActions.discover
                      ? "645,252 670,270 645,294 620,270"
                      : "645,216 668,242 645,268 622,242"
                  }
                  fill="#141417"
                  stroke="#9E9A95"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
                {state.completedActions.discover ? (
                  <g data-testid="revealed-seal-core">
                    <circle cx="645" cy="242" r="22" fill="#0B0B0D" stroke="#E8D1B5" strokeWidth="1.4" />
                    <polygon points="645,224 651,242 645,260 639,242" fill="#F4EFE6" />
                    <polygon points="627,242 645,236 663,242 645,248" fill="#C69255" />
                    <circle cx="645" cy="242" r="3.5" fill="#A81830" />
                  </g>
                ) : (
                  <line x1="628" y1="242" x2="662" y2="242" stroke="#C69255" strokeOpacity="0.55" strokeWidth="1.2" />
                )}
              </g>

              {isUnified && (
                <g data-testid="unified-composition" pointerEvents="none">
                  <circle
                    cx="400"
                    cy="275"
                    r="118"
                    fill="none"
                    stroke="#E8D1B5"
                    strokeOpacity="0.26"
                    strokeWidth="1"
                    strokeDasharray="3 6"
                  />
                  <line x1="400" y1="198" x2="400" y2="368" stroke="#E8D1B5" strokeOpacity="0.52" strokeWidth="1.4" />
                </g>
              )}
            </svg>

            {state.completedActions.discover && (
              <div className="vision-monolith__discovery-note" role="note" aria-label="Discovered inscription">
                <p className="vision-monolith__discovery-eyebrow">CONCEALED SEAL REVEALED</p>
                <p className="vision-monolith__discovery-quote">
                  &ldquo;What you shape outlasts the moment you made it.&rdquo;
                </p>
              </div>
            )}
          </div>

          {isInteractive && (
            <div className="vision-monolith__controls-bar" role="group" aria-label="Interactive sculpture controls">
              <button
                type="button"
                className={`vision-monolith__action-pill ${state.completedActions.create ? "is-done" : ""} ${
                  state.phase === "creating" ? "is-active" : ""
                }`}
                disabled={state.completedActions.create || isCompleted}
                onClick={() => dispatch({ type: "COMPLETE_CREATE" })}
              >
                <span className="vision-monolith__pill-kicker">
                  01 · CREATE {state.completedActions.create ? "· DONE" : ""}
                </span>
                <span className="vision-monolith__pill-title">
                  {state.completedActions.create ? "Keystone seated" : "Place keystone fragment"}
                </span>
              </button>

              <button
                type="button"
                className={`vision-monolith__action-pill ${state.completedActions.connect ? "is-done" : ""} ${
                  state.phase === "connecting" ? "is-active" : ""
                }`}
                disabled={state.completedActions.connect || isCompleted}
                onClick={() => {
                  if (!state.selectedConduit) {
                    dispatch({ type: "SELECT_CONDUIT", conduit: "origin" });
                  } else {
                    const next: ConduitId =
                      state.selectedConduit === "origin" ? "resonance" : "origin";
                    dispatch({ type: "SELECT_CONDUIT", conduit: next });
                  }
                }}
              >
                <span className="vision-monolith__pill-kicker">
                  02 · CONNECT {state.completedActions.connect ? "· DONE" : ""}
                </span>
                <span className="vision-monolith__pill-title">
                  {state.completedActions.connect
                    ? "Conduit bridged"
                    : state.selectedConduit
                      ? "Bridge to second anchor"
                      : "Bridge separate anchors"}
                </span>
              </button>

              <button
                type="button"
                className={`vision-monolith__action-pill ${state.completedActions.discover ? "is-done" : ""}`}
                disabled={state.completedActions.discover || isCompleted}
                onClick={handleDiscoverTrigger}
              >
                <span className="vision-monolith__pill-kicker">
                  03 · DISCOVER {state.completedActions.discover ? "· DONE" : ""}
                </span>
                <span className="vision-monolith__pill-title">
                  {state.completedActions.discover ? "Seal unfolded" : "Unfold concealed seal"}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Zone C — Instructions & Conclusion */}
        <div className="vision-monolith__conclusion">
          <p
            className="vision-monolith__status"
            data-kind={state.feedbackKind}
            role="status"
            aria-live="polite"
          >
            {state.statusMessage}
            {isInteractive && !isCompleted ? ` (${completedCount}/3 shaped)` : ""}
          </p>

          {isCompleted && (
            <div className="vision-monolith__final-block" data-testid="vision-completed-panel">
              <p className="vision-monolith__final-statement">
                You changed the shape of this world.
              </p>
              <div className="vision-monolith__final-actions">
                <Link to="/login?mode=signup" className="vision-monolith__cta-link">
                  <span>Explore what you can create at House of Ravana.</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className="vision-monolith__btn-secondary"
                  onClick={handleReplay}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Replay</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default VisionSection;
