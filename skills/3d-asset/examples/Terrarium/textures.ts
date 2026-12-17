import * as THREE from "three";
import { rng, noise3 } from "../../noise";

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;

function sheet(w = 1024, h = w) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

function texture(ctx: Brush, colour = true) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

function spot(ctx: Brush, x: number, y: number, rx: number, ry: number, angle: number, colour: string) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, tau);
  ctx.fill();
}

// Pigment and relief share one set of pores, grains or moss filaments.
export function organic(kind: "cork" | "earth" | "moss") {
  const rand = rng(244);
  const cork = kind === "cork", moss = kind === "moss";
  const paint = sheet(), relief = sheet();
  const palette = cork
    ? ["#b47444", "#d29a61", "#cf8e4c", "#e9b87d", "#9d572f"]
    : moss ? ["#91ab31", "#537d22", "#adc33b", "#39601d", "#d1da53"]
    : ["#38231b", "#694432", "#201719", "#382219", "#845438"];
  paint.fillStyle = palette[0];
  relief.fillStyle = "#999";
  for (const ctx of [paint, relief]) ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16500; i++) {
    const x = rand() * 1024, y = rand() * 1024;
    const size = i < 6800 ? 4 + rand() * 11 : .4 + 4 * rand();
    const length = moss ? size * .36 : size;
    const height = size * (cork ? 1.9 : moss ? 1.6 : .84);
    const a = (rand() - .5) * (cork ? 1.4 : tau);
    const index = Math.floor(rand() * palette.length);
    paint.globalAlpha = i < 6800 ? .28 : .55;
    spot(paint, x, y, length, height, a, palette[index]);
    spot(relief, x, y, length, height, a, ["#777", "#666", "#bbb", "#888", "#ccc"][index]);
  }
  paint.globalAlpha = 1;
  for (let i = 0; i < (moss ? 6100 : 3050); i++) {
    const x = rand() * 1024, y = rand() * 1024;
    const r = .6 + rand() ** 3 * (moss ? 1.2 : 3.2);
    const angle = (rand() - .5) * (cork ? .45 : tau);
    const colour = moss ? "#e6f361aa" : cork ? "#522912cc" : "#bc9d745f";
    for (let j = 0; j < 3; j++) {
      const u = x + rand() * r, v = y + j * r * 1.3;
      spot(paint, u, v, r, r * 1.9, angle, colour);
      spot(relief, u, v, r, r * 1.9, angle, cork ? "#181818" : "#eee");
    }
  }
  return { map: texture(paint), bumpMap: texture(relief, false) };
}

// A photographic backdrop would introduce a fixed viewpoint. Instead place
// an out-of-focus canopy beyond the back edge of the sill, with parallax.
export function garden() {
  const ctx = sheet(2048, 1024), rand = rng(97);
  const sky = ctx.createLinearGradient(1100, 900, 800, 300);
  sky.addColorStop(0, "#375952");
  sky.addColorStop(.4, "#8ead87");
  sky.addColorStop(1, "#fffcdb");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 1024);
  const leaves = sheet(2048, 1024);
  for (let i = 0; i < 450; i++) {
    const x = rand() * 2048, y = rand() * 900 + 110;
    const c = ["#173f40", "#95ab5b", "#c6c870", "#22635c", "#badb95"][i % 5];
    if (y < 531 - (x - 1024) * .64 && rand() < .9) continue;
    spot(leaves, x, y, rand() * 180, rand() * 95, rand() * tau, c);
  }
  ctx.filter = "blur(33px)";
  ctx.drawImage(leaves.canvas, 0, 0);
  ctx.filter = "none";
  const lights = sheet(2048, 1024);
  for (let i = 0; i < 180; i++) {
    const x = rand() * 2048, y = rand() * 550 + 250;
    const r = rand() * 55 + 15;
    spot(lights, x, y, r, r, 0, "#ffffdf52");
  }
  ctx.filter = "blur(7px)";
  ctx.drawImage(lights.canvas, 0, 0);
  return texture(ctx);
}

// The centre of the 16-unit plank is the jar footprint. Bake the broad
// penumbra and bounce into the wood. The sun supplies the sharp contact shadows.
export function maple() {
  const wood = sheet(2048, 1024), rand = rng(843);
  const image = wood.createImageData(2048, 1024);
  for (let y = 0, p = 0; y < 1024; y++) {
    for (let x = 0; x < 2048; x++) {
      const bend = y + 14 * Math.sin(x * .004 + y * .014) + 4 * Math.sin(x * .008 - y * .031);
      const vein = noise3(x * .003, bend * .07, 1, 71);
      const value = 8 * vein + 21 * (rand() - .5) - 22 * Math.pow(.5 + .5 * Math.sin(bend * 1.4 + vein * 4), 8);
      image.data[p++] = 230 + value;
      image.data[p++] = 184 + value;
      image.data[p++] = 130 + value;
      image.data[p++] = 255;
    }
  }
  wood.putImageData(image, 0, 0);
  const shadows = sheet(2048, 1024);
  for (let i = 0; i < 330; i++) {
    const x = rand() * 2048, y = rand() * 1024;
    if (Math.abs(x - 970 - .56 * (y - 350)) < 280 + rand() * 210) continue;
    spot(shadows, x, y, 30 + rand() * 94, 14 + rand() * 35, rand() * tau, "#243334b0");
  }
  wood.filter = "blur(19px)";
  wood.drawImage(shadows.canvas, 0, 0);
  wood.filter = "none";
  const ambient = wood.createRadialGradient(1024, 384, 141, 1024, 384, 222);
  ambient.addColorStop(0, "#321804e8");
  ambient.addColorStop(.28, "#63341865");
  ambient.addColorStop(1, "#af672000");
  wood.fillStyle = ambient;
  wood.fillRect(0, 0, 2048, 1024);
  return texture(wood);
}
