import * as THREE from "three";
import { rng, noise3 } from "../../noise";

function texture(size: number, color = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  return { ctx: canvas.getContext("2d")!, map };
}

const tau = Math.PI * 2;

export function goldWear() {
  const { ctx, map } = texture(1024);
  const rand = rng(1881);
  // The lathe's V coordinate runs along the profile. Polish the outward rolls
  // more than the shoulders, which collect oxide and retain the machining lines.
  const wear = ctx.createLinearGradient(0, 0, 0, 1024);
  for (const [v, shade] of [[0, 245], [.23, 150], [.4, 105], [.65, 165], [1, 255]]) {
    wear.addColorStop(v, `rgb(${shade} ${shade} ${shade})`);
  }
  ctx.fillStyle = wear;
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 6800; i++) {
    const x = rand() * 1024, y = rand() * 1024;
    ctx.strokeStyle = rand() < .75 ? "rgba(255,255,255,.47)" : "rgba(15,15,15,.31)";
    ctx.lineWidth = .4 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand() * 32, y + (rand() - .5) * (i % 4 ? 8 : 230));
    ctx.stroke();
  }
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 3;
  return map;
}

// Uneven grain cells with soft raised centres, cut by shallower creases.
// Tile the cell locations so that the leather can extend beyond the camera.
export function leatherGrain() {
  const n = 1024, cells = 88;
  const { ctx, map } = texture(n);
  const rand = rng(1865);
  const dots = Array.from({ length: cells * cells }, () => [rand(), rand()]);
  const data = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n * cells, v = y / n * cells;
      let first = 9, second = 9;
      const ix = Math.floor(u), iy = Math.floor(v);
      for (let j = iy - 1; j <= iy + 1; j++) {
        for (let i = ix - 1; i <= ix + 1; i++) {
          const dot = dots[(j + cells) % cells * cells + (i + cells) % cells];
          const d = (u - i - dot[0]) ** 2 + (v - j - dot[1]) ** 2;
          if (d < first) { second = first; first = d; }
          else if (d < second) second = d;
        }
      }
      const height = 110 + 82 * (1 - Math.exp(-5 * (second - first))) - first * 65
        + 45 * (rand() - .5) + 30 * noise3(u, v, 0, 41);
      const index = (x + n * y) * 4;
      data.data.fill(height, index, index + 3);
      data.data[index + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 20);
  return map;
}

export function enamel() {
  const { ctx, map } = texture(2048, true);
  const rand = rng(1892);
  ctx.translate(1024, 1024);
  const ivory = ctx.createRadialGradient(-200, -240, 80, 0, 0, 1024);
  ivory.addColorStop(0, "#fff7e2");
  ivory.addColorStop(.79, "#f1dfbd");
  ivory.addColorStop(.95, "#e2c391");
  ivory.addColorStop(1, "#82552a");
  ctx.fillStyle = ivory;
  ctx.fillRect(-1024, -1024, 2048, 2048);
  for (let i = 0; i < 24000; i++) {
    const x = rand() * 2048 - 1024, y = rand() * 2048 - 1024;
    ctx.fillStyle = `rgba(89,41,7,${rand() * .23})`;
    const r = rand() ** 6 * 3 + .5;
    ctx.fillRect(x, y, r, r);
  }
  for (let i = 0; i < 46; i++) {
    ctx.save();
    ctx.rotate(tau * rand());
    let x = 0, y = -1030;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const length = 4 + rand() ** 3 * 40;
    for (let k = 0; k < length; k++) {
      x += (rand() - .5) * 26;
      y += rand() * 18;
      ctx.lineTo(x, y);
      if (rand() < .12) {
        ctx.lineTo(x + 13, y + 23);
        ctx.lineTo(x + 19, y + 46);
        ctx.moveTo(x, y);
      }
    }
    ctx.lineWidth = rand() + .7;
    ctx.strokeStyle = "rgba(110,60,24,.26)";
    ctx.stroke();
    ctx.restore();
  }
  return { map, ctx };
}

export function printDial(ctx: CanvasRenderingContext2D) {
  const ink = "#151619", wine = "#8b2418", gilt = "#90652d";
  const serif = 'Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function label(text: string, y: number, size: number, color: string, width = 900) {
    ctx.font = `${size}px ${serif}`;
    ctx.fillStyle = color;
    ctx.fillText(text, 0, y, width);
    ctx.strokeStyle = color;
    ctx.lineWidth = size * .017;
    ctx.strokeText(text, 0, y, width);
  }
  function circle(r: number, color: string, width: number) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function track(inner: number, outer: number, thin: number) {
    circle(inner, ink, thin);
    circle(outer, ink, thin);
    for (let i = 0; i < 60; i++) {
      ctx.save();
      ctx.rotate(tau * i / 60);
      const w = i % 5 ? thin : thin * 3;
      ctx.fillStyle = ink;
      ctx.fillRect(-w / 2, -outer, w, outer - inner);
      ctx.restore();
    }
  }

  circle(988, gilt, 3);
  track(858, 902, 5.5);
  circle(846, gilt, 1.8);
  circle(581, gilt, 2);
  circle(575, gilt, 1);
  const roman = ["XII", "I", "II", "III", "IIII", "V", "", "VII", "VIII", "IX", "X", "XI"];
  roman.forEach((number, i) => {
    ctx.save();
    ctx.rotate(i * tau / 12);
    ctx.save();
    // Reserve a little more room for the countersunk seconds register at VII.
    if (i === 7) ctx.translate(18, 0);
    label(number, -699, 251, ink, i === 7 ? 248 : 315);
    ctx.restore();
    label(String(i * 5 || 60).padStart(2, "0"), -941, 61, wine);
    ctx.beginPath();
    ctx.arc(0, -880, 15, 0, tau);
    ctx.fillStyle = gilt;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  });

  label("A T E L I E R", -347, 81, ink);
  label("N°  1 9 0 4", -273, 42, ink);
  ctx.fillStyle = gilt;
  for (const side of [-1, 1]) ctx.fillRect(145 * side, -275, 80 * side, 3);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(0, -462);
    ctx.rotate(i * tau / 8);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(0, i % 2 ? 31 : 52);
    ctx.lineTo(10, 0);
    ctx.fill();
    ctx.restore();
  }

  // Sink the seconds dial with an enamel lip, shaded edge and engine turning.
  ctx.save();
  ctx.translate(0, 548);
  const bevel = ctx.createLinearGradient(-120, -230, 120, 230);
  bevel.addColorStop(0, "#997543");
  bevel.addColorStop(1, "#fff6d6");
  for (const [r, fill] of [[266, bevel], [251, "#f3e1bd"]] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  circle(266, gilt, 2);
  for (let r = 6; r < 206; r += 5) circle(r, "#c9b490", 1.6);
  track(205, 237, 2.8);
  for (let i = 0; i < 6; i++) {
    const phi = i * tau / 6;
    ctx.save();
    ctx.translate(151 * Math.sin(phi), -151 * Math.cos(phi));
    label(String(i * 10 || 60), 4, 61, ink);
    ctx.restore();
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(-side * .20);
    label(side < 0 ? "1 5" : "J E W E L S", 819, 30, ink);
    ctx.restore();
  }
}

// Static occlusion from the leather's point of view. The light still casts
// real-time shadows, but the narrow gaps under the chain get less sky light.
export function contactMap(center: readonly [number, number], chain: THREE.InstancedMesh) {
  const { ctx, map } = texture(1024, true);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);
  ctx.scale(102.4, -102.4);
  const shade = (x: number, y: number, r: number, solid: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, r * solid, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  shade(center[0], center[1], 2.48, .82, .98);
  shade(center[0] + .18, center[1] - .17, 2.8, .61, .35);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < chain.count; i++) {
    chain.getMatrixAt(i, matrix);
    const { x, y, z } = new THREE.Vector3().setFromMatrixPosition(matrix);
    if (x < 4.72) shade(x, y, .205, .17, .46 * Math.min(1, .08 / z));
  }
  map.repeat.setScalar(6.4);
  map.offset.setScalar(-2.7);
  return map;
}
