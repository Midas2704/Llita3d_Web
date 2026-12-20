import { listarTarifasPublicas } from "@/lib/tarifas";
import type { TarifaBase } from "@/lib/tarifasTypes";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tarifario base",
  description: "Precios base referenciales de Llita.3D por categoría, cantidad y unidad.",
  alternates: { canonical: "/tarifas" },
};

function formatearCLP(valor: number): string {
  return valor.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
}

function formatearPrecio(tarifa: TarifaBase): string {
  if (tarifa.precioMin === tarifa.precioMax) return formatearCLP(tarifa.precioMin);
  return `${formatearCLP(tarifa.precioMin)} – ${formatearCLP(tarifa.precioMax)}`;
}

function formatearRangoCantidad(tarifa: TarifaBase): string | null {
  if (tarifa.cantidadMin == null && tarifa.cantidadMax == null) return null;
  if (tarifa.cantidadMin != null && tarifa.cantidadMax != null) {
    return `${tarifa.cantidadMin} – ${tarifa.cantidadMax} ${tarifa.unidad}`;
  }
  if (tarifa.cantidadMin != null) return `Desde ${tarifa.cantidadMin} ${tarifa.unidad}`;
  return `Hasta ${tarifa.cantidadMax} ${tarifa.unidad}`;
}

export default async function TarifasPage() {
  const tarifas = await listarTarifasPublicas();

  const porCategoria = new Map<string, TarifaBase[]>();
  for (const tarifa of tarifas) {
    const lista = porCategoria.get(tarifa.categoria) ?? [];
    lista.push(tarifa);
    porCategoria.set(tarifa.categoria, lista);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Tarifario
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Tarifario base</h1>
      <p className="mt-4 text-muted-foreground">
        Precios base referenciales por categoría. El precio final de tu pedido se confirma con una
        cotización personalizada en{" "}
        <a href="/cotizar" className="font-semibold text-primary hover:underline">
          /cotizar
        </a>
        , considerando diseño, material y condiciones especiales.
      </p>

      {porCategoria.size === 0 && (
        <p className="mt-8 text-sm text-muted-foreground">Aún no hay tarifas publicadas.</p>
      )}

      <div className="mt-8 space-y-8">
        {Array.from(porCategoria.entries()).map(([categoria, items]) => (
          <section key={categoria} className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold">{categoria}</h2>
            <div className="mt-4 space-y-4">
              {items.map((tarifa) => (
                <div key={tarifa.id} className="border-t border-border pt-4 first:border-t-0 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold text-primary">{formatearPrecio(tarifa)}</span>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      por {tarifa.unidad}
                    </span>
                  </div>
                  {formatearRangoCantidad(tarifa) && (
                    <p className="mt-1 text-sm text-muted-foreground">{formatearRangoCantidad(tarifa)}</p>
                  )}
                  {tarifa.descripcion && (
                    <p className="mt-1 text-sm text-muted-foreground">{tarifa.descripcion}</p>
                  )}
                  {tarifa.condicion && (
                    <p className="mt-2 text-xs font-medium text-primary">⚠ {tarifa.condicion}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
