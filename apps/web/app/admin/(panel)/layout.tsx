import { redirect } from "next/navigation";
import { obtenerSesionStaff } from "@/lib/session";
import { listarMisionesPendientes } from "@/lib/misiones";
import AdminNav from "@/components/admin/AdminNav";

// RBAC: SUPERADMIN y COMERCIAL acceden al panel completo (catálogo/pedidos, E02/E06).
// El módulo CRM (E03: clientes, notas internas, pipeline de oportunidades) agrega
// el rol CRM. El módulo Taller/Inventario (E04) agrega PRODUCCION e INVENTARIO.
// El módulo Finanzas/Logística (E07) agrega FINANZAS y LOGISTICA. El módulo
// Marketing/BI (E08) agrega MARKETING. El resto de los 9 roles de
// apps/api/app/models/rbac.py no tiene acceso a este panel.
const ROLES_PERMITIDOS = [
  "SUPERADMIN",
  "COMERCIAL",
  "ATENCION_CLIENTE",
  "CRM",
  "PRODUCCION",
  "INVENTARIO",
  "FINANZAS",
  "LOGISTICA",
  "MARKETING",
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    redirect("/admin/login");
  }

  const misionesPendientes = ["SUPERADMIN", "COMERCIAL", "MARKETING"].includes(sesion.rol)
    ? (await listarMisionesPendientes()).length
    : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-col gap-10 md:flex-row">
        <AdminNav nombre={sesion.nombre} rol={sesion.rol} misionesPendientes={misionesPendientes} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
