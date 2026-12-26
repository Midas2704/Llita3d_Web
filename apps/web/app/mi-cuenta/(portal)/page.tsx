import Link from "next/link";
import { obtenerSesionCliente } from "@/lib/session";
import { listarPedidosDeCliente } from "@/lib/pedidos";
import { buscarClientePorEmail, obtenerMisReferidos } from "@/lib/clientes";
import EstadoBadge from "@/components/EstadoBadge";
import RevealGrid from "@/components/RevealGrid";
import CodigoReferido from "@/components/mi-cuenta/CodigoReferido";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi cuenta — Llita.3D" };

export default async function MiCuentaPage() {
  const sesion = await obtenerSesionCliente();
  const pedidos = sesion ? await listarPedidosDeCliente(sesion.email) : [];
  const cliente = sesion ? await buscarClientePorEmail(sesion.email) : undefined;
  const activos = pedidos.filter((p) => !["ENTREGADO", "CANCELADO"].includes(p.estado));
  const misReferidos = sesion ? await obtenerMisReferidos() : undefined;

  return (
    <div>
      <h1 className="text-2xl font-bold">Resumen</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {pedidos.length === 0
          ? "Todavía no tienes pedidos registrados."
          : `Tienes ${activos.length} pedido(s) en curso de un total de ${pedidos.length}.`}
      </p>

      {!!cliente?.descuentoEfectivoPct && cliente.descuentoEfectivoPct > 0 && (
        <p className="mt-3 inline-block rounded-lg bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
          {cliente.tier ? `Eres cliente ${cliente.tier.nombre}: ` : "Tienes un descuento especial: "}
          {cliente.descuentoEfectivoPct}% de descuento en la tienda.
        </p>
      )}

      {pedidos.length === 0 ? (
        <Link
          href="/cotizar"
          className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          Pide tu primera cotización
        </Link>
      ) : (
        <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2">
          {pedidos.slice(0, 4).map((p) => (
            <Link
              key={p.id}
              href={`/mi-cuenta/pedidos/${p.id}`}
              className="block rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/20"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{p.productoNombre}</p>
                  <p className="text-xs text-muted-foreground">{p.referencia}</p>
                </div>
                <EstadoBadge estado={p.estado} />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{p.cantidad} unidades</p>
            </Link>
          ))}
        </RevealGrid>
      )}

      {pedidos.length > 4 && (
        <Link href="/mi-cuenta/pedidos" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          Ver todos mis pedidos →
        </Link>
      )}

      {misReferidos && <CodigoReferido datos={misReferidos} />}
    </div>
  );
}
