"use client";

// The interactive 3D preview. Loaded only on the builder page, client-side (see ui/NecklacePreview.tsx).
import { useCallback, useEffect, useLayoutEffect, useRef, type ComponentRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Vector3 } from "three";
import type { NecklaceDesign } from "../types";
import NecklaceScene, { sceneFocus } from "./NecklaceScene";

export interface NecklaceCanvasApi {
  // A square JPEG of the design from the default front view, as a data URL (null if WebGL couldn't give one)
  capture: (size?: number) => Promise<string | null>;
  resetView: () => void;
}

const VIEW_DISTANCE = 15;
const VIEW_LIFT = 1.2; // camera a little above the pendant, looking slightly down

// Soft studio: big light panels around the piece, rendered once into the reflections (nothing is downloaded)
function Studio() {
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 8, 10]} intensity={1.1} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#2b2620"]} />
        {/* Front softbox and two strip lights: the flat face of a pendant mirrors what's in front of it */}
        <Lightformer intensity={0.9} color="#fff6e8" position={[0, 0, 12]} scale={[18, 10, 1]} />
        <Lightformer intensity={2.6} position={[-4.5, 1, 10]} scale={[1.6, 12, 1]} />
        <Lightformer intensity={2.6} position={[4.5, 1, 10]} scale={[1.6, 12, 1]} />
        <Lightformer intensity={3} position={[0, 6, 8]} scale={[14, 4, 1]} />
        <Lightformer intensity={1.6} position={[-9, 1, 4]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer intensity={1.6} position={[9, 1, 4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer intensity={0.9} color="#fff1d6" position={[0, -6, 3]} rotation-x={-Math.PI / 2} scale={[14, 3, 1]} />
        <Lightformer form="ring" intensity={2.2} position={[0, 2, -9]} scale={5} />
      </Environment>
    </>
  );
}

function CameraRig({
  design,
  apiRef,
  autoRotate,
  whenReady,
}: {
  design: NecklaceDesign;
  apiRef: RefObject<NecklaceCanvasApi | null>;
  autoRotate: boolean;
  whenReady: () => Promise<void>;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, gl, scene, invalidate } = useThree();
  const anim = useRef<{ target: Vector3; position: Vector3 } | null>(null);
  const viewKey = `${design.kind}-${design.length}`;
  const viewKeyRef = useRef("");

  const defaultView = useCallback(() => {
    const target = sceneFocus(design);
    return { target, position: new Vector3(target.x, target.y + VIEW_LIFT, target.z + VIEW_DISTANCE) };
  }, [design]);

  // Frame the front of the necklace on first show, and glide back to it when the type or length changes
  useLayoutEffect(() => {
    if (viewKeyRef.current === viewKey) return;
    const first = viewKeyRef.current === "";
    viewKeyRef.current = viewKey;
    const view = defaultView();
    if (first && controls.current) {
      camera.position.copy(view.position);
      controls.current.target.copy(view.target);
      controls.current.update();
    } else {
      anim.current = view;
    }
    invalidate();
  }, [viewKey, defaultView, camera, invalidate]);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!anim.current || !c) return;
    const k = 1 - Math.exp(-delta * 7);
    c.target.lerp(anim.current.target, k);
    camera.position.lerp(anim.current.position, k);
    c.update();
    if (camera.position.distanceTo(anim.current.position) < 0.01) anim.current = null;
    invalidate();
  });

  useEffect(() => {
    apiRef.current = {
      resetView: () => {
        anim.current = defaultView();
        invalidate();
      },
      capture: async (size = 480) => {
        // Wait for the latest pendant/charms to be built, then for one frame so they're in the scene
        await whenReady();
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const c = controls.current;
        if (!c) return null;
        const saved = { position: camera.position.clone(), target: c.target.clone() };
        const view = defaultView();
        camera.position.copy(view.position);
        c.target.copy(view.target);
        c.update();
        try {
          gl.render(scene, camera);
          const src = gl.domElement;
          const out = document.createElement("canvas");
          out.width = out.height = size;
          const ctx = out.getContext("2d");
          if (!ctx) return null;
          const bg = ctx.createLinearGradient(0, 0, 0, size);
          bg.addColorStop(0, "#FBF8F4");
          bg.addColorStop(1, "#EFE7DC");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, size, size);
          const side = Math.min(src.width, src.height);
          ctx.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, size, size);
          return out.toDataURL("image/jpeg", 0.85);
        } catch (err) {
          console.warn("Could not capture the design preview", err);
          return null;
        } finally {
          camera.position.copy(saved.position);
          c.target.copy(saved.target);
          c.update();
          invalidate();
        }
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, gl, scene, defaultView, invalidate, whenReady]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      minDistance={4}
      maxDistance={40}
      autoRotate={autoRotate}
      autoRotateSpeed={1.6}
    />
  );
}

export default function NecklaceCanvas({
  design,
  apiRef,
  autoRotate = false,
  onPending,
}: {
  design: NecklaceDesign;
  apiRef: RefObject<NecklaceCanvasApi | null>;
  autoRotate?: boolean;
  onPending: (pending: boolean) => void;
}) {
  // Snapshots wait until the scene has caught up with the latest design
  const pending = useRef(true);
  const waiters = useRef<(() => void)[]>([]);
  const handlePending = useCallback(
    (p: boolean) => {
      pending.current = p;
      onPending(p);
      if (!p) waiters.current.splice(0).forEach((resolve) => resolve());
    },
    [onPending],
  );
  const whenReady = useCallback(
    () =>
      pending.current
        ? new Promise<void>((resolve) => {
            waiters.current.push(resolve);
            setTimeout(resolve, 4000); // never hang the "Add to bag" button
          })
        : Promise.resolve(),
    [],
  );

  return (
    <Canvas
      // Render only when something changes (or while spinning), to spare phone batteries
      frameloop={autoRotate ? "always" : "demand"}
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.1, far: 200, position: [0, 0, VIEW_DISTANCE] }}
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: "none" }}
    >
      <Studio />
      <NecklaceScene design={design} onPending={handlePending} />
      <CameraRig design={design} apiRef={apiRef} autoRotate={autoRotate} whenReady={whenReady} />
    </Canvas>
  );
}
