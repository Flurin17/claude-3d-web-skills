/** Contract between an example asset and the gallery that renders it. */
export type Vec3 = [number, number, number];

export type ExampleMeta = {
  /** Shown in the gallery index. */
  title: string;
  /** One sentence: what it is and which techniques it shows. */
  description: string;
  camera: { position: Vec3; target: Vec3; fov?: number };
  /** Scene background colour (also used for fog if the example adds any). */
  background: string;
  /** Bloom settings; only emissive parts above the threshold should glow. */
  bloom?: { threshold?: number; intensity?: number; radius?: number };
  /** Renderer exposure (default 1). */
  exposure?: number;
};

export type ExampleProps = {
  /** prefers-reduced-motion or ?reduced=1: render a complete still frame, no animation. */
  reduced: boolean;
};
