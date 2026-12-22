"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

export default function PedirDeNuevoButton({ pedidoId }: { pedidoId: string }) {
  const [estado, setEstado] = useState<"inicial" | "cargando" | "listo" | "error">("inicial");
  const [referencia, setReferencia] = useState<string | null>(null);

  async function pedirDeNuevo(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setEstado("cargando");
    try {
      const res = await fetch(`/api/mi-cuenta/pedidos/${pedidoId}/reordenar`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setEstado("error");
        return;
      }
      setReferencia(data.referencia);
      setEstado("listo");
    } catch {
      setEstado("error");
    }
  }

  if (estado === "listo") {
    return (
      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        Solicitud {referencia} creada
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={pedirDeNuevo}
      disabled={estado === "cargando"}
      className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold transition hover:border-primary hover:text-primary disabled:opacity-60"
    >
      <RotateCcw size={13} />
      {estado === "cargando" ? "Enviando..." : estado === "error" ? "Reintentar" : "Pedir de nuevo"}
    </button>
  );
}
