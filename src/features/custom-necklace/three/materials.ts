import { useEffect, useMemo } from "react";
import { MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import type { MetalKey } from "../types";

// Base colours of polished metal; the studio reflections do the rest
const METAL_COLORS: Record<MetalKey, string> = {
  gold: "#F0C35C",
  silver: "#E4E6EA",
  "rose-gold": "#EDA88C",
};

export function useMetalMaterial(metal: MetalKey) {
  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: METAL_COLORS[metal],
        metalness: 1,
        roughness: 0.16,
        clearcoat: 0.35,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.25,
      }),
    [metal],
  );
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

// Glossy enamel (evil eye)
const enamelCache = new Map<string, MeshStandardMaterial>();
export function enamelMaterial(color: string) {
  let m = enamelCache.get(color);
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness: 0.25, metalness: 0 });
    enamelCache.set(color, m);
  }
  return m;
}
