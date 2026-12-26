"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EstadoBadge from "@/components/EstadoBadge";
import EtiquetaChip from "@/components/EtiquetaChip";
import PrioridadBadge from "@/components/PrioridadBadge";
import RevealGrid from "@/components/RevealGrid";
import type { Pedido } from "@/lib/estados";

type OrdenPor = "fecha_desc" | "fecha_asc" | "prioridad_desc";

const ETIQUETAS_ORDEN: Record<OrdenPor, string> = {
  fecha_desc: "Más recientes primero",
  fecha_asc: "Más antiguos primero",
  prioridad_desc: "Más urgentes primero",
};

export default function PedidosAdminLista({ pedidosIniciales }: { pedidosIniciales: Pedido[] }) {
  const router = useRouter();
  const [pedidos, setPedidos] = useState(pedidosIniciales);
  const [orden, setOrden] = useState<OrdenPor>("fecha_desc");
  const [cambiando, setCambiando] = useState<string | null>(null);

  const ordenados = useMemo(() => {
    const copia = [...pedidos];
    if (orden === "fecha_asc") {
      copia.sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
    } else if (orden === "prioridad_desc") {
      copia.sort((a, b) => b.prioridad - a.prioridad || a.creadoEn.localeCompare(b.creadoEn));
    } else {
      copia.sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
    }
    return copia;
  }, [pedidos, orden]);

  // Fechas (solo día) que se repiten entre pedidos: para el tooltip de
  // "ordenados por prioridad" cuando hay más de un pedido para el mismo día.
  const fechasRepetidas = useMemo(() => {
    const conteo = new Map<string, number>();
    for (const p of pedidos) {
      const dia = p.creadoEn.slice(0, 10);
      conteo.set(dia, (conteo.get(dia) ?? 0) + 1);
    }
    return new Set([...conteo.entries()].filter(([, n]) => n > 1).map(([dia]) => dia));
  }, [pedidos]);

  async function cambiarPrioridad(id: string, prioridad: number) {
    setCambiando(id);
    try {
      const res = await fetch(`/api/admin/pedidos/${id}/prioridad`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prioridad }),
      });
      const data = await res.json();
      if (res.ok) {
        setPedidos((prev) => prev.map((p) => (p.id === id ? data.pedido : p)));
        router.refresh();
      }
    } finally {
      setCambiando(null);
    }
  }

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="text-sm text-muted-foreground" htmlFor="orden-pedidos">
          Ordenar por
        </label>
        <select
          id="orden-pedidos"
          value={orden}
          onChange={(e) => setOrden(e.target.value as OrdenPor)}
          className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
        >
          {Object.entries(ETIQUETAS_ORDEN).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
      </div>

      <RevealGrid className="mt-6 grid gap-4">
        {ordenados.map((p) => {
          const dia = p.creadoEn.slice(0, 10);
          const mismaFecha = fechasRepetidas.has(dia);
          return (
            <Link
              key={p.id}
              href={`/admin/pedidos/${p.id}`}
              title={mismaFecha ? "2 pedidos para misma fecha — ordenados por prioridad" : undefined}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/20"
            >
              <div>
                <p className="font-semibold">{p.productoNombre}</p>
                <p className="text-xs text-muted-foreground">
                  {p.referencia} · {p.clienteEmail} · {p.cantidad} unidades
                </p>
                {(p.etiquetas ?? []).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.etiquetas!.map((etiqueta) => (
                      <EtiquetaChip key={etiqueta} etiqueta={etiqueta} />
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <PrioridadBadge
                  prioridad={p.prioridad}
                  deshabilitado={cambiando === p.id}
                  onCambiar={(nueva) => cambiarPrioridad(p.id, nueva)}
                />
                <EstadoBadge estado={p.estado} />
              </div>
            </Link>
          );
        })}
      </RevealGrid>
    </div>
  );
}
