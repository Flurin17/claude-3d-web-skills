import * as THREE from "three";
import { fbm3, rng, smooth } from "../../noise";

const tau = Math.PI * 2;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const V = THREE.Vector3;
const C = THREE.Color;

// Accumulate all the blades in a single indexed mesh. Circular sections
// let us roll the upper surface into the belly without a seam in the normals.
class Blades {
  positions: number[] = [];
  colours: number[] = [];
  indices: number[] = [];

  ring(centre: THREE.Vector3, side: THREE.Vector3, up: THREE.Vector3, cup: number,
       base: THREE.Color, edge: THREE.Color, sides: number, first: boolean) {
    const start = this.positions.length / 3;
    for (let j = 0; j < sides; j++) {
      const x = Math.cos(tau * j / sides), y = Math.sin(tau * j / sides);
      const p = centre.clone().addScaledVector(side, x)
        .addScaledVector(up, y * (y > 0 ? .55 : 1) + cup * x * x);
      this.positions.push(p.x, p.y, p.z);
      const c = base.clone().lerp(edge, Math.abs(x) ** 26).multiplyScalar(.84 + y * .16);
      this.colours.push(c.r, c.g, c.b);
      if (!first) {
        const a = start + j, b = start + (j + 1) % sides;
        this.indices.push(a - sides, a, b, b, b - sides, a - sides);
      }
    }
  }

  finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colours, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

export function echeveria() {
  const leaves = new Blades(), random = rng(32);
  for (let i = 0; i < 44; i++) {
    const age = i / 43;
    const az = i * goldenAngle + .12 * random();
    const reach = .095 + .825 * age ** .82 + .042 * random();
    const height = .27 + .28 * Math.sin(age * Math.PI) - .085 * age + .04 * random();
    const width = .04 + .22 * Math.sqrt(age);
    const twist = (random() - .5) * .49;
    const blush = new C().setHSL(.976 + random() * .039, .86, .55);
    const mint = new C("#bee48a").lerp(new C("#71c6b3"), smooth(0, .68, age))
      .lerp(new C("#70a99f"), smooth(.7, 1, age)).multiplyScalar(.84 + random() * .24);
    const radial = new V(Math.cos(az), 0, Math.sin(az));
    const tangent = new V(-Math.sin(az), 0, Math.cos(az));
    for (let k = 0; k <= 24; k++) {
      // Bias samples toward the rapidly narrowing, upturned tip.
      const t = 1 - (1 - k / 24) ** 1.36;
      const profile = Math.sin(t * Math.PI) ** .62 * (.45 + 1.16 * t) * (1 - smooth(.8, 1, t) * .56);
      const centre = radial.clone().multiplyScalar(t * reach)
        .addScaledVector(tangent, twist * t * t * .32);
      centre.y = .185 * (1 - age) + t * height + .112 * t ** 5;
      const slope = Math.atan2(height + .56 * t ** 4, reach);
      const up = radial.clone().multiplyScalar(-Math.sin(slope));
      up.y = Math.cos(slope);
      const w = width * profile;
      const side = tangent.clone().addScaledVector(up, twist * t).multiplyScalar(w);
      const colour = new C("#18452f").lerp(mint, smooth(.12, .86, t))
        .lerp(blush, smooth(.815, .985, t));
      const margin = colour.clone().lerp(new C("#ffcf99"), .27).lerp(blush, smooth(.52, .88, t));
      leaves.ring(centre, side, up.multiplyScalar(w * .47), .74, colour, margin, 16, k === 0);
    }
  }
  return leaves.finish();
}

// Tiny sprays of white saxifrage. The pedicel and flower share an endpoint.
export function flowers() {
  const blades = new Blades(), random = rng(137);
  for (let i = 0; i < 9; i++) {
    const start = i < 5 ? new V(.61, .68, -.044) : new V(-.64, .72, .47);
    const end = start.clone().add(new V((i < 5 ? 1 : -1) * (.025 + i % 5 * .078),
      (i < 5 ? .89 : .28) + .144 * Math.sin(i * 4.3) + .08 * random(), random() * .25));
    const outward = new V(end.x * .14, .11, -.04);
    const randomBend = .35 + random() * .67;
    const olive = new C("#879336");
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      const p = start.clone().lerp(end, t).addScaledVector(outward, Math.sin(t * Math.PI) * randomBend);
      blades.ring(p, new V(.008, 0, 0), new V(0, 0, .009), 0, olive, olive, 6, j === 0);
    }
    // Two lanceolate bracts beneath each blossom.
    for (const t of [.46, .69]) {
      const origin = start.clone().lerp(end, t).addScaledVector(outward, Math.sin(t * Math.PI) * randomBend);
      const sign = t < .5 ? 1 : -1;
      const leaf = new C("#87b942");
      for (let j = 0; j <= 7; j++) {
        const f = j / 7, w = Math.sin(f * Math.PI) * .031;
        const mid = origin.clone().add(new V(sign * .102 * f, .135 * f, .037 * f ** 2));
        blades.ring(mid, new V(-w, sign * w, 0), new V(0, 0, w * .25), .9, leaf, olive, 6, j === 0);
      }
    }
    const axis = new V(random() - .6, .2 + random(), random() + .25).normalize();
    const size = .05 + random() * .031;
    const right = new V().crossVectors(axis, new V(0, 1, 0)).normalize();
    const ivory = new C("#fffbe3"), nectar = new C("#ffad0a");
    for (let j = 0; j < 5; j++) {
      const dir = right.clone().applyAxisAngle(axis, tau * j / 5);
      const side = new V().crossVectors(dir, axis);
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const centre = end.clone().addScaledVector(dir, size * t).addScaledVector(axis, size * t * t * .55);
        const w = Math.sin(t * Math.PI) ** .6 * size;
        const colour = nectar.clone().lerp(ivory, smooth(.2, .55, t));
        blades.ring(centre, side.clone().multiplyScalar(w * .4), axis.clone().multiplyScalar(w * .12),
          .7, colour, colour, 8, k === 0);
      }
    }
  }
  return blades.finish();
}

export function mossHeight(x: number, z: number) {
  return .835 + .175 * fbm3(x * 3, 0, z * 3, 51, 5) + .089 * Math.cos(4 * x + z) - .05 * z;
}

export function moss() {
  const positions: number[] = [], uv: number[] = [], colours: number[] = [], indices: number[] = [];
  const rand = rng(735);
  const n = 116;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const r = Math.min(i / (n - 2), 1) * 1.165;
      const x = r * Math.sin(tau * j / n), z = r * Math.cos(tau * j / n);
      const y = mossHeight(x, z);
      const drop = i === n ? y - .547 : i === n - 1 ? .066 : 0;
      positions.push(x, y - drop, z);
      // Follow the rolled edge instead of stretching the last texel down the side.
      const factor = 1 + drop / 1.165;
      uv.push((x * factor + 1.5) / 3, (z * factor + 1.5) / 3);
      const hue = new C("#567c38").lerp(new C("#f9ffbb"), smooth(.54, .95, y))
        .multiplyScalar(i === n ? .09 : .32 + .68 * smooth(.49, .97, r));
      colours.push(hue.r, hue.g, hue.b);
      if (i && j) {
        const a = i * (n + 1) + j;
        indices.push(a - n - 2, a - 1, a, a, a - n - 1, a - n - 2);
      }
    }
  }
  // Short tapered shoots catch the light along the edge of each cushion.
  for (let i = 0; i < 8200; i++) {
    const r = Math.sqrt(rand()) * 1.156, a = rand() * tau;
    if (r < .53) continue;
    const x = r * Math.sin(a), z = r * Math.cos(a), y = mossHeight(x, z);
    const h = .017 + rand() * .046;
    const u = rand() * .9, v = rand() * .9;
    const k = positions.length / 3;
    positions.push(x - .008, y - .01, z, x + .008, y - .01, z, x + .024 * (rand() - .5), y + h, z + .018);
    colours.push(.31, .42, .1, .38, .48, .1, 1.32, 1.15, .72);
    uv.push(u, v, u + .005, v, u, v + .02);
    indices.push(k, k + 1, k + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
