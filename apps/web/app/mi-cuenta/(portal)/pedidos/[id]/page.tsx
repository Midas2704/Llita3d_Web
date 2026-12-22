import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { obtenerSesionCliente } from "@/lib/session";
import { obtenerPedido } from "@/lib/pedidos";
import { obtenerEnvioDePedido, ETIQUETAS_ESTADO_ENVIO } from "@/lib/logistica";
import EstadoBadge from "@/components/EstadoBadge";
import Timeline from "@/components/Timeline";
import PagoInfo from "@/components/PagoInfo";
import CalificarPedido from "@/components/mi-cuenta/CalificarPedido";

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
      <Link href="/mi-cuenta/pedidos" className="text-sm text-primary hover:underline">
        ← Mis pedidos
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{pedido.productoNombre}</h1>
          <p className="text-sm text-muted-foreground">{pedido.referencia}</p>
        </div>
        <div className="flex items-center gap-3">
          <EstadoBadge estado={pedido.estado} />
          {pedido.estado === "ENTREGADO" && (
            <a
              href={`/api/mi-cuenta/pedidos/${pedido.id}/certificado`}
              download={`certificado-${pedido.referencia}.pdf`}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 px-3 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              <Download className="h-4 w-4" />
              Descargar certificado
            </a>
          )}
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-border p-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Cantidad</dt>
          <dd className="font-semibold">{pedido.cantidad} unidades</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total</dt>
          <dd className="font-semibold">
            {pedido.total != null ? `$${pedido.total.toLocaleString("es-CL")}` : "Por cotizar"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Fecha de solicitud</dt>
          <dd className="font-semibold">{new Date(pedido.creadoEn).toLocaleDateString("es-CL")}</dd>
        </div>
      </dl>

      {pedido.items && pedido.items.length > 1 && (
        <div className="mt-6 rounded-xl border border-border p-4">
          <h2 className="text-lg font-semibold">Productos de este pedido</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {pedido.items.map((item) => (
              <li key={item.productoSlug} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {item.productoNombre} <span className="text-muted-foreground">× {item.cantidad}</span>
                </span>
                <span className="font-semibold">${item.subtotal.toLocaleString("es-CL")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pedido.estado === "COTIZADO" && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-primary/30 bg-primary/10 p-4">
          <p className="text-sm font-medium text-primary">
            Tu cotización fue aprobada. Ya puedes proceder al pago
            {pedido.origen === "PERSONALIZADO" ? " del adelanto." : "."}
          </p>
          <Link
            href={`/mi-cuenta/pedidos/${pedido.id}/pago`}
            className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            Pagar ahora
          </Link>
        </div>
      )}

      {pedido.estado === "ENTREGADO" && pedido.origen === "PERSONALIZADO" && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-primary/30 bg-primary/10 p-4">
          <p className="text-sm font-medium text-primary">Falta pagar el saldo restante de tu pedido.</p>
          <Link
            href={`/mi-cuenta/pedidos/${pedido.id}/pago`}
            className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            Pagar saldo
          </Link>
        </div>
      )}

      {pedido.pagos.length > 0 && (
        <div className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold">Pago{pedido.pagos.length > 1 ? "s" : ""}</h2>
          {pedido.pagos.map((pago) => (
            <PagoInfo key={pago.referencia} pago={pago} />
          ))}
        </div>
      )}

      {envio && (
        <div className="mt-6 rounded-xl border border-border p-4">
          <h2 className="text-lg font-semibold">Envío</h2>
          <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Estado</dt>
              <dd className="font-semibold">{ETIQUETAS_ESTADO_ENVIO[envio.estado]}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Transportista</dt>
              <dd className="font-semibold">{envio.transportista ?? "Sin asignar"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tracking</dt>
              <dd className="font-semibold">{envio.tracking ?? "—"}</dd>
            </div>
          </dl>
        </div>
      )}

      <CalificarPedido pedido={pedido} />

      <h2 className="mt-8 text-lg font-semibold">Seguimiento</h2>
      <div className="mt-4">
        <Timeline eventos={pedido.historial} />
      </div>
    </div>
  );
}
