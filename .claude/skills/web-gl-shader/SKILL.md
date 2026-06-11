---
name: web-gl-shader
description: "Animated WebGL shader background component for websites. Fullscreen, GPU-rendered, flowing/animated gradient hero background. Dependency-free raw WebGL (no three.js, no @paper-design/shaders). Use when building a website, landing page, hero section, or portfolio that needs an animated shader / mesh-gradient / flowing color background. Stacks: React, Next.js, Tailwind, shadcn/ui, .tsx. Keywords: shader background, animated gradient, mesh gradient, hero background, WebGL, canvas, fluid, aurora, noise, fBm. Originally from 21st.dev designali-in/web-gl-shader, re-implemented self-contained."
---

# WebGL Shader

A drop-in **animated WebGL shader background** for websites. Renders a flowing,
domain-warped fBm color field on the GPU inside a `<canvas>` that fills its
parent. Self-contained raw WebGL — **no three.js, no external packages** — so it
works in any React / Next.js project even offline.

> Note: The original lives at `https://21st.dev/r/designali-in/web-gl-shader`.
> That host is not always reachable from sandboxed environments, so this skill
> ships a faithful, dependency-free re-implementation you can use directly.

## When to use

Reach for this when a site needs an eye-catching animated background:
- Landing-page / hero sections
- Portfolio splash screens
- SaaS or product marketing pages
- Login / auth screens that want some life behind the form
- Anywhere a static gradient feels flat and you want subtle GPU motion

## Install

The component is at `components/web-gl-shader.tsx` in this skill folder.

**Recommended — copy it in:**
1. Copy `components/web-gl-shader.tsx` into the target project, e.g.
   `components/ui/web-gl-shader.tsx`.
2. Ensure the project is a React/Next.js app (it uses `"use client"` for the
   App Router; harmless elsewhere). No dependencies to install.

**Via shadcn (when 21st.dev is reachable):**
```bash
npx shadcn@latest add https://21st.dev/r/designali-in/web-gl-shader
```
A shadcn registry manifest mirroring this component is in
`registry/web-gl-shader.json` for reference.

## Usage

Place it behind your content with absolute positioning:

```tsx
import { WebGLShader } from "@/components/ui/web-gl-shader";

export default function Hero() {
  return (
    <section className="relative h-screen w-full">
      <WebGLShader className="absolute inset-0 -z-10" />
      <div className="relative z-10 flex h-full items-center justify-center">
        <h1 className="text-6xl font-bold text-white">Your headline</h1>
      </div>
    </section>
  );
}
```

## Props

| Prop      | Type       | Default                                          | Description                                  |
| --------- | ---------- | ------------------------------------------------ | -------------------------------------------- |
| `colors`  | `string[]` | `["#0f172a","#4f46e5","#06b6d4","#a855f7"]`      | Hex palette blended across the field (2–4).  |
| `speed`   | `number`   | `1`                                              | Animation speed multiplier.                  |
| `scale`   | `number`   | `1.6`                                            | Noise scale — larger = more, smaller cells.  |
| `maxDpr`  | `number`   | `2`                                              | Caps device pixel ratio for performance.     |

Plus any standard `div` props (`className`, `style`, `id`, …).

## Notes

- **Performance:** renders a single fullscreen triangle each frame; DPR is
  capped via `maxDpr`. Lower it to `1` on heavy pages.
- **Accessibility:** honors `prefers-reduced-motion` — when set, the shader
  freezes to a static frame instead of animating.
- **Resize:** a `ResizeObserver` keeps the canvas crisp as the container
  changes size; the render loop is cleaned up on unmount.
- **Customizing the look:** edit the `FRAG` GLSL string. The `fbm`/domain-warp
  section controls the flow; the `mix(...)` calls control how the palette maps
  onto the field.
