"use client";

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import type { TarifaEnvio } from "@/lib/tarifasEnvio";

const OTRA_REGION = "__otra__";

/**
 * Widget compacto de "calcular envío" para fichas de producto (catálogo y
 * tienda). Usa las mismas tarifas activas que el checkout
 * (GET /api/envios/tarifas-activas), sin requerir login. Si se le pasan
 * `tarifas` ya cargadas (p.ej. una grilla que lista muchos productos), no
 * vuelve a pedirlas por su cuenta.
 */
export default function CalculadoraEnvio({
  tarifas: tarifasProp,
  className,
}: {
  tarifas?: TarifaEnvio[];
  className?: string;
}) {
  const [tarifas, setTarifas] = useState<TarifaEnvio[] | null>(tarifasProp ?? null);
  const [regionId, setRegionId] = useState("");

  useEffect(() => {
    if (tarifasProp) {
      setTarifas(tarifasProp);
      return;
    }
    let cancelado = false;
    fetch("/api/envios/tarifas-activas")
      .then((res) => res.json())
      .then((data: { tarifas: TarifaEnvio[] }) => {
        if (!cancelado) setTarifas(data.tarifas ?? []);
      })
      .catch(() => {
        if (!cancelado) setTarifas([]);
      });
    return () => {
      cancelado = true;
    };
  }, [tarifasProp]);

  if (tarifas === null) {
    return <p className={`text-xs text-muted-foreground ${className ?? ""}`}>Cargando tarifas de envío…</p>;
  }
  if (tarifas.length === 0) return null;

  const tarifaSeleccionada = tarifas.find((t) => t.id === regionId);

  return (
    <div className={`rounded-xl border border-border bg-surface p-4 ${className ?? ""}`}>
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Truck size={16} className="text-primary" />
        Calcula el envío
      </p>
      <select
        value={regionId}
        onChange={(e) => setRegionId(e.target.value)}
        className="mt-2 w-full rounded-full border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      >
        <option value="">Selecciona tu región o comuna</option>
        {tarifas.map((t) => (
          <option key={t.id} value={t.id}>
            {t.region}
          </option>
        ))}
        <option value={OTRA_REGION}>Mi región no aparece en la lista</option>
      </select>

      {regionId && regionId !== OTRA_REGION && tarifaSeleccionada && (
        <p className="mt-2 text-sm text-muted-foreground">
          Envío a <span className="font-semibold text-foreground">{tarifaSeleccionada.region}</span>:{" "}
          <span className="font-semibold text-primary">
            ${tarifaSeleccionada.precio.toLocaleString("es-CL")}
          </span>
        </p>
      )}
      {regionId === OTRA_REGION && (
        <p className="mt-2 text-sm text-destructive">No disponible en tu región — contáctanos</p>
      )}
    </div>
  );
}
