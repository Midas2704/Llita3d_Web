"use client";

import { useEffect, useState } from "react";

// Convierte la VAPID public key (base64url, como la entrega el backend) al
// formato Uint8Array que pide PushManager.subscribe. No hay librería para
// esto en el navegador: es la conversión estándar que usan todos los
// ejemplos de Web Push.
function base64UrlAUint8Array(base64Url: string): Uint8Array {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const binario = atob(base64);
  return Uint8Array.from([...binario].map((c) => c.charCodeAt(0)));
}

type Estado = "inactivo" | "activo" | "no-soportado" | "bloqueado";

export default function ActivarNotificacionesPush({ vapidPublicKey }: { vapidPublicKey: string }) {
  const [estado, setEstado] = useState<Estado>("inactivo");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !vapidPublicKey) {
      setEstado("no-soportado");
      return;
    }
    if (Notification.permission === "denied") {
      setEstado("bloqueado");
      return;
    }
    navigator.serviceWorker.register("/sw.js").then(async (registro) => {
      const suscripcionActual = await registro.pushManager.getSubscription();
      setEstado(suscripcionActual ? "activo" : "inactivo");
    });
  }, [vapidPublicKey]);

  async function activar() {
    setCargando(true);
    setError(null);
    try {
      const registro = await navigator.serviceWorker.register("/sw.js");
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") {
        setEstado("bloqueado");
        return;
      }
      const suscripcion = await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlAUint8Array(vapidPublicKey),
      });
      const res = await fetch("/api/mi-cuenta/push-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(suscripcion.toJSON()),
      });
      if (!res.ok) throw new Error("No pudimos activar las notificaciones.");
      setEstado("activo");
    } catch {
      setError("No pudimos activar las notificaciones. Intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  async function desactivar() {
    setCargando(true);
    setError(null);
    try {
      const registro = await navigator.serviceWorker.ready;
      const suscripcion = await registro.pushManager.getSubscription();
      if (suscripcion) {
        await fetch("/api/mi-cuenta/push-subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: suscripcion.endpoint }),
        });
        await suscripcion.unsubscribe();
      }
      setEstado("inactivo");
    } catch {
      setError("No pudimos desactivar las notificaciones. Intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  if (estado === "no-soportado") return null;

  return (
    <div className="mt-6 rounded-lg border border-border bg-surface-elevated p-4">
      <p className="text-sm font-medium">Notificaciones de tu pedido</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Recibe un aviso en este navegador cuando tu pedido cambie de estado (cotización lista, en
        producción, listo para retiro, etc.), sin tener que entrar a revisar.
      </p>
      {estado === "bloqueado" && (
        <p className="mt-2 text-sm text-destructive">
          Bloqueaste las notificaciones para este sitio. Actívalas desde la configuración del
          navegador para usarlas.
        </p>
      )}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {estado !== "bloqueado" && (
        <button
          type="button"
          onClick={estado === "activo" ? desactivar : activar}
          disabled={cargando}
          className="mt-3 rounded-full border border-primary px-5 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 disabled:opacity-60"
        >
          {cargando
            ? "Un momento..."
            : estado === "activo"
              ? "Desactivar notificaciones"
              : "Activar notificaciones"}
        </button>
      )}
    </div>
  );
}
