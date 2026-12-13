"use client";

import { Suspense, useEffect } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import * as fpixel from "@/lib/fpixel";

// Installed when this module loads in the browser, before hydration: the stub exists before fbevents.js does,
// and module code runs once per page load, so Strict Mode can never register the pixel twice.
fpixel.init();

// One PageView for the first page and one for every client-side navigation (path or query string)
function PageViewTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    fpixel.pageview(search ? `${pathname}?${search}` : pathname);
  }, [pathname, search]);

  return null;
}

export default function MetaPixel() {
  if (!fpixel.FB_PIXEL_ID) return null;
  return (
    <>
      <Script id="meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" strategy="afterInteractive" />
      {/* useSearchParams needs a Suspense boundary so statically rendered pages still build */}
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}

// Counts visits from browsers with JavaScript turned off; goes in <body>
export function MetaPixelNoScript() {
  if (!fpixel.FB_PIXEL_ID) return null;
  return (
    <noscript>
      {/* eslint-disable-next-line @next/next/no-img-element -- Meta's tracking pixel, not content */}
      <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${fpixel.FB_PIXEL_ID}&ev=PageView&noscript=1`} />
    </noscript>
  );
}
