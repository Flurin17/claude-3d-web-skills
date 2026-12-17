import * as THREE from "three";
import { noise3, rng } from "../../noise";

const tau = Math.PI * 2;
type Point = [number, number];

// Travel up the outside, then down the inside. A small radial error breaks
// the reflections without disturbing the silhouette of the polished rolls.
export function turned(profile: Point[], ribs = 0, relief = 0, segments = 160) {
  const geo = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)),
    ribs ? ribs * 6 : segments);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (!r) continue;
    const wave = Math.cos(ribs * Math.atan2(x, z));
    const drift = noise3(x * 6, y * 6, z * 6, 12) * .0014;
    const k = 1 + (relief * wave + drift) / r;
    p.setXYZ(i, x * k, y, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

// One pierced moon, tapering shaft and lancet point, cut from a sheet of steel.
export function moonHand(length: number, width: number) {
  const h = new THREE.Shape();
  const eye = length - width * 2.9;
  const w = width;
  h.moveTo(0, -.145);
  h.quadraticCurveTo(-.115, -.08, -w * .53, .13);
  h.lineTo(-w * .27, eye - w);
  h.bezierCurveTo(-w * 1.36, eye - .59 * w, -w * 1.14, eye + w, -w * .2, eye + w);
  h.lineTo(0, length);
  h.lineTo(w * .2, eye + w);
  h.bezierCurveTo(w * 1.14, eye + w, w * 1.36, eye - w * .59, w * .27, eye - w);
  h.lineTo(w * .53, .13);
  h.quadraticCurveTo(.115, -.08, 0, -.145);
  const hole = new THREE.Path();
  hole.absarc(0, eye + w * .12, w * .64, 0, tau, true);
  h.holes.push(hole);
  return new THREE.ExtrudeGeometry(h, {
    depth: .012, bevelSegments: 3, bevelSize: .007, bevelThickness: .009, curveSegments: 16,
  });
}

export function secondHand() {
  const h = new THREE.Shape();
  h.moveTo(-.009, -.08);
  h.bezierCurveTo(-.091, -.213, .091, -.213, .009, -.08);
  h.lineTo(.011, .08);
  h.lineTo(0, .416);
  h.lineTo(-.011, .08);
  h.closePath();
  return new THREE.ExtrudeGeometry(h, {
    depth: .005, bevelSegments: 2, bevelSize: .003, bevelThickness: .004,
  });
}

export function bow() {
  const points: Point[] = [
    [-.125, 2.31], [-.245, 2.32], [-.308, 2.49], [-.436, 2.82],
    [-.39, 3.086], [-.225, 3.25], [0, 3.303],
    [.225, 3.25], [.39, 3.086], [.436, 2.82], [.308, 2.49], [.245, 2.32], [.125, 2.31],
  ];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, .334 - (y - 2.31) * .14)),
  ), 128, .055, 16);
}

// Stretch the centreline of the torus, keeping the wire gauge constant.
export function makeChain(start: THREE.Vector3, material: THREE.Material) {
  const rand = rng(317);
  const curve = new THREE.CatmullRomCurve3([
    start, new THREE.Vector3(1.65, 2.71, .083), new THREE.Vector3(2.8, 2.45, .079),
    new THREE.Vector3(3.37, 1.59, .079), new THREE.Vector3(2.97, .81, .079),
    new THREE.Vector3(1.86, .04, .079), new THREE.Vector3(1.64, -.72, .079),
    new THREE.Vector3(2.14, -1.25, .079), new THREE.Vector3(2.92, -1.012, .079),
    new THREE.Vector3(2.93, -.32, .079), new THREE.Vector3(2.29, -.16, .08),
    new THREE.Vector3(1.96, -.66, .094), new THREE.Vector3(2.28, -1.28, .225),
    new THREE.Vector3(3.32, -1.64, .079), new THREE.Vector3(5.1, -1.28, .079),
  ]);
  curve.arcLengthDivisions = 700;
  const geometry = new THREE.TorusGeometry(.065, .024, 10, 28);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = geometry.attributes.uv.getX(i) * tau;
    p.setX(i, p.getX(i) + .05 * Math.cos(a));
  }
  geometry.computeVertexNormals();
  const count = Math.floor(curve.getLength() / .175);
  const links = new THREE.InstancedMesh(geometry, material, count);
  const up = new THREE.Vector3(0, 0, 1);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const across = up.clone().cross(tangent).normalize();
    matrix.makeBasis(tangent, across, tangent.clone().cross(across));
    const roll = i ? Math.PI / 4 + .15 * Math.sin(i * .43) + .14 * (rand() - .5) : Math.PI / 2;
    matrix.multiply(new THREE.Matrix4().makeRotationX(roll + i * Math.PI / 2));
    matrix.setPosition(point);
    links.setMatrixAt(i, matrix);
    links.setColorAt(i, new THREE.Color().setScalar(.72 + rand() * .28));
  }
  links.castShadow = links.receiveShadow = true;
  return links;
}
