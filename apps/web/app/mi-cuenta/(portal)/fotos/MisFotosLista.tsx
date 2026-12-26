"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Upload } from "lucide-react";
import { urlImagenUgc, type FotoCliente } from "@/lib/ugcCliente";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

export default function MisFotosLista({ fotosIniciales }: { fotosIniciales: FotoCliente[] }) {
  const router = useRouter();
  const [fotos, setFotos] = useState(fotosIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [subiendo, setSubiendo] = useState(false);
  const [eliminando, setEliminando] = useState<string | null>(null);

  async function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    setSubiendo(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/mi-cuenta/fotos", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo subir la foto." });
        return;
      }
      setFotos((prev) => [data.foto, ...prev]);
      formulario.reset();
      router.refresh();
    } finally {
      setSubiendo(false);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta foto?")) return;
    setEliminando(id);
    try {
      const res = await fetch(`/api/mi-cuenta/fotos/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFotos((prev) => prev.filter((f) => f.id !== id));
        router.refresh();
      }
    } finally {
      setEliminando(null);
    }
  }

  return (
    <div>
      <form
        onSubmit={subir}
        className="mt-6 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="text-sm font-medium" htmlFor="descripcion">
            Descripción (opcional)
          </label>
          <input
            id="descripcion"
            name="descripcion"
            maxLength={280}
            placeholder="Ej: mi llavero en la mochila del cole"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="foto">
            Foto (JPG, PNG o WEBP, máx. 8 MB)
          </label>
          <input
            id="foto"
            name="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="mt-1 w-full text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={subiendo}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Upload size={16} aria-hidden />
          {subiendo ? "Subiendo..." : "Subir foto"}
        </button>
      </form>

      {estado.tipo === "error" && <p className="mt-2 text-sm text-destructive">{estado.mensaje}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fotos.map((foto) => (
          <div key={foto.id} className="overflow-hidden rounded-xl border border-border bg-surface">
            <img
              src={urlImagenUgc(foto.fotoUrl)}
              alt={foto.descripcion || "Foto subida por el cliente"}
              className="h-40 w-full bg-background object-cover"
            />
            <div className="p-3">
              {foto.descripcion && <p className="text-sm">{foto.descripcion}</p>}
              <div className="mt-2 flex items-center justify-between">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    foto.visible ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {foto.visible ? "Publicada" : "Pendiente de revisión"}
                </span>
                <button
                  type="button"
                  onClick={() => eliminar(foto.id)}
                  disabled={eliminando === foto.id}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-destructive disabled:opacity-60"
                  aria-label="Eliminar foto"
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
            </div>
          </div>
        ))}
        {fotos.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no has subido ninguna foto.</p>
        )}
      </div>
    </div>
  );
}
