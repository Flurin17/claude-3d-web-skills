import * as T from "three";
import { noise3 } from "../../noise";
import type { Vec3 } from "../types";

export type Profile = [number, number][];
type Position = Readonly<Vec3>;
const up = new T.Vector3(0, 1, 0);

export function group(parent: T.Object3D, at: Position = [0, 0, 0]) {
  const g = new T.Group();
  g.position.set(...at);
  parent.add(g);
  return g;
}

export function mesh(parent: T.Object3D, shape: T.BufferGeometry, material: T.Material, at: Position = [0, 0, 0]) {
  const m = new T.Mesh(shape, material);
  m.position.set(...at);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function turned(points: Profile, sides = 64) {
  return new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides);
}

// Use the physical height for the wear UVs. Keep the dent field continuous
// around the seam and across both skins of the folded sheet.
export function spunMetal(profile: Profile) {
  const g = turned(profile, 112);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const s = 1 + 0.004 * noise3(7 * x, 8 * y, 7 * z, 987);
    position.setXYZ(i, x * s, y + 0.002 * noise3(x * 6, 0, z * 6), z * s);
    uv.setY(i, (y + 0.009) * 0.68);
  }
  return g;
}

export function ring(parent: T.Object3D, material: T.Material, y: number, r: number, wire: number) {
  const m = mesh(parent, new T.TorusGeometry(r, wire, 8, 88), material, [0, y, 0]);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function drum(r: number, h: number, b: number, sides = 36) {
  return turned([[0, 0], [r - b, 0], [r - b * 0.29, b * 0.29], [r, b],
    [r, h - b], [r - b * 0.29, h - b * 0.29], [r - b, h], [0, h]], sides);
}

// A round-ended stamped strip in XY, centred through its thickness along Z.
export function stock(width: number, length: number, thickness: number, radius: number, bevel: number) {
  const w = width / 2 - bevel, h = length / 2 - bevel, r = radius - bevel;
  const p = new T.Shape();
  p.moveTo(-w + r, -h);
  p.lineTo(w - r, -h);
  p.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  p.lineTo(w, h - r);
  p.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  p.lineTo(-w + r, h);
  p.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(-w, -h + r);
  p.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const depth = thickness - 2 * bevel;
  return new T.ExtrudeGeometry(p, { depth, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 5 }).translate(0, 0, -depth / 2);
}

export function span(parent: T.Object3D, from: Position, to: Position) {
  const d = new T.Vector3(...to).sub(new T.Vector3(...from));
  const g = group(parent, from);
  const length = d.length();
  g.quaternion.setFromUnitVectors(up, d.normalize());
  return { g, length };
}

export function flex(parent: T.Object3D, material: T.Material, points: Vec3[], radius: number) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const geo = new T.TubeGeometry(curve, points.length * 10, radius, 12);
  const uv = geo.attributes.uv;
  const repeats = curve.getLength() / (2 * Math.PI * radius);
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats);
  return mesh(parent, geo, material);
}

export function spring(length: number, turns: number) {
  const v = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
  const path = [v(-0.03, 0), v(-0.015, -0.035), v(0.025, -0.032), v(0.034, 0), v(0, 0.08)];
  for (let i = 0; i <= turns * 12; i++) {
    const a = Math.PI * i / 6;
    path.push(v(0.07 * Math.cos(a), 0.14 + (length - 0.28) * i / (turns * 12), 0.07 * Math.sin(a)));
  }
  path.push(v(0, length - 0.08), v(-0.034, length), v(-0.025, length + 0.032),
    v(0.015, length + 0.035), v(0.03, length));
  const curve = new T.CatmullRomCurve3(path);
  curve.arcLengthDivisions = path.length * 3;
  return new T.TubeGeometry(curve, turns * 14 + 22, 0.012, 7);
}

// Collapse repeated parts (rails, rivets, vent fins) after assembly. The
// arm is stationary, so instance matrices can be baked in model space.
export function batch(root: T.Group) {
  root.updateMatrixWorld(true);
  const sets = new Map<T.BufferGeometry, T.Mesh[]>();
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    const parts = sets.get(obj.geometry) ?? [];
    parts.push(obj);
    sets.set(obj.geometry, parts);
  });
  for (const [geometry, parts] of sets) {
    const first = parts[0];
    if (parts.length < 2 || parts.some(p => p.material !== first.material)) continue;
    const instances = new T.InstancedMesh(geometry, first.material, parts.length);
    instances.castShadow = first.castShadow;
    instances.receiveShadow = first.receiveShadow;
    parts.forEach((part, i) => {
      instances.setMatrixAt(i, part.matrixWorld);
      part.removeFromParent();
    });
    root.add(instances);
  }
}

export function disposeScene(root: T.Group) {
  const resources = new Set<{ dispose: () => void }>();
  root.traverse(obj => {
    if (obj instanceof T.InstancedMesh || obj instanceof T.SpotLight) resources.add(obj);
    if (!(obj instanceof T.Mesh || obj instanceof T.Points)) return;
    resources.add(obj.geometry);
    resources.add(obj.material);
    for (const value of Object.values(obj.material)) if (value instanceof T.Texture) resources.add(value);
  });
  resources.forEach(item => item.dispose());
}
