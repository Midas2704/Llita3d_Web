import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

export type AuditLogItem = {
  id: string;
  actorEmail: string;
  accion: string;
  entidad: string;
  entidadId: string;
  detalle: string;
  ip: string;
  creadoEn: string;
};

export type AuditLogPagina = {
  total: number;
  page: number;
  pageSize: number;
  items: AuditLogItem[];
};

// Bitácora de seguridad (módulo ADM, ver apps/api/app/api/v1/admin.py). Solo
// SUPERADMIN puede consultarla; el backend ya rechaza cualquier otro rol.
export async function listarAuditLog(page: number = 1): Promise<AuditLogPagina> {
  const token = await obtenerTokenStaff();
  if (!token) return { total: 0, page, pageSize: 20, items: [] };
  try {
    return await apiFetch<AuditLogPagina>("/admin/audit-log", {
      token,
      params: { page: String(page), page_size: "20" },
    });
  } catch {
    return { total: 0, page, pageSize: 20, items: [] };
  }
}
