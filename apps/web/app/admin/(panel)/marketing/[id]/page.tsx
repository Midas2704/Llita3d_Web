import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerCampana, ETIQUETAS_CANAL_CAMPANA, ETIQUETAS_ESTADO_CAMPANA } from "@/lib/marketing";
import CampanaMetricasForm from "@/components/admin/CampanaMetricasForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function CampanaAdminPage({ params }: Params) {
  const campana = await obtenerCampana(params.id);
  if (!campana) notFound();

  const tasaConversion = campana.clientesAlcanzados > 0 ? (campana.conversiones / campana.clientesAlcanzados) * 100 : 0;

  return (
    <div>
      <Link href="/admin/marketing" className="text-sm text-sky-600 hover:underline">
        ← Marketing
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{campana.nombre}</h1>
          <p className="text-sm text-neutral-500">
            {ETIQUETAS_CANAL_CAMPANA[campana.canal]} · {new Date(campana.fechaInicio).toLocaleDateString("es-CL")}
            {campana.fechaFin ? ` – ${new Date(campana.fechaFin).toLocaleDateString("es-CL")}` : ""}
          </p>
        </div>
        <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold dark:bg-neutral-800">
          {ETIQUETAS_ESTADO_CAMPANA[campana.estado]}
        </span>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-3 dark:border-neutral-800">
        <div>
          <dt className="text-neutral-500">Clientes alcanzados</dt>
          <dd className="font-semibold">{campana.clientesAlcanzados.toLocaleString("es-CL")}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Conversiones</dt>
          <dd className="font-semibold">{campana.conversiones}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Tasa de conversión</dt>
          <dd className="font-semibold">{tasaConversion.toFixed(1)}%</dd>
        </div>
      </dl>

      {campana.notas && (
        <p className="mt-4 rounded-xl border border-neutral-200 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
          {campana.notas}
        </p>
      )}

      <CampanaMetricasForm campana={campana} />
    </div>
  );
}
