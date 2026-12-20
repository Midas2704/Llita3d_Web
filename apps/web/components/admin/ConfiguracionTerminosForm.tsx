"use client";

import { useState } from "react";
import type { TerminosCondiciones } from "@/lib/terminos";

const SECCIONES: { clave: keyof TerminosCondiciones; etiqueta: string; ayuda: string }[] = [
  {
    clave: "condicionesGenerales",
    etiqueta: "Condiciones generales",
    ayuda: "Qué se entiende por pedido personalizado y aceptación de estos términos.",
  },
  {
    clave: "plazosEntrega",
    etiqueta: "Plazos de entrega",
    ayuda: "Plazo referencial de fabricación y despacho.",
  },
  {
    clave: "condicionesPago",
    etiqueta: "Condiciones de pago",
    ayuda: "Adelanto, saldo y medios de pago.",
  },
  {
    clave: "cancelaciones",
    etiqueta: "Cancelaciones",
    ayuda: "Qué pasa si el cliente cancela antes o después de iniciar la producción.",
  },
  {
    clave: "politicaDevoluciones",
    etiqueta: "Política de devoluciones",
    ayuda: "Cuándo se acepta una devolución o reposición, y cómo reclamar.",
  },
];

export default function ConfiguracionTerminosForm({
  configInicial,
}: {
  configInicial: TerminosCondiciones;
}) {
  const [valores, setValores] = useState<TerminosCondiciones>(configInicial);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch("/api/admin/configuracion/terminos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(valores),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar los términos y condiciones.");
        return;
      }
      setMensaje("Términos y condiciones guardados.");
    } catch {
      setError("No pudimos guardar los términos y condiciones. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="mt-6 max-w-2xl space-y-5 rounded-xl border border-border p-4">
      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {mensaje && <p className="rounded-lg bg-success/10 p-3 text-sm text-success">{mensaje}</p>}

      {SECCIONES.map(({ clave, etiqueta, ayuda }) => (
        <label key={clave} className="block text-sm font-medium">
          {etiqueta}
          <textarea
            rows={6}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={valores[clave]}
            onChange={(e) => setValores((prev) => ({ ...prev, [clave]: e.target.value }))}
          />
          <span className="mt-1 block text-xs text-muted-foreground">{ayuda}</span>
        </label>
      ))}

      <button
        type="submit"
        disabled={guardando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {guardando ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
