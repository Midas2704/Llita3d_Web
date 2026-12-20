import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerProductoTienda } from "@/lib/tienda";
import { listarCategoriasAdmin } from "@/lib/catalogoCategorias";
import ProductoTiendaForm from "@/components/admin/ProductoTiendaForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function EditarProductoTiendaPage({ params }: Params) {
  const [producto, categorias] = await Promise.all([
    obtenerProductoTienda(params.id),
    listarCategoriasAdmin(),
  ]);
  if (!producto) notFound();

  return (
    <div>
      <Link href="/admin/tienda" className="text-sm text-primary hover:underline">
        ← Tienda
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Editar producto de tienda</h1>
      <ProductoTiendaForm producto={producto} categorias={categorias} />
    </div>
  );
}
