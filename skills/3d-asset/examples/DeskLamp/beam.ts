import * as T from "three";
import { rng } from "../../noise";

// A thin veil of scatter in the air. Integrate a Gaussian across the beam
// analytically using the distance from the view ray to the optical axis.
// The cylinder is just a boundary for the shader, in the shade's coordinates.
export function scatter(shade: T.Group) {
  const veil = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 local;
      varying vec3 eye;
      void main() {
        local = position;
        eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 local;
      varying vec3 eye;
      void main() {
        vec3 ray = normalize(local - eye);
        float side = dot(ray.xz, ray.xz);
        float t = -dot(local.xz, ray.xz) / max(0.001, side);
        vec3 closest = local + t * ray;
        float h = -closest.y;
        float width = 0.47 + 0.28 * max(h, 0.);
        float scatter = exp(-2.2 * dot(closest.xz, closest.xz) / (width * width));
        scatter *= smoothstep(-0.35, 0.18, h) * (1. - smoothstep(2., 3.4, h));
        scatter *= smoothstep(0.02, 0.2, side) / (1. + max(0., h) * 1.8);
        gl_FragColor = vec4(1., 0.46, 0.14, scatter * 0.16);
      }`,
  });
  const shell = new T.CylinderGeometry(2.25, 2.25, 7, 48).translate(0, -1.6, 0);
  shade.add(new T.Mesh(shell, veil));

  const random = rng(36);
  const grains = new T.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 95; i++) {
    const h = 0.12 + random() * 2.54;
    const radius = (0.55 + h * 0.26) * Math.sqrt(random());
    const angle = random() * 2 * Math.PI;
    positions.push(radius * Math.cos(angle), -h, radius * Math.sin(angle));
  }
  grains.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const time = { value: 0 };
  const dust = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { time },
    vertexShader: `
      uniform float time;
      varying float opacity;
      void main() {
        float phase = 43. * position.x + position.z;
        vec3 p = position;
        p.x += 0.085 * sin(phase + time * 0.32);
        p.y += 0.14 * sin(phase * 2. + time * 0.27);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(32. / -mv.z, 1., 4.);
        opacity = (0.17 + 0.14 * cos(time * 0.43 + phase)) / (1. - p.y);
      }`,
    fragmentShader: `
      varying float opacity;
      void main() {
        float falloff = max(0., 1. - length(gl_PointCoord - 0.5) * 2.);
        gl_FragColor = vec4(1., 0.66, 0.34, opacity * falloff * falloff);
      }`,
  });
  shade.add(new T.Points(grains, dust));
  return time;
}
