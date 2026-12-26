import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { listarPedidos } from "@/lib/pedidos";
import EstadoBadge from "@/components/EstadoBadge";
import EtiquetaChip from "@/components/EtiquetaChip";
import RevealGrid from "@/components/RevealGrid";
import EmptyState from "@/components/EmptyState";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos — Panel admin — Llita.3D" };

export default async function PedidosAdminPage({
  searchParams,
}: {
  searchParams: { etiqueta?: string };
}) {
  const etiquetaActiva = searchParams.etiqueta?.trim() || null;
  const todos = (await listarPedidos()).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  const etiquetasDisponibles = Array.from(
    new Set(todos.flatMap((p) => p.etiquetas ?? [])),
  ).sort((a, b) => a.localeCompare(b));
  const pedidos = etiquetaActiva
    ? todos.filter((p) => (p.etiquetas ?? []).includes(etiquetaActiva))
    : todos;

  return (
    <div>
      <h1 className="text-2xl font-bold">Pedidos</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {pedidos.length} pedido(s) {etiquetaActiva ? `con la etiqueta "${etiquetaActiva}"` : "en total"}.
      </p>

      {etiquetasDisponibles.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href="/admin/pedidos"
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              !etiquetaActiva ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            Todas
          </Link>
          {etiquetasDisponibles.map((etiqueta) => (
            <Link
              key={etiqueta}
              href={`/admin/pedidos?etiqueta=${encodeURIComponent(etiqueta)}`}
              className={etiquetaActiva === etiqueta ? "ring-2 ring-primary rounded-full" : ""}
            >
              <EtiquetaChip etiqueta={etiqueta} />
            </Link>
          ))}
        </div>
      )}

      {pedidos.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="Todavía no hay pedidos"
          description="Cuando un cliente cotice y confirme un pedido, aparecerá aquí."
          className="mt-6"
        />
      )}

      <RevealGrid className="mt-6 grid gap-4">
        {pedidos.map((p) => (
          <Link
            key={p.id}
            href={`/admin/pedidos/${p.id}`}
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
            <EstadoBadge estado={p.estado} />
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
