"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Save, Trash2, Upload, UserPlus } from "lucide-react";
import { urlFotoMiembro, type MiembroEquipo, type PaginaNosotros } from "@/lib/nosotrosCliente";

type EstadoGuardado = { tipo: "idle" } | { tipo: "ok" } | { tipo: "error"; mensaje: string };

export default function NosotrosAdminPanel({
  paginaInicial,
  equipoInicial,
}: {
  paginaInicial: PaginaNosotros;
  equipoInicial: MiembroEquipo[];
}) {
  const router = useRouter();
  const [pagina, setPagina] = useState(paginaInicial);
  const [equipo, setEquipo] = useState(equipoInicial);
  const [guardandoPagina, setGuardandoPagina] = useState(false);
  const [estadoPagina, setEstadoPagina] = useState<EstadoGuardado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [estadoCrear, setEstadoCrear] = useState<EstadoGuardado>({ tipo: "idle" });
  const [accionando, setAccionando] = useState<string | null>(null);

  async function guardarPagina(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setGuardandoPagina(true);
    setEstadoPagina({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/nosotros", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intro: formData.get("intro"),
          mision: formData.get("mision"),
          porQueImpresion3d: formData.get("porQueImpresion3d"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstadoPagina({ tipo: "error", mensaje: data.error ?? "No se pudo guardar." });
        return;
      }
      setPagina(data.pagina);
      setEstadoPagina({ tipo: "ok" });
      router.refresh();
    } finally {
      setGuardandoPagina(false);
    }
  }

  async function crearMiembro(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    const visibleInput = formulario.elements.namedItem("visible") as HTMLInputElement | null;
    formData.set("visible", String(visibleInput?.checked ?? true));
    const fotoInput = formulario.elements.namedItem("foto") as HTMLInputElement | null;
    if (!fotoInput?.files?.length) formData.delete("foto");
    setCreando(true);
    setEstadoCrear({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/nosotros/miembros", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setEstadoCrear({ tipo: "error", mensaje: data.error ?? "No se pudo agregar al integrante." });
        return;
      }
      setEquipo((prev) => [...prev, data.miembro].sort((a, b) => a.orden - b.orden));
      formulario.reset();
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizarMiembro(id: string, datos: Partial<MiembroEquipo>) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/nosotros/miembros/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setEquipo((prev) => prev.map((m) => (m.id === id ? data.miembro : m)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminarMiembro(id: string) {
    if (!confirm("¿Eliminar a este integrante del equipo? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/nosotros/miembros/${id}`, { method: "DELETE" });
      if (res.ok) {
        setEquipo((prev) => prev.filter((m) => m.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function reemplazarFoto(id: string, archivo: File) {
    setAccionando(id);
    try {
      const formData = new FormData();
      formData.append("foto", archivo);
      const res = await fetch(`/api/admin/nosotros/miembros/${id}/foto`, { method: "PUT", body: formData });
      const data = await res.json();
      if (res.ok) {
        setEquipo((prev) => prev.map((m) => (m.id === id ? data.miembro : m)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= equipo.length) return;

    const copia = [...equipo];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];
    setEquipo(copia);

    const items = copia.map((m, i) => ({ id: m.id, orden: i }));
    setAccionando(copia[idx].id);
    try {
      const res = await fetch("/api/admin/nosotros/miembros/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setEquipo(data.equipo);
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <form onSubmit={guardarPagina} className="mt-6 grid gap-4 rounded-xl border border-border p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Textos de la página
        </h2>
        <label className="text-sm">
          Introducción (bajo el título)
          <textarea
            name="intro"
            defaultValue={pagina.intro}
            rows={3}
            maxLength={4000}
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Nuestra misión
          <textarea
            name="mision"
            defaultValue={pagina.mision}
            rows={3}
            maxLength={4000}
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          ¿Por qué impresión 3D?
          <textarea
            name="porQueImpresion3d"
            defaultValue={pagina.porQueImpresion3d}
            rows={3}
            maxLength={4000}
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        {estadoPagina.tipo === "error" && <p className="text-sm text-destructive">{estadoPagina.mensaje}</p>}
        {estadoPagina.tipo === "ok" && <p className="text-sm text-primary">Guardado.</p>}
        <div>
          <button
            type="submit"
            disabled={guardandoPagina}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <Save size={16} aria-hidden />
            {guardandoPagina ? "Guardando..." : "Guardar textos"}
          </button>
        </div>
      </form>

      <form onSubmit={crearMiembro} className="mt-8 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Agregar integrante
          </h2>
        </div>
        <label className="text-sm">
          Nombre
          <input
            name="nombre"
            required
            maxLength={120}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Cargo
          <input
            name="cargo"
            maxLength={120}
            placeholder="Ej: Diseño y producción"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Descripción
          <textarea
            name="descripcion"
            maxLength={2000}
            rows={2}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Foto (JPG, PNG o WEBP, máx. 8 MB, opcional)
          <input
            type="file"
            name="foto"
            accept="image/jpeg,image/png,image/webp"
            className="mt-1 w-full text-sm"
          />
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="visible" value="true" defaultChecked className="h-4 w-4" />
          Visible en la web pública
        </label>
        {estadoCrear.tipo === "error" && (
          <p className="text-sm text-destructive sm:col-span-2">{estadoCrear.mensaje}</p>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <UserPlus size={16} aria-hidden />
            {creando ? "Agregando..." : "Agregar integrante"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {equipo.map((miembro, idx) => (
          <div key={miembro.id} className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row">
            {miembro.fotoUrl ? (
              <img
                src={urlFotoMiembro(miembro.fotoUrl)}
                alt={miembro.nombre}
                className="h-32 w-full rounded-lg bg-background object-contain sm:w-32"
              />
            ) : (
              <div className="flex h-32 w-full items-center justify-center rounded-lg bg-surface text-xs text-muted-foreground sm:w-32">
                Sin foto
              </div>
            )}
            <div className="flex-1">
              <input
                defaultValue={miembro.nombre}
                onBlur={(e) => {
                  if (e.target.value.trim() && e.target.value !== miembro.nombre) {
                    actualizarMiembro(miembro.id, { nombre: e.target.value.trim() });
                  }
                }}
                className="min-w-0 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                aria-label="Nombre"
              />
              <input
                defaultValue={miembro.cargo}
                onBlur={(e) => {
                  if (e.target.value !== miembro.cargo) {
                    actualizarMiembro(miembro.id, { cargo: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xs text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                aria-label="Cargo"
              />
              <textarea
                defaultValue={miembro.descripcion}
                rows={2}
                onBlur={(e) => {
                  if (e.target.value !== miembro.descripcion) {
                    actualizarMiembro(miembro.id, { descripcion: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                aria-label="Descripción"
              />

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={accionando === miembro.id}
                  onClick={() => actualizarMiembro(miembro.id, { visible: !miembro.visible })}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                    miembro.visible ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                  }`}
                >
                  {miembro.visible ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                  {miembro.visible ? "Visible" : "Oculto"}
                </button>

                <button
                  type="button"
                  disabled={idx === 0 || accionando === miembro.id}
                  onClick={() => mover(idx, "arriba")}
                  className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                  aria-label="Mover arriba"
                >
                  <ArrowUp size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={idx === equipo.length - 1 || accionando === miembro.id}
                  onClick={() => mover(idx, "abajo")}
                  className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                  aria-label="Mover abajo"
                >
                  <ArrowDown size={14} aria-hidden />
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
                  <Upload size={14} aria-hidden />
                  {miembro.fotoUrl ? "Cambiar foto" : "Subir foto"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const archivo = e.target.files?.[0];
                      if (archivo) reemplazarFoto(miembro.id, archivo);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={accionando === miembro.id}
                  onClick={() => eliminarMiembro(miembro.id)}
                  className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                >
                  <Trash2 size={14} aria-hidden />
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        ))}
        {equipo.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Todavía no hay integrantes agregados. Si no hay ninguno visible, la sección de equipo no se
            muestra en la web pública.
          </p>
        )}
      </div>
    </div>
  );
}
