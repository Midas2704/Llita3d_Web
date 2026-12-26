import Link from "next/link";
import PlaceholderImage from "@/components/PlaceholderImage";
import ProductoFoto from "@/components/ProductoFoto";
import RevealGrid from "@/components/RevealGrid";
import ComprarButton from "@/components/tienda/ComprarButton";
import { listarProductosPublico } from "@/lib/catalogo";
import { listarProductosTiendaPublico } from "@/lib/tienda";
import { obtenerSesionCliente } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ofertas",
  description: "Productos del catálogo y la tienda de Llita.3D con descuento activo por tiempo limitado.",
  alternates: { canonical: "/ofertas" },
};

export default async function OfertasPage() {
  const [productosCatalogo, productosTienda, sesion] = await Promise.all([
    listarProductosPublico(),
    listarProductosTiendaPublico(),
    obtenerSesionCliente(),
  ]);

  const ofertasCatalogo = productosCatalogo.filter((p) => (p.descuentoPct ?? 0) > 0);
  const ofertasTienda = productosTienda.filter((p) => (p.descuentoPct ?? 0) > 0);
  const sinOfertas = ofertasCatalogo.length === 0 && ofertasTienda.length === 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
        Ofertas
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Ofertas por tiempo limitado</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Productos del catálogo y la tienda con descuento activo. El precio y el % de descuento se mantienen
        mientras la oferta siga vigente.
      </p>

      {sinOfertas ? (
        <p className="mt-10 text-muted-foreground">
          Por ahora no tenemos ofertas activas. Mientras tanto, explora el{" "}
          <Link href="/catalogo" className="text-primary hover:underline">
            catálogo
          </Link>{" "}
          o la{" "}
          <Link href="/tienda" className="text-primary hover:underline">
            tienda
          </Link>
          .
        </p>
      ) : (
        <>
          {ofertasCatalogo.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Catálogo</h2>
              <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {ofertasCatalogo.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/producto/${p.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
                  >
                    <ProductoFoto
                      imagenes={p.imagenes}
                      seed={p.slug}
                      label={p.nombre}
                      className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="flex flex-1 flex-col p-4">
                      <p className="font-semibold leading-snug group-hover:text-primary">{p.nombre}</p>
                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-sm">
                        <span className="text-muted-foreground line-through">
                          ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                        </span>
                        <span className="font-semibold text-primary">
                          Desde ${p.precioDesde.toLocaleString("es-CL")}
                        </span>
                        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                          -{p.descuentoPct}%
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </RevealGrid>
            </section>
          )}

          {ofertasTienda.length > 0 && (
            <section className="mt-12">
              <h2 className="text-xl font-semibold">Tienda</h2>
              <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {ofertasTienda.map((p) => (
                  <div
                    key={p.id}
                    className="overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
                  >
                    {p.imagen ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imagen} alt={p.nombre} className="h-44 w-full bg-background object-contain" />
                    ) : (
                      <PlaceholderImage seed={p.id} label={p.nombre} className="h-44 w-full" />
                    )}
                    <div className="p-4">
                      <p className="font-semibold">{p.nombre}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{p.descripcion}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-sm text-muted-foreground line-through">
                          ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                        </span>
                        <span className="font-semibold text-primary">${p.precio.toLocaleString("es-CL")}</span>
                        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                          -{p.descuentoPct}% dcto
                        </span>
                      </p>
                      <ComprarButton producto={p} sesionActiva={Boolean(sesion)} />
                    </div>
                  </div>
                ))}
              </RevealGrid>
            </section>
          )}
        </>
      )}
    </div>
  );
}
