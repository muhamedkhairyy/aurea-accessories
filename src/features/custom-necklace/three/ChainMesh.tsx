"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, TorusGeometry, TubeGeometry, Vector3, type Curve, type InstancedMesh, type Material } from "three";
import { LINK_STYLES, linkMatrices, ropeStrand } from "../geometry/chain";
import type { ChainStyle } from "../types";

// Link shapes, made once. Cable: oval round-wire links; box: square links with a square wire.
let cableLink: BufferGeometry | null = null;
let boxLink: BufferGeometry | null = null;
const linkGeometry = (style: "cable" | "box") => {
  if (style === "cable") return (cableLink ??= new TorusGeometry(0.066, 0.017, 8, 22).scale(1.4, 1, 1));
  return (boxLink ??= new TorusGeometry(0.06, 0.017, 4, 4).rotateZ(Math.PI / 4).scale(1.15, 1, 1));
};

function Links({ curve, style, closed, material }: { curve: Curve<Vector3>; style: "cable" | "box"; closed: boolean; material: Material }) {
  const ref = useRef<InstancedMesh>(null);
  const matrices = useMemo(() => linkMatrices(curve, LINK_STYLES[style], closed), [curve, style, closed]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);
  return <instancedMesh key={`${style}-${matrices.length}`} ref={ref} args={[linkGeometry(style), material, matrices.length]} frustumCulled={false} />;
}

function Tubes({ curve, style, closed, material }: { curve: Curve<Vector3>; style: "rope" | "snake"; closed: boolean; material: Material }) {
  const geometries = useMemo(() => {
    const segments = Math.round(curve.getLength() * 14);
    if (style === "snake") return [new TubeGeometry(curve, segments, 0.052, 10, closed)];
    return [0, Math.PI].map((phase) => new TubeGeometry(ropeStrand(curve, phase, closed), segments * 4, 0.034, 6, closed));
  }, [curve, style, closed]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  return (
    <>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={material} />
      ))}
    </>
  );
}

export default function ChainMesh(props: { curve: Curve<Vector3>; style: ChainStyle; closed: boolean; material: Material }) {
  const { style } = props;
  return style === "cable" || style === "box" ? <Links {...props} style={style} /> : <Tubes {...props} style={style} />;
}
