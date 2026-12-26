import Link from "next/link";
import { notFound } from "next/navigation";
import { listarPedidos, obtenerPedido } from "@/lib/pedidos";
import { obtenerOrdenTallerDePedido } from "@/lib/taller";
import { Star } from "lucide-react";
import EstadoBadge from "@/components/EstadoBadge";
import PrioridadBadge from "@/components/PrioridadBadge";
import Timeline from "@/components/Timeline";
import PagoInfo from "@/components/PagoInfo";
import CuotasPedido from "@/components/CuotasPedido";
import CambiarEstadoForm from "@/components/admin/CambiarEstadoForm";
import ConfirmarPagoForm from "@/components/admin/ConfirmarPagoForm";
import RegistrarPagoManualForm from "@/components/admin/RegistrarPagoManualForm";
import CopiarLinkTracking from "@/components/admin/CopiarLinkTracking";
import EditorEtiquetas from "@/components/admin/EditorEtiquetas";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function PedidoAdminPage({ params }: Params) {
  const pedido = await obtenerPedido(params.id);
  if (!pedido) notFound();
  const ordenTaller = await obtenerOrdenTallerDePedido(pedido.id);
  const todos = await listarPedidos();
  const sugerenciasEtiquetas = Array.from(new Set(todos.flatMap((p) => p.etiquetas ?? []))).sort((a, b) =>
    a.localeCompare(b),
  );

  return (
    <div>
      <Link href="/admin/pedidos" className="text-sm text-primary hover:underline">
        ← Pedidos
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{pedido.productoNombre}</h1>
          <p className="text-sm text-muted-foreground">
            {pedido.referencia} · {pedido.clienteEmail}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <PrioridadBadge prioridad={pedido.prioridad} />
            <EstadoBadge estado={pedido.estado} />
          </div>
          <CopiarLinkTracking tokenTracking={pedido.tokenTracking} />
        </div>
      </div>

      {ordenTaller && (
        <p className="mt-3 text-sm text-muted-foreground">
          Orden de taller:{" "}
          <Link href={`/admin/taller/${ordenTaller.id}`} className="font-semibold text-primary hover:underline">
            ver en Taller →
          </Link>
        </p>
      )}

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
          <dt className="text-muted-foreground">Pagado / saldo</dt>
          <dd className="font-semibold">
            {pedido.total != null
              ? `$${pedido.totalPagado.toLocaleString("es-CL")} / $${(pedido.saldoPendiente ?? 0).toLocaleString("es-CL")}`
              : "—"}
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

      {(pedido.cuotas?.length ?? 0) > 0 && (
        <div className="mt-6">
          <CuotasPedido cuotas={pedido.cuotas ?? []} />
        </div>
      )}

      {(pedido.pagos.length > 0 || (pedido.saldoPendiente != null && pedido.saldoPendiente > 0)) && (
        <div className="mt-6 space-y-3">
          {pedido.pagos.map((pago) => (
            <PagoInfo key={pago.referencia} pago={pago} />
          ))}
          {pedido.estado === "PENDIENTE_PAGO" && <ConfirmarPagoForm pedido={pedido} />}
          <RegistrarPagoManualForm pedido={pedido} />
        </div>
      )}

      {pedido.calificacion && (
        <div className="mt-6 rounded-xl border border-border p-4">
          <h2 className="text-lg font-semibold">Calificación del cliente</h2>
          <div className="mt-2 flex gap-0.5 text-primary" aria-hidden>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={16}
                fill={i < pedido.calificacion!.estrellas ? "currentColor" : "none"}
                strokeWidth={1.5}
              />
            ))}
          </div>
          {pedido.calificacion.comentario && (
            <p className="mt-2 text-sm text-muted-foreground">“{pedido.calificacion.comentario}”</p>
          )}
        </div>
      )}

      <EditorEtiquetas pedido={pedido} sugerencias={sugerenciasEtiquetas} />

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
