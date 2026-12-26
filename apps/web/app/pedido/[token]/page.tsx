import { notFound } from "next/navigation";
import { Package, Truck } from "lucide-react";
import { obtenerPedidoPorToken } from "@/lib/pedidos";
import { ETIQUETAS_ESTADO_ENVIO, type EstadoEnvio } from "@/lib/estadosLogistica";
import EstadoBadge from "@/components/EstadoBadge";
import Timeline from "@/components/Timeline";

export const dynamic = "force-dynamic";

type Params = { params: { token: string } };

export async function generateMetadata() {
  return {
    title: "Seguimiento de pedido",
    robots: { index: false, follow: false },
  };
}

export default async function PedidoTrackingPage({ params }: Params) {
  const pedido = await obtenerPedidoPorToken(params.token);
  if (!pedido) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        <Package size={14} /> Seguimiento de pedido
      </span>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{pedido.productoNombre}</h1>
          <p className="text-sm text-muted-foreground">
            {pedido.referencia} · {pedido.cantidad} unidades
          </p>
        </div>
        <EstadoBadge estado={pedido.estado} />
      </div>

      {pedido.envio && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-border p-4 text-sm">
          <Truck size={18} className="mt-0.5 shrink-0 text-primary" />
          <div>
            <p className="font-semibold">{ETIQUETAS_ESTADO_ENVIO[pedido.envio.estado as EstadoEnvio]}</p>
            {pedido.envio.transportista && (
              <p className="text-muted-foreground">Transportista: {pedido.envio.transportista}</p>
            )}
            {pedido.envio.tracking && (
              <p className="text-muted-foreground">Número de seguimiento: {pedido.envio.tracking}</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-lg font-semibold">Historial</h2>
        <div className="mt-4">
          <Timeline eventos={pedido.historial} />
        </div>
      </div>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        ¿Tienes dudas sobre tu pedido? Escríbenos por WhatsApp o correo desde{" "}
        <a href="/contacto" className="text-primary hover:underline">
          Contacto
        </a>
        .
      </p>
    </div>
  );
}
