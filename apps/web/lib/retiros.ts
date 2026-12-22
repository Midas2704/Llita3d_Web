import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { RetiroAgendado } from "./estados";

export type { RetiroAgendado };

// Fila de la agenda (/admin/agenda): un retiro agendado con el pedido al
// que pertenece, para no tener que cruzarlo aparte en el panel.
export type RetiroAgenda = RetiroAgendado & {
  pedidoId: string;
  pedidoReferencia: string;
  productoNombre: string;
};

export async function listarAgendaRetiros(): Promise<RetiroAgenda[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<RetiroAgenda[]>("/retiros", { token });
}

export async function actualizarRetiro(
  id: string,
  datos: { fechaRetiro?: string; horaRetiro?: string; confirmado?: boolean },
): Promise<RetiroAgenda> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<RetiroAgenda>(`/retiros/${encodeURIComponent(id)}`, {
    method: "PUT",
    token,
    body: datos,
  });
}
