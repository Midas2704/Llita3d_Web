"use client";

import { useState } from "react";

export default function ComparativaAntesDespues({
  referenciaUrl,
  resultadoUrl,
  titulo,
}: {
  referenciaUrl: string;
  resultadoUrl: string;
  titulo: string;
}) {
  const [posicion, setPosicion] = useState(50);

  return (
    <div className="mt-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Comparativa: referencia del cliente vs. resultado
      </p>
      <div className="relative mt-2 aspect-[4/3] w-full overflow-hidden rounded-xl bg-background sm:aspect-video">
        <img
          src={referenciaUrl}
          alt={`Referencia que entregó el cliente para ${titulo}`}
          className="absolute inset-0 h-full w-full object-contain"
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - posicion}% 0 0)` }}
        >
          <img
            src={resultadoUrl}
            alt={`Resultado final de ${titulo}`}
            className="absolute inset-0 h-full w-full object-contain"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
          style={{ left: `${posicion}%` }}
        />
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
          Referencia
        </span>
        <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
          Resultado
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={posicion}
        onChange={(e) => setPosicion(Number(e.target.value))}
        aria-label="Deslizar para comparar referencia y resultado"
        className="mt-3 w-full accent-primary"
      />
    </div>
  );
}
