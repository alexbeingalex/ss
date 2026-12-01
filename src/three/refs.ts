import type * as THREE from "three";

/** Module-level refs shared between the 3D scene and exporters / drag logic. */
export const sceneRefs: {
  gl: THREE.WebGLRenderer | null;
  scene: THREE.Scene | null;
  camera: THREE.Camera | null;
} = { gl: null, scene: null, camera: null };