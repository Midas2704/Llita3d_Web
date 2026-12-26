"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Power, PowerOff, Trash2 } from "lucide-react";
import type { Drop } from "@/lib/estadosDrops";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

function aInputDatetimeLocal(iso: string): string {
  const fecha = new Date(iso);
  const offsetMs = fecha.getTimezoneOffset() * 60 * 1000;
  return new Date(fecha.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function DropsAdminLista({ dropsIniciales }: { dropsIniciales: Drop[] }) {
  const router = useRouter();
  const [drops, setDrops] = useState(dropsIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [fotoNueva, setFotoNueva] = useState<string | null>(null);

  const activo = drops.find((d) => d.activo);

  function elegirFoto(files: FileList | null, callback: (dataUrl: string) => void) {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => callback(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/drops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: formData.get("titulo"),
          descripcion: formData.get("descripcion") ?? "",
          fotoUrl: fotoNueva,
          precio: Number(formData.get("precio")),
          unidadesDisponibles: Number(formData.get("unidadesDisponibles")),
          fechaLanzamiento: new Date(String(formData.get("fechaLanzamiento"))).toISOString(),
          activo: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear el drop." });
        return;
      }
      setDrops((prev) => [data.drop, ...prev]);
      formulario.reset();
      setFotoNueva(null);
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: string, datos: Partial<Drop>) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/drops/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        // Activar un drop desactiva los demás en el backend: se refleja
        // recargando la lista completa en vez de parchar solo el editado.
        setDrops((prev) =>
          prev.map((d) => (d.id === id ? data.drop : datos.activo ? { ...d, activo: false } : d)),
        );
        router.refresh();
      } else {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo guardar el cambio." });
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este drop? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/drops/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDrops((prev) => prev.filter((d) => d.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <div className="mt-6 rounded-xl border border-border p-4">
        <p className="text-sm">
          {activo ? (
            <>
              Drop activo ahora mismo: <span className="font-semibold">{activo.titulo}</span> (
              {activo.unidadesDisponibles} unidad{activo.unidadesDisponibles === 1 ? "" : "es"} disponible
              {activo.unidadesDisponibles === 1 ? "" : "s"}).
            </>
          ) : (
            "No hay ningún drop activo: la sección no se muestra en el sitio público."
          )}
        </p>
      </div>

      <form
        onSubmit={crear}
        className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Nuevo drop
          </h2>
        </div>
        <label className="text-sm sm:col-span-2">
          Título
          <input
            name="titulo"
            required
            minLength={2}
            maxLength={200}
            placeholder="Ej: Figura edición limitada diciembre"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Descripción
          <textarea
            name="descripcion"
            rows={2}
            maxLength={2000}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Foto
          <input
            type="file"
            accept="image/*"
            onChange={(e) => elegirFoto(e.target.files, setFotoNueva)}
            className="mt-1 block w-full text-sm"
          />
        </label>
        {fotoNueva && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoNueva} alt="" className="h-24 w-24 rounded-lg border border-border object-cover" />
        )}
        <label className="text-sm">
          Precio (CLP)
          <input
            name="precio"
            type="number"
            min={0}
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Unidades disponibles
          <input
            name="unidadesDisponibles"
            type="number"
            min={0}
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Fecha y hora de lanzamiento
          <input
            name="fechaLanzamiento"
            type="datetime-local"
            required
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
            {creando ? "Creando..." : "Crear drop (desactivado)"}
          </button>
          <p className="mt-2 text-xs text-muted-foreground">
            Se crea desactivado. Actívalo desde la lista cuando quieras publicarlo.
          </p>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {drops.map((drop) => (
          <div key={drop.id} className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row">
            <div className="flex shrink-0 items-start">
              {drop.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={drop.fotoUrl}
                  alt={drop.titulo}
                  className="h-20 w-20 rounded-lg border border-border object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                  Sin foto
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <input
                defaultValue={drop.titulo}
                onBlur={(e) => {
                  if (e.target.value.trim() && e.target.value !== drop.titulo) {
                    actualizar(drop.id, { titulo: e.target.value.trim() });
                  }
                }}
                className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <label className="flex items-center gap-1">
                  Precio
                  <input
                    type="number"
                    min={0}
                    defaultValue={drop.precio}
                    onBlur={(e) => {
                      const valor = Number(e.target.value);
                      if (Number.isFinite(valor) && valor !== drop.precio) {
                        actualizar(drop.id, { precio: valor });
                      }
                    }}
                    className="w-24 rounded-lg border border-border bg-surface px-2 py-1 text-foreground"
                  />
                </label>
                <label className="flex items-center gap-1">
                  Disponibles
                  <input
                    type="number"
                    min={0}
                    defaultValue={drop.unidadesDisponibles}
                    onBlur={(e) => {
                      const valor = Number(e.target.value);
                      if (Number.isFinite(valor) && valor !== drop.unidadesDisponibles) {
                        actualizar(drop.id, { unidadesDisponibles: valor });
                      }
                    }}
                    className="w-20 rounded-lg border border-border bg-surface px-2 py-1 text-foreground"
                  />
                </label>
                <span>Vendidas: {drop.unidadesVendidas}</span>
                <label className="flex items-center gap-1">
                  Lanzamiento
                  <input
                    type="datetime-local"
                    defaultValue={aInputDatetimeLocal(drop.fechaLanzamiento)}
                    onBlur={(e) => {
                      if (!e.target.value) return;
                      const iso = new Date(e.target.value).toISOString();
                      if (iso !== new Date(drop.fechaLanzamiento).toISOString()) {
                        actualizar(drop.id, { fechaLanzamiento: iso });
                      }
                    }}
                    className="rounded-lg border border-border bg-surface px-2 py-1 text-foreground"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-start gap-2">
              <button
                type="button"
                disabled={accionando === drop.id}
                onClick={() => actualizar(drop.id, { activo: !drop.activo })}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                  drop.activo ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {drop.activo ? <Power size={14} aria-hidden /> : <PowerOff size={14} aria-hidden />}
                {drop.activo ? "Activo" : "Inactivo"}
              </button>
              <button
                type="button"
                disabled={accionando === drop.id}
                onClick={() => eliminar(drop.id)}
                className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden />
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {drops.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay drops creados.</p>}
      </div>
    </div>
  );
}
