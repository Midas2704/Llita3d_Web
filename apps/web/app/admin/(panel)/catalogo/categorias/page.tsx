import Link from "next/link";
import { listarCategoriasAdmin } from "@/lib/catalogoCategorias";
import CategoriasAdminLista from "./CategoriasAdminLista";

export const dynamic = "force-dynamic";
export const metadata = { title: "Categorías del catálogo — Llita.3D" };

export default async function CategoriasAdminPage() {
  const categorias = await listarCategoriasAdmin();

  return (
    <div>
      <Link href="/admin/catalogo" className="text-sm text-primary hover:underline">
        ← Catálogo
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Categorías del catálogo</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Agrega, edita o reordena las categorías que aparecen en /catalogo. Una categoría inactiva
        deja de mostrarse en la web pública, pero los productos que ya la usan no se ven afectados.
      </p>

      <CategoriasAdminLista categoriasIniciales={categorias} />
    </div>
  );
}
