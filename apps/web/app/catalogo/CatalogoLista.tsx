"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Producto } from "@/lib/catalogo";
import type { CategoriaCatalogo } from "@/lib/catalogoCategoriasTypes";
import ProductoCard from "@/components/ProductoCard";
import RevealGrid from "@/components/RevealGrid";
import { claseGridProducto, esCardGrande } from "@/lib/catalogoGrid";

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
}: {
  productos: Producto[];
  categorias: CategoriaCatalogo[];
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
        <RevealGrid
          className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          itemClassName={claseGridProducto}
        >
          {filtrados.map((p, i) => (
            <ProductoCard
              key={p.slug}
              slug={p.slug}
              nombre={p.nombre}
              nombreNodo={resaltar(p.nombre, busqueda)}
              categoriaSlug={p.categoriaSlug}
              categoriaNombre={nombreCategoria(p.categoriaSlug)}
              imagenes={p.imagenes}
              precioDesde={p.precioDesde}
              precioOriginal={p.precioOriginal}
              descuentoPct={p.descuentoPct}
              grande={esCardGrande(i)}
              esNuevo={p.esNuevo}
              esPopular={p.esPopular}
            />
          ))}
        </RevealGrid>
      )}
    </div>
  );
}
