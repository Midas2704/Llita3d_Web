import Link from "next/link";
import { listarPedidos } from "@/lib/pedidos";
import { listarEnvios, ETIQUETAS_ESTADO_ENVIO } from "@/lib/logistica";

export const dynamic = "force-dynamic";
export const metadata = { title: "Logística — Llita.3D" };

export default async function LogisticaAdminPage() {
  const [pedidos, envios] = await Promise.all([listarPedidos(), listarEnvios()]);

  // Solo interesan a Logística los pedidos que ya llegaron a producción
  // terminada (LISTO) o que siguen adelante (ENTREGADO), más cualquiera que ya
  // tenga un envío registrado aunque haya cambiado de estado después.
  const idsConEnvio = new Set(envios.map((e) => e.pedidoId));
  const relevantes = pedidos
    .filter((p) => ["LISTO", "ENTREGADO"].includes(p.estado) || idsConEnvio.has(p.id))
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Logística y envíos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pedidos listos para despacho o ya despachados. {relevantes.length} pedido(s).
          </p>
        </div>
        <Link
          href="/admin/logistica/tarifas"
          className="shrink-0 rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
        >
          Tarifas de envío
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Pedido</th>
              <th className="px-4 py-3">Transportista</th>
              <th className="px-4 py-3">Tracking</th>
              <th className="px-4 py-3">Estado envío</th>
            </tr>
          </thead>
          <tbody>
            {relevantes.map((pedido) => {
              const envio = envios.find((e) => e.pedidoId === pedido.id);
              return (
                <tr key={pedido.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <Link href={`/admin/logistica/${pedido.id}`} className="font-semibold text-primary hover:underline">
                      {pedido.referencia}
                    </Link>
                    <p className="text-xs text-muted-foreground">{pedido.productoNombre}</p>
                  </td>
                  <td className="px-4 py-3">{envio?.transportista ?? "Sin asignar"}</td>
                  <td className="px-4 py-3">{envio?.tracking ?? "—"}</td>
                  <td className="px-4 py-3">
                    {envio ? (
                      <span className="inline-block rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                        {ETIQUETAS_ESTADO_ENVIO[envio.estado]}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Sin envío</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {relevantes.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  Aún no hay pedidos listos para despacho.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
