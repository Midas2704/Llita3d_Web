"use client";

import { useState } from "react";
import { Flag } from "lucide-react";

export const ETIQUETAS_PRIORIDAD: Record<number, string> = {
  0: "Normal",
  1: "Urgente",
  2: "Crítico",
};

const COLORES_PRIORIDAD: Record<number, string> = {
  0: "border-border text-muted-foreground",
  1: "border-warning/40 bg-warning/10 text-warning",
  2: "border-destructive/40 bg-destructive/10 text-destructive",
};

export default function PrioridadBadge({
  prioridad,
  onCambiar,
  deshabilitado = false,
}: {
  prioridad: number;
  onCambiar?: (nuevaPrioridad: number) => void;
  deshabilitado?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);

  if (!onCambiar) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${COLORES_PRIORIDAD[prioridad]}`}
      >
        {prioridad > 0 && <Flag size={12} aria-hidden />}
        {ETIQUETAS_PRIORIDAD[prioridad]}
      </span>
    );
  }

  return (
    <div className="relative" onClick={(e) => e.preventDefault()}>
      <button
        type="button"
        disabled={deshabilitado}
        onClick={(e) => {
          e.stopPropagation();
          setAbierto((v) => !v);
        }}
        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-60 ${COLORES_PRIORIDAD[prioridad]}`}
      >
        {prioridad > 0 && <Flag size={12} aria-hidden />}
        {ETIQUETAS_PRIORIDAD[prioridad]}
      </button>
      {abierto && (
        <div className="absolute right-0 top-full z-10 mt-1 w-32 rounded-lg border border-border bg-surface shadow-lg">
          {[0, 1, 2].map((nivel) => (
            <button
              key={nivel}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAbierto(false);
                if (nivel !== prioridad) onCambiar(nivel);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-surface-elevated"
            >
              {nivel > 0 && <Flag size={12} aria-hidden />}
              {ETIQUETAS_PRIORIDAD[nivel]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
