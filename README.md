# claude-3d-web-skills

Two [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills) for building 3D web
experiences that look crafted rather than generated, and for checking them before you call them done.

| Skill | What it does |
|---|---|
| [`3d-asset`](skills/3d-asset/SKILL.md) | Builds a hand-crafted 3D asset or scene in React Three Fiber: plan first, real silhouettes, bevelled edges, seeded imperfection, canvas-generated textures, physical materials, motivated light, restrained post-processing, then screenshot-critique-fix rounds until it holds up. Ships with four worked examples and a seeded noise helper. |
| [`verify-scene`](skills/verify-scene/SKILL.md) | Runs the page, screenshots every state (desktop, phone, reduced motion) with headless Chromium and software WebGL, reads the screenshots, plays the flow through and reports what was and wasn't verified. Ships with [`shot.mjs`](skills/verify-scene/scripts/shot.mjs). |

They work well together: `3d-asset` ends with a `verify-scene`-style check, and `verify-scene` covers
the rest of the page around the 3D.

## Examples

Every example is procedural: no downloaded models, HDRs or textures. Geometry is lathed, extruded,
swept along curves or displaced with seeded noise, and every texture is drawn on a canvas at runtime.

| | |
|---|---|
| ![Desk lamp](docs/previews/DeskLamp.png) **DeskLamp**: enamel shade, springs, braided cord, the bulb as the key light | ![Neon sign](docs/previews/NeonSign.png) **NeonSign**: hand-bent glass tubes, blockout paint, light spill on brick |
| ![Terrarium](docs/previews/Terrarium.png) **Terrarium**: transmissive glass jar, phyllotaxis succulent, moss and pebbles | ![Pocket watch](docs/previews/PocketWatch.png) **PocketWatch**: polished metal, canvas-drawn dial, instanced chain, live ticking |

Run the gallery locally:

```bash
pnpm install
pnpm dev            # http://127.0.0.1:4390
```

Open an example with `?asset=DeskLamp`. Add `&reduced=1` for the reduced-motion still and `&clean=1`
to hide the caption. Any `.tsx` file you drop into `skills/3d-asset/examples/` shows up automatically.

## Install

**As a plugin** (both skills, kept up to date):

```
/plugin marketplace add Flurin17/claude-3d-web-skills
/plugin install 3d-web@claude-3d-web-skills
```

**Manually**: copy the skill folders into your personal skills (`~/.claude/skills/`) or a project's
`.claude/skills/`:

```bash
git clone https://github.com/Flurin17/claude-3d-web-skills
cp -r claude-3d-web-skills/skills/3d-asset claude-3d-web-skills/skills/verify-scene ~/.claude/skills/
```

## Requirements

- `3d-asset`: three.js with React Three Fiber, drei and `@react-three/postprocessing`. The rules
  apply to plain three.js too.
- `verify-scene`: Node and Playwright in the project (`npm i -D playwright && npx playwright install chromium`).

## Tips

- Put your project's design rules (palette, typography, house rules, copy tone) in its `CLAUDE.md`.
  Both skills check against them.
- Headless screenshots use SwiftShader, which is slow. Give 3D scenes 3–6 s of `--wait`.
- Next.js 16+: start the dev server with `--hostname 127.0.0.1`, otherwise screenshots come out black.

## License

MIT
