import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerProducto } from "@/lib/catalogo";
import { getCategoria } from "@/data/categorias";
import ProductoFoto from "@/components/ProductoFoto";

export const dynamic = "force-dynamic";

type Params = { params: { slug: string } };

export async function generateMetadata({ params }: Params) {
  const producto = await obtenerProducto(params.slug);
  return { title: producto ? `${producto.nombre} — Llita.3D` : "Producto — Llita.3D" };
}

export default async function ProductoPage({ params }: Params) {
  const producto = await obtenerProducto(params.slug);
  if (!producto) notFound();

  const categoria = getCategoria(producto.categoriaSlug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      {categoria && (
        <Link href={`/catalogo/${categoria.slug}`} className="text-sm text-primary hover:underline">
          ← {categoria.nombre}
        </Link>
      )}

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        {/* RF-WEB-FIC-001: galería de fotografías */}
        <div className="grid grid-cols-2 gap-3">
          {producto.imagenes.map((img) => (
            <ProductoFoto
              key={img}
              imagenes={[img]}
              seed={img}
              label={producto.nombre}
              className="h-48 w-full rounded-xl first:col-span-2 first:h-64"
            />
          ))}
        </div>

        <div>
          <h1 className="text-3xl font-bold">{producto.nombre}</h1>
          {/* RF-WEB-FIC-002: descripción y especificaciones */}
          <p className="mt-3 text-muted-foreground">{producto.descripcion}</p>

          <dl className="mt-6 space-y-1 text-sm">
            <dt className="font-semibold">Especificaciones</dt>
            <dd>
              <ul className="list-inside list-disc text-muted-foreground">
                {producto.especificaciones.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </dd>
          </dl>

          {/* RF-WEB-FIC-003: opciones de personalización */}
          <dl className="mt-4 space-y-1 text-sm">
            <dt className="font-semibold">Personalización</dt>
            <dd>
              <ul className="list-inside list-disc text-muted-foreground">
                {producto.personalizacion.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </dd>
          </dl>

          {/* RF-WEB-FIC-004: colores disponibles */}
          <div className="mt-4">
            <p className="text-sm font-semibold">Colores disponibles</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {producto.colores.map((color) => (
                <span
                  key={color}
                  className="rounded-full border border-border bg-surface-elevated px-3 py-1 text-xs"
                >
                  {color}
                </span>
              ))}
            </div>
          </div>

          {/* RF-WEB-FIC-005: precios desde y descuentos por volumen */}
          <div className="mt-6 rounded-xl border border-border bg-surface p-4">
            {producto.descuentoPct ? (
              <p className="flex flex-wrap items-center gap-3">
                <span className="text-lg text-muted-foreground line-through">
                  ${(producto.precioOriginal ?? 0).toLocaleString("es-CL")}
                </span>
                <span className="text-2xl font-bold text-primary">
                  Desde ${producto.precioDesde.toLocaleString("es-CL")}
                </span>
                <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-white">
                  -{producto.descuentoPct}% dcto
                </span>
              </p>
            ) : (
              <p className="text-2xl font-bold text-primary">
                {producto.precioDesde > 0
                  ? `Desde $${producto.precioDesde.toLocaleString("es-CL")}`
                  : "A cotizar"}
              </p>
            )}
            <p className="mt-1 text-sm text-muted-foreground">{producto.descuentoVolumen}</p>
            {/* RF-WEB-FIC-006: plazos estimados de fabricación */}
            <p className="mt-2 text-sm text-muted-foreground">
              Plazo estimado de fabricación: {producto.plazoEstimado}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Precios y plazos referenciales; se confirman en la cotización.
            </p>
          </div>

          {/* RF-WEB-FIC-007: botón para cotizar */}
          <Link
            href={`/cotizar?producto=${producto.slug}`}
            className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Cotizar este producto
          </Link>
        </div>
      </div>
    </div>
  );
}
