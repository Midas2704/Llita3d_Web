import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Solicitudes de cotización (SOL-xxxx) y mensajes de contacto (CTC-xxxx)
// recibidos desde la web pública. Antes se guardaban en un archivo JSON
// local (efímero en serverless); ahora viven en Postgres vía apps/api
// (tabla `submissions`, ver app/api/v1/submissions.py).
// Cotizaciones grupales (clubes, colegios, eventos) reutilizan tipo
// SOLICITUD_COTIZACION y la numeración SOL-xxxx; se distinguen por
// datos.tipoSolicitud === "COTIZACION_GRUPAL" (ver cotizacionGrupalSchema).
export type Submission = {
  referencia: string;
  tipo: "SOLICITUD_COTIZACION" | "CONTACTO";
  recibidoEn: string;
  tipoSolicitud?: "COTIZACION_GRUPAL";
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
  return apiFetch<Submission[]>("/submissions", { token });
}
