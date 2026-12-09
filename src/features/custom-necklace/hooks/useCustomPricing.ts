"use client";

import { useEffect, useState } from "react";
import { PLACEHOLDER_PRICING, fetchCustomPricing, type CustomPricing } from "../pricing";

let request: Promise<CustomPricing> | null = null;
let latest: CustomPricing | null = null;

// The dashboard's live custom-necklace prices (the built-in placeholders until they arrive, or if it's unreachable)
export function useCustomPricing() {
  const [pricing, setPricing] = useState<CustomPricing>(latest ?? PLACEHOLDER_PRICING);
  const [live, setLive] = useState(!!latest);

  useEffect(() => {
    let cancelled = false;
    request ??= fetchCustomPricing();
    request
      .then((p) => {
        latest = p;
        if (!cancelled) {
          setPricing(p);
          setLive(true);
        }
      })
      .catch((e) => {
        request = null; // try again next time
        console.warn("Could not load custom necklace prices; showing the built-in ones", e);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { pricing, live };
}
