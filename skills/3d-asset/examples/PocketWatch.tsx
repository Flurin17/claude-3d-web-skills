// Reference: a turn-of-the-century open-face railway watch. A low, round double
// case, fluted onion crown inside a pear bow, porcelain chapter ring and blue
// moon hands. The Albert chain falls from the bow onto the writing desk.
// Scale: 1 unit = 12 mm. Model in dial coordinates, +Y at XII, +Z out of the glass.
// Materials: rubbed gold on the high points, oxidised brass in the seams,
// fire-blued steel against warm enamel, a blown crystal and grained leather.
// Motion: local time, with a small recoil as the seconds wheel locks. The still
// keeps the maker's mark between the hands at 10:09:37.
// Camera: just above the near rim looking down at 53°, close enough to orbit
// into the dial and see the printing, recessed seconds register and barrel pins.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ExampleMeta, ExampleProps } from "./types";
import { contactMap, enamel, goldWear, leatherGrain, printDial } from "./PocketWatch/finishes";
import { bow, makeChain, moonHand, secondHand, turned } from "./PocketWatch/metalwork";

export const WATCH = {
  radius: 2.17, dialRadius: 1.847, dialHeight: .539, crystalHeight: .78,
  bowEnd: 3.358, center: [-.85, -.22] as const, angle: -.51,
} as const;

export const meta: ExampleMeta = {
  title: "Pocket watch",
  description: "A working brass pocket watch with a canvas-printed enamel dial, turned gold case and instanced chain.",
  camera: { position: [0, 7.35, 5.4], target: [0, .24, 0], fov: 34 },
  background: "#0b0b0c",
  bloom: { threshold: 2.3, intensity: .24, radius: .46 },
};

const tau = Math.PI * 2;
const faceUp = Math.PI / 2;

function makeWatch() {
  const root = new THREE.Group();
  const watch = new THREE.Group();
  watch.position.set(...WATCH.center, 0);
  watch.rotation.z = WATCH.angle;
  root.add(watch);

  const wear = goldWear(), grain = leatherGrain(), dial = enamel();
  const metal = (color: string, roughness: number) => new THREE.MeshStandardMaterial({
    color, roughness, roughnessMap: wear, metalness: 1,
  });
  const gold = metal("#fabe53", .38);
  const highlight = metal("#ffd27a", .25);
  const tarnish = metal("#70370e", .64);
  const steel = metal("#123d79", .45);
  const garnet = metal("#991913", .46);

  function part(geometry: THREE.BufferGeometry, material: THREE.Material, z = 0, parent = watch) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.z = z;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function ring(radius: number, wire: number, z: number, material: THREE.Material) {
    return part(new THREE.TorusGeometry(radius, wire, 12, 180), material, z);
  }

  // Snap back, coin edge and rolled bezel. Leave a dark seam between the rolls.
  part(turned([[0, .006], [1.55, .006], [1.81, .024], [1.98, .072],
    [2.07, .125], [2.122, .183], [2.129, .223], [2.10, .25], [1.94, .258], [0, .258]]),
    gold).rotation.x = faceUp;
  part(turned([[1.93, .192], [2.104, .233], [2.148, .28], [2.151, .415],
    [2.123, .467], [2.04, .484], [1.932, .43]], 212, .012), gold).rotation.x = faceUp;
  ring(2.113, .024, .237, tarnish);
  ring(2.136, .025, .267, highlight);
  ring(2.14, .03, .43, gold);
  ring(2.103, .032, .466, tarnish);
  part(turned([[2.007, .434], [2.074, .466], [2.096, .492], [2.093, .52],
    [2.079, .542], [2.023, .578], [1.996, .592], [1.924, .594], [1.896, .62],
    [1.858, .627], [1.831, .603], [1.815, .551], [1.78, .515], [0, .51]]),
    gold).rotation.x = faceUp;
  ring(1.997, .012, .59, tarnish);
  ring(1.924, .014, .594, tarnish);
  ring(1.873, .021, .62, highlight);
  ring(1.838, .012, .589, tarnish);

  // Millegrain border on the outer shoulder.
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 9, 6), highlight, 204);
  for (let i = 0; i < beads.count; i++) {
    const a = i / beads.count * tau;
    beads.setMatrixAt(i, new THREE.Matrix4().makeTranslation(1.96 * Math.cos(a), 1.96 * Math.sin(a), .594));
  }
  watch.add(beads);

  // The pendant turns about local Y, so it can use the lathe's native axis.
  part(turned([[.18, 2.09], [.186, 2.19], [.164, 2.23], [.137, 2.26], [.14, 2.37],
    [.165, 2.394], [.155, 2.424], [.092, 2.45], [.08, 2.563], [0, 2.57]]), gold, .334);
  part(turned([[.1, 2.428], [.119, 2.439], [.115, 2.47], [.08, 2.479]]), tarnish, .334);
  part(turned([[.085, 2.46], [.16, 2.496], [.209, 2.558], [.219, 2.64],
    [.199, 2.708], [.152, 2.749], [.08, 2.763]], 30, .011), gold, .334);
  part(turned([[.127, 2.742], [.127, 2.765], [.111, 2.787], [0, 2.796]]), highlight, .334);
  part(bow(), gold);
  for (const side of [-1, 1]) {
    const pin = part(turned([[.078, .106], [.084, .144], [.074, .158], [.074, .215],
      [.084, .223], [.083, .25], [.06, .278], [0, .295]], 0, 0, 32), highlight, .334);
    pin.position.y = 2.31;
    pin.rotation.z = -side * faceUp;
  }
  const anchor = new THREE.Vector3(.299, 3.216, .207)
    .applyQuaternion(watch.quaternion).add(watch.position);
  const chain = makeChain(anchor, gold);
  root.add(chain);

  const face = part(new THREE.CircleGeometry(WATCH.dialRadius, 192), new THREE.MeshStandardMaterial({
    map: dial.map, roughness: .84, envMapIntensity: .125,
  }), WATCH.dialHeight);
  face.castShadow = false;
  const hour = part(moonHand(1.197, .112), steel, .601);
  const minute = part(moonHand(1.603, .083), steel, .638);
  const seconds = part(secondHand(), garnet, .565);
  seconds.position.y = -548 / 1024 * WATCH.dialRadius;
  ring(266 / 1024 * WATCH.dialRadius, .006, WATCH.dialHeight + .002, gold)
    .position.y = seconds.position.y;
  const pivot = part(turned([[.042, .542], [.043, .576], [.034, .583], [0, .587]], 0, 0, 40), gold);
  pivot.position.y = seconds.position.y;
  pivot.rotation.x = faceUp;
  part(turned([[.088, .55], [.096, .56], [.096, .58], [.065, .59], [.065, .65],
    [.095, .656], [.093, .678], [.076, .691], [.044, .696]], 0, 0, 56), highlight).rotation.x = faceUp;
  part(turned([[.048, .682], [.05, .694], [.038, .702], [0, .707]], 0, 0, 40), steel).rotation.x = faceUp;

  // The very shallow crown of the glass reflects the lamp. Alpha blending
  // leaves the fine printing crisp and avoids a second transmission render.
  const arc: [number, number][] = Array.from({ length: 25 }, (_, i) => {
    const t = 1 - i / 24;
    return [1.848 * t, WATCH.crystalHeight - .17 * t ** 3];
  });
  const dome = part(turned(arc), new THREE.MeshPhysicalMaterial({
    color: "#0c151b", clearcoat: 1, clearcoatRoughness: .175, roughness: .205,
    transparent: true, opacity: .046, depthWrite: false, envMapIntensity: 5,
  }));
  dome.rotation.x = faceUp;
  dome.castShadow = dome.receiveShadow = false;

  const contact = contactMap(WATCH.center, chain);
  const leather = part(new THREE.PlaneGeometry(64, 64), new THREE.MeshStandardMaterial({
    map: contact, color: "#061d20", roughness: .91, bumpMap: grain, bumpScale: .92, envMapIntensity: .085,
  }), 0, root);
  leather.castShadow = false;
  return { root, hour, minute, seconds, dial, dispose() {
    const materials = new Set<THREE.Material>();
    root.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        materials.add(obj.material);
      }
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
    });
    materials.forEach(m => m.dispose());
    for (const map of [contact, grain, wear, dial.map]) map.dispose();
  } };
}

export default function PocketWatch({ reduced }: ExampleProps) {
  const model = useMemo(makeWatch, []);
  const invalidate = useThree(state => state.invalidate);
  const camera = useThree(state => state.camera);
  const aspect = useThree(state => state.size.width / state.size.height);
  const time = useRef(new Date());
  // In portrait the long axis of the chain runs up the taller frame.
  const portrait = 1 - THREE.MathUtils.smoothstep(aspect, .5, 1.35);
  const tilt = portrait * 1.02;
  const [x, y] = WATCH.center;
  const offset = portrait * (y * Math.sin(tilt) - x * Math.cos(tilt));

  useLayoutEffect(() => {
    camera.zoom = Math.min(1, aspect / (1.22 - .25 * portrait));
    camera.updateProjectionMatrix();
    invalidate();
  }, [aspect, camera, invalidate, portrait]);

  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (!active) return;
      printDial(model.dial.ctx);
      model.dial.map.needsUpdate = true;
      invalidate();
    });
    return () => {
      active = false;
      model.dispose();
    };
  }, [model, invalidate]);

  useFrame((_, delta) => {
    const d = time.current;
    if (reduced) d.setHours(10, 9, 37, 500);
    else d.setTime(Date.now());
    const minutes = d.getMinutes() + d.getSeconds() / 60;
    model.hour.rotation.z = -(d.getHours() + minutes / 60) * tau / 12;
    model.minute.rotation.z = -minutes * tau / 60;
    // Phase-lock the escapement to the wall clock, including after tab sleep.
    const phase = Math.min(1, (d.getMilliseconds() / 1000 + Math.min(delta, .016) * .5) / .17);
    const recoil = (1 - phase) ** 3 * Math.cos(phase * Math.PI * 1.55);
    model.seconds.rotation.z = -(d.getSeconds() - recoil) * tau / 60;
  });

  return (
    <>
      <spotLight position={[-4.6, 6.9, -2.35]} color="#ffe3bf" intensity={235}
        angle={.59} penumbra={.87} castShadow shadow-mapSize={[2048, 2048]}
        shadow-radius={5} shadow-camera-near={2} shadow-camera-far={15} shadow-normalBias={.008} shadow-bias={-.00008} />
      <directionalLight position={[4, 4, 2]} color="#b5d8ff" intensity={.25} />
      <Environment frames={1} resolution={256}>
        <color attach="background" args={["#31251b"]} />
        <Lightformer position={[-4, 5, -3]} scale={[5, 4]} intensity={6} color="#fff0da" />
        <Lightformer position={[4, 2, 1]} scale={[2.5, 6]} intensity={6} color="#d5ecff" />
        <Lightformer position={[-1.3, 1, 5]} scale={[5, 1.2]} intensity={5.3} color="#ffca93" />
        <Lightformer position={[2, 4, -5]} scale={[2, 5]} intensity={4.8} color="#ebfaff" />
      </Environment>
      <group rotation={[-faceUp, 0, tilt]} position-x={offset}>
        <primitive object={model.root} />
      </group>
    </>
  );
}
