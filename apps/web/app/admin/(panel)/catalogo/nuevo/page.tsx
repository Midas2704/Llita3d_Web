import Link from "next/link";
import { listarCategoriasAdmin } from "@/lib/catalogoCategorias";
import ProductoForm from "@/components/admin/ProductoForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo producto — Panel admin — Llita.3D" };

export default async function NuevoProductoPage() {
  const categorias = await listarCategoriasAdmin();
  return (
    <div>
      <Link href="/admin/catalogo" className="text-sm text-primary hover:underline">
        ← Catálogo
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nuevo producto</h1>
      <ProductoForm categorias={categorias} />
    </div>
  );
}
