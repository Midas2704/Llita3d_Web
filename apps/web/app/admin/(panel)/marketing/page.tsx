import Link from "next/link";
import { listarCampanas, ETIQUETAS_CANAL_CAMPANA, ETIQUETAS_ESTADO_CAMPANA } from "@/lib/marketing";

export const dynamic = "force-dynamic";
export const metadata = { title: "Marketing — Llita.3D" };

const COLOR_ESTADO: Record<string, string> = {
  BORRADOR: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  ACTIVA: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  FINALIZADA: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
};

export default async function MarketingAdminPage() {
  const campanas = await listarCampanas();
  const ordenadas = [...campanas].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  const activas = campanas.filter((c) => c.estado === "ACTIVA").length;
  const totalAlcanzados = campanas.reduce((acc, c) => acc + c.clientesAlcanzados, 0);
  const totalConversiones = campanas.reduce((acc, c) => acc + c.conversiones, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Marketing</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Campañas de marketing y sus métricas básicas. Sin integración real con plataformas de anuncios: las
            métricas se registran a mano.
          </p>
        </div>
        <Link
          href="/admin/marketing/nuevo"
          className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
        >
          + Nueva campaña
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">Campañas activas</p>
          <p className="mt-1 text-2xl font-bold">{activas}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">Clientes alcanzados</p>
          <p className="mt-1 text-2xl font-bold">{totalAlcanzados.toLocaleString("es-CL")}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">Conversiones</p>
          <p className="mt-1 text-2xl font-bold">{totalConversiones}</p>
        </div>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
            <tr>
              <th className="px-4 py-3">Campaña</th>
              <th className="px-4 py-3">Canal</th>
              <th className="px-4 py-3">Vigencia</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Alcanzados</th>
              <th className="px-4 py-3">Conversiones</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((c) => (
              <tr key={c.id} className="border-t border-neutral-200 dark:border-neutral-800">
                <td className="px-4 py-3">
                  <Link href={`/admin/marketing/${c.id}`} className="font-semibold text-sky-600 hover:underline">
                    {c.nombre}
                  </Link>
                </td>
                <td className="px-4 py-3">{ETIQUETAS_CANAL_CAMPANA[c.canal]}</td>
                <td className="px-4 py-3 text-neutral-500">
                  {new Date(c.fechaInicio).toLocaleDateString("es-CL")}
                  {c.fechaFin ? ` – ${new Date(c.fechaFin).toLocaleDateString("es-CL")}` : ""}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COLOR_ESTADO[c.estado]}`}>
                    {ETIQUETAS_ESTADO_CAMPANA[c.estado]}
                  </span>
                </td>
                <td className="px-4 py-3">{c.clientesAlcanzados.toLocaleString("es-CL")}</td>
                <td className="px-4 py-3">{c.conversiones}</td>
              </tr>
            ))}
            {ordenadas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-neutral-400">
                  Sin campañas registradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
