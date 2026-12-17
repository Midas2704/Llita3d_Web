import Link from "next/link";
import { listarInventario, stockBajo } from "@/lib/inventario";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario — Llita.3D" };

export default async function InventarioAdminPage() {
  const items = (await listarInventario()).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const conStockBajo = items.filter(stockBajo);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inventario de filamentos</h1>
          <p className="mt-1 text-sm text-neutral-500">{items.length} ítem(s) en total.</p>
        </div>
        <Link
          href="/admin/inventario/nuevo"
          className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
        >
          + Nuevo filamento
        </Link>
      </div>

      {conStockBajo.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
          <p className="font-semibold">⚠ Stock bajo en {conStockBajo.length} filamento(s)</p>
          <ul className="mt-1 list-inside list-disc">
            {conStockBajo.map((i) => (
              <li key={i.id}>
                {i.nombre} ({i.color}) — {i.cantidadGramos} g restantes
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
            <tr>
              <th className="px-4 py-3">Filamento</th>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Color</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Mínimo</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-neutral-200 dark:border-neutral-800">
                <td className="px-4 py-3">
                  <Link href={`/admin/inventario/${item.id}`} className="font-semibold text-sky-600 hover:underline">
                    {item.nombre}
                  </Link>
                </td>
                <td className="px-4 py-3">{item.material}</td>
                <td className="px-4 py-3">{item.color}</td>
                <td className={`px-4 py-3 font-semibold ${stockBajo(item) ? "text-amber-600" : ""}`}>
                  {item.cantidadGramos} g
                </td>
                <td className="px-4 py-3 text-neutral-500">{item.stockMinimoGramos} g</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-neutral-400">
                  Sin filamentos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
