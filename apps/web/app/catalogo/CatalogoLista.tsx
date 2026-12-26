"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Producto } from "@/lib/catalogo";
import type { CategoriaCatalogo } from "@/lib/catalogoCategoriasTypes";
import ProductoFotoZoom from "@/components/ProductoFotoZoom";
import ProductoBadges from "@/components/ProductoBadges";
import RevealGrid from "@/components/RevealGrid";
import FavoritoButton from "@/components/FavoritoButton";

// Resalta la primera coincidencia de `consulta` dentro de `texto` (sin
// distinguir mayúsculas/minúsculas), envolviéndola en <mark>.
function resaltar(texto: string, consulta: string) {
  const q = consulta.trim();
  if (!q) return texto;
  const idx = texto.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return texto;
  return (
    <>
      {texto.slice(0, idx)}
      <mark className="rounded-sm bg-primary/20 text-inherit">{texto.slice(idx, idx + q.length)}</mark>
      {texto.slice(idx + q.length)}
    </>
  );
}

export default function CatalogoLista({
  productos,
  categorias,
  favoritos,
  autenticado,
}: {
  productos: Producto[];
  categorias: CategoriaCatalogo[];
  favoritos: Set<string>;
  autenticado: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");

  const nombreCategoria = useMemo(() => {
    const mapa = new Map(categorias.map((c) => [c.slug, c.nombre]));
    return (slug: string) => mapa.get(slug) ?? "";
  }, [categorias]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter((p) => {
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.descripcion.toLowerCase().includes(q) ||
        nombreCategoria(p.categoriaSlug).toLowerCase().includes(q)
      );
    });
  }, [productos, busqueda, nombreCategoria]);

  return (
    <div>
      <div className="relative mt-8 max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar productos por nombre, descripción o categoría..."
          aria-label="Buscar en el catálogo"
          className="w-full rounded-full border border-border bg-surface py-2 pl-9 pr-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {filtrados.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          No encontramos productos para &quot;{busqueda}&quot;. Puedes igualmente{" "}
          <Link href="/cotizar" className="text-primary hover:underline">
            pedir una cotización
          </Link>
          .
        </p>
      ) : (
        <RevealGrid className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtrados.map((p) => (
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
                  inicial={favoritos.has(p.slug)}
                  autenticado={autenticado}
                  className="absolute right-2 top-2 rounded-full bg-background/80 p-2 text-primary shadow-sm backdrop-blur transition-transform hover:scale-110"
                />
                <ProductoBadges esNuevo={p.esNuevo} esPopular={p.esPopular} />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-semibold leading-snug group-hover:text-primary">
                  {resaltar(p.nombre, busqueda)}
                </p>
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
