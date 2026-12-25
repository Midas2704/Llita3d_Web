import * as Calendar from "expo-calendar";
import { Platform } from "react-native";

export interface EventoCalendario {
  titulo: string;
  notas?: string;
  inicio: Date;
  fin: Date;
  recordatorios24h?: boolean;
  recordatorioMinutosAntes?: number;
}

async function obtenerCalendarioDestino(): Promise<string> {
  const calendarios = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const porDefecto =
    calendarios.find((c) => c.allowsModifications && c.isPrimary) ??
    calendarios.find((c) => c.allowsModifications);
  if (porDefecto) return porDefecto.id;

  // Android: si no hay ninguno modificable, se crea un calendario local
  // propio de la app (en iOS hace falta un source existente, por eso solo
  // se intenta en Android).
  if (Platform.OS === "android") {
    return Calendar.createCalendarAsync({
      title: "Llita.3D",
      color: "#2F8AF8",
      entityType: Calendar.EntityTypes.EVENT,
      source: { isLocalAccount: true, name: "Llita.3D", type: Calendar.SourceType.LOCAL },
      name: "llita3d",
      ownerAccount: "llita3d",
      accessLevel: Calendar.CalendarAccessLevel.OWNER,
    });
  }
  throw new Error("No se encontró un calendario disponible en este dispositivo.");
}

// Pide permiso y agrega un evento al calendario nativo del teléfono.
// Nunca lanza por un fallo de permiso: devuelve false para que la pantalla
// que llama decida cómo avisar (no bloquea temporizadores ni pedidos).
export async function agregarEventoCalendario(evento: EventoCalendario): Promise<boolean> {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  if (status !== "granted") return false;

  const calendarioId = await obtenerCalendarioDestino();

  const alarms: Calendar.Alarm[] = [];
  if (evento.recordatorioMinutosAntes !== undefined) {
    alarms.push({ relativeOffset: -evento.recordatorioMinutosAntes });
  }
  if (evento.recordatorios24h) {
    alarms.push({ relativeOffset: -24 * 60 });
  }

  await Calendar.createEventAsync(calendarioId, {
    title: evento.titulo,
    notes: evento.notas,
    startDate: evento.inicio,
    endDate: evento.fin,
    timeZone: undefined,
    alarms: alarms.length > 0 ? alarms : undefined,
  });
  return true;
}
