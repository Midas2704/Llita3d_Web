"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ESTADOS_ORDEN_TALLER,
  ETIQUETAS_ESTADO_TALLER,
  IMPRESORAS,
  type EstadoOrdenTaller,
  type Impresora,
  type OrdenTaller,
} from "@/lib/estadosTaller";

export default function ActualizarOrdenTallerForm({ orden }: { orden: OrdenTaller }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoOrdenTaller>(orden.estado);
  const [impresora, setImpresora] = useState<Impresora | "">(orden.impresora ?? "");
  const [materialUsado, setMaterialUsado] = useState(orden.materialUsado ?? "");
  const [gramosUsados, setGramosUsados] = useState(orden.gramosUsados != null ? String(orden.gramosUsados) : "");
  const [fechaEntregaEstimada, setFechaEntregaEstimada] = useState(orden.fechaEntregaEstimada ?? "");
  const [tiempoEstimadoHoras, setTiempoEstimadoHoras] = useState(
    orden.tiempoEstimadoHoras != null ? String(orden.tiempoEstimadoHoras) : "",
  );
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/taller/${orden.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado,
          impresora: impresora === "" ? null : impresora,
          materialUsado,
          gramosUsados: gramosUsados === "" ? undefined : Number(gramosUsados),
          fechaEntregaEstimada,
          tiempoEstimadoHoras: tiempoEstimadoHoras === "" ? undefined : Number(tiempoEstimadoHoras),
          nota,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos actualizar la orden.");
        return;
      }
      setNota("");
      router.refresh();
    } catch {
      setError("No pudimos actualizar la orden. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Actualizar orden</h3>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Estado
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoOrdenTaller)}
        >
          {ESTADOS_ORDEN_TALLER.map((e) => (
            <option key={e} value={e}>
              {ETIQUETAS_ESTADO_TALLER[e]}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Impresora asignada
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={impresora}
          onChange={(e) => setImpresora(e.target.value as Impresora | "")}
        >
          <option value="">Sin asignar</option>
          {IMPRESORAS.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Material/filamento usado
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={materialUsado}
          onChange={(e) => setMaterialUsado(e.target.value)}
          placeholder="Ej: PLA Dorado"
        />
      </label>

      <label className="block text-sm font-medium">
        Gramos usados (opcional)
        <input
          type="number"
          min={0}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={gramosUsados}
          onChange={(e) => setGramosUsados(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Fecha estimada de entrega (opcional)
        <input
          type="date"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={fechaEntregaEstimada}
          onChange={(e) => setFechaEntregaEstimada(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Tiempo estimado de impresión en horas (opcional)
        <input
          type="number"
          min={0}
          step={0.5}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={tiempoEstimadoHoras}
          onChange={(e) => setTiempoEstimadoHoras(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Nota (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Ej: reimpresión por falla de adherencia."
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
