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
          <p className="mt-1 text-sm text-muted-foreground">
            Ingresos por pagos confirmados, gastos registrados manualmente y flujo de caja. Sin integración contable
            real ni emisión de DTE (pendiente RUT/razón social).
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/finanzas/export"
            className="rounded-full border border-border px-5 py-2 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
          >
            Exportar CSV
          </a>
          <Link
            href="/admin/finanzas/nuevo"
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            + Nuevo gasto
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border p-5">
          <p className="text-sm text-muted-foreground">Ingresos totales</p>
          <p className="mt-1 text-2xl font-bold text-success">{formatearMonto(totalIngresos)}</p>
        </div>
        <div className="rounded-xl border border-border p-5">
          <p className="text-sm text-muted-foreground">Gastos totales</p>
          <p className="mt-1 text-2xl font-bold text-destructive">{formatearMonto(totalGastos)}</p>
        </div>
        <div className="rounded-xl border border-border p-5">
          <p className="text-sm text-muted-foreground">Flujo de caja neto</p>
          <p className={`mt-1 text-2xl font-bold ${neto >= 0 ? "text-success" : "text-destructive"}`}>
            {formatearMonto(neto)}
          </p>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Flujo de caja por mes</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Mes</th>
              <th className="px-4 py-3">Ingresos</th>
              <th className="px-4 py-3">Gastos</th>
              <th className="px-4 py-3">Neto</th>
            </tr>
          </thead>
          <tbody>
            {flujoCaja.map((f) => (
              <tr key={f.mes} className="border-t border-border">
                <td className="px-4 py-3 font-semibold">{f.mes}</td>
                <td className="px-4 py-3 text-success">{formatearMonto(f.ingresos)}</td>
                <td className="px-4 py-3 text-destructive">{formatearMonto(f.gastos)}</td>
                <td className={`px-4 py-3 font-semibold ${f.neto >= 0 ? "text-success" : "text-destructive"}`}>
                  {formatearMonto(f.neto)}
                </td>
              </tr>
            ))}
            {flujoCaja.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  Sin movimientos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Gastos registrados</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Categoría</th>
              <th className="px-4 py-3">Descripción</th>
              <th className="px-4 py-3">Monto</th>
            </tr>
          </thead>
          <tbody>
            {gastosOrdenados.map((g) => (
              <tr key={g.id} className="border-t border-border">
                <td className="px-4 py-3">{new Date(g.fecha).toLocaleDateString("es-CL")}</td>
                <td className="px-4 py-3">{ETIQUETAS_CATEGORIA_GASTO[g.categoria]}</td>
                <td className="px-4 py-3">{g.descripcion}</td>
                <td className="px-4 py-3 font-semibold text-destructive">{formatearMonto(g.monto)}</td>
              </tr>
            ))}
            {gastosOrdenados.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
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
