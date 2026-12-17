import Link from "next/link";
import { listarOrdenesTaller, ESTADOS_ORDEN_TALLER, ETIQUETAS_ESTADO_TALLER } from "@/lib/taller";

export const dynamic = "force-dynamic";
export const metadata = { title: "Taller — Llita.3D" };

export default async function TallerAdminPage() {
  const ordenes = (await listarOrdenesTaller()).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Órdenes de taller</h1>
          <p className="mt-1 text-sm text-neutral-500">{ordenes.length} orden(es) en total.</p>
        </div>
        <Link
          href="/admin/taller/nuevo"
          className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
        >
          + Nueva orden
        </Link>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {ESTADOS_ORDEN_TALLER.map((estado) => {
          const delEstado = ordenes.filter((o) => o.estado === estado);
          return (
            <div key={estado} className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                {ETIQUETAS_ESTADO_TALLER[estado]} ({delEstado.length})
              </p>
              <div className="mt-3 space-y-2">
                {delEstado.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/taller/${o.id}`}
                    className="block rounded-lg border border-neutral-200 bg-white p-3 text-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950"
                  >
                    <p className="font-semibold">{o.productoNombre}</p>
                    <p className="text-xs text-neutral-500">
                      {o.cantidad} unidades {o.pedidoReferencia ? `· ${o.pedidoReferencia}` : ""}
                    </p>
                    {o.impresora && <p className="mt-1 text-xs font-medium text-sky-600">{o.impresora}</p>}
                  </Link>
                ))}
                {delEstado.length === 0 && <p className="text-xs text-neutral-400">Sin órdenes.</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
