import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import { urlImagenMockup, type EstadoMockup, type MockupPublico } from "./submissionsCliente";

export { urlImagenMockup };
export type { EstadoMockup, MockupPublico };

// Solicitudes de cotización (SOL-xxxx) y mensajes de contacto (CTC-xxxx)
// recibidos desde la web pública. Antes se guardaban en un archivo JSON
// local (efímero en serverless); ahora viven en Postgres vía apps/api
// (tabla `submissions`, ver app/api/v1/submissions.py).
export type Submission = {
  id: string;
  referencia: string;
  tipo: "SOLICITUD_COTIZACION" | "CONTACTO";
  recibidoEn: string;
  [campo: string]: unknown;
};

export async function crearSolicitudCotizacion(datos: Record<string, unknown>): Promise<string> {
  const { referencia } = await apiFetch<{ referencia: string }>("/submissions/cotizacion", {
    method: "POST",
    body: { datos },
  });
  return referencia;
}

export async function crearMensajeContacto(datos: Record<string, unknown>): Promise<string> {
  const { referencia } = await apiFetch<{ referencia: string }>("/submissions/contacto", {
    method: "POST",
    body: { datos },
  });
  return referencia;
}

// Listado para /admin/solicitudes: así Jefa ve el teléfono de cada solicitud
// y puede escribirle por WhatsApp con la cotización y los datos de transferencia.
export async function listarSubmissions(): Promise<Submission[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<Submission[]>("/submissions", { token });
  } catch {
    return [];
  }
}

// El staff sube un mockup/preview del diseño (desde /admin/solicitudes) para
// que el cliente lo apruebe o pida cambios antes de que el pedido entre a
// producción (ver flujo público en /cotizar/mockup/[referencia]).
export async function subirMockupSolicitud(
  submissionId: string,
  formData: FormData,
): Promise<Record<string, unknown> | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<Record<string, unknown>>(`/submissions/${submissionId}/mockup`, formData, {
    method: "PUT",
    token,
  });
}

// Endpoints públicos (sin login: el cliente llega por el link del correo con
// su referencia SOL-xxxx, mismo nivel de confianza que el resto del flujo de
// cotización anónimo).
export async function obtenerMockupPublico(referencia: string): Promise<MockupPublico | undefined> {
  try {
    return await apiFetch<MockupPublico>(`/submissions/mockup/${referencia}`);
  } catch {
    return undefined;
  }
}

export async function aprobarMockupPublico(referencia: string): Promise<MockupPublico> {
  return apiFetch<MockupPublico>(`/submissions/mockup/${referencia}/aprobar`, { method: "POST" });
}

export async function rechazarMockupPublico(referencia: string, comentario: string): Promise<MockupPublico> {
  return apiFetch<MockupPublico>(`/submissions/mockup/${referencia}/rechazar`, {
    method: "POST",
    body: { comentario },
  });
}
