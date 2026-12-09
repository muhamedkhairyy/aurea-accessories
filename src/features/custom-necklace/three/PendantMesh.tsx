"use client";

import { useEffect, useMemo } from "react";
import { ExtrudeGeometry, TorusGeometry, type Material } from "three";
import { RING_RADIUS, RING_WIRE, type PendantModel } from "../geometry/pendant";
import { enamelMaterial } from "./materials";

const BEVEL = { bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.006, bevelSegments: 2, curveSegments: 7 };

let ringGeometry: TorusGeometry | null = null;
export const jumpRing = () => (ringGeometry ??= new TorusGeometry(RING_RADIUS, RING_WIRE, 12, 36));

// Extruded metal (and enamel) of one pendant or charm, in its own 2D coordinates, plus its jump rings
export default function PendantMesh({ model, metal }: { model: PendantModel; metal: Material }) {
  const parts = useMemo(
    () => model.parts.map((p) => ({ geometry: new ExtrudeGeometry(p.shapes, { ...BEVEL, depth: p.depth }), z: p.z })),
    [model],
  );
  const enamel = useMemo(
    () =>
      model.enamel.map((e) => ({
        geometry: new ExtrudeGeometry(e.shapes, { depth: e.depth, bevelEnabled: false, curveSegments: 16 }),
        z: e.z,
        material: enamelMaterial(e.color),
      })),
    [model],
  );
  useEffect(
    () => () => {
      parts.forEach((p) => p.geometry.dispose());
      enamel.forEach((e) => e.geometry.dispose());
    },
    [parts, enamel],
  );

  return (
    <group>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geometry} material={metal} position-z={p.z} castShadow />
      ))}
      {enamel.map((e, i) => (
        <mesh key={`e${i}`} geometry={e.geometry} material={e.material} position-z={e.z} />
      ))}
      {model.rings.map((r, i) => (
        <mesh
          key={`r${i}`}
          geometry={jumpRing()}
          material={metal}
          position={[r.x, r.y, 0.05]}
          // Side rings lie flat across the pendant's edge; a charm's bail turns sideways so the chain runs through it
          rotation={r.axis === "x" ? [Math.PI / 2, 0, 0] : [0, Math.PI / 2, 0]}
        />
      ))}
    </group>
  );
}
