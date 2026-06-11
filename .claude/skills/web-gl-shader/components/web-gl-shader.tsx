"use client";

import * as React from "react";

/**
 * WebGLShader — a dependency-free, fullscreen animated shader background.
 *
 * Renders a <canvas> that fills its parent and paints a flowing, fBm-based
 * color field on the GPU. No three.js, no external packages — just raw WebGL,
 * so it drops into any React / Next.js project.
 *
 * Usage:
 *   <div className="relative h-screen w-full">
 *     <WebGLShader className="absolute inset-0 -z-10" />
 *     <YourContent />
 *   </div>
 */

export interface WebGLShaderProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Hex colors blended across the field. 2–4 look best. */
  colors?: string[];
  /** Animation speed multiplier. Default 1. */
  speed?: number;
  /** Noise scale — larger = more, smaller cells. Default 1.6. */
  scale?: number;
  /** Cap the device pixel ratio for performance. Default 2. */
  maxDpr?: number;
}

const VERT = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_scale;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

// --- value noise + fbm ---------------------------------------------------
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float aspect = u_resolution.x / u_resolution.y;
  vec2 p = uv;
  p.x *= aspect;
  p *= u_scale;

  float t = u_time * 0.15;

  // domain-warp the field so it swirls instead of just scrolling
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, -t)));
  vec2 r = vec2(fbm(p + 4.0 * q + vec2(1.7, 9.2) + 0.25 * t),
                fbm(p + 4.0 * q + vec2(8.3, 2.8) - 0.20 * t));
  float f = fbm(p + 4.0 * r);

  f = clamp(f * 0.5 + 0.5, 0.0, 1.0);
  float g = clamp(length(q), 0.0, 1.0);

  vec3 col = mix(u_c0, u_c1, smoothstep(0.0, 0.6, f));
  col = mix(col, u_c2, smoothstep(0.4, 1.0, f));
  col = mix(col, u_c3, smoothstep(0.2, 0.9, g));

  // subtle vignette for depth
  float vig = smoothstep(1.25, 0.25, length(uv - 0.5));
  col *= 0.85 + 0.15 * vig;

  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("WebGLShader compile error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function WebGLShader({
  colors = ["#0f172a", "#4f46e5", "#06b6d4", "#a855f7"],
  speed = 1,
  scale = 1.6,
  maxDpr = 2,
  className,
  style,
  ...props
}: WebGLShaderProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  // Keep the latest props in refs so the render loop never needs to restart.
  const propsRef = React.useRef({ colors, speed, scale, maxDpr });
  propsRef.current = { colors, speed, scale, maxDpr };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      (canvas.getContext("webgl", { antialias: true }) as WebGLRenderingContext) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (!gl) {
      console.warn("WebGLShader: WebGL not supported.");
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("WebGLShader link error:", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uScale = gl.getUniformLocation(program, "u_scale");
    const uC = [0, 1, 2, 3].map((i) =>
      gl.getUniformLocation(program, `u_c${i}`)
    );

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, propsRef.current.maxDpr);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const { colors: cols, speed: spd, scale: scl } = propsRef.current;
      const elapsed = ((now - start) / 1000) * spd;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduceMotion ? 0.0 : elapsed);
      gl.uniform1f(uScale, scl);

      const palette = (cols.length ? cols : ["#000000"]).slice(0, 4);
      while (palette.length < 4) palette.push(palette[palette.length - 1]);
      palette.forEach((hex, i) => {
        const [r, g, b] = hexToRgb(hex);
        gl.uniform3f(uC[i], r, g, b);
      });

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div
      className={className}
      style={{ position: "relative", overflow: "hidden", ...style }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </div>
  );
}

export default WebGLShader;
