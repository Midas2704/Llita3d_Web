import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Centro de control (dominio ADM): valores operativos y de contenido
// editables desde /admin/configuracion, sin panel propio hasta ahora.
// Ver apps/api/app/models/configuracion_global.py.

export type MaquinaImpresion = { nombre: string; descripcion: string };
export type CaracteristicaImpresion = { label: string; valor: string };
export type MaterialImpresion = { nombre: string; texto: string };

export type ConfiguracionGlobal = {
  emailContactoPublico: string;
  horarioAtencion: string;
  zonaCobertura: string;
  tiempoRespuestaCotizacion: string;
  limiteIntentosIaCotizador: number;
  limiteIntentosIaDiseno: number;
  umbralStockBajoDefectoGramos: number;
  impresion3dMaquinas: MaquinaImpresion[];
  impresion3dCaracteristicas: CaracteristicaImpresion[];
  impresion3dMateriales: MaterialImpresion[];
  impresion3dNotaAbsAsa: string;
};

const CONFIGURACION_DEFECTO: ConfiguracionGlobal = {
  emailContactoPublico: "llita.3d@gmail.com",
  horarioAtencion: "Lunes a viernes, 9:00 a 18:00 hrs.",
  zonaCobertura: "Despacho a todo Chile. Retiro en taller disponible en Santiago.",
  tiempoRespuestaCotizacion: "Respondemos tu cotización dentro de 24 a 48 horas hábiles.",
  limiteIntentosIaCotizador: 3,
  limiteIntentosIaDiseno: 3,
  umbralStockBajoDefectoGramos: 200,
  impresion3dMaquinas: [],
  impresion3dCaracteristicas: [],
  impresion3dMateriales: [],
  impresion3dNotaAbsAsa: "",
};

// Pública: la consumen /contacto, /cotizar, /impresion-3d, el home y el
// panel admin para precargar el formulario. Con fallback a los valores
// actuales si la API no responde, para no romper el render.
export async function obtenerConfiguracionGlobal(): Promise<ConfiguracionGlobal> {
  try {
    return await apiFetch<ConfiguracionGlobal>("/configuracion/global");
  } catch {
    return CONFIGURACION_DEFECTO;
  }
}

export async function actualizarConfiguracionGlobal(
  datos: Partial<ConfiguracionGlobal>,
): Promise<ConfiguracionGlobal | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionGlobal>("/configuracion/global", { method: "PUT", token, body: datos });
}
