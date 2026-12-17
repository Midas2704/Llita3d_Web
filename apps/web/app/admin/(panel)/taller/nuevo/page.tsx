import Link from "next/link";
import OrdenTallerForm from "@/components/admin/OrdenTallerForm";

export const metadata = { title: "Nueva orden de taller — Llita.3D" };

export default function NuevaOrdenTallerPage() {
  return (
    <div>
      <Link href="/admin/taller" className="text-sm text-primary hover:underline">
        ← Taller
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Nueva orden de taller</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Para producción creada manualmente, sin pedido asociado. Las órdenes de pedidos del cliente se crean
        automáticamente al pasar un pedido a producción.
      </p>
      <OrdenTallerForm />
    </div>
  );
}
