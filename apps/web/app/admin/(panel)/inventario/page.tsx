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
          <p className="mt-1 text-sm text-muted-foreground">{items.length} ítem(s) en total.</p>
        </div>
        <Link
          href="/admin/inventario/nuevo"
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          + Nuevo filamento
        </Link>
      </div>

      {conStockBajo.length > 0 && (
        <div className="mt-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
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

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted-foreground">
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
              <tr key={item.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <Link href={`/admin/inventario/${item.id}`} className="font-semibold text-primary hover:underline">
                    {item.nombre}
                  </Link>
                </td>
                <td className="px-4 py-3">{item.material}</td>
                <td className="px-4 py-3">{item.color}</td>
                <td className={`px-4 py-3 font-semibold ${stockBajo(item) ? "text-warning" : ""}`}>
                  {item.cantidadGramos} g
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.stockMinimoGramos} g</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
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
