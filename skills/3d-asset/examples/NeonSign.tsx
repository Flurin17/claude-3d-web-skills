/**
 * Reference — A diner window sign retrofitted to a brick facade. Sloping lowercase
 * script, a long loop below the p, a separate swash and blacked-out crossover bends.
 * Scale — One unit is 20 cm. The jig sits 68 mm proud of the wall.
 * Materials — Hot pink discharge inside clear glass, glossy insulators, black
 * blockout lacquer, a cast metal supply, worn clay and recessed sandy mortar.
 * Motion — An intermittent voltage sag softens the e and its pool of light.
 * Reduced motion holds the whole run at full output.
 * Camera — Oblique from the left, close enough to see the small spring clips.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { lettering } from "./NeonSign/letters";
import { irradiance, masonry, span } from "./NeonSign/masonry";
import { Supports, Wiring } from "./NeonSign/hardware";
import type { ExampleMeta, ExampleProps } from "./types";

export const NEON_SIGN = { width: 6.5, height: 3.1, standOff: 0.34, radius: 0.044, tilt: 0.105 } as const;
export const meta: ExampleMeta = {
  title: "Neon sign",
  description: "Hand-bent neon script with glass returns, a flickering discharge and coloured light on chipped brick.",
  camera: { position: [-2.48, 0.98, 7.1], target: [-0.19, -0.39, 0.16], fov: 36 },
  background: "#0b0b0c",
  bloom: { threshold: 1, intensity: 0.49, radius: 0.67 },
};

function Wall({ runs }: { runs: THREE.CatmullRomCurve3[] }) {
  const maps = useMemo(() => ({ ...masonry(), lightMap: irradiance(runs, NEON_SIGN.tilt) }), [runs]);
  useLayoutEffect(() => () => Object.values(maps).forEach(t => t.dispose()), [maps]);
  return <mesh receiveShadow>
    <planeGeometry args={[span * 3, span * 3, 220, 220]} />
    <meshStandardMaterial {...maps} lightMapIntensity={4.8} roughness={0.96} bumpScale={0.093}
      displacementMap={maps.bumpMap} displacementScale={0.062} displacementBias={-0.045} />
  </mesh>;
}

const hot = new THREE.Color(1, 0.029, 0.15);
const gas = "#ff0046";
const power = 28;
const light = 0.88;

// A sight line through the axis traverses more glowing gas than a grazing
// ray. Preserve the physical material's reflection and transmission terms.
const opticalDepth: THREE.Material["onBeforeCompile"] = shader => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", `
    #include <emissivemap_fragment>
    float facing = max(0., dot(normal, normalize(vViewPosition)));
    totalEmissiveRadiance *= 0.09 + 0.91 * pow(facing, 3.);
  `);
};

function Tubing({ curve, underline, reduced }: ExampleProps & { curve: THREE.CatmullRomCurve3; underline: boolean }) {
  const anim = useRef({ time: 0, gain: 1, active: false });
  const invalidate = useThree(s => s.invalidate);
  const discharge = useRef<THREE.MeshStandardMaterial>(null!);
  const spill = useRef<THREE.PointLight>(null!);
  const { radius } = NEON_SIGN;
  const [core, sheath, masks] = useMemo(() => {
    const rings = underline ? 100 : 1500;
    const r = underline ? radius * 0.81 : radius;
    const inner = new THREE.TubeGeometry(curve, rings, r * 0.66, 12);
    const outer = new THREE.TubeGeometry(curve, rings, r, 16);
    if (!underline) {
      // Keep the entire stroke continuous and isolate just the e for the voltage sag.
      const stride = 12 * 6;
      inner.addGroup(0, 843 * stride, 0);
      inner.addGroup(843 * stride, 255 * stride, 1);
      inner.addGroup(1098 * stride, (rings - 1098) * stride, 0);
    }
    const sleeves = underline ? [] : [[0.391, 0.405], [0.678, 0.686]].map(([from, to]) => {
      const points = Array.from({ length: 21 }, (_, i) => curve.getPointAt(from + (to - from) * i / 20));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, r + 0.005, 12);
    });
    return [inner, outer, sleeves] as const;
  }, [curve, radius, underline]);
  useLayoutEffect(() => () => {
    core.dispose();
    sheath.dispose();
    masks.forEach(g => g.dispose());
  }, [core, sheath, masks]);

  useLayoutEffect(() => {
    if (underline) return;
    const a = anim.current;
    a.active = false;
    a.gain = 1;
    discharge.current.emissiveIntensity = power;
    spill.current.intensity = light;
    if (reduced) return;
    // Wake just for the dip. OrbitControls invalidates separately while dragging.
    let timer: number;
    const wake = () => {
      a.time = 0;
      a.active = true;
      invalidate();
      timer = window.setTimeout(wake, 8700);
    };
    timer = window.setTimeout(wake, 2500);
    return () => window.clearTimeout(timer);
  }, [underline, reduced, invalidate]);

  useFrame((_, delta) => {
    const a = anim.current;
    if (reduced || !a.active) return;
    // The first frame includes the time the renderer was asleep.
    const dt = a.time === 0 ? Math.min(delta, 1 / 60) : delta;
    a.time += dt;
    const phase = a.time - 0.7;
    const hum = Math.exp(-phase * phase * 13) * (0.19 + 0.1 * Math.sin(phase * 39));
    a.active = a.time < 1.5;
    a.gain = a.active ? THREE.MathUtils.damp(a.gain, 1 - hum, 26, dt) : 1;
    discharge.current.emissiveIntensity = power * a.gain;
    spill.current.intensity = light * a.gain;
    if (a.active) invalidate();
  });

  return <>
    <mesh geometry={core}>
      <meshStandardMaterial attach={underline ? "material" : "material-0"} onBeforeCompile={opticalDepth} color="black" emissive={hot} emissiveIntensity={power} />
      {!underline && <meshStandardMaterial ref={discharge} attach="material-1" onBeforeCompile={opticalDepth} color="black" emissive={hot} emissiveIntensity={power} />}
    </mesh>
    <mesh geometry={sheath}>
      <meshPhysicalMaterial onBeforeCompile={opticalDepth} color="#c396ac" emissive={gas} emissiveIntensity={2.25} roughness={0.13}
        clearcoat={1} clearcoatRoughness={0.08} transmission={0.14} thickness={0.018}
        transparent opacity={0.63} depthWrite={false} />
    </mesh>
    {masks.map((geometry, i) => <mesh key={i} geometry={geometry} castShadow>
      <meshStandardMaterial color="#180e15" roughness={0.28} />
    </mesh>)}
    {!underline && <pointLight ref={spill} position={[0.2, 0.02, 0.08]} color={gas} intensity={light} distance={2.6} />}
  </>;
}

export default function NeonSign({ reduced }: ExampleProps) {
  const runs = useMemo(lettering, []);
  const get = useThree(s => s.get);
  useLayoutEffect(() => {
    const { frameloop, setFrameloop, gl } = get();
    const scale = gl.transmissionResolutionScale;
    gl.transmissionResolutionScale = 0.5;
    setFrameloop("demand");
    return () => {
      gl.transmissionResolutionScale = scale;
      setFrameloop(frameloop);
    };
  }, [get]);
  const camera = useThree(s => s.camera);
  const aspect = useThree(s => s.size.width / s.size.height);
  const invalidate = useThree(s => s.invalidate);
  useLayoutEffect(() => {
    camera.zoom = Math.min(1, aspect / 1.49);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, aspect, invalidate, reduced]);

  return <>
    <Wall runs={runs} />
    <group position-z={NEON_SIGN.standOff} rotation-z={NEON_SIGN.tilt}>
      {runs.map((curve, i) => <Tubing key={i} curve={curve} underline={i === 1} reduced={reduced} />)}
      <Supports runs={runs} />
      <Wiring runs={runs} />
      {[-2.51, -1.07, 1.42, 2.44].map(x =>
        <pointLight key={x} position={[x, 0, 0.15]} intensity={light} color={gas} distance={2.85} />)}
      <pointLight position={[-1.48, -1.03, 0.12]} intensity={0.8} color={gas} distance={2.3} />
      <pointLight position={[2.24, -0.98, 0.31]} intensity={1.3} color={gas} distance={3.2} />
    </group>
    {/* Cool street light at grazing incidence and its reflection across the glass. */}
    <directionalLight position={[-4, 6, 2.7]} intensity={0.91} color="#9cbdff" castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-4.5} shadow-camera-right={4.5}
      shadow-camera-top={4} shadow-camera-bottom={-4} shadow-normalBias={0.012} />
    <hemisphereLight args={["#bacfff", "#402a43", 0.11]} />
    <Environment frames={1} resolution={64} environmentIntensity={0.32}>
      <Lightformer position={[-3, 5, 4]} rotation-x={0.8} scale={[12, 0.9, 1]} intensity={7} color="#ccdeff" />
      <Lightformer position={[4, 0, 3]} rotation-y={-0.9} scale={[0.75, 8, 1]} intensity={9} color="#fab2c8" />
      <Lightformer position={[-5, -1, 2]} rotation-y={1.17} scale={[0.5, 5, 1]} intensity={5} color={gas} />
    </Environment>
  </>;
}
