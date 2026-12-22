import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosTiendaPublico } from "@/lib/tienda";
import { obtenerSesionCliente } from "@/lib/session";
import { listarDescuentosVolumenPublico } from "@/lib/descuentosVolumen";
import { obtenerResumenCalificacionesPorProducto } from "@/lib/calificaciones";
import TiendaGrid from "@/components/tienda/TiendaGrid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tienda",
  description:
    "Compra inmediata de productos de impresión 3D ya listos en Llita.3D, con precio y stock fijos, sin esperar cotización.",
  alternates: { canonical: "/tienda" },
};

export default async function TiendaPage() {
  const [productos, sesion, categorias, descuentosVolumen, resumenesCalificaciones] = await Promise.all([
    listarProductosTiendaPublico(),
    obtenerSesionCliente(),
    listarCategoriasPublicas(),
    listarDescuentosVolumenPublico(),
    obtenerResumenCalificacionesPorProducto(),
  ]);
  const tramosOrdenados = [...descuentosVolumen].sort((a, b) => a.cantidadMinima - b.cantidadMinima);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Tienda
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Compra inmediata</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Trabajos ya hechos, listos para comprar al instante: sin cotización, con precio y stock fijos.
      </p>

      {tramosOrdenados.length > 0 && (
        <p className="mt-3 text-sm text-primary">
          Descuento por volumen:{" "}
          {tramosOrdenados.map((t) => `${t.cantidadMinima}+ unidades -${t.porcentaje}%`).join(" · ")}
        </p>
      )}

      <TiendaGrid
        productos={productos}
        categorias={categorias}
        sesionActiva={Boolean(sesion)}
        resumenesCalificaciones={resumenesCalificaciones}
      />
    </div>
  );
}
