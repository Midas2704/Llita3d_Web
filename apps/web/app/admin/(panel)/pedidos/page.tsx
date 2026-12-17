import Link from "next/link";
import { listarPedidos } from "@/lib/pedidos";
import EstadoBadge from "@/components/EstadoBadge";
import RevealGrid from "@/components/RevealGrid";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos — Panel admin — Llita.3D" };

export default async function PedidosAdminPage() {
  const pedidos = (await listarPedidos()).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return (
    <div>
      <h1 className="text-2xl font-bold">Pedidos</h1>
      <p className="mt-1 text-sm text-neutral-500">{pedidos.length} pedido(s) en total.</p>

      <RevealGrid className="mt-6 grid gap-4">
        {pedidos.map((p) => (
          <Link
            key={p.id}
            href={`/admin/pedidos/${p.id}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-600/10 dark:border-neutral-800"
          >
            <div>
              <p className="font-semibold">{p.productoNombre}</p>
              <p className="text-xs text-neutral-500">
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
