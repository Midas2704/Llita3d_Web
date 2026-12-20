"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

// Sin NEXT_PUBLIC_GA_MEASUREMENT_ID (vacío por defecto) no se carga nada,
// mismo patrón de feature flag que OPENAI_API_KEY/MP_ACCESS_TOKEN. También
// se respeta "Do Not Track" del navegador: si está activado, tampoco se carga
// el script aunque la variable esté puesta.
export default function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const [permitido, setPermitido] = useState(false);

  useEffect(() => {
    const dnt = navigator.doNotTrack === "1" || (window as unknown as { doNotTrack?: string }).doNotTrack === "1";
    setPermitido(!dnt);
  }, []);

  if (!measurementId || !permitido) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId}');
        `}
      </Script>
    </>
  );
}
