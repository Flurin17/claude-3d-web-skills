/**
 * Reference — a wide Victorian specimen jar, with sloping shoulders, a rolled
 * mouth and a proud tapered cork. A miniature Echeveria grows over drainage gravel.
 * Scale — 1 unit = 10 cm. The sill is at y=0, centred under the heavy foot.
 * Materials — flint glass with a green edge, pitted cork, waxy glaucous leaves,
 * damp humus, springy moss, and a honey maple windowsill.
 * Motion — morning sun slowly shifts across the sill. Reduced motion keeps the
 * first light and all its reflections, with no clock running.
 * Camera — just above the shoulder looking down into the rosette. Orbit in to
 * see the pink leaf rims and the individual moss shoots.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { fbm3, rng } from "../noise";
import type { ExampleMeta, ExampleProps } from "./types";
import { echeveria, flowers, moss, mossHeight } from "./Terrarium/botany";
import { garden, maple, organic } from "./Terrarium/textures";

export const TERRARIUM = { radius: 1.23, height: 2.63, wall: .045, foot: .134 } as const;

export const meta: ExampleMeta = {
  title: "Terrarium",
  description: "Morning light on a thick glass jar, with a spiral of waxy succulent leaves over moss and river gravel.",
  camera: { position: [0, 3.72, 8.25], target: [0, 1.18, 0], fov: 24.6 },
  background: "#e9e6df",
  bloom: { threshold: 1.45, intensity: .28, radius: .6 },
};

function lathe(profile: number[][], segments = 128) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

// Polished glass wants sharp refraction. Three's usual bicubic mip blend
// softens even smooth glass, especially fine petals just behind the wall.
// Keep the physical Fresnel and absorption, sample one full-resolution texel.
function clearRefraction(shader: THREE.WebGLProgramParametersWithUniforms) {
  const refraction = THREE.ShaderChunk.transmission_pars_fragment.replace(
    "return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );",
    "return textureLod( transmissionSamplerMap, fragCoord.xy, 0.0 );",
  );
  shader.fragmentShader = shader.fragmentShader.replace("#include <transmission_pars_fragment>", refraction);
}

function glass() {
  const { radius: r, wall, foot } = TERRARIUM;
  // Trace the underside, heel, shoulder and rolled rim, then return down
  // the inside wall. The small punt in the base leaves a ring of contact.
  const g = lathe([
    [0,.046],[.86,.045],[1,.02],[1.045,0],[1.117,0],[1.155,.009],
    [1.19,.033],[1.216,.075],[1.227,.11],[1.228,.128],[1.222,.15],[1.226,.168],[r,.196],[r,1.69],
    [1.225,1.772],[1.21,1.835],[1.18,1.9],[1.137,1.955],[1.076,2.003],
    [.885,2.114],[.84,2.15],[.814,2.19],[.809,2.224],
    [.823,2.238],[.86,2.246],[.884,2.267],[.892,2.298],[.89,2.34],
    [.88,2.365],[.853,2.388],[.82,2.395],[.778,2.395],[.753,2.388],
    [.739,2.365],[.74,2.22],[.755,2.167],[.8,2.105],[.851,2.067],
    [1.04,1.959],[1.107,1.911],[1.15,1.856],[1.176,1.792],[r-wall,1.7],
    [r-wall,.218],[1.177,.18],[1.15,.15],[1.102,foot],[0,foot],
  ]);
  // More glass in the heel and lip gives them a deeper bottle-green cast.
  const p = g.attributes.position, colours = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const c = new THREE.Color("#ffffff").lerp(new THREE.Color("#478979"),
      y < .09 ? .46 : y < .15 ? .23 : y > 2.22 ? .28 : 0);
    colours.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  return g;
}

function soil() {
  const g = lathe([[0,.14],[.88,.14],[.91,.34],[1.147,.379],[1.169,.394],[1.173,.597],[1.16,.64],[0,.64]]);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + .058 * fbm3(p.getX(i) * 5, 3, p.getZ(i) * 5, 42);
    p.setY(i, y);
    uv.setXY(i, uv.getX(i) * 4, y * .82);
  }
  g.computeVertexNormals();
  return g;
}

function stopper() {
  const g = lathe([[0,2.225],[.696,2.225],[.72,2.236],[.733,2.265],[.75,2.41],
    [.79,2.59],[.787,2.609],[.773,2.624],[.752,TERRARIUM.height],[0,TERRARIUM.height]]);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > TERRARIUM.height - .001) uv.setXY(i, .5 + x * .55, .5 + z * .55);
    else uv.setXY(i, uv.getX(i) * 3, (y - 2.22) * 1.65);
    p.setY(i, y + .006 * fbm3(8 * x, y, 8 * z, 23));
  }
  g.computeVertexNormals();
  return g;
}

function gravel() {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const position = g.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const point = new THREE.Vector3().fromBufferAttribute(position, i);
    point.multiplyScalar(1 + .2 * fbm3(point.x, point.y, point.z, 82));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  // Retain the radial normals for water-worn edges on these tiny instances.
  return g;
}

function Stones({ geometry }: { geometry: THREE.BufferGeometry }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const rand = rng(74), stone = new THREE.Object3D();
    const colours = ["#aa896b", "#e2c694", "#847769", "#dbc8b5", "#736357", "#99755c"];
    const batch = mesh.current;
    let count = 0;
    function place(x: number, y: number, z: number, radius: number) {
      stone.position.set(x, y, z);
      stone.rotation.set(.4 * rand(), tau * rand(), rand() * .55);
      stone.scale.set(radius, radius * (.52 + rand() * .35), radius * .89);
      stone.updateMatrix();
      batch.setMatrixAt(count, stone.matrix);
      batch.setColorAt(count++, new THREE.Color(colours[Math.floor(rand() * colours.length)]));
    }
    const tau = 2 * Math.PI;
    for (let level = 0; level < 3; level++) {
      for (const [r, n] of [[1.076, 36], [.914, 31]]) {
        for (let i = 0; i < n; i++) {
          const a = (i + level * .45) * tau / n;
          place(r * Math.cos(a), .2 + level * .112 + rand() * .029, r * Math.sin(a), .084 + rand() * .034);
        }
      }
    }
    for (let i = 0; i < 26; i++) {
      const x = (i % 2 ? -1 : 1) * (.52 + rand() * .38), z = .13 + rand() * .55;
      if (Math.hypot(x, z) < 1.01) place(x, mossHeight(x, z) + .02, z, .046 + .128 * rand());
    }
    batch.count = count;
    batch.instanceMatrix.needsUpdate = true;
    batch.instanceColor!.needsUpdate = true;
    batch.computeBoundingSphere();
  }, []);
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, 230]} castShadow receiveShadow>
      <meshStandardMaterial roughness={.76} />
    </instancedMesh>
  );
}

export default function Terrarium({ reduced }: ExampleProps) {
  const sun = useRef<THREE.DirectionalLight>(null!);
  const time = useRef(0);
  const camera = useThree(state => state.camera);
  const gl = useThree(state => state.gl);
  const { width, height } = useThree(state => state.size);
  const aspect = width / height;
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    // Keep the offscreen refraction pass bounded even on high-DPI displays.
    const old = gl.transmissionResolutionScale;
    gl.transmissionResolutionScale = Math.min(1, 1320 / Math.max(width * gl.getPixelRatio(), 1));
    return () => { gl.transmissionResolutionScale = old; };
  }, [gl, width]);
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const zoom = camera.zoom;
    camera.zoom = Math.min(1, aspect / .817);
    camera.updateProjectionMatrix();
    invalidate();
    return () => {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    };
  }, [aspect, camera, invalidate]);
  useFrame((_, delta) => {
    if (reduced) return;
    time.current += Math.min(delta, .12);
    sun.current.position.z = 3.7 + .46 * Math.sin(time.current * .17);
  });

  const shapes = useMemo(() => ({
    bottle: glass(), cork: stopper(), pebbles: gravel(), cushion: moss(),
    soil: soil(),
    rosette: echeveria(), spray: flowers(),
  }), []);
  const maps = useMemo(() => ({
    cork: organic("cork"), soil: organic("earth"), moss: organic("moss"),
    sill: maple(), trees: garden(),
  }), []);
  useEffect(() => () => {
    Object.values(shapes).forEach(shape => shape.dispose());
    for (const map of [maps.sill, maps.trees, ...Object.values(maps.cork),
      ...Object.values(maps.soil), ...Object.values(maps.moss)]) map.dispose();
  }, [shapes, maps]);

  return (
    <>
      <hemisphereLight args={["#fff9eb", "#e6bf91", .53]} />
      <directionalLight ref={sun} position={[-5, 6, 3.7]} intensity={4.6} color="#fff2d6" castShadow
        shadow-intensity={.82} shadow-mapSize={[1024, 1024]} shadow-normalBias={.006} shadow-bias={-.0002}
        shadow-radius={6} shadow-camera-near={.5} shadow-camera-far={16}
        shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-bottom={-3} shadow-camera-top={3} />
      <Environment frames={1} resolution={128} environmentIntensity={.48}>
        {[-1.66, .48].flatMap(z => [-.38, 2.9].map(y => (
          <Lightformer key={z+y} position={[-5, y, z]} scale={[1.86, 2.94]} color="#fffbea"
            rotation={[0, Math.PI / 2, 0]} intensity={7.5} />
        )))}
        <Lightformer position={[4, 1.5, -3]} scale={[1.2, 8]} intensity={6.6} color="#d9fbff" />
        <Lightformer position={[0, 5, -2]} scale={[5, 3]} intensity={1.6} />
        <Lightformer position={[0, -2.6, 3]} scale={[8, .65]} intensity={4} color="#ffedcd" />
      </Environment>
      <mesh position={[0, 2.65, -4.7]}>
        <planeGeometry args={[13, 6.5]} />
        <meshBasicMaterial map={maps.trees} color={[2.6, 2.64, 2.48]} />
      </mesh>
      <mesh position={[0, 0, 1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 8]} />
        <meshStandardMaterial map={maps.sill} roughness={.69} />
      </mesh>
      <group>
        <mesh geometry={shapes.bottle}>
          <meshPhysicalMaterial onBeforeCompile={clearRefraction} vertexColors color="#fafffe" roughness={.012} transmission={1} thickness={.114}
            ior={1.5} attenuationColor="#75cfaa" attenuationDistance={1.44} />
        </mesh>
        <mesh geometry={shapes.cork} castShadow receiveShadow>
          <meshStandardMaterial {...maps.cork} roughness={.89} bumpScale={.012} />
        </mesh>
        <Stones geometry={shapes.pebbles} />
        <mesh geometry={shapes.soil} castShadow receiveShadow>
          <meshStandardMaterial {...maps.soil} roughness={.92} bumpScale={.023} />
        </mesh>
        <mesh geometry={shapes.cushion} receiveShadow castShadow>
          <meshStandardMaterial {...maps.moss} side={THREE.DoubleSide} vertexColors roughness={.98} bumpScale={.012} />
        </mesh>
        <mesh geometry={shapes.rosette} rotation={[.37, -.2, -.075]} position={[-.11, .943, 0]}
          castShadow receiveShadow>
          <meshPhysicalMaterial vertexColors roughness={.42} clearcoat={.22} clearcoatRoughness={.36}
            sheen={.12} sheenColor="#d1f8db" />
        </mesh>
        <mesh geometry={shapes.spray} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={.71} />
        </mesh>
      </group>
    </>
  );
}
