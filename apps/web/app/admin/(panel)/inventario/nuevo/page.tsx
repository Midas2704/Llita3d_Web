import Link from "next/link";
import InventarioForm from "@/components/admin/InventarioForm";

export const metadata = { title: "Nuevo filamento — Llita.3D" };

export default function NuevoInventarioPage() {
  return (
    <div>
      <Link href="/admin/inventario" className="text-sm text-primary hover:underline">
        ← Inventario
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nuevo filamento</h1>
      <InventarioForm />
    </div>
  );
}
