import Link from "next/link";
import { listarProductos } from "@/lib/catalogo";
import CatalogoAdminLista from "./CatalogoAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Catálogo — Panel admin — Llita.3D" };

export default async function CatalogoAdminPage() {
  const productos = await listarProductos();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Catálogo</h1>
          <p className="mt-1 text-sm text-muted-foreground">{productos.length} producto(s) publicados.</p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/admin/catalogo/categorias"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
          >
            Categorías
          </Link>
          <Link
            href="/admin/catalogo/nuevo"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            + Nuevo producto
          </Link>
        </div>
      </div>

      <CatalogoAdminLista productos={productos} />
    </div>
  );
}
