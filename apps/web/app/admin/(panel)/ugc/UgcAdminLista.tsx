"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { urlImagenUgc, type FotoCliente } from "@/lib/ugcCliente";

export default function UgcAdminLista({ fotosIniciales }: { fotosIniciales: FotoCliente[] }) {
  const router = useRouter();
  const [fotos, setFotos] = useState(fotosIniciales);
  const [accionando, setAccionando] = useState<string | null>(null);

  async function actualizar(id: string, visible: boolean) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/ugc/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible }),
      });
      const data = await res.json();
      if (res.ok) {
        setFotos((prev) => prev.map((f) => (f.id === id ? data.foto : f)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  const pendientes = fotos.filter((f) => !f.visible);
  const aprobadas = fotos.filter((f) => f.visible);

  function Tarjeta({ foto }: { foto: FotoCliente }) {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <img
          src={urlImagenUgc(foto.fotoUrl)}
          alt={foto.descripcion || "Foto de cliente"}
          className="h-40 w-full bg-background object-cover"
        />
        <div className="p-3">
          <p className="text-sm font-semibold">{foto.clienteNombre ?? "Cliente"}</p>
          {foto.descripcion && <p className="mt-1 text-sm text-muted-foreground">{foto.descripcion}</p>}
          <div className="mt-3 flex gap-2">
            {foto.visible ? (
              <button
                type="button"
                onClick={() => actualizar(foto.id, false)}
                disabled={accionando === foto.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-60"
              >
                <X size={14} aria-hidden />
                Ocultar
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => actualizar(foto.id, true)}
                  disabled={accionando === foto.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Check size={14} aria-hidden />
                  Aprobar
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-10">
      <section>
        <h2 className="text-lg font-bold">Pendientes de revisión ({pendientes.length})</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pendientes.map((foto) => (
            <Tarjeta key={foto.id} foto={foto} />
          ))}
          {pendientes.length === 0 && (
            <p className="text-sm text-muted-foreground">No hay fotos pendientes.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold">Publicadas ({aprobadas.length})</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aprobadas.map((foto) => (
            <Tarjeta key={foto.id} foto={foto} />
          ))}
          {aprobadas.length === 0 && (
            <p className="text-sm text-muted-foreground">Todavía no hay fotos publicadas.</p>
          )}
        </div>
      </section>
    </div>
  );
}
