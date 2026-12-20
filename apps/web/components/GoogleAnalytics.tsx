"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CLAVE_CONSENTIMIENTO_COOKIES, EVENTO_CONSENTIMIENTO_COOKIES } from "@/lib/cookies";

// Sin NEXT_PUBLIC_GA_MEASUREMENT_ID (vacío por defecto) no se carga nada,
// mismo patrón de feature flag que OPENAI_API_KEY/MP_ACCESS_TOKEN. Tampoco se
// carga si el navegador tiene "Do Not Track" activado, ni mientras el usuario
// no haya aceptado el banner de cookies (CookieBanner.tsx) — se escucha el
// evento que dispara ese banner porque son componentes montados aparte en el
// layout, sin estado compartido.
export default function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const [permitido, setPermitido] = useState(false);

  useEffect(() => {
    const dnt = navigator.doNotTrack === "1" || (window as unknown as { doNotTrack?: string }).doNotTrack === "1";
    function actualizar() {
      setPermitido(!dnt && localStorage.getItem(CLAVE_CONSENTIMIENTO_COOKIES) === "true");
    }
    actualizar();
    window.addEventListener(EVENTO_CONSENTIMIENTO_COOKIES, actualizar);
    return () => window.removeEventListener(EVENTO_CONSENTIMIENTO_COOKIES, actualizar);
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
