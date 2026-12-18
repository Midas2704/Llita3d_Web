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
      <Link href="/admin/taller" className="text-sm text-primary hover:underline">
        ← Taller
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{orden.productoNombre}</h1>
          <p className="text-sm text-muted-foreground">
            {orden.pedidoReferencia ? `${orden.pedidoReferencia} · ` : ""}
            {orden.cantidad} unidades
          </p>
        </div>
        <span className="inline-block rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
          {ETIQUETAS_ESTADO_TALLER[orden.estado]}
        </span>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-border p-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Impresora</dt>
          <dd className="font-semibold">{orden.impresora ?? "Sin asignar"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Material</dt>
          <dd className="font-semibold">{orden.materialUsado ?? "Sin registrar"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Gramos usados</dt>
          <dd className="font-semibold">{orden.gramosUsados != null ? `${orden.gramosUsados} g` : "—"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Creada</dt>
          <dd className="font-semibold">{new Date(orden.creadoEn).toLocaleDateString("es-CL")}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Entrega estimada</dt>
          <dd className="font-semibold">
            {orden.fechaEntregaEstimada ? new Date(orden.fechaEntregaEstimada).toLocaleDateString("es-CL") : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Tiempo estimado</dt>
          <dd className="font-semibold">
            {orden.tiempoEstimadoHoras != null ? `${orden.tiempoEstimadoHoras} h` : "—"}
          </dd>
        </div>
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Seguimiento</h2>
          <ol className="relative mt-4 ml-3 border-l border-border">
            {orden.historial.map((ev) => (
              <li key={`${ev.estado}-${ev.fecha}`} className="mb-6 ml-6 last:mb-0">
                <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-primary" />
                <p className="text-sm font-semibold">{ETIQUETAS_ESTADO_TALLER[ev.estado]}</p>
                <time className="text-xs text-muted-foreground">
                  {new Date(ev.fecha).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
                </time>
                {ev.nota && <p className="mt-1 text-sm text-muted-foreground">{ev.nota}</p>}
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
