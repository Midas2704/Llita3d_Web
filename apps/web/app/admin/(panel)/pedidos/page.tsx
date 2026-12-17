import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { listarPedidos } from "@/lib/pedidos";
import EstadoBadge from "@/components/EstadoBadge";
import RevealGrid from "@/components/RevealGrid";
import EmptyState from "@/components/EmptyState";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos — Panel admin — Llita.3D" };

export default async function PedidosAdminPage() {
  const pedidos = (await listarPedidos()).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return (
    <div>
      <h1 className="text-2xl font-bold">Pedidos</h1>
      <p className="mt-1 text-sm text-muted-foreground">{pedidos.length} pedido(s) en total.</p>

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
            </div>
            <EstadoBadge estado={p.estado} />
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
