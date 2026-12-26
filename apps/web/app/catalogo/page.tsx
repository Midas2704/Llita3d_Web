import Link from "next/link";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosPublico } from "@/lib/catalogo";
import { listarFavoritos } from "@/lib/favoritos";
import { obtenerSesionCliente } from "@/lib/session";
import CatalogoLista from "./CatalogoLista";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo",
  description:
    "Catálogo de impresión 3D de Llita.3D: medallas, trofeos, llaveros, pins y más, personalizables por color, tamaño y diseño.",
  alternates: { canonical: "/catalogo" },
};

export default async function CatalogoPage() {
  const [productos, categorias, sesion, favoritos] = await Promise.all([
    listarProductosPublico(),
    listarCategoriasPublicas(),
    obtenerSesionCliente(),
    listarFavoritos(),
  ]);
  const favoritosProducto = new Set(
    favoritos.filter((f) => f.itemTipo === "producto").map((f) => f.itemId),
  );
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Catálogo
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Explora nuestro catálogo</h1>
      <p className="mt-4 text-muted-foreground">
        Explora nuestros productos por categoría. Todos son personalizables.
      </p>

      {/* RF-WEB-CAT-001..009: filtro por categoría */}
      <div className="mt-6 flex flex-wrap gap-3">
        {categorias.map((c) => (
          <Link
            key={c.slug}
            href={`/catalogo/${c.slug}`}
            className="rounded-full border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary"
          >
            {c.nombre}
          </Link>
        ))}
      </div>

      <CatalogoLista
        productos={productos}
        categorias={categorias}
        favoritos={favoritosProducto}
        autenticado={Boolean(sesion)}
      />
    </div>
  );
}
