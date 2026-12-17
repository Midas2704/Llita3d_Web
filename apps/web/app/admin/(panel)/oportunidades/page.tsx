import Link from "next/link";
import { listarOportunidades, ETAPAS_OPORTUNIDAD, ETIQUETAS_ETAPA } from "@/lib/oportunidades";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oportunidades — CRM — Llita.3D" };

export default async function OportunidadesAdminPage() {
  const oportunidades = (await listarOportunidades()).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pipeline de oportunidades</h1>
          <p className="mt-1 text-sm text-neutral-500">{oportunidades.length} oportunidad(es) en total.</p>
        </div>
        <Link
          href="/admin/oportunidades/nuevo"
          className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
        >
          + Nueva oportunidad
        </Link>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {ETAPAS_OPORTUNIDAD.map((etapa) => {
          const delaEtapa = oportunidades.filter((o) => o.etapa === etapa);
          return (
            <div key={etapa} className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                {ETIQUETAS_ETAPA[etapa]} ({delaEtapa.length})
              </p>
              <div className="mt-3 space-y-2">
                {delaEtapa.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/oportunidades/${o.id}`}
                    className="block rounded-lg border border-neutral-200 bg-white p-3 text-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950"
                  >
                    <p className="font-semibold">{o.titulo}</p>
                    <p className="text-xs text-neutral-500">{o.clienteNombre}</p>
                    {o.valorEstimado != null && (
                      <p className="mt-1 text-xs font-medium text-sky-600">
                        ${o.valorEstimado.toLocaleString("es-CL")}
                      </p>
                    )}
                  </Link>
                ))}
                {delaEtapa.length === 0 && <p className="text-xs text-neutral-400">Sin oportunidades.</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
