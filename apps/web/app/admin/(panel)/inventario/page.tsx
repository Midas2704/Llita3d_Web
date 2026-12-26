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
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/inventario/figuras"
            className="rounded-full border border-border px-5 py-2 text-sm font-semibold text-foreground transition-transform hover:scale-105 hover:bg-surface-elevated"
          >
            Stock de figuras
          </Link>
          <Link
            href="/admin/inventario/nuevo"
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            + Nuevo filamento
          </Link>
        </div>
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

      <div className="mt-6 rounded-xl border border-border p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Paleta de colores disponibles
        </h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/admin/inventario/${item.id}`}
              title={`${item.nombre} · ${item.marca} · ${item.cantidadGramos} g`}
              className={`flex w-28 flex-col items-center gap-2 rounded-lg border p-2 text-center transition-transform hover:-translate-y-0.5 ${
                stockBajo(item) ? "border-warning/40" : "border-border"
              }`}
            >
              <span
                className="h-12 w-12 rounded-full border border-border shadow-inner"
                style={{ backgroundColor: item.colorHex }}
                aria-hidden
              />
              <span className="text-xs font-semibold leading-tight">{item.color}</span>
              <span className="text-[10px] text-muted-foreground leading-tight">
                {item.material} · {item.marca}
              </span>
            </Link>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">Sin filamentos registrados.</p>}
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Filamento</th>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Color</th>
              <th className="px-4 py-3">Marca</th>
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
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full border border-border"
                      style={{ backgroundColor: item.colorHex }}
                      aria-hidden
                    />
                    {item.color}
                  </span>
                </td>
                <td className="px-4 py-3">{item.marca}</td>
                <td className={`px-4 py-3 font-semibold ${stockBajo(item) ? "text-warning" : ""}`}>
                  {item.cantidadGramos} g
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.stockMinimoGramos} g</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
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
