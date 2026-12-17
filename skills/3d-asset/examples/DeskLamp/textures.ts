import * as T from "three";
import { noise3, rng } from "../../noise";

function canvas(size = 1024) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c.getContext("2d")!;
}

function texture(ctx: CanvasRenderingContext2D, color = true) {
  const map = new T.CanvasTexture(ctx.canvas);
  if (color) map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

// Warp the growth rings around a pair of knots. Long open pores interrupt
// the varnish, catching the grazing reflections differently across the board.
export function walnut() {
  const n = 2048, random = rng(955);
  const wood = canvas(n), finish = canvas(n);
  const pigment = wood.createImageData(n, n), height = finish.createImageData(n, n);
  const fibre = Float32Array.from({ length: 4096 }, () => random() - 0.5);
  for (let y = 0; y < n; y++) {
    const v = y / n;
    const phase = 18 * Math.sin(v * 9);
    for (let x = 0; x < n; x++) {
      const u = x / n;
      const i = (y * n + x) * 4;
      const bend = Math.sin(u * 16 + phase * 0.15) * 15 + Math.sin(u * 31 + 9 * v) * 2;
      const d = Math.hypot((u - 0.365) * 0.63, v - 0.28);
      const depth = y + bend + 105 * Math.exp(-d * 14) + phase;
      const ring = 0.105 * depth + 3 * Math.sin(0.019 * depth + u * 2) + 1.8 * Math.sin(u * 20 + v * 18) + 1.3 * noise3(7 * u, 23 * v, 0, 32);
      const fine = fibre[(Math.floor(depth) + 2048) % 4096];
      const grain = 14 * Math.cos(ring) + 4 * Math.sin(ring * 4) + 7 * Math.sin(depth * 0.033 + 2 * u)
        + 22 * fine + 8 * (random() - 0.5) - 51 * Math.exp(-d * 90);
      const r = 87 + grain * 1.25;
      pigment.data[i] = r;
      pigment.data[i + 1] = 0.56 * r;
      pigment.data[i + 2] = 0.33 * r;
      height.data[i] = height.data[i + 1] = height.data[i + 2] = 134 - grain * 1.5;
      height.data[i + 3] = pigment.data[i + 3] = 255;
    }
  }
  wood.putImageData(pigment, 0, 0);
  finish.putImageData(height, 0, 0);
  for (let i = 0; i < 36000; i++) {
    const x = random() * n, y = random() * n, len = 1 + 17 * random() ** 3;
    wood.fillStyle = random() < 0.84 ? "#210d0650" : "#f9cc9c54";
    wood.fillRect(x, y, len, 0.8);
    finish.fillStyle = "#ffffff66";
    finish.fillRect(x, y, len, 0.8);
  }
  return { map: texture(wood), roughnessMap: texture(finish, false) };
}

export function braid() {
  const c = canvas(), random = rng(457);
  c.fillStyle = "#160e0b";
  c.fillRect(0, 0, 1024, 1024);
  for (let i = -2; i <= 9; i++) {
    for (let j = -2; j <= 9; j++) {
      c.save();
      c.translate(i * 128, j * 128);
      c.rotate((i + j) % 2 ? -Math.PI / 4 : Math.PI / 4);
      const stripe = c.createLinearGradient(0, -45, 0, 45);
      const gold = (i - j + 12) % 4 === 0;
      stripe.addColorStop(0, "#120e0d");
      stripe.addColorStop(0.4, gold ? "#daac72" : "#51433d");
      stripe.addColorStop(1, "#251a12");
      c.fillStyle = stripe;
      c.fillRect(-96, -45, 192, 90);
      for (let k = 0; k < 60; k++) {
        c.fillStyle = random() < 0.5 ? "#00000044" : "#ffffff19";
        c.fillRect(-96, random() * 90 - 45, 192, 1.2);
      }
      c.restore();
    }
  }
  return texture(c);
}

export function finishMaps() {
  const body = canvas(), wear = canvas(), random = rng(32);
  body.fillStyle = "#ffffff";
  body.fillRect(0, 0, 1024, 1024);
  wear.fillStyle = "#818181";
  wear.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 44000; i++) {
    const x = random() * 1024, y = random() * 1024;
    wear.fillStyle = random() < 0.5 ? "#fff2" : "#0002";
    wear.fillRect(x, y, 1 + random() * 1.5, 1.4);
    if (i < 105) {
      body.fillStyle = "#2b2119";
      const edge = 1024 - 10 * random() ** 3 - 5 * noise3(x / 12, 1, 1);
      body.beginPath();
      body.ellipse(x, edge, 0.4 + random() ** 3 * 2, 1 + random() * 6, 0.2, 0, 2 * Math.PI);
      body.fill();
    }
  }
  return { edge: texture(body), rough: texture(wear, false) };
}

export function toolwork() {
  const c = canvas();
  c.fillStyle = "#000";
  c.fillRect(0, 0, 1024, 1024);
  c.strokeStyle = c.fillStyle = "#fff";
  c.lineWidth = 6;
  c.strokeRect(72, 42, 880, 940);
  c.strokeRect(82, 49, 860, 926);
  c.translate(490, 485);
  c.scale(1, 0.72);
  const circle = (x: number, y: number, radius: number) => {
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.stroke();
  };
  circle(0, 0, 184);
  circle(0, 0, 193);
  circle(0, 0, 88);
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24);
    c.fillRect(-3, 104, 6, i % 6 ? 28 : 66);
    if (i % 6 === 3) circle(0, 151, 5);
  }
  c.beginPath();
  c.arc(0, 0, 72, Math.PI / 2, 1.5 * Math.PI);
  c.quadraticCurveTo(-76, 0, 0, 72);
  c.fill();
  for (const z of [-1, 1]) {
    c.fillRect(-2, z * 226, 5, z * 160);
    circle(0, z * 410, 10);
  }
  return texture(c, false);
}

export function backdrop() {
  const c = canvas(), random = rng(103);
  const gradient = c.createRadialGradient(388, 535, 10, 388, 535, 405);
  gradient.addColorStop(0, "#23384e");
  gradient.addColorStop(0.56, "#0f1b27");
  gradient.addColorStop(1, "#070b11");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1024, 1024);
  c.filter = "blur(26px)";
  c.fillStyle = "#02070dc4";
  c.transform(1, -0.22, 0, 1, 0, 0);
  c.fillRect(125, 0, 200, 1400);
  c.fillRect(526, 0, 30, 1400);
  c.fillRect(0, 480, 1024, 40);
  c.fillRect(660, 0, 380, 1400);
  c.resetTransform();
  c.filter = "none";
  for (let i = 0; i < 80000; i++) {
    c.fillStyle = "#ceddff02";
    c.fillRect(random() * 1024, random() * 1024, 1, 1);
  }
  return texture(c);
}

export function shadowMap() {
  const c = canvas();
  const g = c.createRadialGradient(512, 512, 0, 512, 512, 512);
  g.addColorStop(0, "#000");
  g.addColorStop(0.56, "#000a");
  g.addColorStop(1, "#0000");
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 1024);
  return texture(c);
}

export function reflector() {
  const c = canvas();
  const g = c.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, "#fff5e1");
  g.addColorStop(0.66, "#fff4cf");
  g.addColorStop(0.82, "#ffdeb4");
  g.addColorStop(0.91, "#de9855");
  g.addColorStop(1, "#763312");
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 1024);
  const t = texture(c);
  t.wrapT = T.ClampToEdgeWrapping;
  return t;
}
