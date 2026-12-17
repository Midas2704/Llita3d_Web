import Link from "next/link";
import ProductoForm from "@/components/admin/ProductoForm";

export const metadata = { title: "Nuevo producto — Panel admin — Llita.3D" };

export default function NuevoProductoPage() {
  return (
    <div>
      <Link href="/admin/catalogo" className="text-sm text-sky-600 hover:underline">
        ← Catálogo
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nuevo producto</h1>
      <ProductoForm />
    </div>
  );
}
