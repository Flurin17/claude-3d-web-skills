import * as T from "three";
import { rng } from "../../noise";
import { drum, group, mesh, stock, turned } from "./geometry";
import { backdrop, shadowMap, toolwork, walnut } from "./textures";

function journal(scene: T.Group) {
  const book = group(scene, [1.62, 0, 0.74]);
  book.rotation.y = -0.12;
  const cover = stock(1.52, 2.11, 0.037, 0.076, 0.012);
  cover.rotateX(-Math.PI / 2);
  const cloth = new T.MeshPhysicalMaterial({
    color: "#672211", roughness: 0.83, sheen: 0.08, sheenColor: "#d08150",
  });
  const endpaper = new T.MeshStandardMaterial({ color: "#efdbb1", roughness: 0.93 });
  const leaf = stock(1.432, 2.036, 0.033, 0.046, 0.004);
  leaf.rotateX(-Math.PI / 2);
  const random = rng(18);
  for (let i = 0; i < 5; i++) {
    mesh(book, leaf, endpaper, [random() * 0.014, 0.052 + i * 0.033, random() * 0.01]);
  }
  for (const y of [0.0185, 0.218]) mesh(book, cover, cloth, [0, y, 0]);
  mesh(book, stock(0.118, 2.103, 0.229, 0.05, 0.036), cloth, [-0.714, 0.118, 0]).rotation.x = -Math.PI / 2;
  const gilt = new T.MeshStandardMaterial({
    color: "#f6d292", roughness: 0.4, metalness: 0.58, alphaMap: toolwork(), transparent: true, depthWrite: false,
  });
  const stamp = mesh(book, new T.PlaneGeometry(1.52, 2.11), gilt, [0, 0.238, 0]);
  stamp.rotation.x = -Math.PI / 2;
  stamp.castShadow = false;
  const elastic = new T.MeshStandardMaterial({ color: "#321b1b", roughness: 0.94 });
  mesh(book, stock(0.085, 2.123, 0.016, 0.01, 0.006), elastic, [0.548, 0.241, 0]).rotation.x = -Math.PI / 2;
  mesh(book, stock(0.085, 0.241, 0.015, 0.01, 0.006), elastic, [0.548, 0.122, 1.057]);
  mesh(book, stock(0.085, 0.241, 0.015, 0.01, 0.006), elastic, [0.548, 0.122, -1.057]);
  return book;
}

function pencil(book: T.Group) {
  const p = group(book, [-0.31, 0.281, 0.83]);
  p.rotation.set(-Math.PI / 2, 0, 0.171);
  const lead = new T.MeshStandardMaterial({ color: "#241f1a", metalness: 0.36, roughness: 0.5 });
  const cedar = new T.MeshStandardMaterial({ color: "#ecc48b", roughness: 0.83 });
  const yellow = new T.MeshPhysicalMaterial({ color: "#eda321", clearcoat: 0.64, roughness: 0.39 });
  const metal = new T.MeshStandardMaterial({ color: "#dad4bd", roughness: 0.31, metalness: 0.81 });
  const rubber = new T.MeshStandardMaterial({ color: "#ce7260", roughness: 0.79 });
  mesh(p, turned([[0, 0], [0.004, 0.001], [0.013, 0.052]], 18), lead);
  mesh(p, turned([[0.012, 0.05], [0.042, 0.19], [0.043, 0.221]], 24), cedar);
  mesh(p, drum(0.047, 1.423, 0.002, 6), yellow, [0, 0.205, 0]);
  mesh(p, drum(0.047, 0.149, 0.004, 24), metal, [0, 1.62, 0]);
  const groove = drum(0.049, 0.012, 0.003, 24);
  for (const y of [1.628, 1.646, 1.731, 1.75]) mesh(p, groove, metal, [0, y, 0]);
  mesh(p, drum(0.043, 0.088, 0.007, 24), rubber, [0, 1.768, 0]);
}

export function furnish(scene: T.Group) {
  const { map, roughnessMap } = walnut();
  const wood = new T.MeshStandardMaterial({ map, roughnessMap, roughness: 0.96, bumpMap: roughnessMap, bumpScale: -0.024 });
  wood.envMapIntensity = 0.26;
  const slab = stock(13, 6.7, 0.33, 0.14, 0.055);
  slab.rotateX(-Math.PI / 2);
  const uv = slab.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / 13 + 0.5, uv.getY(i) / 6.7 + 0.5);
  }
  mesh(scene, slab, wood, [2.4, -0.165, -0.19]);
  const paper = new T.MeshBasicMaterial({ map: backdrop() });
  const wall = mesh(scene, new T.PlaneGeometry(26, 20), paper, [-3, 3, -6.2]);
  wall.castShadow = wall.receiveShadow = false;
  const book = journal(scene);
  pencil(book);
  const shadow = new T.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false });
  for (const [x, z, w, d] of [[-1.25, 0, 2.85, 2.85], [1.62, 0.74, 2.56, 3.11]]) {
    const contact = mesh(scene, new T.PlaneGeometry(w, d), shadow, [x, 0.002, z]);
    contact.rotation.x = -Math.PI / 2;
    contact.castShadow = contact.receiveShadow = false;
  }
}
