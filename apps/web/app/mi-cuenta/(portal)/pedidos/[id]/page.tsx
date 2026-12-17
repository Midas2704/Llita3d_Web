import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerSesionCliente } from "@/lib/session";
import { obtenerPedido } from "@/lib/pedidos";
import { obtenerEnvioDePedido, ETIQUETAS_ESTADO_ENVIO } from "@/lib/logistica";
import EstadoBadge from "@/components/EstadoBadge";
import Timeline from "@/components/Timeline";
import PagoInfo from "@/components/PagoInfo";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function DetallePedidoPage({ params }: Params) {
  const sesion = await obtenerSesionCliente();
  const pedido = await obtenerPedido(params.id);

  if (!pedido || !sesion || pedido.clienteEmail.toLowerCase() !== sesion.email.toLowerCase()) {
    notFound();
  }

  const envio = await obtenerEnvioDePedido(pedido.id);

  return (
    <div>
      <Link href="/mi-cuenta/pedidos" className="text-sm text-sky-600 hover:underline">
        ← Mis pedidos
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{pedido.productoNombre}</h1>
          <p className="text-sm text-neutral-500">{pedido.referencia}</p>
        </div>
        <EstadoBadge estado={pedido.estado} />
      </div>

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

      {pedido.estado === "COTIZADO" && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950">
          <p className="text-sm font-medium text-sky-800 dark:text-sky-200">
            Tu cotización fue aprobada. Ya puedes proceder al pago.
          </p>
          <Link
            href={`/mi-cuenta/pedidos/${pedido.id}/pago`}
            className="shrink-0 rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
          >
            Pagar ahora
          </Link>
        </div>
      )}

      {pedido.pago && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">Pago</h2>
          <div className="mt-4">
            <PagoInfo pago={pedido.pago} />
          </div>
        </div>
      )}

      {envio && (
        <div className="mt-6 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
          <h2 className="text-lg font-semibold">Envío</h2>
          <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-neutral-500">Estado</dt>
              <dd className="font-semibold">{ETIQUETAS_ESTADO_ENVIO[envio.estado]}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Transportista</dt>
              <dd className="font-semibold">{envio.transportista ?? "Sin asignar"}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Tracking</dt>
              <dd className="font-semibold">{envio.tracking ?? "—"}</dd>
            </div>
          </dl>
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Seguimiento</h2>
      <div className="mt-4">
        <Timeline eventos={pedido.historial} />
      </div>
    </div>
  );
}
