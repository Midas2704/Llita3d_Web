import Link from "next/link";
import { listarAuditLog } from "@/lib/auditLog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seguridad — Llita.3D" };

const ETIQUETAS_ACCION: Record<string, string> = {
  LOGIN: "Inicio de sesión",
  LOGOUT: "Cierre de sesión",
  USUARIO_CREADO: "Usuario creado",
  PEDIDO_ESTADO_CAMBIADO: "Estado de pedido cambiado",
  PEDIDO_PAGO_CONFIRMADO: "Pago confirmado",
};

function formatearFecha(iso: string) {
  return new Date(iso).toLocaleString("es-CL", { dateStyle: "short", timeStyle: "medium" });
}

export default async function SeguridadAdminPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { items, total, pageSize } = await listarAuditLog(page);
  const totalPaginas = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div>
        <h1 className="text-2xl font-bold">Seguridad</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Bitácora de acciones de staff (login/logout, usuarios, pedidos). Solo visible para SUPERADMIN.
          {total > 0 && ` ${total} registro(s) en total.`}
        </p>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3">Entidad</th>
              <th className="px-4 py-3">Detalle</th>
              <th className="px-4 py-3">IP</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                  No hay registros todavía.
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.id} className="border-t border-border">
                <td className="whitespace-nowrap px-4 py-3">{formatearFecha(item.creadoEn)}</td>
                <td className="px-4 py-3">{item.actorEmail}</td>
                <td className="px-4 py-3 font-medium">{ETIQUETAS_ACCION[item.accion] ?? item.accion}</td>
                <td className="px-4 py-3">
                  {item.entidad}
                  {item.entidadId ? ` #${item.entidadId.slice(0, 8)}` : ""}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.detalle || "—"}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{item.ip || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPaginas > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <Link
            href={`/admin/seguridad?page=${Math.max(1, page - 1)}`}
            aria-disabled={page <= 1}
            className={`rounded-full border border-border px-4 py-2 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-muted"}`}
          >
            Anterior
          </Link>
          <span className="text-muted-foreground">
            Página {page} de {totalPaginas}
          </span>
          <Link
            href={`/admin/seguridad?page=${Math.min(totalPaginas, page + 1)}`}
            aria-disabled={page >= totalPaginas}
            className={`rounded-full border border-border px-4 py-2 ${page >= totalPaginas ? "pointer-events-none opacity-40" : "hover:bg-muted"}`}
          >
            Siguiente
          </Link>
        </div>
      )}
    </div>
  );
}
