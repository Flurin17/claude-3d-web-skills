import * as THREE from "three";
import { rng, smooth } from "../../noise";

const size = 2048;
export const span = 9.6;

// Periodic noise layers. Sample a lattice once per octave, then interpolate
// scanlines so we don't have to hash 4 million individual texels per layer.
function field(random: () => number, octaves: [number, number][]) {
  const result = new Float32Array(size * size);
  for (const [cells, amplitude] of octaves) {
    const lattice = Float32Array.from({ length: cells ** 2 }, () => (random() * 2 - 1) * amplitude);
    const step = size / cells;
    for (let y = 0; y < size; y++) {
      const t = (y % step) / step;
      const a = Math.floor(y / step) * cells;
      const b = (a + cells) % lattice.length;
      const sample = (x: number) => lattice[a + x] * (1 - t) + lattice[b + x] * t;
      let left = sample(0);
      let i = y * size;
      for (let j = 0; j < cells; j++) {
        const right = sample((j + 1) % cells);
        const dx = (right - left) / step;
        for (let k = 0; k < step; k++) result[i++] += left + dx * k;
        left = right;
      }
    }
  }
  return result;
}

function surface(pixels: Uint8ClampedArray<ArrayBuffer>, color = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.putImageData(new ImageData(pixels, size), 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = 8;
  return texture;
}

export function masonry() {
  const random = rng(1948);
  const stain = field(random, [[8, 1], [16, 0.6], [32, 0.4], [64, 0.22]]);
  const clay = field(random, [[64, 0.7], [128, 0.6], [256, 0.45], [512, 0.36], [1024, 0.28]]);
  const rows = 20, columns = 7;
  const width = size / columns, height = size / rows;
  const courses = Array.from({ length: rows }, (_, row) => ({
    offset: (row % 2) * width * 0.5 + random() * 24,
    bricks: Array.from({ length: columns }, () => ({
      shade: random() * 42 - 21, rust: random() * 28,
      tilt: random() * 0.032 - 0.016, radius: 5 + random() * 10,
      gap: 4 + random() * 4, depth: random() * 25,
    })),
  }));
  const albedo = new Uint8ClampedArray(size * size * 4);
  const relief = new Uint8ClampedArray(albedo.length);
  const finish = new Uint8ClampedArray(albedo.length);
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      const grain = random() - 0.5;
      const grit = clay[i], grime = stain[i];
      const chips = Math.max(0, -grit - 0.29) ** 2;
      const v = y + size + 1.8 * grime + 2.8 * grit;
      const row = courses[Math.floor(v / height) % rows];
      const u = x + size + row.offset + 3.5 * grit + 5 * grime;
      const brick = row.bricks[Math.floor(u / width) % columns];
      const local = u % width - width * 0.5;
      const dx = Math.abs(local) - width * 0.5 + brick.radius;
      const dy = Math.abs(v % height - height * 0.5 + brick.tilt * local) - height * 0.5 + brick.radius;
      // Rounded, chipped edges. The same eroded distance controls all three channels.
      const distance = brick.radius - Math.min(Math.max(dx, dy), 0)
        - Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) - brick.gap - chips * 26 + grain * 2;
      const face = smooth(-1.5, 2, distance);
      const bevel = smooth(-2, 6, distance);
      const pore = random() < 0.075 ? random() * 67 : 0;
      const patina = 17 * grime + 16 * grit + 28 * grain - pore - 26 * chips;
      const tone = 64 + patina + face * (brick.shade - 3) + bevel * 22
        - 28 * (1 - smooth(0, 5, Math.abs(distance)));
      const bump = 38 + (135 + brick.depth) * bevel + grit * 43 + grain * 44 - chips * 84 - pore;
      const rough = 218 - 38 * face + grain * 58 + grit * 38 + grime * 28;
      const j = i * 4;
      albedo[j] = tone + face * brick.rust;
      albedo[j + 1] = tone - face * 7;
      albedo[j + 2] = tone + 6 - face * 10;
      relief[j] = relief[j + 1] = relief[j + 2] = bump;
      finish[j] = finish[j + 1] = finish[j + 2] = rough;
      albedo[j + 3] = relief[j + 3] = finish[j + 3] = 255;
    }
  }
  return { map: surface(albedo, true), bumpMap: surface(relief), roughnessMap: surface(finish) };
}

// Integrate many small pools of light once, in wall UVs. Real point lights
// still rake the relief and track the hum, even away from the front view.
export function irradiance(runs: THREE.CatmullRomCurve3[], angle: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);
  ctx.scale(1024 / span, -1024 / span);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = "lighter";
  const pool = document.createElement("canvas");
  pool.width = pool.height = 128;
  const brush = pool.getContext("2d")!;
  const falloff = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 16; i++) {
    const d = i / 16;
    falloff.addColorStop(d, `rgba(255,0,24,${0.082 * (1 - d) / (1 + 12 * d * d)} )`);
  }
  brush.fillStyle = falloff;
  brush.fillRect(0, 0, 128, 128);
  for (const curve of runs) {
    for (const p of curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.052))) {
      const radius = 0.82 + p.z;
      ctx.drawImage(pool, p.x - radius, p.y - radius, 2 * radius, 2 * radius);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.repeat.set(3, 3);
  map.offset.set(-1, -1);
  return map;
}
