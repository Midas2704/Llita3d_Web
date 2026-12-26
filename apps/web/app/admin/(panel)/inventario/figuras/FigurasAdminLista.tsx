"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, PlusCircle, Trash2, Upload } from "lucide-react";
import {
  stockFiguraBajo,
  urlFotoStockFigura,
  type MovimientoStockFigura,
  type StockFigura,
  type TipoMovimientoStockFigura,
} from "@/lib/estadosStockFiguras";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

const ETIQUETAS_MOVIMIENTO: Record<TipoMovimientoStockFigura, string> = {
  ENTRADA: "Entrada (imprimí más)",
  SALIDA: "Salida (usada en un pedido)",
  AJUSTE: "Ajuste (corregir cantidad)",
  DANO: "Daño (se rompió/falló)",
};

export default function FigurasAdminLista({ figurasIniciales }: { figurasIniciales: StockFigura[] }) {
  const router = useRouter();
  const [figuras, setFiguras] = useState(figurasIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [expandida, setExpandida] = useState<string | null>(null);
  const [movimientos, setMovimientos] = useState<Record<string, MovimientoStockFigura[]>>({});

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    const datos = Object.fromEntries(formData.entries());
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/stock-figuras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear la figura." });
        return;
      }
      setFiguras((prev) => [...prev, data.figura].sort((a, b) => a.nombre.localeCompare(b.nombre)));
      formulario.reset();
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta figura del stock? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/stock-figuras/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFiguras((prev) => prev.filter((f) => f.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function registrarMovimiento(id: string, tipo: TipoMovimientoStockFigura, cantidad: number, motivo: string) {
    if (cantidad <= 0) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/stock-figuras/${id}/movimiento`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, cantidad, motivo }),
      });
      const data = await res.json();
      if (res.ok) {
        setFiguras((prev) => prev.map((f) => (f.id === id ? data.figura : f)));
        if (expandida === id) await cargarMovimientos(id);
        router.refresh();
      } else {
        alert(data.error ?? "No se pudo registrar el movimiento.");
      }
    } finally {
      setAccionando(null);
    }
  }

  async function subirFoto(id: string, archivo: File) {
    setAccionando(id);
    try {
      const formData = new FormData();
      formData.append("foto", archivo);
      const res = await fetch(`/api/admin/stock-figuras/${id}/foto`, { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) {
        setFiguras((prev) => prev.map((f) => (f.id === id ? data.figura : f)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function cargarMovimientos(id: string) {
    const res = await fetch(`/api/admin/stock-figuras/${id}/movimientos`).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      setMovimientos((prev) => ({ ...prev, [id]: data.movimientos ?? data }));
    }
  }

  async function alternarHistorial(id: string) {
    if (expandida === id) {
      setExpandida(null);
      return;
    }
    setExpandida(id);
    if (!movimientos[id]) await cargarMovimientos(id);
  }

  return (
    <div>
      <form onSubmit={crear} className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Registrar figura nueva
          </h2>
        </div>
        <label className="text-sm">
          Nombre
          <input
            name="nombre"
            required
            minLength={2}
            maxLength={120}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Categoría
          <input
            name="categoria"
            maxLength={80}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Material
          <input
            name="material"
            maxLength={20}
            defaultValue="PLA"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Color
          <input
            name="color"
            maxLength={60}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Cantidad disponible
          <input
            type="number"
            name="cantidadDisponible"
            min={0}
            defaultValue={0}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Descripción
          <textarea
            name="descripcion"
            maxLength={500}
            rows={2}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        {estado.tipo === "error" && (
          <p className="text-sm text-destructive sm:col-span-2">{estado.mensaje}</p>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <PlusCircle size={16} aria-hidden />
            {creando ? "Creando..." : "Crear figura"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {figuras.map((figura) => (
          <div
            key={figura.id}
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row ${
              stockFiguraBajo(figura) ? "border-warning/40 bg-warning/5" : "border-border"
            }`}
          >
            {figura.fotoUrl ? (
              <img
                src={urlFotoStockFigura(figura.fotoUrl)}
                alt={figura.nombre}
                className="h-32 w-full rounded-lg bg-background object-contain sm:w-32"
              />
            ) : (
              <div className="flex h-32 w-full items-center justify-center rounded-lg bg-background text-xs text-muted-foreground sm:w-32">
                Sin foto
              </div>
            )}

            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{figura.nombre}</p>
                {stockFiguraBajo(figura) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning">
                    <AlertTriangle size={12} aria-hidden />
                    Stock bajo
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {figura.categoria || "Sin categoría"} · {figura.material} · {figura.color || "Sin color"}
              </p>

              <div className="mt-2 flex flex-wrap gap-4 text-sm">
                <span>
                  Disponible: <strong>{figura.cantidadDisponible}</strong>
                </span>
                <span className="text-muted-foreground">En proceso: {figura.cantidadEnProceso}</span>
                <span className="text-muted-foreground">Dañadas: {figura.cantidadDanada}</span>
              </div>

              <FormularioMovimiento
                figuraId={figura.id}
                deshabilitado={accionando === figura.id}
                onRegistrar={registrarMovimiento}
              />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
                  <Upload size={14} aria-hidden />
                  {figura.fotoUrl ? "Cambiar foto" : "Subir foto"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const archivo = e.target.files?.[0];
                      if (archivo) subirFoto(figura.id, archivo);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => alternarHistorial(figura.id)}
                  className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  {expandida === figura.id ? "Ocultar historial" : "Ver historial"}
                </button>

                <button
                  type="button"
                  disabled={accionando === figura.id}
                  onClick={() => eliminar(figura.id)}
                  className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                >
                  <Trash2 size={14} aria-hidden />
                  Eliminar
                </button>
              </div>

              {expandida === figura.id && (
                <ul className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                  {(movimientos[figura.id] ?? []).length === 0 && <li>Sin movimientos registrados.</li>}
                  {(movimientos[figura.id] ?? []).map((m) => (
                    <li key={m.id}>
                      {new Date(m.creadoEn).toLocaleString("es-CL")} · {ETIQUETAS_MOVIMIENTO[m.tipo]} ·{" "}
                      {m.cantidad} unidad(es){m.motivo ? ` · ${m.motivo}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
        {figuras.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay figuras en stock.</p>
        )}
      </div>
    </div>
  );
}

function FormularioMovimiento({
  figuraId,
  deshabilitado,
  onRegistrar,
}: {
  figuraId: string;
  deshabilitado: boolean;
  onRegistrar: (id: string, tipo: TipoMovimientoStockFigura, cantidad: number, motivo: string) => void;
}) {
  const [tipo, setTipo] = useState<TipoMovimientoStockFigura>("ENTRADA");
  const [cantidad, setCantidad] = useState(1);
  const [motivo, setMotivo] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onRegistrar(figuraId, tipo, cantidad, motivo);
        setMotivo("");
      }}
      className="mt-3 flex flex-wrap items-end gap-2 rounded-lg bg-background/60 p-2"
    >
      <select
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoMovimientoStockFigura)}
        className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
      >
        {Object.entries(ETIQUETAS_MOVIMIENTO).map(([valor, etiqueta]) => (
          <option key={valor} value={valor}>
            {etiqueta}
          </option>
        ))}
      </select>
      <input
        type="number"
        min={1}
        value={cantidad}
        onChange={(e) => setCantidad(Number(e.target.value))}
        className="w-20 rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
      />
      <input
        type="text"
        placeholder="Motivo (opcional)"
        value={motivo}
        maxLength={300}
        onChange={(e) => setMotivo(e.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
      />
      <button
        type="submit"
        disabled={deshabilitado}
        className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
      >
        Registrar
      </button>
    </form>
  );
}
