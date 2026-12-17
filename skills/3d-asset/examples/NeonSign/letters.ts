import * as THREE from "three";
import { noise3 } from "../../noise";

// Each row is a pair of handles and a knot, in the sign painter's XY plane.
// Optional last value lifts the bend over a crossing or tucks a return behind it.
type Bend = [number, number, number, number, number, number, number?];
const script: Bend[] = [
  // o: the tube dives inside the oval, then rolls out over its shoulder.
  [-2.43, 1.02, -2.98, 0.29, -2.99, -0.26],
  [-3.01, -0.97, -2.13, -0.59, -1.90, 0.18],
  [-1.72, 0.80, -2.14, 0.88, -2.18, 0.52, 0.21],
  [-2.22, 0.15, -1.61, 0.27, -1.32, 0.69],
  // p: long descender, hairpin turn, high arch and open exit.
  [-1.22, 0.83, -1.12, 0.82, -1.18, 0.62],
  [-1.42, -0.12, -1.87, -1.55, -2.08, -1.53],
  [-2.41, -1.50, -1.48, -0.04, -1.11, 0.38, -0.145],
  [-0.59, 0.98, -0.15, 0.66, -0.45, -0.02],
  [-0.69, -0.58, -1.36, -0.78, -1.22, -0.42, 0.045],
  [-1.12, -0.17, -0.87, -0.76, -0.30, -0.39, 0.19],
  // e: sweep through the eye, loop back and out along the baseline.
  [0.16, -0.08, 0.73, 0.17, 0.64, 0.54],
  [0.51, 1.02, -0.30, 0.25, -0.17, -0.30, -0.09],
  [-0.04, -0.86, 0.69, -0.53, 1.04, 0.26],
  // n: rounded upstroke, long shoulder, trailing kick.
  [1.27, 0.80, 1.53, 0.87, 1.33, 0.36],
  [1.22, 0.04, 0.91, -0.58, 1.06, -0.57],
  [1.21, -0.56, 1.54, 0.25, 1.93, 0.55],
  [2.29, 0.78, 2.49, 0.62, 2.30, 0.22],
  [1.79, -0.86, 2.47, -0.74, 3.18, 0.12],
];

const swash: Bend[] = [
  [-0.36, -0.81, 1.97, -0.80, 2.92, -1.02],
];

function bend(x: number, y: number, rows: Bend[]) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  let start = new THREE.Vector3(x, y, 0);
  for (const [ax, ay, bx, by, endX, endY, z = 0] of rows) {
    const end = new THREE.Vector3(endX, endY, z);
    path.add(new THREE.CubicBezierCurve3(
      start, new THREE.Vector3(ax, ay, start.z), new THREE.Vector3(bx, by, z), end,
    ));
    start = end;
  }
  // Introduce a few millimetres of drift in the glassblower's jig.
  const points = path.getPoints(18);
  for (const p of points) {
    p.y += noise3(p.x * 2, p.y * 2, 0, 73) * 0.008;
    p.z += noise3(p.x * 3, p.y * 3, 0, 42) * 0.012;
  }
  const curve = new THREE.CatmullRomCurve3(points);
  curve.arcLengthDivisions = points.length * 4;
  return curve;
}

export function lettering() {
  return [bend(-2.21, 0.91, script), bend(-1.55, -1.26, swash)];
}
