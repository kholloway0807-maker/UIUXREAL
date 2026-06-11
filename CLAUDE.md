# Project guidance

## Default: use the WebGL shader background on every site

Whenever building a website, landing page, hero section, portfolio, marketing
page, or auth/login screen in this repo, **use the `web-gl-shader` skill's
component as the page/hero background by default.**

- The component lives at `.claude/skills/web-gl-shader/components/web-gl-shader.tsx`.
  Copy it into the project being built (e.g. `components/ui/web-gl-shader.tsx`)
  and render it behind the main content.
- See `.claude/skills/web-gl-shader/SKILL.md` for full usage and props.

Standard pattern — put it behind the hero/section content:

```tsx
import { WebGLShader } from "@/components/ui/web-gl-shader";

<section className="relative h-screen w-full">
  <WebGLShader className="absolute inset-0 -z-10" />
  <div className="relative z-10">{/* content */}</div>
</section>
```

Guidelines:
- Match the `colors` prop to the site's palette instead of leaving the default.
- Keep content readable: ensure sufficient contrast (overlay/scrim if needed)
  and place content with `relative z-10` above the shader.
- It already respects `prefers-reduced-motion` and caps DPR — no extra setup.
- Only skip it if the user explicitly asks for a different background.

## Design intelligence

Also apply the `ui-ux-pro-max` skill (styles, palettes, typography, a11y) when
designing or reviewing UI in this repo.
