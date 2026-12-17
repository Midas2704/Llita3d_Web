import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerOportunidad, ETIQUETAS_ORIGEN } from "@/lib/oportunidades";
import EtapaBadge from "@/components/EtapaBadge";
import EtapaTimeline from "@/components/EtapaTimeline";
import MoverEtapaForm from "@/components/admin/MoverEtapaForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function OportunidadAdminPage({ params }: Params) {
  const oportunidad = await obtenerOportunidad(params.id);
  if (!oportunidad) notFound();

  return (
    <div>
      <Link href="/admin/oportunidades" className="text-sm text-sky-600 hover:underline">
        ← Oportunidades
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{oportunidad.titulo}</h1>
          <p className="text-sm text-neutral-500">
            {oportunidad.clienteNombre} · {oportunidad.clienteEmail} · {oportunidad.clienteTelefono}
          </p>
        </div>
        <EtapaBadge etapa={oportunidad.etapa} />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-3 dark:border-neutral-800">
        <div>
          <dt className="text-neutral-500">Valor estimado</dt>
          <dd className="font-semibold">
            {oportunidad.valorEstimado != null ? `$${oportunidad.valorEstimado.toLocaleString("es-CL")}` : "Por definir"}
          </dd>
        </div>
        <div>
          <dt className="text-neutral-500">Origen</dt>
          <dd className="font-semibold">{ETIQUETAS_ORIGEN[oportunidad.origen]}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Fecha de creación</dt>
          <dd className="font-semibold">{new Date(oportunidad.creadoEn).toLocaleDateString("es-CL")}</dd>
        </div>
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Seguimiento</h2>
          <div className="mt-4">
            <EtapaTimeline eventos={oportunidad.historial} />
          </div>
        </div>
        <div>
          <MoverEtapaForm oportunidad={oportunidad} />
        </div>
      </div>
    </div>
  );
}
