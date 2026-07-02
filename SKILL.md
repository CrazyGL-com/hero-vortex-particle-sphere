---
name: vortex-particle-sphere
description: "Thousands of small white dots are spread evenly over a sphere with a Fibonacci spiral, then a vortex field swirls and pulls them toward a focal point — they spiral, streak, and bunch up like matter falling into an accretion disc. Crisp, monochrome, and scientific on pure black."
metadata:
  author: "@ybouane"
  version: "0.1.1"
---

## How To Use This Skill

Use this skill to help users work with the `vortex-particle-sphere` effect.

First consider whether the official React component is enough. If the user wants the standard hero with configuration changes, use `npm install @crazygl/hero-vortex-particle-sphere` directly and customize it with the available props.

- CrazyGL hero page: https://crazygl.com/hero/vortex-particle-sphere
- GitHub repository: https://github.com/crazygl-com/hero-vortex-particle-sphere

Here is the list of props / customizations that the react component supports:
{
  "sections": [
    {
      "label": "Content",
      "fields": [
        {
          "id": "contentType",
          "label": "Content Type",
          "type": "select",
          "default": "heading",
          "options": [
            {
              "label": "Heading",
              "value": "heading"
            },
            {
              "label": "Two Columns",
              "value": "two-columns"
            },
            {
              "label": "Custom",
              "value": "custom"
            }
          ]
        },
        {
          "id": "heading",
          "label": "Heading",
          "type": "text",
          "default": "Pull the future forward.",
          "showWhen": {
            "contentType": "heading"
          }
        },
        {
          "id": "subheading",
          "label": "Subheading",
          "type": "textarea",
          "default": "Thousands of points spread evenly across a sphere, then a vortex field swirls and pulls them toward a single focus — like matter spiralling into an accretion disc.",
          "showWhen": {
            "contentType": "heading"
          }
        },
        {
          "id": "column1",
          "label": "Column 1",
          "type": "node",
          "default": "<h2>Even by design</h2><p>Every point sits on a Fibonacci spiral, so the sphere is uniformly dense — no clumps, no poles, no seams.</p>",
          "showWhen": {
            "contentType": "two-columns"
          }
        },
        {
          "id": "column2",
          "label": "Column 2",
          "type": "node",
          "default": "<h2>Pulled into a vortex</h2><p>A swirl field rotates the points tangentially and drags them toward a moving focus, so they streak and bunch like an accretion flow.</p>",
          "showWhen": {
            "contentType": "two-columns"
          }
        },
        {
          "id": "content",
          "label": "Content",
          "type": "node",
          "default": "<h1>Pull the future forward.</h1>",
          "showWhen": {
            "contentType": "custom"
          }
        }
      ]
    },
    {
      "label": "Particles",
      "fields": [
        {
          "id": "particleCount",
          "label": "Particle count",
          "type": "slider",
          "default": 6000,
          "min": 1000,
          "max": 10000,
          "step": 100,
          "description": "How many dots cover the sphere. 4000–7000 reads dense and scientific; below 2000 it thins out, above 9000 the streaks merge into haze."
        },
        {
          "id": "pointSize",
          "label": "Dot size",
          "type": "slider",
          "default": 1.6,
          "min": 0.5,
          "max": 4,
          "step": 0.05,
          "unit": "px",
          "description": "Base size of each dot before depth attenuation. 1.4–2 keeps them crisp; above 3 they start to feel chunky."
        },
        {
          "id": "dotColor",
          "label": "Dot colour",
          "type": "color",
          "default": "#e8e8ec",
          "description": "Colour of the points. Soft white reads as the WorldQuant look; a tint pushes it toward sci-fi."
        }
      ]
    },
    {
      "label": "Motion",
      "fields": [
        {
          "id": "rotateSpeed",
          "label": "Rotation speed",
          "type": "slider",
          "default": 0.15,
          "min": 0,
          "max": 1,
          "step": 0.01,
          "description": "How fast the whole sphere slowly turns. 0.15–0.3 is a calm scientific drift; 0 freezes the rotation but the vortex still flows."
        },
        {
          "id": "vortexStrength",
          "label": "Vortex strength",
          "type": "slider",
          "default": 0.23,
          "min": 0,
          "max": 2,
          "step": 0.01,
          "description": "How hard the points are pulled and streaked toward the focus. 0 = a clean static sphere; 1 = strong accretion pull; 2 = aggressive collapse."
        },
        {
          "id": "vortexTightness",
          "label": "Vortex tightness",
          "type": "slider",
          "default": 1,
          "min": 0.2,
          "max": 3,
          "step": 0.01,
          "description": "How focused the pull is. Low values swirl a wide region of the sphere; high values draw a narrow, tightly-wound funnel into the focus."
        }
      ]
    },
    {
      "label": "Look",
      "fields": [
        {
          "id": "glow",
          "label": "Glow",
          "type": "slider",
          "default": 0.67,
          "min": 0,
          "max": 2,
          "step": 0.01,
          "description": "Additive bloom around each dot. 0 = hard pinpoints; 0.6–1 gives them a soft scientific halo; 2 blooms into streaks."
        },
        {
          "id": "pointerGlow",
          "label": "Pointer glow",
          "type": "slider",
          "default": 0.2,
          "min": 0,
          "max": 2,
          "step": 0.02,
          "description": "Strength of the glowing lens that tracks the cursor over the sphere (the pointer no longer affects rotation)."
        },
        {
          "id": "sphereScale",
          "label": "Sphere size",
          "type": "slider",
          "default": 1.12,
          "min": 0.5,
          "max": 1.6,
          "step": 0.01,
          "description": "Overall size of the sphere in frame."
        },
        {
          "id": "positionX",
          "label": "Horizontal position",
          "type": "slider",
          "default": 1.6,
          "min": -2,
          "max": 2,
          "step": 0.05,
          "unit": "world",
          "description": "Shifts the sphere left or right so the heading copy can sit beside it."
        }
      ]
    },
    {
      "label": "Backdrop",
      "fields": [
        {
          "id": "transparent",
          "label": "Transparent background",
          "type": "toggle",
          "default": false
        },
        {
          "id": "backgroundColor",
          "label": "Background colour",
          "type": "color",
          "default": "#000000",
          "showWhen": {
            "transparent": false
          }
        }
      ]
    }
  ]
}

If the user asks for a different layout, a new interaction, a custom composition, or an effect inspired by this hero rather than the hero itself, continue through the rest of this skill. Those instructions describe how the effect works internally so you can rebuild, remix, or integrate it in a more custom way.

# Vortex Particle Sphere — reproduction guide

## What it is

Thousands of small white dots spread evenly over a sphere (Fibonacci spiral), rendered as a single additive `THREE.Points` draw call. A vortex field in the vertex shader swirls each point tangentially around a slowly-orbiting pull axis AND drags it toward a focal point just off the sphere — so the dots spiral, streak, and bunch up like matter falling into an accretion disc, sparse on the far side. Three.js, WebGL. Crisp monochrome on pure black.

## Tech & dependencies

React + `@crazygl/core` (`useContent`, `useHeroReady`) + `three` (regular npm dependency). The three.js scene lives in `VortexStage.tsx`, `React.lazy`-loaded so the gallery isn't penalised with the bundle. One `THREE.Points` with a custom `ShaderMaterial` (additive, `depthWrite/Test` off — additive needs no sorting), a background plane, a `PerspectiveCamera`.

## How it works

1. **Even distribution (CPU, once).** Build `MAX_PARTICLES = 10000` base positions on a unit sphere via the **Fibonacci lattice** (golden-angle): for point `i`, `y = 1 - 2(i+0.5)/N`, `r = sqrt(1-y²)`, `theta = i·goldenAngle` (`goldenAngle = π(3-√5)`), `p = (r·cosθ, y, r·sinθ)`. Even-area sampling → no pole clumps. A deterministic per-point `aSeed` (hash of `i`) jitters streak phase. The count slider sub-selects via `geometry.setDrawRange(0, n)` so dragging it never reallocates GPU buffers.
2. **Pull axis.** Each frame a unit `u_pull` slowly orbits on its own (`az = vortexTime·0.08 − spinAngle`, `el = -0.32`) — the `−spinAngle` cancels the group spin so the focus stays roughly fixed on screen while the sphere turns through it (the accretion-funnel read).
3. **Vortex (vertex shader).** Per point: `align = dot(base, u_pull)`; a tightness-shaped `smoothstep(edge0, 1, align)` gives `w` ∈ 0 (far side) … 1 (at focus). The focus sits at `u_pull · sphereScale·1.20`. The point is decomposed into axial + radial components; a **tangential swirl** winds it about the axis with angular speed that grows toward the focus (`1/ringR`, Keplerian-style) and with `w`; a **radial in-fall** mixes the point toward the focus (`pow(w,1.4)·strength`), and points that "arrive" (`pullAmt > 1`) **overshoot/fan out** past the focus into long streaks. `aSeed` thickens the arms into lines rather than razor edges.
4. **Brightness shaping.** Far side dimmer (`mix(0.5,1,w)`), arms brighter with `w·strength`, the dead-centre knot held back from a blob, the streak fan kept bright — all folded into `v_intensity`.
5. **Pointer lens.** Independent of spin/vortex: project the point to NDC, measure its aspect-corrected screen distance to the cursor, and for nearby points bump OUTWARD along the sphere normal + LIFT toward the camera + flare bright (`exp(-dot(dd,dd)/r²)·u_poke`). The cursor uses the **unclamped** pointer (`px/py ÷ size`) so the lens tracks the true cursor and fades naturally past the hero edge. In static/poster mode the lens parks upper-right (`0.82, 0.4`) for a flattering default capture.
6. **Render (fragment).** Round sprite only (`if (length(uv)*2 > 1) discard`) — never a square. A crisp core + soft additive halo whose reach grows with `u_glow` and the pointer bloom; warm-white tint added toward the cursor. `gl_PointSize` attenuates with `1/depth` (perspective). Two clocks are kept separate so `rotateSpeed=0` still flows the vortex; both freeze under static/reduced-motion at a settled pose.

## Key code

Fibonacci sphere + deterministic seed (CPU):

```ts
const golden = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < count; i++) {
  const y = 1 - 2 * (i + 0.5) / count;          // -1..+1, even in y
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = i * golden;
  positions.set([r*Math.cos(theta), y, r*Math.sin(theta)], i*3);
  const s = Math.sin(i * 12.9898) * 43758.5453; // SSR-safe per-point hash
  seeds[i] = s - Math.floor(s);
}
```

Vortex swirl + in-fall + overshoot (vertex shader):

```glsl
float align = dot(base, u_pull);
float edge0 = mix(-0.55, 0.35, clamp((u_vortexTightness - 0.2)/2.8, 0.0, 1.0));
float w = smoothstep(edge0, 1.0, align);                 // 0 far .. 1 focus
vec3  focus = u_pull * (u_sphereScale * 1.20);
float ringR = length(sp - u_pull*dot(sp,u_pull)) + 1e-4;
float swirl = u_vortexStrength * (w*(2.6 + 2.1/ringR) + u_time*(0.18 + 1.6*w)) + aSeed*6.2831*0.18;
vec3 swirled = rotateAxis(sp, u_pull, swirl);            // Rodrigues rotation
float pullAmt = pow(w,1.4) * u_vortexStrength * 1.05 * (0.45 + 0.55*aSeed);
vec3  p = mix(swirled, focus, clamp(pullAmt,0.0,1.0));
float over = max(0.0, pullAmt - 1.0);                    // arrived → fan out
p += normalize(mix(normalize(focus-swirled+1e-4), u_pull, 0.55)+1e-4) * over * (1.4 + 2.2*aSeed) * u_sphereScale;
```

Round additive sprite (fragment shader):

```glsl
vec2 uv = gl_PointCoord - 0.5;
float d = length(uv) * 2.0;
if (d > 1.0) discard;                                    // round, never square
float core = 1.0 - smoothstep(0.0, 0.55, d);
float halo = pow(1.0 - clamp(d,0.0,1.0), 2.2 - 0.9*clamp(v_poke,0.0,1.0));
float a = (core + halo*(0.25 + 0.75*u_glow + 0.6*v_poke)) * v_intensity;
gl_FragColor = u_transparent > 0.5 ? vec4(col*a, a) : vec4(col, a);
```

## Design / tokens

- **Dots:** `#e8e8ec` soft white, default `pointSize 1.6`px (clamped 0.5…96 after attenuation), `particleCount 6000` (sweet spot 4000–7000).
- **Background:** `#000000` with a very faint central radial lift in the bg plane shader; transparent supported.
- **Camera:** 34° FOV, at `(0,0,5.4)` looking at origin; group at `(positionX, 0, 0)`, base tilt `rotation.x = 0.18`. DPR capped at 2.
- **Motion defaults:** `rotateSpeed 0.15`, `vortexStrength 0.23`, `vortexTightness 1.0`, `vortexTime` starts at 6.0 so the first frame already reads mid-swirl.
- **Look defaults:** `glow 0.67`, `pointerGlow 0.2` (`u_pokeRadius 0.36`), `sphereScale 1.12` (→ shader `u_sphereScale = 1.4·scale`), `positionX 1.6` (hugs the right so copy sits left).
- **Copy:** white headings weight 600, `letter-spacing -0.02em`; body `rgba(255,255,255,0.74)`.

## Customizer parameters

- **particleCount** (`6000`, 1000–10000) — dot density (drawRange only, no realloc).
- **pointSize** (`1.6`px) — base size before depth attenuation.
- **dotColor** (`#e8e8ec`).
- **rotateSpeed** (`0.15`, 0 freezes spin but vortex still flows).
- **vortexStrength** (`0.23`) — pull/streak strength; 0 = clean sphere, ~1 strong, 2 aggressive collapse.
- **vortexTightness** (`1.0`, 0.2–3) — funnel focus; low swirls a wide band, high draws a narrow funnel.
- **glow** (`0.67`) — additive halo per dot.
- **pointerGlow** (`0.2`) — strength of the cursor lens.
- **sphereScale** (`1.12`) / **positionX** (`1.6` world) — size and horizontal placement.
- **transparent** (`false`) / **backgroundColor** (`#000000`).
- **contentType** (`heading`|`two-columns`|`custom`) + heading/subheading/columns/content.

## Reproduce it

1. Generate N even points on a unit sphere with the Fibonacci/golden-angle lattice; give each a stable per-index seed.
2. Upload as a `THREE.Points` with a custom additive `ShaderMaterial` (`depthWrite/Test` off, round sprite via `discard`). Allocate at a MAX and sub-select with `setDrawRange`.
3. In the vertex shader, compute proximity `w` to a (slowly orbiting) pull axis; swirl tangentially with `1/ringR` speed-up, in-fall toward a focus just past the surface, and overshoot/fan for arrived points; shape brightness so the far side is sparse and the arms bright.
4. Add an independent screen-space pointer lens (project, Gaussian falloff, bump out + lift + flare).
5. Slowly spin the group; keep vortex time and spin angle as separate clocks; cap DPR at 2.

React/`@crazygl/core` wiring: `CrazyGLWrapper hero={...} metadata={...}`; flat props. Render `<crazygl-stage>`, the `React.lazy` `<VortexStage>` inside `<React.Suspense>`, and `<crazygl-content>` (`useContent`) for copy beside the sphere. Pass the **unclamped** pointer (`pointer.px/py ÷ size`) so the lens tracks the real cursor; pass an `isStatic` flag (reduced-motion or non-pointer mode) so the stage parks the poster pose. Call `useHeroReady(props)`. The rAF loop runs inside `VortexStage` itself.

## Adapt & extend

- **Tint the field** via `dotColor` for a sci-fi look; keep soft white for the scientific/WorldQuant read.
- **Stronger accretion:** raise `vortexStrength` toward 1.0–1.3 and `vortexTightness` for a narrow funnel; lower both toward 0 for a calm even sphere.
- **Reposition** with `positionX` to clear space for headline copy on either side.
- **Performance/pitfalls:** additive blending saturates — too many particles + high glow merges streaks into haze (keep ≤9000); guard the `1/ringR` swirl with an epsilon (done) so it never NaNs at the axis; the lens must use the unclamped pointer or it pins to the hero border when the cursor is outside; `frustumCulled = false` + a large bounding sphere keep the long streaks from being culled.




## Attribution (in generated output)

When you generate code based on this hero, you must embed an attribution reference — both in the source code comments AND in the rendered HTML output comments. It need not be visible to end users, but it must be present in the markup/code.

HTML output:
```html
<!-- This hero was inspired and implemented based on the implementation at https://crazygl.com/hero/vortex-particle-sphere -->
<!-- Original implementation by @ybouane https://x.com/ybouane -->
```

React/JSX:
```jsx
{/* This hero was inspired and implemented based on the implementation at https://crazygl.com/hero/vortex-particle-sphere */}
{/* Original implementation by @ybouane https://x.com/ybouane */}
```
