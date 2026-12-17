import Link from "next/link";
import { notFound } from "next/navigation";
import { productos, getProducto } from "@/data/productos";
import { getCategoria } from "@/data/categorias";
import PlaceholderImage from "@/components/PlaceholderImage";
import FadeIn from "@/components/FadeIn";

export function generateStaticParams() {
  return productos.map((p) => ({ slug: p.slug }));
}

type Params = { params: { slug: string } };

export function generateMetadata({ params }: Params) {
  const producto = getProducto(params.slug);
  return { title: producto ? `${producto.nombre} — Llita.3D` : "Producto — Llita.3D" };
}

export default function ProductoPage({ params }: Params) {
  const producto = getProducto(params.slug);
  if (!producto) notFound();

  const categoria = getCategoria(producto.categoriaSlug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      {categoria && (
        <Link href={`/catalogo/${categoria.slug}`} className="text-sm text-sky-600 hover:underline">
          ← {categoria.nombre}
        </Link>
      )}

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        {/* RF-WEB-FIC-001: galería de fotografías */}
        <FadeIn y={12} className="grid grid-cols-2 gap-3">
          {producto.imagenes.map((img) => (
            <PlaceholderImage key={img} seed={img} label={producto.nombre} className="h-48 w-full rounded-xl first:col-span-2 first:h-64" />
          ))}
        </FadeIn>

        <FadeIn y={12} delay={0.1}>
          <h1 className="text-3xl font-bold">{producto.nombre}</h1>
          {/* RF-WEB-FIC-002: descripción y especificaciones */}
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">{producto.descripcion}</p>

          <dl className="mt-6 space-y-1 text-sm">
            <dt className="font-semibold">Especificaciones</dt>
            <dd>
              <ul className="list-inside list-disc text-neutral-600 dark:text-neutral-400">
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
              <ul className="list-inside list-disc text-neutral-600 dark:text-neutral-400">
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
                  className="rounded-full border border-neutral-300 px-3 py-1 text-xs dark:border-neutral-700"
                >
                  {color}
                </span>
              ))}
            </div>
          </div>

          {/* RF-WEB-FIC-005: precios desde y descuentos por volumen */}
          <div className="mt-6 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <p className="text-2xl font-bold text-sky-600">
              {producto.precioDesde > 0
                ? `Desde $${producto.precioDesde.toLocaleString("es-CL")}`
                : "A cotizar"}
            </p>
            <p className="mt-1 text-sm text-neutral-500">{producto.descuentoVolumen}</p>
            {/* RF-WEB-FIC-006: plazos estimados de fabricación */}
            <p className="mt-2 text-sm text-neutral-500">
              Plazo estimado de fabricación: {producto.plazoEstimado}
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              Precios y plazos referenciales; se confirman en la cotización.
            </p>
          </div>

          {/* RF-WEB-FIC-007: botón para cotizar */}
          <Link
            href={`/cotizar?producto=${producto.slug}`}
            className="mt-6 inline-block rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:scale-105 hover:bg-sky-700"
          >
            Cotizar este producto
          </Link>
        </FadeIn>
      </div>
    </div>
  );
}
