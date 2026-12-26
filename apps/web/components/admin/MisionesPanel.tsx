"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ETIQUETAS_CONDICION,
  ETIQUETAS_RECOMPENSA,
  ETIQUETAS_TIPO_MISION,
  etiquetaRecompensa,
  type CondicionMision,
  type Mision,
  type MisionCompletada,
  type RecompensaMision,
  type TipoMision,
} from "@/lib/estadosMisiones";

type Props = {
  misionesIniciales: Mision[];
  pendientesIniciales: MisionCompletada[];
};

const FORM_VACIO = {
  nombre: "",
  descripcion: "",
  tipo: "ACTIVIDAD" as TipoMision,
  activo: true,
  condicionTipo: "PRIMER_PEDIDO" as CondicionMision,
  condicionValor: "",
  periodoDias: "",
  descripcionAccion: "",
  requiereUrl: true,
  recompensaTipo: "DESCUENTO_PCT" as RecompensaMision,
  recompensaValor: "",
  recompensaTexto: "",
  usosPorCliente: "1",
};

export default function MisionesPanel({ misionesIniciales, pendientesIniciales }: Props) {
  const router = useRouter();
  const [misiones, setMisiones] = useState(misionesIniciales);
  const [pendientes, setPendientes] = useState(pendientesIniciales);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState(FORM_VACIO);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cargarParaEditar(mision: Mision) {
    setEditandoId(mision.id);
    setForm({
      nombre: mision.nombre,
      descripcion: mision.descripcion,
      tipo: mision.tipo,
      activo: mision.activo,
      condicionTipo: (mision.condicionTipo ?? "PRIMER_PEDIDO") as CondicionMision,
      condicionValor: mision.condicionValor?.toString() ?? "",
      periodoDias: mision.periodoDias?.toString() ?? "",
      descripcionAccion: mision.descripcionAccion ?? "",
      requiereUrl: mision.requiereUrl,
      recompensaTipo: mision.recompensaTipo,
      recompensaValor: mision.recompensaValor?.toString() ?? "",
      recompensaTexto: mision.recompensaTexto ?? "",
      usosPorCliente: mision.usosPorCliente.toString(),
    });
  }

  function limpiarFormulario() {
    setEditandoId(null);
    setForm(FORM_VACIO);
  }

  function payload() {
    return {
      nombre: form.nombre,
      descripcion: form.descripcion,
      tipo: form.tipo,
      activo: form.activo,
      condicionTipo: form.tipo === "ACTIVIDAD" ? form.condicionTipo : null,
      condicionValor:
        form.tipo === "ACTIVIDAD" && form.condicionValor !== "" ? Number(form.condicionValor) : null,
      periodoDias: form.tipo === "ACTIVIDAD" && form.periodoDias !== "" ? Number(form.periodoDias) : null,
      descripcionAccion: form.tipo === "RRSS" ? form.descripcionAccion : null,
      requiereUrl: form.requiereUrl,
      recompensaTipo: form.recompensaTipo,
      recompensaValor: form.recompensaValor !== "" ? Number(form.recompensaValor) : null,
      recompensaTexto: form.recompensaTexto || null,
      usosPorCliente: Number(form.usosPorCliente || "1"),
    };
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const url = editandoId ? `/api/admin/misiones/${editandoId}` : "/api/admin/misiones";
      const res = await fetch(url, {
        method: editandoId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la misión.");
        return;
      }
      if (editandoId) {
        setMisiones((prev) => prev.map((m) => (m.id === editandoId ? data.mision : m)));
      } else {
        setMisiones((prev) => [data.mision, ...prev]);
      }
      limpiarFormulario();
      router.refresh();
    } catch {
      setError("No pudimos guardar la misión. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta misión? No se puede deshacer.")) return;
    const res = await fetch(`/api/admin/misiones/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMisiones((prev) => prev.filter((m) => m.id !== id));
      if (editandoId === id) limpiarFormulario();
      router.refresh();
    }
  }

  async function revisar(id: string, aprobar: boolean) {
    const notaStaff = aprobar ? undefined : prompt("Nota para el cliente (opcional):") ?? undefined;
    const res = await fetch(`/api/admin/misiones/completadas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aprobar, notaStaff }),
    });
    if (res.ok) {
      setPendientes((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-10">
      {pendientes.length > 0 && (
        <section>
          <h2 className="text-lg font-bold">Misiones pendientes de revisión ({pendientes.length})</h2>
          <div className="mt-3 space-y-3">
            {pendientes.map((p) => (
              <div key={p.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{p.misionNombre}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.clienteNombre} · {p.clienteEmail}
                    </p>
                    {p.urlEvidencia && (
                      <a
                        href={p.urlEvidencia}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-sm text-primary underline"
                      >
                        Ver publicación
                      </a>
                    )}
                    {p.notaCliente && (
                      <p className="mt-1 text-sm text-muted-foreground">Nota: {p.notaCliente}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => revisar(p.id, true)}
                      className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-hover"
                    >
                      Aprobar
                    </button>
                    <button
                      onClick={() => revisar(p.id, false)}
                      className="rounded-full border border-destructive/50 px-4 py-1.5 text-sm font-semibold text-destructive hover:bg-destructive/10"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold">{editandoId ? "Editar misión" : "Nueva misión"}</h2>
        <form onSubmit={enviar} className="mt-4 max-w-2xl space-y-4 rounded-xl border border-border p-4">
          {error && <p className="text-sm text-destructive">{error}</p>}

          <label className="block text-sm font-medium">
            Nombre
            <input
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
          </label>

          <label className="block text-sm font-medium">
            Descripción
            <textarea
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              rows={2}
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Tipo de misión
              <select
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoMision })}
              >
                {Object.entries(ETIQUETAS_TIPO_MISION).map(([valor, etiqueta]) => (
                  <option key={valor} value={valor}>
                    {etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 pt-7 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              />
              Activa
            </label>
          </div>

          {form.tipo === "ACTIVIDAD" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm font-medium">
                Condición
                <select
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                  value={form.condicionTipo}
                  onChange={(e) =>
                    setForm({ ...form, condicionTipo: e.target.value as CondicionMision })
                  }
                >
                  {Object.entries(ETIQUETAS_CONDICION).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
              </label>
              {form.condicionTipo !== "PRIMER_PEDIDO" && (
                <label className="block text-sm font-medium">
                  Valor de la condición
                  <input
                    type="number"
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                    value={form.condicionValor}
                    onChange={(e) => setForm({ ...form, condicionValor: e.target.value })}
                  />
                </label>
              )}
              {(form.condicionTipo === "PEDIDOS_EN_MES" || form.condicionTipo === "TOTAL_GASTADO_MES") && (
                <label className="block text-sm font-medium">
                  Período (días)
                  <input
                    type="number"
                    placeholder="30"
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                    value={form.periodoDias}
                    onChange={(e) => setForm({ ...form, periodoDias: e.target.value })}
                  />
                </label>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block text-sm font-medium">
                Descripción de la acción a realizar
                <textarea
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                  rows={2}
                  placeholder="Ej: Sube un reel mostrando tu pieza en Instagram."
                  value={form.descripcionAccion}
                  onChange={(e) => setForm({ ...form, descripcionAccion: e.target.value })}
                />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.requiereUrl}
                  onChange={(e) => setForm({ ...form, requiereUrl: e.target.checked })}
                />
                Requiere link de la publicación
              </label>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-medium">
              Recompensa
              <select
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                value={form.recompensaTipo}
                onChange={(e) =>
                  setForm({ ...form, recompensaTipo: e.target.value as RecompensaMision })
                }
              >
                {Object.entries(ETIQUETAS_RECOMPENSA).map(([valor, etiqueta]) => (
                  <option key={valor} value={valor}>
                    {etiqueta}
                  </option>
                ))}
              </select>
            </label>
            {form.recompensaTipo !== "REGALO_TEXTO" ? (
              <label className="block text-sm font-medium">
                Valor
                <input
                  type="number"
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                  value={form.recompensaValor}
                  onChange={(e) => setForm({ ...form, recompensaValor: e.target.value })}
                />
              </label>
            ) : (
              <label className="block text-sm font-medium sm:col-span-2">
                Descripción del regalo
                <input
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                  value={form.recompensaTexto}
                  onChange={(e) => setForm({ ...form, recompensaTexto: e.target.value })}
                />
              </label>
            )}
            <label className="block text-sm font-medium">
              Usos por cliente
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
                value={form.usosPorCliente}
                onChange={(e) => setForm({ ...form, usosPorCliente: e.target.value })}
              />
            </label>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={enviando}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
            >
              {enviando ? "Guardando..." : editandoId ? "Guardar cambios" : "Crear misión"}
            </button>
            {editandoId && (
              <button
                type="button"
                onClick={limpiarFormulario}
                className="rounded-full border border-border px-5 py-2 text-sm font-semibold"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-bold">Misiones ({misiones.length})</h2>
        <div className="mt-3 space-y-3">
          {misiones.map((m) => (
            <div key={m.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {m.nombre}{" "}
                    <span
                      className={`ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        m.activo ? "bg-primary/15 text-primary" : "bg-surface-elevated text-muted-foreground"
                      }`}
                    >
                      {m.activo ? "Activa" : "Inactiva"}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {ETIQUETAS_TIPO_MISION[m.tipo]} · {etiquetaRecompensa(m)} · {m.usosPorCliente} uso(s)
                    por cliente
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => cargarParaEditar(m)}
                    className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold hover:border-primary hover:text-primary"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => eliminar(m.id)}
                    className="rounded-full border border-destructive/50 px-4 py-1.5 text-sm font-semibold text-destructive hover:bg-destructive/10"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
          {misiones.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay misiones.</p>}
        </div>
      </section>
    </div>
  );
}
