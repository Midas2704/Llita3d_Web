"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import {
  ETIQUETAS_TIPO_TARIFA_DINAMICA,
  type NuevaTarifaDinamica,
  type TarifaDinamica,
  type TipoTarifaDinamica,
} from "@/lib/tarifasDinamicasTypes";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

const TARIFAS_VACIA: NuevaTarifaDinamica = {
  nombre: "",
  tipo: "PLAZO_ENTREGA",
  activo: true,
  recargoPct: 10,
  diasMaximo: 3,
  piezasMinimo: null,
  fechaInicio: null,
  fechaFin: null,
  aplicaATienda: true,
  aplicaACotizador: true,
};

export default function TarifasDinamicasAdminLista({
  tarifasIniciales,
}: {
  tarifasIniciales: TarifaDinamica[];
}) {
  const router = useRouter();
  const [tarifas, setTarifas] = useState(tarifasIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [nueva, setNueva] = useState<NuevaTarifaDinamica>(TARIFAS_VACIA);

  function alCambiarTipo(tipo: TipoTarifaDinamica) {
    setNueva((p) => ({
      ...p,
      tipo,
      diasMaximo: tipo === "PLAZO_ENTREGA" ? (p.diasMaximo ?? 3) : null,
      piezasMinimo: tipo === "CAPACIDAD_SEMANA" ? (p.piezasMinimo ?? 20) : null,
      fechaInicio: tipo === "FECHA_FESTIVA" ? p.fechaInicio : null,
      fechaFin: tipo === "FECHA_FESTIVA" ? p.fechaFin : null,
    }));
  }

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/tarifas-dinamicas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nueva),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear la tarifa." });
        return;
      }
      setTarifas((prev) => [...prev, data.tarifa]);
      setNueva(TARIFAS_VACIA);
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: string, datos: Partial<NuevaTarifaDinamica>) {
    setAccionando(id);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch(`/api/admin/tarifas-dinamicas/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setTarifas((prev) => prev.map((t) => (t.id === id ? data.tarifa : t)));
        router.refresh();
      } else {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo actualizar la tarifa." });
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta tarifa dinámica? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/tarifas-dinamicas/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTarifas((prev) => prev.filter((t) => t.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <form
        onSubmit={crear}
        className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Nueva tarifa dinámica
          </h2>
        </div>
        <label className="text-sm">
          Nombre
          <input
            required
            maxLength={120}
            placeholder="Ej: Último minuto 48h"
            value={nueva.nombre}
            onChange={(e) => setNueva((p) => ({ ...p, nombre: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Tipo
          <select
            value={nueva.tipo}
            onChange={(e) => alCambiarTipo(e.target.value as TipoTarifaDinamica)}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {Object.entries(ETIQUETAS_TIPO_TARIFA_DINAMICA).map(([valor, etiqueta]) => (
              <option key={valor} value={valor}>
                {etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Recargo (%)
          <input
            type="number"
            min={0}
            max={500}
            step={0.5}
            required
            value={nueva.recargoPct}
            onChange={(e) => setNueva((p) => ({ ...p, recargoPct: Number(e.target.value) }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>

        {nueva.tipo === "PLAZO_ENTREGA" && (
          <label className="text-sm">
            Si faltan ≤ días para la entrega
            <input
              type="number"
              min={0}
              required
              value={nueva.diasMaximo ?? ""}
              onChange={(e) => setNueva((p) => ({ ...p, diasMaximo: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
        )}
        {nueva.tipo === "CAPACIDAD_SEMANA" && (
          <label className="text-sm">
            Si la semana acumula ≥ piezas
            <input
              type="number"
              min={0}
              required
              value={nueva.piezasMinimo ?? ""}
              onChange={(e) => setNueva((p) => ({ ...p, piezasMinimo: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
        )}
        {nueva.tipo === "FECHA_FESTIVA" && (
          <>
            <label className="text-sm">
              Desde
              <input
                type="date"
                required
                value={nueva.fechaInicio ?? ""}
                onChange={(e) => setNueva((p) => ({ ...p, fechaInicio: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              Hasta
              <input
                type="date"
                required
                value={nueva.fechaFin ?? ""}
                onChange={(e) => setNueva((p) => ({ ...p, fechaFin: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </label>
          </>
        )}

        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={nueva.aplicaATienda}
            onChange={(e) => setNueva((p) => ({ ...p, aplicaATienda: e.target.checked }))}
            className="h-4 w-4"
          />
          Aplica en /tienda
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={nueva.aplicaACotizador}
            onChange={(e) => setNueva((p) => ({ ...p, aplicaACotizador: e.target.checked }))}
            className="h-4 w-4"
          />
          Aplica en /cotizar
        </label>

        {estado.tipo === "error" && (
          <p className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{estado.mensaje}</p>
        )}
        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <Plus size={16} aria-hidden />
            {creando ? "Creando..." : "Crear tarifa"}
          </button>
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {tarifas.map((tarifa) => (
          <div key={tarifa.id} className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">{tarifa.nombre}</p>
                <p className="text-xs text-muted-foreground">
                  {ETIQUETAS_TIPO_TARIFA_DINAMICA[tarifa.tipo]}
                  {tarifa.tipo === "PLAZO_ENTREGA" && ` · ≤ ${tarifa.diasMaximo} día(s)`}
                  {tarifa.tipo === "CAPACIDAD_SEMANA" && ` · ≥ ${tarifa.piezasMinimo} piezas`}
                  {tarifa.tipo === "FECHA_FESTIVA" && ` · ${tarifa.fechaInicio} a ${tarifa.fechaFin}`}
                  {" · "}
                  {tarifa.aplicaATienda ? "Tienda" : ""}
                  {tarifa.aplicaATienda && tarifa.aplicaACotizador ? " + " : ""}
                  {tarifa.aplicaACotizador ? "Cotizador" : ""}
                </p>
              </div>
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold">
                +{tarifa.recargoPct}%
              </span>
            </div>

            <label className="text-xs text-muted-foreground">
              Recargo (%)
              <input
                type="number"
                min={0}
                max={500}
                step={0.5}
                defaultValue={tarifa.recargoPct}
                onBlur={(e) => {
                  const valor = Number(e.target.value);
                  if (!Number.isNaN(valor) && valor !== tarifa.recargoPct) {
                    actualizar(tarifa.id, { recargoPct: valor });
                  }
                }}
                className="mt-1 w-full max-w-[140px] rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={accionando === tarifa.id}
                onClick={() => actualizar(tarifa.id, { activo: !tarifa.activo })}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                  tarifa.activo ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {tarifa.activo ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                {tarifa.activo ? "Activa" : "Inactiva"}
              </button>

              <button
                type="button"
                disabled={accionando === tarifa.id}
                onClick={() => eliminar(tarifa.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden />
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {tarifas.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay tarifas dinámicas creadas.</p>
        )}
      </div>
    </div>
  );
}
