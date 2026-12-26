import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerBundle } from "@/lib/bundles";
import { listarProductos } from "@/lib/catalogo";
import { listarProductosTienda } from "@/lib/tienda";
import BundleForm from "@/components/admin/BundleForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function EditarBundlePage({ params }: Params) {
  const [bundle, productosCatalogo, productosTienda] = await Promise.all([
    obtenerBundle(params.id),
    listarProductos(),
    listarProductosTienda(),
  ]);
  if (!bundle) notFound();

  return (
    <div>
      <Link href="/admin/bundles" className="text-sm text-primary hover:underline">
        ← Packs
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Editar pack</h1>
      <BundleForm bundle={bundle} productosCatalogo={productosCatalogo} productosTienda={productosTienda} />
    </div>
  );
}
