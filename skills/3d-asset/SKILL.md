---
name: 3d-asset
description: Build a hand-crafted 3D asset or scene for the web in three.js / React Three Fiber (procedural geometry, canvas textures, physical materials, motivated light), then check it with screenshots until it holds up. Use for any 3D prop, hero object, room, character or camera move, even "small" 3D bits.
---

# Building a 3D asset

The goal is an object that makes people stop scrolling, not a placeholder. Plain boxes, spheres and
default grey materials are never the finished state.

This skill assumes React Three Fiber (`@react-three/fiber`, `@react-three/drei`,
`@react-three/postprocessing`). The same rules apply to plain three.js: swap `useFrame` for your own
render loop.

## Worked examples

[`examples/`](examples/) next to this file holds complete assets built to this bar. Each is one
`<Name>.tsx` (with the plan comment at the top) plus helpers in `<Name>/`. Read the one closest to
your task before starting, and borrow its techniques:

| Example | Shows |
|---|---|
| [`DeskLamp`](examples/DeskLamp.tsx) | Lathe shade with rolled rim, helix springs, braided cord along a curve, wood grain canvas texture, a bulb as the motivated key light |
| [`NeonSign`](examples/NeonSign.tsx) | Hand-authored letter curves as glass tubes, emissive core plus glass sheath, blockout paint, coloured light spill on a procedural brick wall, neon flicker |
| [`Terrarium`](examples/Terrarium.tsx) | Thick-walled transmissive glass, phyllotaxis succulent from custom leaf geometry, instanced pebbles, displaced moss, window light |
| [`PocketWatch`](examples/PocketWatch.tsx) | Polished and worn metal with a Lightformer environment, canvas-drawn dial text, bevelled extruded hands, instanced chain links along a curve, live ticking |

The examples import only three, `@react-three/fiber`, `@react-three/drei`, React and
[`noise.ts`](noise.ts). Each exports a `meta` (camera, background, bloom) and a default component
taking `{ reduced }`. See [`examples/types.ts`](examples/types.ts).

## 0. Reuse check

Look for an asset in the project that is close to what you need (an asset index such as `ASSETS.md`,
a `three/` or `scene/` folder), then at the examples above. If one is close, copy and adapt it (new
proportions, materials, seed) with a `// from …` line at the top. Don't redraw what already exists.

## 1. Plan before you code

Write down, in a comment at the top of the file:

- **Reference**: what the real object looks like. Silhouette, proportions, and the three details that
  make it recognisable. For a desk lamp: enamel shade with a rolled rim, braided cord, bulb visible
  from below.
- **Scale** in scene units, and an exported dims constant (`export const LAMP = { … } as const`) so
  other parts of the scene can place things against it.
- **Materials**: what each part is made of and how it reacts to light.
- **Motion**: what moves, why (a story or interaction reason), and what the reduced-motion version
  shows.
- **Camera**: where it's seen from, and how close it gets.

## 2. Geometry: real silhouettes

- Pick the construction that fits:
  - `LatheGeometry` for turned objects (shades, bulbs, bottles, reels).
  - `TubeGeometry` along a `CatmullRomCurve3` for cords, neon tubes, tape, cables.
  - `ExtrudeGeometry` with bevel for logos, letters and flat parts.
  - A custom `BufferGeometry` from a profile plus displacement for organic forms (fruit, rocks,
    fabric).
- **Bevel or round every edge the camera can see.** Sharp 90° box edges read as fake. Use
  `RoundedBox` from drei or bevelled extrusions.
- **Seeded imperfection**: displace vertices with value noise or fbm using a fixed seed, so the shape
  is organic but identical between renders and screenshots. [`noise.ts`](noise.ts) next to this file
  has a seeded `rng`, `noise3` and `fbm3` you can copy into the project.
- Build in parts (body, rim, screws, label) as a `<group>`. The small parts are what sell it.
- Memoize geometry with `useMemo` and dispose of it on unmount.

## 3. Surfaces: textures and materials

- Generate textures on a canvas at 1024–2048 px: an albedo map plus a roughness and/or bump/normal
  map. Wear, dust, print, paper fibre, skin pores, scratches. Draw with the seeded `rng` so they're
  stable.
- Wrap the canvas in a `THREE.CanvasTexture`. Set `colorSpace = THREE.SRGBColorSpace` on colour maps
  only (not on roughness or bump maps), and raise `anisotropy`.
- For text on a texture, wait for web fonts (`await document.fonts.ready`) and read the actual font
  family from CSS (for example a `next/font` CSS variable) before drawing.
- `MeshStandardMaterial` for most things. `MeshPhysicalMaterial` for plastic film, glass and lacquer
  (`transmission`, `thickness`, `clearcoat`, `sheen`).
- Emissive parts (neon, bulbs, screens) get an `emissiveIntensity` above the bloom threshold, so only
  they glow.
- No network assets at runtime: no HDR files or GLTF models from CDNs. Everything is procedural or
  shipped in the project's static folder.

## 4. Light and mood

- Light must be **motivated**: it comes from something in the scene (a lamp, a window, a neon sign).
  Use one key `spotLight` or `directionalLight` with shadows, plus a weak fill.
- Reflections come from an offline environment: drei `<Environment frames={1}>` with a few
  `<Lightformer>`s in the scene's colours, instead of a downloaded HDR.
- Keep post-processing restrained: `Bloom` (mipmapBlur, high threshold), `Vignette` and tone mapping.
  No heavy depth of field or chromatic aberration unless the design asks for it.
- Use the project's palette tokens: the same colours as the CSS.

## 5. Motion

- Store per-frame state in one mutable ref (an `anim` object written once per frame by the scene and
  read by the props). Mutate it in `useFrame` with `delta`. Never call `setState` per frame.
- Ease toward targets with a damped lerp when phases change (`THREE.MathUtils.damp`). Never jump,
  except in reduced motion.
- Reduced motion (`prefers-reduced-motion: reduce`): a complete, good-looking still frame, rendered
  with `frameloop="demand"` and `invalidate()` after changes.

## 6. Performance

- `dpr={[1, 2]}`. Lower it and drop multisampling on phones. Stop the frame loop when the canvas is
  off screen. Make shadow maps only as big as needed.
- Lazy-load the scene and skip server rendering (in Next.js: `next/dynamic` with `ssr: false`). The
  page must show its text before the 3D arrives.
- Check `gl.info.render.calls` and the triangle count in development if it feels heavy. Instance
  repeated parts.
- Target 60 fps on an ordinary laptop.

## 7. Check it: screenshots, critique, fix

Look at the result. Code that compiles is not a finished asset.

1. Typecheck (`npx tsc --noEmit`) and lint.
2. Screenshot the asset in context: the hero framing, a close-up (move the camera temporarily, or add
   a dev-only query param), each phase, desktop and phone if the page supports phones, and the
   reduced-motion version. The `verify-scene` skill has a screenshot script that handles WebGL in
   headless Chromium.
3. **Open every PNG and look at it.** Write down at least three concrete flaws ("rim looks flat: no
   highlight", "tag text too small to read", "bag clips through the table"), fix them, and screenshot
   again. Do at least two rounds. Stop when you'd show it to the person it's for.
4. Zero console or page errors, WebGL warnings included.
5. If the project keeps an asset index, add the asset with its path, props, dims and notes.

Software WebGL (SwiftShader) in headless screenshots is slow. Give 3D scenes 3–6 s to settle before
the shot.
