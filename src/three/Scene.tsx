import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useStore } from "../store";
import { CAMERA_PRESETS, ENV_MAP } from "../data";
import type { StudioConfig } from "../types";
import { SneakerRig } from "./SneakerModel";
import { sceneRefs } from "./refs";

/* ------------------------------------------------------------------ */
/* exposure                                                            */
/* ------------------------------------------------------------------ */

function ExposureRig({ studio }: { studio: StudioConfig }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = studio.exposure;
  }, [gl, studio.exposure]);
  return null;
}

/* ------------------------------------------------------------------ */
/* lighting + environment                                              */
/* ------------------------------------------------------------------ */

function Lighting({ studio }: { studio: StudioConfig }) {
  const env = ENV_MAP[studio.environment];
  const inten = studio.intensity * env.key;
  const envKey = `${studio.environment}-${Math.round(studio.envRotation / 15)}-${studio.intensity.toFixed(2)}`;
  const rot = (studio.envRotation * Math.PI) / 180;

  return (
    <>
      <ambientLight intensity={0.32 * studio.intensity} />
      <directionalLight
        position={[3.5, 6.5, 3.5]}
        intensity={1.8 * inten}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00025}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
      />
      <directionalLight position={[-5, 2.5, -2.5]} intensity={0.5 * studio.intensity} color={env.fill} />
      <pointLight
        position={[-2.5, 2.4, -4.5]}
        intensity={studio.environment === "neon" ? 26 : 7}
        color={env.rim}
        distance={16}
        decay={2}
      />
      <Environment key={envKey} resolution={256} frames={1}>
        <group rotation-y={rot}>
          <Lightformer form="rect" intensity={2.4 * inten} position={[0, 5.5, -1]} scale={[11, 7, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.15 * inten} position={[-6, 1.6, 1]} rotation-y={Math.PI / 2} scale={[7, 3.4, 1]} color={env.fill} />
          <Lightformer form="rect" intensity={1.5 * inten} position={[6, 1.2, 0.5]} rotation-y={-Math.PI / 2} scale={[7, 3, 1]} color={env.rim} />
          <Lightformer form="ring" intensity={0.9 * inten} position={[0, 1.5, -6.5]} scale={4.5} color={env.rim} />
          <Lightformer form="rect" intensity={0.5 * inten} position={[0, -3, 2]} rotation-x={Math.PI / 2} scale={[9, 9, 1]} color="#dddddd" />
        </group>
      </Environment>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* camera rig                                                          */
/* ------------------------------------------------------------------ */

function CameraRig() {
  const preset = useStore((s) => s.design.camera.preset);
  const tick = useStore((s) => s.cameraTick);
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const first = useRef(true);

  useEffect(() => {
    const p = CAMERA_PRESETS.find((c) => c.id === preset) ?? CAMERA_PRESETS[0];
    goal.current = {
      pos: new THREE.Vector3(...p.position),
      target: new THREE.Vector3(...p.target),
    };
    if (first.current) {
      first.current = false;
      camera.position.copy(goal.current.pos);
      if (controls) {
        controls.target.copy(goal.current.target);
        controls.update();
      }
      goal.current = null;
    }
  }, [preset, tick, camera, controls]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      goal.current = null;
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, dt) => {
    if (!goal.current || !controls) return;
    const k = 1 - Math.exp(-dt * 5.2);
    camera.position.lerp(goal.current.pos, k);
    controls.target.lerp(goal.current.target, k);
    controls.update();
    if (camera.position.distanceTo(goal.current.pos) < 0.005) goal.current = null;
  });

  return null;
}

/* ------------------------------------------------------------------ */
/* main scene                                                          */
/* ------------------------------------------------------------------ */

export default function SneakerScene() {
  const studio = useStore((s) => s.design.studio);
  const autoRotate = useStore((s) => s.design.camera.autoRotate);
  const setAutoRotate = useStore((s) => s.setAutoRotate);
  const setSelectedDecal = useStore((s) => s.setSelectedDecal);
  const setSceneReady = useStore((s) => s.setSceneReady);

  const videoSpin = useStore((s) => s.videoSpin);
  const initialPreset = CAMERA_PRESETS.find((c) => c.id === useStore.getState().design.camera.preset) ?? CAMERA_PRESETS[0];
  const showBg = !studio.transparentBg;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      }}
      camera={{ position: initialPreset.position, fov: 32, near: 0.1, far: 80 }}
      onCreated={({ gl, scene, camera }) => {
        sceneRefs.gl = gl;
        sceneRefs.scene = scene;
        sceneRefs.camera = camera;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        requestAnimationFrame(() => setSceneReady());
      }}
      onPointerMissed={() => setSelectedDecal(null)}
    >
      {showBg && <color attach="background" args={[studio.background]} />}
      <ExposureRig studio={studio} />
      <Lighting studio={studio} />

      <group position={[0, 0.06, 0]}>
        <SneakerRig />
      </group>

      {studio.shadows && (
        <ContactShadows
          position={[0, -0.14, 0]}
          opacity={0.42}
          scale={10}
          blur={1.6 + studio.shadowSoftness * 3.4}
          far={3.4}
          resolution={512}
          color="#101014"
        />
      )}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan
        minDistance={2.1}
        maxDistance={9.5}
        maxPolarAngle={1.5}
        autoRotate={autoRotate || !!videoSpin}
        autoRotateSpeed={videoSpin ? 60 / videoSpin.seconds : 3.4}
        target={[0, 0.42, 0]}
        onStart={() => {
          if (useStore.getState().design.camera.autoRotate) setAutoRotate(false);
        }}
      />
      <CameraRig />
    </Canvas>
  );
}