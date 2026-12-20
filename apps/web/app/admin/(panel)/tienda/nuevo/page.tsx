import Link from "next/link";
import { listarCategoriasAdmin } from "@/lib/catalogoCategorias";
import ProductoTiendaForm from "@/components/admin/ProductoTiendaForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo producto de tienda — Panel admin — Llita.3D" };

export default async function NuevoProductoTiendaPage() {
  const categorias = await listarCategoriasAdmin();
  return (
    <div>
      <Link href="/admin/tienda" className="text-sm text-primary hover:underline">
        ← Tienda
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nuevo producto de tienda</h1>
      <ProductoTiendaForm categorias={categorias} />
    </div>
  );
}
