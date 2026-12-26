import Link from "next/link";
import { notFound } from "next/navigation";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosPorCategoria } from "@/lib/catalogo";
import { listarFavoritos } from "@/lib/favoritos";
import { obtenerSesionCliente } from "@/lib/session";
import ProductoFotoZoom from "@/components/ProductoFotoZoom";
import ProductoBadges from "@/components/ProductoBadges";
import RevealGrid from "@/components/RevealGrid";
import FavoritoButton from "@/components/FavoritoButton";

export const dynamic = "force-dynamic";

type Params = { params: { categoria: string } };

export async function generateMetadata({ params }: Params) {
  const categorias = await listarCategoriasPublicas();
  const categoria = categorias.find((c) => c.slug === params.categoria);
  if (!categoria) return { title: "Catálogo" };
  return {
    title: categoria.nombre,
    description: `${categoria.descripcion} Impresión 3D personalizada con Llita.3D.`,
    alternates: { canonical: `/catalogo/${categoria.slug}` },
  };
}

export default async function CategoriaPage({ params }: Params) {
  const categorias = await listarCategoriasPublicas();
  const categoria = categorias.find((c) => c.slug === params.categoria);
  if (!categoria) notFound();

  const [productosCategoria, sesion, favoritos] = await Promise.all([
    listarProductosPorCategoria(categoria.slug),
    obtenerSesionCliente(),
    listarFavoritos(),
  ]);
  const favoritosProducto = new Set(
    favoritos.filter((f) => f.itemTipo === "producto").map((f) => f.itemId),
  );
  const autenticado = Boolean(sesion);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link href="/catalogo" className="text-sm text-primary hover:underline">
        ← Volver al catálogo
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{categoria.nombre}</h1>
      <p className="mt-2 text-muted-foreground">{categoria.descripcion}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        {categorias.map((c) => (
          <Link
            key={c.slug}
            href={`/catalogo/${c.slug}`}
            className={`rounded-full border px-4 py-2 text-sm ${
              c.slug === categoria.slug
                ? "border-primary text-primary"
                : "border-border hover:border-primary hover:text-primary"
            }`}
          >
            {c.nombre}
          </Link>
        ))}
      </div>

      {productosCategoria.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          Aún no hay productos cargados en esta categoría. Puedes igualmente{" "}
          <Link href="/cotizar" className="text-primary hover:underline">
            pedir una cotización
          </Link>
          .
        </p>
      ) : (
        <RevealGrid className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {productosCategoria.map((p) => (
            <Link
              key={p.slug}
              href={`/producto/${p.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
            >
              <div className="relative">
                <ProductoFotoZoom
                  imagenes={p.imagenes}
                  seed={p.slug}
                  label={p.nombre}
                  className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
                />
                <FavoritoButton
                  itemTipo="producto"
                  itemId={p.slug}
                  inicial={favoritosProducto.has(p.slug)}
                  autenticado={autenticado}
                  className="absolute right-2 top-2 rounded-full bg-background/80 p-2 text-primary shadow-sm backdrop-blur transition-transform hover:scale-110"
                />
                <ProductoBadges esNuevo={p.esNuevo} esPopular={p.esPopular} />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-semibold leading-snug group-hover:text-primary">{p.nombre}</p>
                <div className="mt-auto pt-2">
                  {p.descuentoPct ? (
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-muted-foreground line-through">
                        ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                      </span>
                      <span className="font-semibold text-primary">
                        Desde ${p.precioDesde.toLocaleString("es-CL")}
                      </span>
                      <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                        -{p.descuentoPct}%
                      </span>
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "Cotiza tu proyecto"}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </RevealGrid>
      )}
    </div>
  );
}
