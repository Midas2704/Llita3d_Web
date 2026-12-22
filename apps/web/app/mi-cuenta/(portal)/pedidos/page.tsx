import Link from "next/link";
import { obtenerSesionCliente } from "@/lib/session";
import { listarPedidosDeCliente } from "@/lib/pedidos";
import EstadoBadge from "@/components/EstadoBadge";
import RevealGrid from "@/components/RevealGrid";
import PedirDeNuevoButton from "@/components/pedidos/PedirDeNuevoButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis pedidos — Llita.3D" };

export default async function MisPedidosPage() {
  const sesion = await obtenerSesionCliente();
  const pedidos = sesion ? await listarPedidosDeCliente(sesion.email) : [];

  return (
    <div>
      <h1 className="text-2xl font-bold">Mis pedidos</h1>
      <p className="mt-1 text-sm text-muted-foreground">Historial completo de tus solicitudes y pedidos.</p>

      {pedidos.length === 0 ? (
        <p className="mt-8 text-muted-foreground">Aún no tienes pedidos.</p>
      ) : (
        <RevealGrid className="mt-6 grid gap-4">
          {pedidos.map((p) => (
            <Link
              key={p.id}
              href={`/mi-cuenta/pedidos/${p.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/20"
            >
              <div>
                <p className="font-semibold">{p.productoNombre}</p>
                <p className="text-xs text-muted-foreground">
                  {p.referencia} · {p.cantidad} unidades · {new Date(p.creadoEn).toLocaleDateString("es-CL")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {p.total != null && (
                  <span className="text-sm font-semibold">${p.total.toLocaleString("es-CL")}</span>
                )}
                <EstadoBadge estado={p.estado} />
                {p.estado === "COTIZADO" && (
                  <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
                    Pagar ahora
                  </span>
                )}
                <PedirDeNuevoButton pedidoId={p.id} />
              </div>
            </Link>
          ))}
        </RevealGrid>
      )}
    </div>
  );
}
