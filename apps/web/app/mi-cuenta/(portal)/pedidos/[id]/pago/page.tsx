import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerSesionCliente } from "@/lib/session";
import { obtenerPedido } from "@/lib/pedidos";
import PagoInfo from "@/components/PagoInfo";
import CheckoutForm from "@/components/mi-cuenta/CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pagar pedido — Llita.3D" };

type Params = { params: { id: string }; searchParams?: { mp_estado?: string } };

const MENSAJE_MP_ESTADO: Record<string, string> = {
  exito: "Mercado Pago confirmó tu pago. Puede tardar unos segundos en reflejarse aquí.",
  pendiente: "Tu pago en Mercado Pago está pendiente de aprobación.",
  error: "Mercado Pago no pudo procesar tu pago. Puedes intentar con otro método.",
};

export default async function PagoPedidoPage({ params, searchParams }: Params) {
  const sesion = await obtenerSesionCliente();
  const pedido = await obtenerPedido(params.id);

  if (!pedido || !sesion || pedido.clienteEmail.toLowerCase() !== sesion.email.toLowerCase()) {
    notFound();
  }

  // Pedidos personalizados pagan en 2 etapas (ver /admin/configuracion/pagos):
  // el adelanto se paga con la cotización recién aprobada (COTIZADO) y el
  // saldo recién al recibir el producto (ENTREGADO). La tienda (origen
  // TIENDA) paga 100% de una vez, siempre en COTIZADO. Si Jefa ya registró
  // un pago manual que cubre lo que tocaba en esta etapa, no hay nada que
  // pagar en línea todavía (saldoPendiente llega en 0 o ya se movió a la
  // siguiente etapa).
  const tienePagoPendienteEnEstaEtapa = pedido.saldoPendiente != null && pedido.saldoPendiente > 0;
  // Un pedido con plan de cuotas (ver /admin/configuracion/pagos) se puede
  // seguir pagando cuota por cuota en cualquier estado "en curso" (no solo
  // en COTIZADO/ENTREGADO como el flujo normal de adelanto/saldo).
  const tienePlanCuotas = (pedido.cuotas?.length ?? 0) > 0;
  const ESTADOS_SIN_PAGO_POSIBLE = ["SOLICITADO", "EN_COTIZACION", "RECHAZADO", "CANCELADO"];
  const puedeIniciarPago =
    tienePagoPendienteEnEstaEtapa &&
    (tienePlanCuotas
      ? !ESTADOS_SIN_PAGO_POSIBLE.includes(pedido.estado)
      : pedido.estado === "COTIZADO" || (pedido.estado === "ENTREGADO" && pedido.origen === "PERSONALIZADO"));
  const pagoPendiente = pedido.estado === "PENDIENTE_PAGO" && pedido.pago;
  const pagoConfirmado =
    (pedido.estado === "PAGADO" || pedido.estado === "PAGADO_PARCIALMENTE" || pedido.estado === "PAGADO_COMPLETO") &&
    pedido.pago;

  if (!puedeIniciarPago && !pagoPendiente && !pagoConfirmado) {
    notFound();
  }

  return (
    <div>
      <Link href={`/mi-cuenta/pedidos/${pedido.id}`} className="text-sm text-primary hover:underline">
        ← Volver al pedido
      </Link>

      <h1 className="mt-4 text-2xl font-bold">Pagar pedido</h1>
      <p className="mt-1 text-sm text-muted-foreground">{pedido.referencia}</p>

      {searchParams?.mp_estado && MENSAJE_MP_ESTADO[searchParams.mp_estado] && (
        <p className="mt-4 rounded-lg bg-surface-elevated p-3 text-sm">
          {MENSAJE_MP_ESTADO[searchParams.mp_estado]}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-border p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Producto</dt>
          <dd className="font-semibold">{pedido.productoNombre}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Cantidad</dt>
          <dd className="font-semibold">{pedido.cantidad} unidades</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total a pagar</dt>
          <dd className="font-semibold">
            {pedido.total != null ? `$${pedido.total.toLocaleString("es-CL")}` : "Por cotizar"}
          </dd>
        </div>
      </dl>

      {Boolean(pedido.recargoDinamicoPct) && (
        <p className="mt-3 rounded-lg bg-surface-elevated p-3 text-sm text-foreground/90">
          Este total incluye un recargo dinámico de +{pedido.recargoDinamicoPct}%
          {pedido.recargoDinamicoDetalle ? `: ${pedido.recargoDinamicoDetalle}` : "."}
        </p>
      )}

      {puedeIniciarPago && pedido.estado === "ENTREGADO" && (
        <p className="mt-4 rounded-lg bg-surface-elevated p-3 text-sm">
          Ya recibiste tu pedido. Ahora toca pagar el saldo restante.
        </p>
      )}

      {puedeIniciarPago && <CheckoutForm pedido={pedido} />}

      {puedeIniciarPago && pedido.origen === "PERSONALIZADO" && (
        <p className="mt-3 text-xs text-muted-foreground">
          <Link href="/condiciones-de-pago" className="hover:underline">
            Ver condiciones de pago
          </Link>
        </p>
      )}

      {pedido.pago && (pagoPendiente || pagoConfirmado) && (
        <div className="mt-4">
          <PagoInfo pago={pedido.pago} />
          {pagoPendiente && (
            <p className="mt-3 text-sm text-muted-foreground">
              Una vez que recibamos tu comprobante, confirmaremos el pago
              {pedido.pago.tipo === "SALDO"
                ? " y tu pedido quedará pagado por completo."
                : " y tu pedido pasará a producción."}
            </p>
          )}
          {pedido.estado === "PAGADO_PARCIALMENTE" && (
            <p className="mt-3 text-sm text-muted-foreground">
              Pagaste el adelanto. El saldo restante se paga cuando recibas tu pedido.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
