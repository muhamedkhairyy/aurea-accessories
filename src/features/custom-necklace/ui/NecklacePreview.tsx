"use client";

import { useState, useSyncExternalStore, type RefObject } from "react";
import dynamic from "next/dynamic";
import { Loader2, RefreshCw, RotateCw } from "lucide-react";
import type { NecklaceCanvasApi } from "../three/NecklaceCanvas";
import type { BuilderText } from "../i18n";
import type { NecklaceDesign } from "../types";

function Loading({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#71717A]">
      <Loader2 className="h-7 w-7 animate-spin text-[#C9A227]" />
      <span className="text-xs font-medium">{text}</span>
    </div>
  );
}

// Three.js and the scene load only here, in their own chunk, and only in the browser
const NecklaceCanvas = dynamic(() => import("../three/NecklaceCanvas"), { ssr: false, loading: () => <Loading text="" /> });

let webglSupport: boolean | undefined;
function hasWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}
const noSubscribe = () => () => {};

export default function NecklacePreview({
  design,
  apiRef,
  t,
  className = "",
}: {
  design: NecklaceDesign;
  apiRef: RefObject<NecklaceCanvasApi | null>;
  t: BuilderText;
  className?: string;
}) {
  // null while server rendering, then whether this browser can draw WebGL
  const webgl = useSyncExternalStore(noSubscribe, hasWebGL, () => null);
  const [spin, setSpin] = useState(false);
  const [pending, setPending] = useState(true);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-[#E9E1D6] bg-[radial-gradient(circle_at_50%_35%,#FFFFFF_0%,#F8F5F2_55%,#EDE4D8_100%)] ${className}`}
    >
      {webgl === false ? (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm text-[#71717A]">{t.preview_unavailable}</div>
      ) : webgl ? (
        <NecklaceCanvas design={design} apiRef={apiRef} autoRotate={spin} onPending={setPending} />
      ) : (
        <Loading text={t.preview_loading} />
      )}

      {webgl && pending && (
        <span className="pointer-events-none absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#71717A] shadow-sm">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C9A227]" />
          {t.preview_building}
        </span>
      )}

      {webgl && (
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span className="pointer-events-none rounded-full bg-white/80 px-3 py-1 text-[10px] font-medium text-[#71717A] sm:text-[11px]">{t.preview_hint}</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setSpin((s) => !s)}
              aria-pressed={spin}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold shadow-sm transition-colors ${
                spin ? "bg-[#111111] text-white" : "bg-white/90 text-[#111111] hover:text-[#C9A227]"
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              {t.preview_spin}
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.resetView()}
              aria-label={t.preview_reset}
              title={t.preview_reset}
              className="inline-flex items-center rounded-full bg-white/90 p-1.5 text-[#111111] shadow-sm hover:text-[#C9A227]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
