import Link from "next/link";
import { listarProductos } from "@/lib/catalogo";
import { listarProductosTienda } from "@/lib/tienda";
import BundleForm from "@/components/admin/BundleForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nuevo pack — Panel admin — Llita.3D" };

export default async function NuevoBundlePage() {
  const [productosCatalogo, productosTienda] = await Promise.all([
    listarProductos(),
    listarProductosTienda(),
  ]);
  return (
    <div>
      <Link href="/admin/bundles" className="text-sm text-primary hover:underline">
        ← Packs
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nuevo pack</h1>
      <BundleForm productosCatalogo={productosCatalogo} productosTienda={productosTienda} />
    </div>
  );
}
