import Link from "next/link";
import { notFound } from "next/navigation";
import { listarProductosPorCategoria, obtenerProductoPublico } from "@/lib/catalogo";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import ProductoGaleria from "@/components/ProductoGaleria";
import TextoFormateado from "@/components/TextoFormateado";
import ProcesoFabricacion from "@/components/ProcesoFabricacion";
import TambienTePuedeInteresar from "@/components/TambienTePuedeInteresar";
import { esFotoReal } from "@/components/ProductoFoto";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Params = { params: { slug: string } };

function imagenOgProducto(imagenes: string[]): string {
  const foto = imagenes.find((img) => img.startsWith("http://") || img.startsWith("https://"));
  return foto ?? DEFAULT_OG_IMAGE;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const producto = await obtenerProductoPublico(params.slug);
  if (!producto) return { title: "Producto" };

  const descripcion = producto.descripcion
    ? producto.descripcion.slice(0, 160)
    : `${producto.nombre}, impresión 3D personalizada con Llita.3D.`;
  const imagen = imagenOgProducto(producto.imagenes);

  return {
    title: producto.nombre,
    description: descripcion,
    alternates: { canonical: `/producto/${producto.slug}` },
    openGraph: {
      title: producto.nombre,
      description: descripcion,
      url: `${SITE_URL}/producto/${producto.slug}`,
      images: [{ url: imagen }],
    },
  };
}

export default async function ProductoPage({ params }: Params) {
  const producto = await obtenerProductoPublico(params.slug);
  if (!producto) notFound();

  const categorias = await listarCategoriasPublicas();
  const categoria = categorias.find((c) => c.slug === producto.categoriaSlug);
  const relacionados = (await listarProductosPorCategoria(producto.categoriaSlug))
    .filter((p) => p.slug !== producto.slug)
    .slice(0, 4);

  const jsonLdProducto = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.nombre,
    description: producto.descripcion || producto.nombre,
    image: imagenOgProducto(producto.imagenes),
    category: categoria?.nombre,
    offers: {
      "@type": "Offer",
      priceCurrency: "CLP",
      price: producto.precioDesde,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/producto/${producto.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdProducto) }}
      />
      {categoria && (
        <Link href={`/catalogo/${categoria.slug}`} className="text-sm text-primary hover:underline">
          ← {categoria.nombre}
        </Link>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:gap-10">
        {/* RF-WEB-FIC-001: galería de fotografías */}
        <ProductoGaleria imagenes={producto.imagenes} seed={producto.slug} nombre={producto.nombre} />

        <div>
          <h1 className="text-3xl font-bold">{producto.nombre}</h1>

          {/* RF-WEB-FIC-005: precios desde y descuentos por volumen — con mayor protagonismo */}
          <div className="mt-4 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 to-surface-elevated p-5">
            {producto.descuentoPct ? (
              <p className="flex flex-wrap items-center gap-3">
                <span className="text-lg text-muted-foreground line-through">
                  ${(producto.precioOriginal ?? 0).toLocaleString("es-CL")}
                </span>
                <span className="text-3xl font-bold text-primary">
                  Desde ${producto.precioDesde.toLocaleString("es-CL")}
                </span>
                <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-white">
                  -{producto.descuentoPct}% dcto
                </span>
              </p>
            ) : (
              <p className="text-3xl font-bold text-primary">
                {producto.precioDesde > 0
                  ? `Desde $${producto.precioDesde.toLocaleString("es-CL")}`
                  : "A cotizar"}
              </p>
            )}
            {producto.descuentoVolumen && (
              <p className="mt-1 text-sm text-muted-foreground">{producto.descuentoVolumen}</p>
            )}
            {/* RF-WEB-FIC-006: plazos estimados de fabricación */}
            {producto.plazoEstimado && (
              <p className="mt-2 text-sm text-muted-foreground">
                Plazo estimado de fabricación: {producto.plazoEstimado}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Precios y plazos referenciales; se confirman en la cotización.
            </p>

            {/* RF-WEB-FIC-007: botón para cotizar */}
            <div className="relative mt-4 inline-flex w-full sm:w-auto">
              <span
                aria-hidden
                className="absolute -inset-1 animate-pulse rounded-full bg-gradient-to-r from-primary to-accent opacity-40 blur-md"
              />
              <Link
                href={`/cotizar?producto=${producto.slug}`}
                className="relative inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-primary to-accent px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-transform hover:scale-[1.02] sm:w-auto"
              >
                Cotizar este producto
              </Link>
            </div>
          </div>

          <ProcesoFabricacion />

          {/* RF-WEB-FIC-002: descripción y especificaciones */}
          <TextoFormateado texto={producto.descripcion} className="mt-6 text-muted-foreground" />

          {producto.especificaciones.length > 0 && (
            <div className="mt-6">
              <p className="font-semibold">Especificaciones técnicas</p>
              <ul className="mt-2 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
                {producto.especificaciones.map((e) => (
                  <li key={e} className="rounded-lg border border-border bg-surface px-3 py-1.5">
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {producto.personalizacion.length > 0 && (
            <div className="mt-4">
              <p className="font-semibold">Personalización</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                {producto.personalizacion.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {/* RF-WEB-FIC-004: colores disponibles */}
          {producto.colores.length > 0 && (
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
          )}
        </div>
      </div>

      <TambienTePuedeInteresar productos={relacionados} categoriaNombre={categoria?.nombre} />
    </div>
  );
}
