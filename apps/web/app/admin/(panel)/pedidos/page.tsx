import { ClipboardList } from "lucide-react";
import { listarPedidos } from "@/lib/pedidos";
import EmptyState from "@/components/EmptyState";
import PedidosAdminLista from "./PedidosAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedidos — Panel admin — Llita.3D" };

export default async function PedidosAdminPage() {
  const pedidos = await listarPedidos();

  return (
    <div>
      <h1 className="text-2xl font-bold">Pedidos</h1>
      <p className="mt-1 text-sm text-muted-foreground">{pedidos.length} pedido(s) en total.</p>

      {pedidos.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Todavía no hay pedidos"
          description="Cuando un cliente cotice y confirme un pedido, aparecerá aquí."
          className="mt-6"
        />
      ) : (
        <PedidosAdminLista pedidosIniciales={pedidos} />
      )}
    </div>
  );
}
