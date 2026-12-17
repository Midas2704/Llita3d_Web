import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerOrdenTaller } from "@/lib/taller";
import { ETIQUETAS_ESTADO_TALLER } from "@/lib/estadosTaller";
import ActualizarOrdenTallerForm from "@/components/admin/ActualizarOrdenTallerForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function OrdenTallerAdminPage({ params }: Params) {
  const orden = await obtenerOrdenTaller(params.id);
  if (!orden) notFound();

  return (
    <div>
      <Link href="/admin/taller" className="text-sm text-sky-600 hover:underline">
        ← Taller
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{orden.productoNombre}</h1>
          <p className="text-sm text-neutral-500">
            {orden.pedidoReferencia ? `${orden.pedidoReferencia} · ` : ""}
            {orden.cantidad} unidades
          </p>
        </div>
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
          {ETIQUETAS_ESTADO_TALLER[orden.estado]}
        </span>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-4 dark:border-neutral-800">
        <div>
          <dt className="text-neutral-500">Impresora</dt>
          <dd className="font-semibold">{orden.impresora ?? "Sin asignar"}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Material</dt>
          <dd className="font-semibold">{orden.materialUsado ?? "Sin registrar"}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Gramos usados</dt>
          <dd className="font-semibold">{orden.gramosUsados != null ? `${orden.gramosUsados} g` : "—"}</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Creada</dt>
          <dd className="font-semibold">{new Date(orden.creadoEn).toLocaleDateString("es-CL")}</dd>
        </div>
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Seguimiento</h2>
          <ol className="relative mt-4 ml-3 border-l border-neutral-200 dark:border-neutral-800">
            {orden.historial.map((ev) => (
              <li key={`${ev.estado}-${ev.fecha}`} className="mb-6 ml-6 last:mb-0">
                <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-sky-600 dark:border-neutral-950" />
                <p className="text-sm font-semibold">{ETIQUETAS_ESTADO_TALLER[ev.estado]}</p>
                <time className="text-xs text-neutral-500">
                  {new Date(ev.fecha).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
                </time>
                {ev.nota && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{ev.nota}</p>}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <ActualizarOrdenTallerForm orden={orden} />
        </div>
      </div>
    </div>
  );
}
