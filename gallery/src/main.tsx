import { StrictMode, Suspense, useSyncExternalStore, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import type { ExampleMeta, ExampleProps } from "../../skills/3d-asset/examples/types";

type ExampleModule = { default: ComponentType<ExampleProps>; meta: ExampleMeta };

// Every .tsx file in the examples folder is an example. No registry to edit.
const modules = import.meta.glob<ExampleModule>("../../skills/3d-asset/examples/*.tsx", { eager: true });
const nameOf = (path: string) => path.split("/").pop()!.replace(/\.tsx$/, "");
const examples = Object.keys(modules)
  .map((path) => ({ name: nameOf(path), path, meta: modules[path].meta }))
  .sort((a, b) => a.name.localeCompare(b.name));

const params = new URLSearchParams(location.search);
const assetName = params.get("asset");
const clean = params.has("clean");

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
}

function Viewer({ path, meta }: { path: string; meta: ExampleMeta }) {
  const Example = modules[path].default;
  const prefersReduced = usePrefersReducedMotion();
  const reduced = params.get("reduced") === "1" || prefersReduced;
  const bloom = { threshold: 1, intensity: 0.8, radius: 0.7, ...meta.bloom };

  return (
    <>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        frameloop={reduced ? "demand" : "always"}
        camera={{ position: meta.camera.position, fov: meta.camera.fov ?? 35, near: 0.05, far: 200 }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, toneMappingExposure: meta.exposure ?? 1 }}
        style={{ position: "fixed", inset: 0, background: meta.background }}
      >
        <color attach="background" args={[meta.background]} />
        <Suspense fallback={null}>
          <Example reduced={reduced} />
        </Suspense>
        <OrbitControls makeDefault target={meta.camera.target} enableDamping={!reduced} />
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={bloom.threshold} intensity={bloom.intensity} radius={bloom.radius} />
          <Vignette eskil={false} offset={0.25} darkness={0.55} />
          <ToneMapping mode={ToneMappingMode.AGX} />
        </EffectComposer>
      </Canvas>
      {!clean && (
        <div style={{ position: "fixed", left: 24, bottom: 20, maxWidth: 520, pointerEvents: "none", textShadow: "0 1px 8px #000" }}>
          <a href="./" style={{ color: "inherit", pointerEvents: "auto" }}>All examples</a>
          <h1 style={{ margin: "6px 0 2px", fontSize: 22, fontWeight: 600 }}>{meta.title}</h1>
          <p style={{ margin: 0, opacity: 0.8 }}>{meta.description}</p>
          <p className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
            3D scene: {meta.description}
          </p>
        </div>
      )}
    </>
  );
}

function Index() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "64px 24px" }}>
      <h1 style={{ fontSize: 28, fontWeight: 600, margin: "0 0 8px" }}>3d-asset examples</h1>
      <p style={{ opacity: 0.75, margin: "0 0 32px" }}>
        Hand-crafted React Three Fiber assets that ship with the <code>3d-asset</code> skill. Drag to orbit. Add{" "}
        <code>&amp;reduced=1</code> for the reduced-motion still.
      </p>
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 20 }}>
        {examples.map((e) => (
          <li key={e.name}>
            <a href={`?asset=${e.name}`} style={{ color: "inherit", fontSize: 18, fontWeight: 600 }}>
              {e.meta?.title ?? e.name}
            </a>
            <div style={{ opacity: 0.75 }}>{e.meta?.description}</div>
          </li>
        ))}
        {examples.length === 0 && <li>No examples yet.</li>}
      </ul>
    </main>
  );
}

function App() {
  const current = examples.find((e) => e.name === assetName);
  if (assetName && !current) return <p style={{ padding: 24 }}>No example named “{assetName}”.</p>;
  return current ? <Viewer path={current.path} meta={current.meta} /> : <Index />;
}

// Reuse the root when hot reload re-runs this module (it imports every example's meta eagerly).
const container = document.getElementById("root")! as HTMLElement & { __root?: ReturnType<typeof createRoot> };
container.__root ??= createRoot(container);
container.__root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
