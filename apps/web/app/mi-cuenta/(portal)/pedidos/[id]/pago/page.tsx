import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerSesionCliente } from "@/lib/session";
import { obtenerPedido } from "@/lib/pedidos";
import PagoInfo from "@/components/PagoInfo";
import CheckoutForm from "@/components/mi-cuenta/CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pagar pedido — Llita.3D" };

type Params = { params: { id: string } };

export default async function PagoPedidoPage({ params }: Params) {
  const sesion = await obtenerSesionCliente();
  const pedido = await obtenerPedido(params.id);

  if (!pedido || !sesion || pedido.clienteEmail.toLowerCase() !== sesion.email.toLowerCase()) {
    notFound();
  }

  const puedeIniciarPago = pedido.estado === "COTIZADO";
  const pagoPendiente = pedido.estado === "PENDIENTE_PAGO" && pedido.pago;
  const pagoConfirmado = pedido.estado === "PAGADO" && pedido.pago;

  if (!puedeIniciarPago && !pagoPendiente && !pagoConfirmado) {
    notFound();
  }

  return (
    <div>
      <Link href={`/mi-cuenta/pedidos/${pedido.id}`} className="text-sm text-sky-600 hover:underline">
        ← Volver al pedido
      </Link>

      <h1 className="mt-4 text-2xl font-bold">Pagar pedido</h1>
      <p className="mt-1 text-sm text-neutral-500">{pedido.referencia}</p>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-3 dark:border-neutral-800">
        <div>
          <dt className="text-neutral-500">Producto</dt>
          <dd className="font-semibold">{pedido.productoNombre}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Cantidad</dt>
          <dd className="font-semibold">{pedido.cantidad} unidades</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Total a pagar</dt>
          <dd className="font-semibold">
            {pedido.total != null ? `$${pedido.total.toLocaleString("es-CL")}` : "Por cotizar"}
          </dd>
        </div>
      </dl>

      {puedeIniciarPago && <CheckoutForm pedido={pedido} />}

      {pedido.pago && (pagoPendiente || pagoConfirmado) && (
        <div className="mt-4">
          <PagoInfo pago={pedido.pago} />
          {pagoPendiente && (
            <p className="mt-3 text-sm text-neutral-500">
              Una vez que recibamos tu comprobante, confirmaremos el pago y tu pedido pasará a producción.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
