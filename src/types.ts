export type ComponentId =
  | "upper_main"
  | "toe_box"
  | "toe_overlay"
  | "side_panel_left"
  | "side_panel_right"
  | "heel_counter"
  | "heel_tab"
  | "tongue"
  | "tongue_label"
  | "laces"
  | "eyelets"
  | "collar"
  | "inner_lining"
  | "midsole"
  | "outsole"
  | "stitching"
  | "logo_left"
  | "logo_right";

export type MaterialId =
  | "leather"
  | "suede"
  | "mesh"
  | "knit"
  | "canvas"
  | "denim"
  | "carbon"
  | "patent"
  | "holographic"
  | "rubber"
  | "foam"
  | "metal"
  | "thread";

export type EnvId = "studio" | "daylight" | "dark" | "neon";

export type CameraPresetId = "three-quarter" | "side" | "front" | "heel" | "top" | "toe";

export type ToolId =
  | "model"
  | "colors"
  | "materials"
  | "patterns"
  | "personalize"
  | "layers"
  | "presets"
  | "studio";

export type DecalAnchor = "heel" | "tongue" | "side_left" | "side_right" | "toe";
export type DecalFinish = "embroidery" | "embossed" | "printed";

export interface PatternConfig {
  id: string; // pattern id, or "custom"
  customSrc?: string; // data-url for uploaded images
  scale: number; // 0.2 – 4
  rotation: number; // degrees
  offsetX: number; // -0.5 – 0.5
  offsetY: number; // -0.5 – 0.5
  opacity: number; // 0 – 1
  mirror: boolean;
  bgColor: string;
}

export interface ComponentConfig {
  color: string;
  gradientEnabled?: boolean;
  gradientColor?: string;
  material: MaterialId;
  roughness: number; // 0 – 1
  metalness: number; // 0 – 1
  textureIntensity: number; // 0 – 1
  textureScale: number; // 0.25 – 4
  pattern: PatternConfig | null;
}

export interface Decal {
  id: string;
  kind: "text" | "logo";
  text: string;
  src?: string; // data-url for logo decals
  anchor: DecalAnchor;
  u: number; // 0 – 1 position along anchor
  v: number; // -1 – 1 vertical offset
  size: number; // 0.4 – 2.2
  rotation: number; // degrees
  color: string;
  font: string;
  weight: number;
  spacing: number; // letter spacing px
  finish: DecalFinish;
}

export interface StudioConfig {
  environment: EnvId;
  intensity: number; // 0.2 – 2.5
  exposure: number; // 0.4 – 1.8
  envRotation: number; // degrees
  background: string;
  shadows: boolean;
  shadowSoftness: number; // 0 – 1
  transparentBg: boolean;
}

export interface CameraState {
  preset: CameraPresetId;
  autoRotate: boolean;
}

export interface Design {
  version: 1;
  name: string;
  modelId: string;
  components: Record<ComponentId, ComponentConfig>;
  decals: Decal[];
  studio: StudioConfig;
  camera: CameraState;
  updatedAt: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
  thumbnail?: string;
  design: Design;
}

export interface PartMeta {
  mesh: import("three").Mesh;
  ids: ComponentId[];
  dir: [number, number, number];
  dist: number;
}

export interface SneakerBuild {
  root: import("three").Group;
  parts: PartMeta[];
  surfacePoint: (s: number, theta: number, out?: import("three").Vector3) => import("three").Vector3;
  surfaceNormal: (s: number, theta: number, out?: import("three").Vector3) => import("three").Vector3;
  decalTransform: (anchor: DecalAnchor, u: number, v: number) => { position: import("three").Vector3; quaternion: import("three").Quaternion };
  dispose: () => void;
}