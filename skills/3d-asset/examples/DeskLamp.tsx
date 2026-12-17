// Reference: a mid-century draughtsman's lamp. A compact weighted foot balances a long
// folding parallelogram, rolled green bell, exposed opal bulb and cloth-covered flex.
// Scale: decimetres, desk surface y=0. The shade's local -Y is the optical axis.
// Materials: stove enamel over steel, rubbed brass, dark cotton braid, oiled walnut,
// book cloth, gilt tooling and warm, diffusing opal glass.
// Motion: a tungsten filament settles as it heats. In reduced motion it's already hot.
// Camera: seated three-quarter view from the right, down to macro views of the pivots.
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as T from "three";
import type { ExampleMeta, ExampleProps } from "./types";
import { buildLamp } from "./DeskLamp/model";

export const LAMP = {
  base: [-1.25, 0, 0], baseRadius: 0.98, pivotHeight: 0.71,
  elbow: [-2.3, 2.82, 0], wrist: [0.18, 4.32, 0],
  shadeRadius: 1, shadeHeight: 1.65, axis: [0.414, -0.852, 0.324],
} as const;

export const meta: ExampleMeta = {
  title: "Desk lamp",
  description: "A spring-balanced reading lamp with lathed enamel, helical springs and a woven cord casts warm light across figured walnut.",
  camera: { position: [4.2, 4.9, 12.12], target: [0, 1.95, 0.45], fov: 27.5 },
  background: "#0b0b0c",
  bloom: { threshold: 1.25, intensity: 0.48, radius: 0.75 },
};

export default function DeskLamp({ reduced }: ExampleProps) {
  const { scene, light, opal, time, dispose } = useMemo(() => buildLamp(LAMP), []);
  const aspect = useThree(s => s.size.width / s.size.height);
  const camera = useThree(s => s.camera);
  const invalidate = useThree(s => s.invalidate);
  const anim = useRef({ heat: 0.62, t: 0 });

  useLayoutEffect(() => dispose, [dispose]);
  useLayoutEffect(() => {
    const { near, zoom } = camera;
    camera.near = 0.2;
    camera.zoom = Math.min(1, aspect / 0.94);
    camera.updateProjectionMatrix();
    invalidate();
    return () => {
      camera.near = near;
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    };
  }, [aspect, camera, invalidate]);
  useLayoutEffect(() => {
    if (reduced) {
      time.value = 0;
      anim.current.heat = 1;
      light.intensity = 83;
      opal.emissiveIntensity = 8;
      invalidate();
    }
  }, [reduced, light, opal, time, invalidate]);

  useFrame((_, delta) => {
    if (reduced) return;
    const a = anim.current;
    a.t += delta;
    time.value = a.t;
    a.heat = T.MathUtils.damp(a.heat, 1, 4, delta);
    const power = a.heat * (1 + 0.005 * Math.sin(5 * a.t) * Math.sin(8.4 * a.t));
    light.intensity = 83 * power;
    opal.emissiveIntensity = 8 * power;
  });

  return <>
    <Environment frames={1} resolution={128}>
      <Lightformer position={[-3.4, 4, -3]} scale={[1.6, 5]} color="#b8daff" intensity={2.9} />
      <Lightformer position={[3, 2, 4]} scale={[0.6, 4]} color="#ffe9ca" intensity={2.1} />
      <Lightformer position={[0, 5, 0]} scale={[5, 2]} color="#c9e8ff" intensity={0.66} />
      <Lightformer position={[1, -3, 1]} scale={[4, 3]} color="#ffae63" intensity={0.76} />
      <Lightformer position={[-3.1, 1, 5]} scale={[1.8, 5]} color="#c5e8ff" intensity={0.64} />
      <Lightformer position={[-4, 1, -0.5]} scale={[0.5, 6]} color="#daf0ff" intensity={4.5} />
    </Environment>
    <directionalLight position={[-4, 2, 5]} color="#9dc9ff" intensity={0.34} />
    <primitive object={scene} />
  </>;
}
