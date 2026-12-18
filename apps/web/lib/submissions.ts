import { apiFetch } from "./apiClient";

// Solicitudes de cotización (SOL-xxxx) y mensajes de contacto (CTC-xxxx)
// recibidos desde la web pública. Antes se guardaban en un archivo JSON
// local (efímero en serverless); ahora viven en Postgres vía apps/api
// (tabla `submissions`, ver app/api/v1/submissions.py).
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
