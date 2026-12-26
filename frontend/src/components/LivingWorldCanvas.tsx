import { useEffect, useRef, useState } from "react";

export type LivingWorldMode = "landing" | "login" | "dashboard" | "admin";

interface LivingWorldCanvasProps {
  mode: LivingWorldMode;
  className?: string;
}

const MODE_INDEX: Record<LivingWorldMode, number> = {
  landing: 0,
  login: 1,
  dashboard: 2,
  admin: 3,
};

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;

varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform float u_scroll;
uniform float u_mode;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

  vec3 obsidian = vec3(0.031, 0.031, 0.035);
  vec3 deepCrimson = vec3(0.396, 0.051, 0.106);
  vec3 primaryRed = vec3(0.710, 0.071, 0.165);
  vec3 warmIvory = vec3(0.961, 0.941, 0.914);

  float t = u_time;
  float cursorDist = length(p - m);
  float cursorLight = exp(-cursorDist * 3.0) * 0.28;

  // Subtle 35mm analog film grain to eliminate synthetic digital smoothness
  float grain = (hash(uv * u_resolution + fract(t * 17.0) * 100.0) - 0.5) * 0.022;

  vec3 col = obsidian;

  if (u_mode < 0.5) {
    // 0: LANDING — Architectural Clerestory Light & Chiaroscuro Shadows
    float diag = p.x * 0.72 + p.y * 0.55 - u_scroll * 0.45;
    float shaft1 = exp(-pow(sin(diag * 3.2 - t * 0.22), 2.0) * 6.5);
    float shaft2 = exp(-pow(sin(diag * 5.8 + t * 0.14 + 1.1), 2.0) * 9.0) * 0.55;
    float caustic = noise(vec2(p.x * 2.4 + t * 0.08, p.y * 1.6 - t * 0.05));
    float floorPool = exp(-abs(p.y + 0.34 - sin(t * 0.25) * 0.03) * 5.5) * (0.35 + caustic * 0.45);

    col += deepCrimson * (shaft1 * 0.62 + shaft2 * 0.48 + floorPool * 0.75);
    col += primaryRed * pow(shaft1, 2.5) * 0.36;
    col += warmIvory * pow(shaft1, 6.0) * 0.06;
    col += primaryRed * cursorLight * (0.6 + shaft1 * 0.4);
  } else if (u_mode < 1.5) {
    // 1: LOGIN — The Threshold (Vertical Architectural Doorway Light-Slit)
    float slitX = p.x + 0.12 + sin(t * 0.28) * 0.025;
    float slitMask = smoothstep(0.32, 0.04, abs(slitX)) * smoothstep(-0.38, 0.25, p.y);
    float spill = exp(-abs(slitX) * 4.2) * smoothstep(0.45, -0.45, p.y);
    float breath = 0.78 + 0.22 * sin(t * 0.7);
    float floorShear = exp(-abs(p.y + 0.32) * 7.5) * exp(-abs(slitX) * 2.2);

    col += deepCrimson * (spill * 0.85 + floorShear * 0.9) * breath;
    col += primaryRed * slitMask * 0.42 * breath;
    col += warmIvory * pow(slitMask, 4.0) * 0.11 * breath;
    col += primaryRed * cursorLight * 0.7;
  } else if (u_mode < 2.5) {
    // 2: DASHBOARD — The Personal Realm (Grazing Studio Light & Subtle Horizon)
    float horizon = exp(-abs(p.y - 0.18 + sin(t * 0.2 + p.x) * 0.04) * 3.8);
    float textureWave = noise(vec2(p.x * 2.0 + t * 0.06, p.y * 2.0 - t * 0.04));
    float sideRim = exp(-length(p - vec2(-0.45, 0.22)) * 2.1);

    col += deepCrimson * (horizon * 0.52 + sideRim * 0.58) * (0.75 + textureWave * 0.25);
    col += primaryRed * pow(horizon, 2.2) * 0.28;
    col += primaryRed * cursorLight * 0.6;
  } else {
    // 3: ADMIN — Sovereign Operations (Precision Coordinate Grid & Telemetry Sweep)
    vec2 gridUv = fract(uv * vec2(28.0 * aspect, 28.0));
    float gridLine = step(0.968, gridUv.x) + step(0.968, gridUv.y);
    float sweepY = fract(t * 0.085);
    float sweep = exp(-abs(uv.y - (1.0 - sweepY)) * 20.0);

    col += primaryRed * min(1.0, gridLine) * 0.08;
    col += deepCrimson * sweep * 0.45;
    col += primaryRed * pow(sweep, 3.0) * 0.32;
    col += primaryRed * cursorLight * 0.4;
  }

  float vig = smoothstep(1.28, 0.24, length(uv - 0.5));
  col *= mix(0.64, 1.0, vig);
  col += grain;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Shared GPU-accelerated GLSL Architectural Light Wallpaper across Landing, Login, User Dashboard, and Admin.
 * Pauses on hidden tabs, respects prefers-reduced-motion and html.a11y-reduced-motion,
 * caps DPR for mobile/desktop performance, and falls back gracefully if WebGL is unavailable.
 */
export function LivingWorldCanvas({ mode, className = "" }: LivingWorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      setWebglReady(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, "u_time");
    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uScroll = gl.getUniformLocation(program, "u_scroll");
    const uMode = gl.getUniformLocation(program, "u_mode");

    let targetMouseX = 0.5;
    let targetMouseY = 0.45;
    let currentMouseX = 0.5;
    let currentMouseY = 0.45;
    let scrollProgress = 0;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dprCap = w < 768 ? 1 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = e.clientX / Math.max(window.innerWidth, 1);
      targetMouseY = 1 - e.clientY / Math.max(window.innerHeight, 1);
    };

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isReduced = () => mq.matches || document.documentElement.classList.contains("a11y-reduced-motion");

    let rafId = 0;
    const startTime = performance.now();

    const drawFrame = (timeSec: number) => {
      currentMouseX += (targetMouseX - currentMouseX) * 0.06;
      currentMouseY += (targetMouseY - currentMouseY) * 0.06;

      gl.uniform1f(uTime, timeSec);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, currentMouseX, currentMouseY);
      gl.uniform1f(uScroll, scrollProgress);
      gl.uniform1f(uMode, MODE_INDEX[mode]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const tick = (now: number) => {
      if (document.hidden || isReduced()) {
        rafId = 0;
        return;
      }
      drawFrame((now - startTime) * 0.001);
      rafId = window.requestAnimationFrame(tick);
    };

    const startOrStop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (isReduced()) {
        drawFrame(2.4);
      } else if (!document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    onScroll();
    startOrStop();

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", startOrStop);
    mq.addEventListener("change", startOrStop);

    const observer = new MutationObserver(startOrStop);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", startOrStop);
      mq.removeEventListener("change", startOrStop);
      observer.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [mode]);

  if (!webglReady) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className}`.trim()}
      style={{ zIndex: 0 }}
    />
  );
}
