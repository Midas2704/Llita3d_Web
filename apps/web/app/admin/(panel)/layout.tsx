import { redirect } from "next/navigation";
import { obtenerSesionStaff } from "@/lib/session";
import AdminNav from "@/components/admin/AdminNav";

// RBAC: solo SUPERADMIN y COMERCIAL acceden al panel, según lo pedido por el negocio.
// El resto de los 9 roles de apps/api/app/models/rbac.py no tiene acceso a este panel.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !["SUPERADMIN", "COMERCIAL"].includes(sesion.rol)) {
    redirect("/admin/login");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-col gap-10 md:flex-row">
        <AdminNav nombre={sesion.nombre} rol={sesion.rol} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
