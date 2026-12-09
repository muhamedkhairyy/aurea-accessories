"use client";

// Lays the necklace out in 3D: the chain hanging round the neck, and the name pendant or charms on it.
import { useEffect, useMemo } from "react";
import { Vector3, type Material } from "three";
import { closedChainCurve, loopTAtX, necklaceLoop, openChainCurve } from "../geometry/chain";
import { RING_RADIUS, type PendantModel } from "../geometry/pendant";
import { useCharmModels, useNamePendant } from "../hooks/usePendantModels";
import type { CharmDesign, NameDesign, NecklaceDesign } from "../types";
import ChainMesh from "./ChainMesh";
import PendantMesh from "./PendantMesh";
import { useMetalMaterial } from "./materials";

export const CHARM_SPACING = 1.3; // cm between charms along the chain

const thickness = (m: PendantModel) => Math.max(...m.parts.map((p) => p.z + p.depth));

// Where the camera looks by default (the front of the necklace) — the same view the cart photo uses
export function sceneFocus(design: NecklaceDesign): Vector3 {
  const loop = necklaceLoop(design.length);
  const front = loop.point(design.kind === "name" ? 0.3 : 0);
  return new Vector3(0, front.y + (design.kind === "name" ? 0.2 : -0.6), front.z * 0.5);
}

function FullChain({ design, material }: { design: NecklaceDesign; material: Material }) {
  const curve = useMemo(() => closedChainCurve(necklaceLoop(design.length)), [design.length]);
  return <ChainMesh curve={curve} style={design.chain} closed material={material} />;
}

function NameNecklace({ design, material, onPending }: { design: NameDesign; material: Material; onPending: (p: boolean) => void }) {
  const { model, pending } = useNamePendant({ text: design.text, font: design.font, pendant: design.pendant });
  useEffect(() => onPending(pending), [pending, onPending]);

  const layout = useMemo(() => {
    if (!model || model.rings.length < 2) return null;
    const loop = necklaceLoop(design.length);
    const [L, R] = model.rings;
    const mid = { x: (L.x + R.x) / 2, y: (L.y + R.y) / 2 };
    // Hang level: tilt the pendant so both rings sit at the same height
    const angle = Math.atan2(R.y - L.y, R.x - L.x);
    const endX = Math.hypot(R.x - L.x, R.y - L.y) / 2 + RING_RADIUS * 0.45;
    const t = loopTAtX(loop, endX);
    const p = loop.point(t);
    const curve = openChainCurve(loop, new Vector3(endX, p.y, p.z), new Vector3(-endX, p.y, p.z), t);
    return { curve, position: [0, p.y, p.z] as const, angle, mid, depth: thickness(model) };
  }, [model, design.length]);

  if (!model || !layout) return <FullChain design={design} material={material} />;
  return (
    <group>
      <ChainMesh curve={layout.curve} style={design.chain} closed={false} material={material} />
      <group position={layout.position}>
        <group rotation-z={-layout.angle}>
          <group position={[-layout.mid.x, -layout.mid.y, -layout.depth / 2]}>
            <PendantMesh model={model} metal={material} />
          </group>
        </group>
      </group>
    </group>
  );
}

function CharmNecklace({ design, material, onPending }: { design: CharmDesign; material: Material; onPending: (p: boolean) => void }) {
  const { models, pending } = useCharmModels(design.charms);
  useEffect(() => onPending(pending), [pending, onPending]);
  const curve = useMemo(() => closedChainCurve(necklaceLoop(design.length)), [design.length]);
  const length = useMemo(() => curve.getLength(), [curve]);
  const n = design.charms.length;

  return (
    <group>
      <ChainMesh curve={curve} style={design.chain} closed material={material} />
      {design.charms.map((charm, i) => {
        const model = models[i];
        if (!model) return null;
        // Charms are listed left to right as seen from the front; the curve runs from the front centre towards the viewer's right
        const k = i - (n - 1) / 2;
        const u = (((k * CHARM_SPACING) / length) % 1 + 1) % 1;
        const p = curve.getPointAt(u);
        const bail = model.rings[0];
        return (
          <group key={charm.id} position={p} rotation-y={Math.atan2(p.x, p.z)}>
            <group position={[-bail.x, -bail.y, -thickness(model) / 2]}>
              <PendantMesh model={model} metal={material} />
            </group>
          </group>
        );
      })}
    </group>
  );
}

export default function NecklaceScene({ design, onPending }: { design: NecklaceDesign; onPending: (p: boolean) => void }) {
  const material = useMetalMaterial(design.metal);
  return design.kind === "name" ? (
    <NameNecklace design={design} material={material} onPending={onPending} />
  ) : (
    <CharmNecklace design={design} material={material} onPending={onPending} />
  );
}
