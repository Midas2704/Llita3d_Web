"use client";

import { useEffect } from "react";

// Sin NEXT_PUBLIC_TAWK_PROPERTY_ID/NEXT_PUBLIC_TAWK_WIDGET_ID (vacíos por
// defecto) no se monta nada, mismo patrón de feature flag que
// GoogleAnalytics/OPENAI_API_KEY/MP_ACCESS_TOKEN.
export default function TawkChat() {
  const propertyId = process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID ?? "";
  const widgetId = process.env.NEXT_PUBLIC_TAWK_WIDGET_ID ?? "";

  useEffect(() => {
    if (!propertyId || !widgetId) return;
    if (document.getElementById("tawk-script")) return;

    const script = document.createElement("script");
    script.id = "tawk-script";
    script.async = true;
    script.src = `https://embed.tawk.to/${propertyId}/${widgetId}`;
    script.charset = "UTF-8";
    script.setAttribute("crossorigin", "*");
    document.body.appendChild(script);

    return () => {
      document.getElementById("tawk-script")?.remove();
    };
  }, [propertyId, widgetId]);

  return null;
}
