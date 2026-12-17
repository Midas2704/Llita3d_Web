import Link from "next/link";
import { calcularFlujoCaja, listarGastos, listarIngresos, ETIQUETAS_CATEGORIA_GASTO } from "@/lib/finanzas";

export const dynamic = "force-dynamic";
export const metadata = { title: "Finanzas — Llita.3D" };

function formatearMonto(monto: number) {
  return `$${monto.toLocaleString("es-CL")}`;
}

export default async function FinanzasAdminPage() {
  const [flujoCaja, ingresos, gastos] = await Promise.all([
    calcularFlujoCaja(),
    listarIngresos(),
    listarGastos(),
  ]);

  const totalIngresos = ingresos.reduce((acc, i) => acc + i.monto, 0);
  const totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);
  const neto = totalIngresos - totalGastos;
  const gastosOrdenados = [...gastos].sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Finanzas</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Ingresos por pagos confirmados, gastos registrados manualmente y flujo de caja. Sin integración contable
            real ni emisión de DTE (pendiente RUT/razón social).
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/finanzas/export"
            className="rounded-full border border-neutral-300 px-5 py-2 text-sm font-semibold transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-neutral-700"
          >
            Exportar CSV
          </a>
          <Link
            href="/admin/finanzas/nuevo"
            className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
          >
            + Nuevo gasto
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">Ingresos totales</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{formatearMonto(totalIngresos)}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">Gastos totales</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{formatearMonto(totalGastos)}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <p className="text-sm text-neutral-500">Flujo de caja neto</p>
          <p className={`mt-1 text-2xl font-bold ${neto >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatearMonto(neto)}
          </p>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Flujo de caja por mes</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
            <tr>
              <th className="px-4 py-3">Mes</th>
              <th className="px-4 py-3">Ingresos</th>
              <th className="px-4 py-3">Gastos</th>
              <th className="px-4 py-3">Neto</th>
            </tr>
          </thead>
          <tbody>
            {flujoCaja.map((f) => (
              <tr key={f.mes} className="border-t border-neutral-200 dark:border-neutral-800">
                <td className="px-4 py-3 font-semibold">{f.mes}</td>
                <td className="px-4 py-3 text-emerald-600">{formatearMonto(f.ingresos)}</td>
                <td className="px-4 py-3 text-red-600">{formatearMonto(f.gastos)}</td>
                <td className={`px-4 py-3 font-semibold ${f.neto >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {formatearMonto(f.neto)}
                </td>
              </tr>
            ))}
            {flujoCaja.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-neutral-400">
                  Sin movimientos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Gastos registrados</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Categoría</th>
              <th className="px-4 py-3">Descripción</th>
              <th className="px-4 py-3">Monto</th>
            </tr>
          </thead>
          <tbody>
            {gastosOrdenados.map((g) => (
              <tr key={g.id} className="border-t border-neutral-200 dark:border-neutral-800">
                <td className="px-4 py-3">{new Date(g.fecha).toLocaleDateString("es-CL")}</td>
                <td className="px-4 py-3">{ETIQUETAS_CATEGORIA_GASTO[g.categoria]}</td>
                <td className="px-4 py-3">{g.descripcion}</td>
                <td className="px-4 py-3 font-semibold text-red-600">{formatearMonto(g.monto)}</td>
              </tr>
            ))}
            {gastosOrdenados.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-neutral-400">
                  Sin gastos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
