"use client";

import NextImage, { type ImageProps } from "next/image";
import { useState } from "react";
import { PLACEHOLDER_IMAGE } from "@/utils/catalog";

// next/image that shows the product placeholder instead of a broken-image icon when a photo can't load
// (e.g. the dashboard's photo storage is unreachable). A new src is tried again.
export default function Image({ src, onError, unoptimized, ...props }: ImageProps) {
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  const broken = failedSrc !== null && failedSrc === src;
  return (
    <NextImage
      {...props}
      src={broken ? PLACEHOLDER_IMAGE : src}
      // The placeholder is an SVG, which the image optimizer doesn't serve
      unoptimized={broken || unoptimized}
      onError={(e) => {
        setFailedSrc(src);
        onError?.(e);
      }}
    />
  );
}
