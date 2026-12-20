"use client";

import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const CLAVE_CONSENTIMIENTO = "cookies_aceptadas";

function cargarGoogleAnalytics(id: string) {
  if (document.getElementById("ga4-script")) return;

  const script = document.createElement("script");
  script.id = "ga4-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script);

  const inline = document.createElement("script");
  inline.id = "ga4-inline";
  inline.innerHTML = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${id}');
  `;
  document.head.appendChild(inline);
}

// Banner de cookies: solo aparece si hay Google Analytics configurado
// (NEXT_PUBLIC_GA_MEASUREMENT_ID) y el usuario no ha decidido antes. GA4 solo
// se carga si acepta; "Solo esenciales" guarda el rechazo y no carga nada.
export default function CookieBanner() {
  const [mostrar, setMostrar] = useState(false);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return;
    const decision = localStorage.getItem(CLAVE_CONSENTIMIENTO);
    if (decision === "true") {
      cargarGoogleAnalytics(GA_MEASUREMENT_ID);
    } else if (decision !== "false") {
      setMostrar(true);
    }
  }, []);

  if (!GA_MEASUREMENT_ID || !mostrar) return null;

  function aceptar() {
    localStorage.setItem(CLAVE_CONSENTIMIENTO, "true");
    cargarGoogleAnalytics(GA_MEASUREMENT_ID as string);
    setMostrar(false);
  }

  function rechazar() {
    localStorage.setItem(CLAVE_CONSENTIMIENTO, "false");
    setMostrar(false);
  }

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-border bg-surface/95 p-4 shadow-lg backdrop-blur sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm sm:rounded-xl sm:border"
      style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex items-start gap-3">
        <Cookie size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <p className="text-sm text-muted-foreground">
          Este sitio usa cookies para mejorar tu experiencia y medir visitas con Google Analytics.
          ¿Aceptas?
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={aceptar}
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          Aceptar
        </button>
        <button
          type="button"
          onClick={rechazar}
          className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          Solo esenciales
        </button>
      </div>
    </div>
  );
}
