"use client";

import { useState } from "react";
import { CHILE_MAP_VIEW_BOX } from "@/lib/envios/chileMapaRegiones";
import type { CoberturaRegion } from "@/lib/envios/coberturaEnvios";

function formatearCLP(valor: number): string {
  return valor.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
}

function formatearTiempo(minDias: number, maxDias: number): string {
  if (minDias === maxDias) return `${minDias} día${minDias === 1 ? "" : "s"} hábil${minDias === 1 ? "" : "es"}`;
  return `${minDias} a ${maxDias} días hábiles`;
}

export default function MapaCobertura({ cobertura }: { cobertura: CoberturaRegion[] }) {
  const [seleccionada, setSeleccionada] = useState<string | null>(null);

  const activa = cobertura.find((c) => c.region.codigo === seleccionada) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr] lg:items-start">
      <svg
        viewBox={`0 0 ${CHILE_MAP_VIEW_BOX.width} ${CHILE_MAP_VIEW_BOX.height}`}
        width={CHILE_MAP_VIEW_BOX.width}
        height={CHILE_MAP_VIEW_BOX.height}
        className="mx-auto h-auto w-full max-w-[280px] shrink-0"
        role="group"
        aria-label="Mapa de regiones de Chile con cobertura de envío"
      >
        {cobertura.map(({ region, cubierta }) => {
          const esActiva = seleccionada === region.codigo;
          return (
            <path
              key={region.codigo}
              d={region.path}
              tabIndex={0}
              role="button"
              aria-pressed={esActiva}
              aria-label={`${region.nombre}: ${cubierta ? "con cobertura de envío" : "sin cobertura registrada"}`}
              className={`cursor-pointer stroke-white outline-none transition-colors ${
                cubierta
                  ? esActiva
                    ? "fill-primary"
                    : "fill-primary/60 hover:fill-primary"
                  : "fill-border-strong hover:fill-muted-foreground/40"
              } ${esActiva ? "stroke-[1.5]" : "stroke-[0.5]"}`}
              onMouseEnter={() => setSeleccionada(region.codigo)}
              onFocus={() => setSeleccionada(region.codigo)}
              onClick={() => setSeleccionada((actual) => (actual === region.codigo ? null : region.codigo))}
              onKeyDown={(evento) => {
                if (evento.key === "Enter" || evento.key === " ") {
                  evento.preventDefault();
                  setSeleccionada((actual) => (actual === region.codigo ? null : region.codigo));
                }
              }}
            />
          );
        })}
      </svg>

      <div className="rounded-2xl border border-border bg-surface p-6">
        {activa ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Región {activa.region.numeroRomano}
            </p>
            <h3 className="mt-1 text-xl font-bold text-foreground">{activa.region.nombre}</h3>
            {activa.cubierta ? (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Envío desde</dt>
                  <dd className="font-semibold text-foreground">{formatearCLP(activa.precioDesde!)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Tiempo estimado</dt>
                  <dd className="font-semibold text-foreground">
                    {formatearTiempo(activa.tiempoEstimado.minDias, activa.tiempoEstimado.maxDias)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Aún no tenemos una tarifa publicada para esta región. Escríbenos y te cotizamos el envío.
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Pasa el mouse o toca una región del mapa para ver el precio de envío y el tiempo estimado. Las regiones
            en azul tienen tarifa publicada.
          </p>
        )}
      </div>
    </div>
  );
}
