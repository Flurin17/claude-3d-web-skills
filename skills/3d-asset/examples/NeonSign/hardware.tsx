import { memo, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Vec3 } from "../types";

type Placement = { position: THREE.Vector3; angle: number; length: number };

function Batch({ mounts, children }: { mounts: Placement[]; children: ReactNode }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    mounts.forEach(({ position, angle, length }, i) => {
      mesh.current.setMatrixAt(i, new THREE.Matrix4().makeRotationZ(angle)
        .scale(new THREE.Vector3(1, 1, length)).setPosition(position));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [mounts]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, mounts.length]} castShadow>{children}</instancedMesh>;
}

// One turned glass foot per anchor, with flared shoulders and a spring
// that wraps just past the centreline of the glass.
const profile = [
  [0, -0.34], [0.078, -0.34], [0.083, -0.31], [0.082, -0.28], [0.076, -0.274],
  [0.044, -0.266], [0.035, -0.25], [0.027, -0.129], [0.051, -0.112],
  [0.053, -0.078], [0.044, -0.065], [0.024, -0.042], [0, -0.042],
].map(([radius, z]) => new THREE.Vector2(radius, z));
const foot = () => new THREE.LatheGeometry(profile, 16).rotateX(Math.PI / 2);
const spring = () => new THREE.TorusGeometry(0.049, 0.008, 6, 20, 4.9)
  .rotateZ(Math.PI - 2.45).rotateY(Math.PI / 2);

export function Supports({ runs }: { runs: THREE.CatmullRomCurve3[] }) {
  const mounts = useMemo(() => {
    const stops = [[0.041, 0.093, 0.204, 0.294, 0.459, 0.623, 0.706, 0.79, 0.886, 0.956], [0.12, 0.53, 0.9]];
    return stops.flatMap((row, index) => row.map((t) => {
      const tangent = runs[index].getTangentAt(t);
      const position = runs[index].getPointAt(t);
      return { position, length: (0.355 + position.z) / 0.34, angle: Math.atan2(tangent.y, tangent.x) };
    }));
  }, [runs]);
  const geometry = useMemo(() => [foot(), spring()], []);
  useLayoutEffect(() => () => geometry.forEach(g => g.dispose()), [geometry]);
  return <>
    <Batch mounts={mounts}>
      <primitive object={geometry[0]} attach="geometry" />
      <meshPhysicalMaterial color="#756c72" roughness={0.22} clearcoat={1} transmission={0.35} thickness={0.06} />
    </Batch>
    <Batch mounts={mounts}>
      <primitive object={geometry[1]} attach="geometry" />
      <meshStandardMaterial color="#b79c94" metalness={0.84} roughness={0.28} />
    </Batch>
  </>;
}

function Cord({ points, radius = 0.021 }: { points: Vec3[]; radius?: number }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), [points]);
  return <mesh castShadow>
    <tubeGeometry args={[curve, 86, radius, 10, false]} />
    <meshStandardMaterial color="#100f15" roughness={0.52} />
  </mesh>;
}

const ferrule = [
  [0, -0.23], [0.042, -0.23], [0.051, -0.222], [0.051, -0.2], [0.045, -0.195],
  [0.045, -0.18], [0.064, -0.17], [0.064, -0.055], [0.07, -0.048],
  [0.07, -0.012], [0.058, 0], [0, 0],
].map(([radius, z]) => new THREE.Vector2(radius, z));

function Electrode({ point, tangent, end }: {
  point: THREE.Vector3; tangent: THREE.Vector3; end?: Vec3[];
}) {
  const angle = Math.atan2(tangent.y, tangent.x);
  // Fold the opaque return down into the insulated boot, normal to the wall.
  const socket = point.clone().addScaledVector(tangent, 0.105);
  socket.z -= 0.095;
  const turn = new THREE.CubicBezierCurve3(point, point.clone().addScaledVector(tangent, 0.066),
    socket.clone().add(new THREE.Vector3(0, 0, 0.072)), socket);
  return <>
    <mesh castShadow>
      <tubeGeometry args={[turn, 12, 0.044, 14]} />
      <meshStandardMaterial color="#23141a" roughness={0.28} />
    </mesh>
    <mesh position={point} rotation={[0, Math.PI / 2, angle, "ZXY"]}>
      <torusGeometry args={[0.043, 0.005, 8, 20]} />
      <meshStandardMaterial color="#d3a17e" roughness={0.3} metalness={0.8} />
    </mesh>
    <mesh position={socket} rotation-x={Math.PI / 2} castShadow>
      <latheGeometry args={[ferrule, 24]} />
      <meshStandardMaterial color="#20191d" roughness={0.4} />
    </mesh>
    {end && <Cord points={[[socket.x, socket.y, -0.27], ...end]} />}
  </>;
}

const black = "#1c1d23";
const steel = "#76747b";

function Transformer() {
  return <group position={[2.27, -1.92, -0.31]} rotation-z={-0.105}>
    <RoundedBox args={[1.08, 0.38, 0.04]} radius={0.019} castShadow>
      <meshStandardMaterial color={steel} metalness={0.85} roughness={0.48} />
    </RoundedBox>
    <RoundedBox args={[0.92, 0.44, 0.22]} radius={0.038} position-z={0.124} castShadow>
      <meshStandardMaterial color={black} metalness={0.57} roughness={0.41} />
    </RoundedBox>
    <RoundedBox args={[0.93, 0.45, 0.065]} radius={0.031} position-z={0.253} castShadow>
      <meshStandardMaterial color="#696270" metalness={0.78} roughness={0.37} />
    </RoundedBox>
    {[-1, 1].flatMap(x => [-1, 1].map(y =>
      <mesh key={x + "," + y} position={[x * 0.397, y * 0.165, 0.285]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.02, 0.028, 0.02, 6]} />
        <meshStandardMaterial color={steel} roughness={0.31} metalness={0.86} />
      </mesh>))}
    {Array.from({ length: 8 }, (_, i) =>
      <RoundedBox key={i} args={[0.027, 0.25, 0.026]} radius={0.012} smoothness={2} position={[-0.095 + i * 0.057, 0, 0.287]}>
        <meshStandardMaterial color={black} metalness={0.66} roughness={0.38} />
      </RoundedBox>)}
    <mesh position={[-0.255, -0.025, 0.288]}>
      <circleGeometry args={[0.142, 3, Math.PI / 2]} />
      <meshStandardMaterial color="#dea456" roughness={0.52} />
    </mesh>
    <mesh position={[-0.255, -0.025, 0.29]}>
      <shapeGeometry args={[new THREE.Shape([
        [0.015, 0.082], [-0.037, -0.006], [-0.004, -0.006], [-0.02, -0.052],
        [0.038, 0.014], [0.005, 0.014],
      ].map(([x,y]) => new THREE.Vector2(x, y)))]} />
      <meshBasicMaterial color="#1d1313" />
    </mesh>
    {[-0.3, 0.3].map(x => <mesh key={x} position={[x, 0.24, 0.114]}>
      <cylinderGeometry args={[0.046, 0.061, 0.092, 8]} />
      <meshStandardMaterial color={steel} roughness={0.4} metalness={0.76} />
    </mesh>)}
    <mesh position={[0.46, -0.06, 0.107]} rotation-z={-Math.PI / 2}>
      <cylinderGeometry args={[0.051, 0.067, 0.15, 8]} />
      <meshStandardMaterial color={steel} roughness={0.38} metalness={0.8} />
    </mesh>
    <Cord radius={0.031} points={[[0.5,-0.06,0.107], [0.74,-0.12,0.11], [0.84,-0.48,0.13],
      [0.79,-1.71,0.06], [0.84,-3.5,0.06], [0.84,-10,0.06]]} />
  </group>;
}

export const Wiring = memo(function Wiring({ runs: [word, line] }: { runs: THREE.CatmullRomCurve3[] }) {
  return <>
    <Electrode point={word.getPoint(0)} tangent={word.getTangent(0).negate()}
      end={[
        [-1.84, 0.75, -0.284], [-1.65, -0.16, -0.287], [-1.73, -1.13, -0.28], [-1.45, -1.48, -0.27],
        [-0.37, -1.56, -0.27], [1.18, -1.49, -0.266], [1.96, -1.6, -0.2], [1.99, -1.68, -0.196],
      ]} />
    <Electrode point={line.getPoint(0)} tangent={line.getTangent(0).negate()}
      end={[
        [-1.48, -1.33, -0.275], [-0.67, -1.36, -0.26], [0.66, -1.32, -0.276],
        [2.28, -1.46, -0.21], [2.59, -1.72, -0.2],
      ]} />
    {/* One short jumper puts the two runs in series. */}
    <Electrode point={word.getPoint(1)} tangent={word.getTangent(1)}
      end={[[3.42, -0.04, -0.28], [3.41, -0.85, -0.26], [3.02, -1.04, -0.27]]} />
    <Electrode point={line.getPoint(1)} tangent={line.getTangent(1)} />
    <Transformer />
  </>;
});
