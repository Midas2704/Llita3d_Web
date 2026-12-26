"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ConfiguracionGlobal } from "@/lib/configuracionGlobal";

export default function ConfiguracionOperacionForm({
  configInicial,
}: {
  configInicial: ConfiguracionGlobal;
}) {
  const [valores, setValores] = useState<ConfiguracionGlobal>(configInicial);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch("/api/admin/configuracion/global", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(valores),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la configuración.");
        return;
      }
      setValores(data.configuracion);
      setMensaje("Configuración guardada.");
    } catch {
      setError("No pudimos guardar la configuración. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="mt-6 max-w-3xl space-y-8">
      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {mensaje && <p className="rounded-lg bg-success/10 p-3 text-sm text-success">{mensaje}</p>}

      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Atención al cliente
        </legend>

        <label className="block text-sm font-medium">
          Correo de contacto público
          <input
            type="email"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={valores.emailContactoPublico}
            onChange={(e) => setValores((prev) => ({ ...prev, emailContactoPublico: e.target.value }))}
          />
        </label>

        <label className="block text-sm font-medium">
          Horario de atención
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={valores.horarioAtencion}
            onChange={(e) => setValores((prev) => ({ ...prev, horarioAtencion: e.target.value }))}
          />
        </label>

        <label className="block text-sm font-medium">
          Zona de cobertura
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={valores.zonaCobertura}
            onChange={(e) => setValores((prev) => ({ ...prev, zonaCobertura: e.target.value }))}
          />
        </label>

        <label className="block text-sm font-medium">
          Tiempo estimado de respuesta de cotizaciones
          <input
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={valores.tiempoRespuestaCotizacion}
            onChange={(e) => setValores((prev) => ({ ...prev, tiempoRespuestaCotizacion: e.target.value }))}
          />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            Se muestra en /cotizar justo después de enviar la solicitud.
          </span>
        </label>
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Límites y alertas
        </legend>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium">
            Cupo diario IA cotizador (análisis de imagen)
            <input
              type="number"
              min={0}
              max={50}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={valores.limiteIntentosIaCotizador}
              onChange={(e) =>
                setValores((prev) => ({ ...prev, limiteIntentosIaCotizador: Number(e.target.value) }))
              }
            />
          </label>
          <label className="block text-sm font-medium">
            Cupo diario IA generador de diseño
            <input
              type="number"
              min={0}
              max={50}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={valores.limiteIntentosIaDiseno}
              onChange={(e) =>
                setValores((prev) => ({ ...prev, limiteIntentosIaDiseno: Number(e.target.value) }))
              }
            />
          </label>
          <label className="block text-sm font-medium">
            Umbral sugerido de stock bajo (gramos)
            <input
              type="number"
              min={0}
              max={100000}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={valores.umbralStockBajoDefectoGramos}
              onChange={(e) =>
                setValores((prev) => ({ ...prev, umbralStockBajoDefectoGramos: Number(e.target.value) }))
              }
            />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              Valor con el que parte el formulario de un filamento nuevo en /admin/inventario; cada ítem
              puede seguir fijando el propio.
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Ficha técnica de /impresion-3d
        </legend>

        <ListaEditable
          titulo="Máquinas"
          items={valores.impresion3dMaquinas}
          campos={[
            { clave: "nombre", etiqueta: "Nombre", tipo: "input" },
            { clave: "descripcion", etiqueta: "Descripción", tipo: "textarea" },
          ]}
          vacio={{ nombre: "", descripcion: "" }}
          onChange={(items) => setValores((prev) => ({ ...prev, impresion3dMaquinas: items }))}
        />

        <ListaEditable
          titulo="Características"
          items={valores.impresion3dCaracteristicas}
          campos={[
            { clave: "label", etiqueta: "Etiqueta", tipo: "input" },
            { clave: "valor", etiqueta: "Valor", tipo: "input" },
          ]}
          vacio={{ label: "", valor: "" }}
          onChange={(items) => setValores((prev) => ({ ...prev, impresion3dCaracteristicas: items }))}
        />

        <ListaEditable
          titulo="Materiales"
          items={valores.impresion3dMateriales}
          campos={[
            { clave: "nombre", etiqueta: "Nombre", tipo: "input" },
            { clave: "texto", etiqueta: "Descripción", tipo: "textarea" },
          ]}
          vacio={{ nombre: "", texto: "" }}
          onChange={(items) => setValores((prev) => ({ ...prev, impresion3dMateriales: items }))}
        />

        <label className="block text-sm font-medium">
          Nota sobre materiales no disponibles (ej. ABS/ASA)
          <textarea
            rows={3}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={valores.impresion3dNotaAbsAsa}
            onChange={(e) => setValores((prev) => ({ ...prev, impresion3dNotaAbsAsa: e.target.value }))}
          />
        </label>
      </fieldset>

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

type Campo = { clave: string; etiqueta: string; tipo: "input" | "textarea" };

function ListaEditable<T extends Record<string, string>>({
  titulo,
  items,
  campos,
  vacio,
  onChange,
}: {
  titulo: string;
  items: T[];
  campos: Campo[];
  vacio: T;
  onChange: (items: T[]) => void;
}) {
  function actualizarItem(idx: number, clave: string, valor: string) {
    onChange(items.map((item, i) => (i === idx ? { ...item, [clave]: valor } : item)));
  }

  function eliminarItem(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  function agregarItem() {
    onChange([...items, vacio]);
  }

  return (
    <div>
      <p className="text-sm font-semibold">{titulo}</p>
      <div className="mt-2 space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-start gap-2 rounded-lg border border-border p-3">
            <div className="flex-1 space-y-2">
              {campos.map((campo) =>
                campo.tipo === "textarea" ? (
                  <textarea
                    key={campo.clave}
                    rows={2}
                    placeholder={campo.etiqueta}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    value={item[campo.clave] ?? ""}
                    onChange={(e) => actualizarItem(idx, campo.clave, e.target.value)}
                  />
                ) : (
                  <input
                    key={campo.clave}
                    placeholder={campo.etiqueta}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    value={item[campo.clave] ?? ""}
                    onChange={(e) => actualizarItem(idx, campo.clave, e.target.value)}
                  />
                ),
              )}
            </div>
            <button
              type="button"
              onClick={() => eliminarItem(idx)}
              className="rounded-full border border-border p-1.5 text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              aria-label={`Eliminar ${titulo}`}
            >
              <Trash2 size={14} aria-hidden />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={agregarItem}
        className="mt-2 inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary"
      >
        <Plus size={14} aria-hidden />
        Agregar
      </button>
    </div>
  );
}
