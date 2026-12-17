import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerPedido } from "@/lib/pedidos";
import { obtenerOrdenTallerDePedido } from "@/lib/taller";
import EstadoBadge from "@/components/EstadoBadge";
import Timeline from "@/components/Timeline";
import PagoInfo from "@/components/PagoInfo";
import CambiarEstadoForm from "@/components/admin/CambiarEstadoForm";
import ConfirmarPagoForm from "@/components/admin/ConfirmarPagoForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function PedidoAdminPage({ params }: Params) {
  const pedido = await obtenerPedido(params.id);
  if (!pedido) notFound();
  const ordenTaller = await obtenerOrdenTallerDePedido(pedido.id);

  return (
    <div>
      <Link href="/admin/pedidos" className="text-sm text-sky-600 hover:underline">
        ← Pedidos
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{pedido.productoNombre}</h1>
          <p className="text-sm text-neutral-500">
            {pedido.referencia} · {pedido.clienteEmail}
          </p>
        </div>
        <EstadoBadge estado={pedido.estado} />
      </div>

      {ordenTaller && (
        <p className="mt-3 text-sm text-neutral-500">
          Orden de taller:{" "}
          <Link href={`/admin/taller/${ordenTaller.id}`} className="font-semibold text-sky-600 hover:underline">
            ver en Taller →
          </Link>
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-4 dark:border-neutral-800">
        <div>
          <dt className="text-neutral-500">Cantidad</dt>
          <dd className="font-semibold">{pedido.cantidad} unidades</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Total</dt>
          <dd className="font-semibold">
            {pedido.total != null ? `$${pedido.total.toLocaleString("es-CL")}` : "Por cotizar"}
          </dd>
        </div>
        <div>
          <dt className="text-neutral-500">Fecha de solicitud</dt>
          <dd className="font-semibold">{new Date(pedido.creadoEn).toLocaleDateString("es-CL")}</dd>
        </div>
      </dl>

      {pedido.pago && (
        <div className="mt-6">
          <PagoInfo pago={pedido.pago} />
          {pedido.estado === "PENDIENTE_PAGO" && <ConfirmarPagoForm pedido={pedido} />}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Seguimiento</h2>
          <div className="mt-4">
            <Timeline eventos={pedido.historial} />
          </div>
        </div>
        <div>
          <CambiarEstadoForm pedido={pedido} />
        </div>
      </div>
    </div>
  );
}
