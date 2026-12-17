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
      <h1 className="text-2xl font-bold">Logística y envíos</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Pedidos listos para despacho o ya despachados. {relevantes.length} pedido(s).
      </p>

      <div className="mt-6 overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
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
                <tr key={pedido.id} className="border-t border-neutral-200 dark:border-neutral-800">
                  <td className="px-4 py-3">
                    <Link href={`/admin/logistica/${pedido.id}`} className="font-semibold text-sky-600 hover:underline">
                      {pedido.referencia}
                    </Link>
                    <p className="text-xs text-neutral-500">{pedido.productoNombre}</p>
                  </td>
                  <td className="px-4 py-3">{envio?.transportista ?? "Sin asignar"}</td>
                  <td className="px-4 py-3">{envio?.tracking ?? "—"}</td>
                  <td className="px-4 py-3">
                    {envio ? (
                      <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                        {ETIQUETAS_ESTADO_ENVIO[envio.estado]}
                      </span>
                    ) : (
                      <span className="text-neutral-400">Sin envío</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {relevantes.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-neutral-400">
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
