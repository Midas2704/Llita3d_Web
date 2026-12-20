import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerProducto } from "@/lib/catalogo";
import { listarCategoriasAdmin } from "@/lib/catalogoCategorias";
import ProductoForm from "@/components/admin/ProductoForm";

export const dynamic = "force-dynamic";

type Params = { params: { slug: string } };

export default async function EditarProductoPage({ params }: Params) {
  const [producto, categorias] = await Promise.all([
    obtenerProducto(params.slug),
    listarCategoriasAdmin(),
  ]);
  if (!producto) notFound();

  return (
    <div>
      <Link href="/admin/catalogo" className="text-sm text-primary hover:underline">
        ← Catálogo
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Editar producto</h1>
      <ProductoForm producto={producto} categorias={categorias} />
    </div>
  );
}
