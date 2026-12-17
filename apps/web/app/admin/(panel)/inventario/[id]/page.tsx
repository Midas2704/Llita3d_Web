import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerItemInventario, stockBajo } from "@/lib/inventario";
import AjustarStockForm from "@/components/admin/AjustarStockForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function ItemInventarioAdminPage({ params }: Params) {
  const item = await obtenerItemInventario(params.id);
  if (!item) notFound();

  return (
    <div>
      <Link href="/admin/inventario" className="text-sm text-sky-600 hover:underline">
        ← Inventario
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{item.nombre}</h1>
          <p className="text-sm text-neutral-500">
            {item.material} · {item.color}
          </p>
        </div>
        {stockBajo(item) && (
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            ⚠ Stock bajo
          </span>
        )}
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-neutral-200 p-4 text-sm sm:grid-cols-3 dark:border-neutral-800">
        <div>
          <dt className="text-neutral-500">Stock actual</dt>
          <dd className="font-semibold">{item.cantidadGramos} g</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Stock mínimo</dt>
          <dd className="font-semibold">{item.stockMinimoGramos} g</dd>
        </div>
        <div>
          <dt className="text-neutral-500">Última actualización</dt>
          <dd className="font-semibold">{new Date(item.actualizadoEn).toLocaleDateString("es-CL")}</dd>
        </div>
      </dl>

      <div className="mt-8 max-w-xl">
        <AjustarStockForm item={item} />
      </div>
    </div>
  );
}
