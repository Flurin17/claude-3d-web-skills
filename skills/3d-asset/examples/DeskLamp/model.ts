import * as T from "three";
import { scatter } from "./beam";
import type { LAMP } from "../DeskLamp";
import { batch, disposeScene, drum, flex, group, mesh, ring, span, spring, spunMetal, stock, turned, type Profile } from "./geometry";
import { braid, finishMaps, reflector } from "./textures";
import { furnish } from "./desk";

type Dimensions = typeof LAMP;
const halfPi = Math.PI / 2;

function materials() {
  const { edge, rough } = finishMaps();
  const weave = braid();
  const enamel = new T.MeshPhysicalMaterial({
    color: "#148167", roughness: 0.42, roughnessMap: rough, metalness: 0.14,
    clearcoat: 0.72, clearcoatRoughness: 0.13, bumpMap: rough, bumpScale: 0.002,
  });
  const bell = enamel.clone();
  bell.map = edge;
  bell.side = T.DoubleSide;
  return {
    enamel, bell,
    brass: new T.MeshStandardMaterial({ color: "#ebb369", metalness: 0.72, roughness: 0.29 }),
    steel: new T.MeshStandardMaterial({ color: "#d9d1c5", metalness: 0.74, roughness: 0.25 }),
    black: new T.MeshStandardMaterial({ color: "#211c18", roughness: 0.4, metalness: 0.22 }),
    cotton: new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 0.009, roughness: 0.91 }),
  };
}

type Finishes = ReturnType<typeof materials>;

function pedestal(scene: T.Group, m: Finishes, dims: Dimensions) {
  const base = group(scene, dims.base);
  const r = dims.baseRadius;
  mesh(base, drum(r - 0.024, 0.064, 0.014, 88), m.black);
  mesh(base, spunMetal([[0, 0.045], [r - 0.02, 0.045], [r, 0.06], [r, 0.115], [0.97, 0.13],
    [0.947, 0.147], [0.92, 0.152], [0.914, 0.163], [0.91, 0.185], [0.899, 0.199],
    [0.86, 0.219], [0.775, 0.246], [0.63, 0.274], [0.42, 0.296], [0.275, 0.3],
    [0.245, 0.304], [0.23, 0.316], [0.222, 0.347], [0.21, 0.355], [0, 0.355]]), m.enamel);
  ring(base, m.brass, 0.149, 0.929, 0.009);
  ring(base, m.brass, 0.244, 0.777, 0.005);
  mesh(base, turned([[0.19, 0.34], [0.19, 0.365], [0.181, 0.38], [0.153, 0.383],
    [0.14, 0.393], [0.126, 0.445], [0.123, 0.5], [0.12, 0.512], [0, 0.512]]), m.brass);
  mesh(base, drum(0.11, 0.2, 0.008), m.black, [0, 0.493, 0]);
  const toggle = group(base, [0.49, 0.278, 0.28]);
  toggle.rotation.z = -0.13;
  mesh(toggle, drum(0.115, 0.026, 0.006), m.black);
  mesh(toggle, drum(0.088, 0.041, 0.006, 6), m.brass, [0, 0.02, 0]);
  const lever = group(toggle, [0, 0.057, 0]);
  lever.rotation.z = -0.36;
  mesh(lever, turned([[0.026, -0.015], [0.026, 0.072], [0.037, 0.149], [0.034, 0.165],
    [0.019, 0.175], [0, 0.177]], 24), m.steel);
  const boot = group(base, [-0.86, 0.118, 0]);
  boot.rotation.z = halfPi;
  mesh(boot, drum(0.071, 0.21, 0.013), m.black);
  flex(base, m.cotton, [[-1, 0.118, 0], [-1.24, 0.073, 0.018], [-1.51, 0.038, 0.17],
    [-1.82, 0.038, 0.59], [-1.77, 0.038, 1.02], [-1.34, 0.038, 1.62],
    [-1.12, 0.038, 2.11], [-1.29, 0.038, 2.74], [-1.42, 0.038, 3.06],
    [-1.47, 0.021, 3.17], [-1.51, -0.13, 3.235], [-1.55, -0.68, 3.24], [-1.64, -2.6, 3.22]], 0.038);
}

function mechanism(scene: T.Group, m: Finishes, dims: Dimensions) {
  const pivot = [dims.base[0], dims.pivotHeight, 0] as const;
  const outer = drum(0.208, 0.32, 0.017, 52);
  const washer = drum(0.152, 0.028, 0.012);
  const cap = drum(0.118, 0.048, 0.019);
  const screw = turned([[0.069, 0], [0.069, 0.011], [0.065, 0.018], [0.052, 0.022],
    [0.028, 0.024], [0, 0.024]], 32);
  const slot = stock(0.1, 0.014, 0.005, 0.006, 0.002);
  const pin = drum(0.03, 0.53, 0.005, 20);
  const rivet = drum(0.041, 0.022, 0.004, 24);
  const ends = [pivot, dims.elbow, dims.wrist];
  for (const [i, point] of ends.entries()) {
    const joint = group(scene, point);
    if (i === 2) joint.scale.set(0.84, 1, 0.84);
    mesh(joint, outer, m.enamel, [0, 0, -0.16]).rotation.x = halfPi;
    for (const side of [-1, 1]) {
      const face = group(joint, [0, 0, side * 0.157]);
      face.rotation.x = side * halfPi;
      mesh(face, washer, m.brass);
      mesh(face, cap, m.black, [0, 0.024, 0]);
      mesh(face, screw, m.brass, [0, 0.069, 0]);
      const cut = mesh(face, slot, m.black, [0, 0.093, 0]);
      cut.rotation.set(halfPi, 0, 0.9 + i * 1.31);
    }
  }
  for (let i = 0; i < 2; i++) {
    const { g, length } = span(scene, ends[i], ends[i + 1]);
    const rail = stock(0.106, length + 0.074, 0.061, 0.052, 0.012);
    const offset = i ? -1 : 1;
    for (const side of [-1, 1]) {
      for (const x of [-0.132, 0.132]) {
        mesh(g, rail, m.enamel, [x, length / 2, side * 0.107]);
      }
    }
    const y0 = i ? 0.23 : 0.25, y1 = i ? 1.49 : 1.78;
    const coil = spring(y1 - y0, i ? 24 : 29);
    for (const y of [y0, y1]) {
      mesh(g, pin, m.steel, [offset * 0.132, y, -0.265]).rotation.x = halfPi;
      for (const side of [-1, 1]) {
        mesh(g, rivet, m.brass, [offset * 0.132, y, side * 0.254]).rotation.x = side * halfPi;
      }
    }
    for (const side of [-1, 1]) {
      mesh(g, coil, m.steel, [offset * 0.132, y0, side * 0.21]);
    }
  }
  flex(scene, m.cotton, [[-1.25, 0.68, 0], [-1.76, 1.59, 0], [-2.27, 2.57, 0],
    [-2.54, 2.86, 0], [-2.37, 3.15, 0], [-1.92, 3.12, 0], [-0.3, 4.04, 0],
    [0.12, 4.38, 0], [0.24, 4.68, -0.085], [0.348, 4.603, -0.106], [0.42, 4.44, -0.045]], 0.029);
}

function head(scene: T.Group, m: Finishes, dims: Dimensions) {
  const neck = group(scene, dims.wrist);
  mesh(neck, drum(0.096, 0.33, 0.01), m.brass).rotation.z = -halfPi;
  const shade = group(neck, [0.3, 0, 0]);
  const axis = new T.Vector3(...dims.axis).normalize();
  shade.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), axis);
  shade.position.addScaledVector(axis, dims.shadeHeight);

  const r = dims.shadeRadius;
  const profile: Profile = [[r, 0.038], [0.981, 0.059], [0.96, 0.094], [0.918, 0.188],
    [0.873, 0.31], [0.832, 0.46], [0.797, 0.604], [0.755, 0.736], [0.709, 0.853],
    [0.659, 0.945], [0.603, 1.018], [0.545, 1.077], [0.484, 1.124],
    [0.414, 1.164], [0.36, 1.186], [0.34, 1.202], [0.333, 1.231], [0.32, 1.243], [0.25, 1.244]];
  const rim: Profile = [[0.964, 0.038], [0.954, 0.02], [0.958, 0.004], [0.973, -0.006],
    [0.992, -0.004], [1.007, 0.008], [1.01, 0.026]];
  mesh(shade, spunMetal([...rim, ...profile]), m.bell);
  const lining = new T.MeshStandardMaterial({
    color: "#e9e6df", emissive: "#ffa43d", emissiveMap: reflector(), emissiveIntensity: 2.2, roughness: 0.63, side: T.BackSide,
  });
  mesh(shade, spunMetal(profile.map(([radius, y]) => [radius - 0.032, y - 0.009])), lining).castShadow = false;
  ring(shade, m.brass, 0.028, 0.966, 0.011);
  ring(shade, m.brass, 0.094, 0.96, 0.007);
  ring(shade, m.brass, 0.119, 0.95, 0.003);
  ring(shade, m.brass, 1.231, 0.325, 0.012);
  const socket = new T.MeshStandardMaterial({ color: "#2d211a", emissive: "#fb8735", emissiveIntensity: 0.33 });
  mesh(shade, drum(0.251, 0.36, 0.014), socket, [0, 1.03, 0]);
  const vent = stock(0.061, 0.151, 0.037, 0.026, 0.009);
  for (let i = 0; i < 18; i++) {
    const fin = group(shade, [0, 1.292, 0]);
    fin.rotation.y = 2 * Math.PI * i / 18;
    mesh(fin, vent, m.enamel, [0, 0, 0.279]);
  }
  mesh(shade, turned([[0, 1.337], [0.303, 1.337], [0.316, 1.35], [0.315, 1.376],
    [0.302, 1.394], [0.26, 1.405], [0.254, 1.42], [0.25, 1.677], [0.243, 1.707],
    [0.225, 1.729], [0.19, 1.743], [0, 1.745]]), m.enamel);
  ring(shade, m.brass, 1.408, 0.256, 0.009);
  mesh(shade, drum(0.101, 0.068, 0.012, 8), m.brass, [0, 1.741, 0]);
  mesh(shade, drum(0.056, 0.063, 0.009), m.black, [0, 1.8, 0]);

  const opal = new T.MeshPhysicalMaterial({
    color: "#fff5e6", emissive: "#ffcd88", emissiveIntensity: 8, roughness: 0.25, clearcoat: 0.32,
  });
  const glass = turned([[0, -0.07], [0.084, -0.063], [0.16, -0.038], [0.237, 0.012],
    [0.302, 0.081], [0.341, 0.16], [0.359, 0.244], [0.36, 0.316], [0.34, 0.413],
    [0.294, 0.51], [0.217, 0.625], [0.176, 0.701], [0.163, 0.788], [0.159, 0.898], [0, 0.9]]);
  const bulb = mesh(shade, glass, opal);
  bulb.castShadow = bulb.receiveShadow = false;
  mesh(shade, drum(0.176, 0.225, 0.012), m.brass, [0, 0.855, 0]);
  const light = new T.SpotLight("#ffcb8c", 83, 10, 0.84, 0.73, 2);
  light.position.y = 0.26;
  light.target = group(shade, [0, -1, 0]);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.camera.near = 0.35;
  light.shadow.bias = -0.00022;
  light.shadow.normalBias = 0.006;
  light.shadow.radius = 3;
  // The source only changes intensity, so one static depth pass suffices.
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;
  shade.add(light);
  return { light, opal, time: scatter(shade) };
}

export function buildLamp(dims: Dimensions) {
  const scene = new T.Group();
  const m = materials();
  pedestal(scene, m, dims);
  mechanism(scene, m, dims);
  const source = head(scene, m, dims);
  furnish(scene);
  batch(scene);
  return { scene, ...source, dispose: () => disposeScene(scene) };
}
