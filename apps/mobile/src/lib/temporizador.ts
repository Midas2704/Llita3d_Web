import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

// Temporizador de impresión: avisa cuándo hay que cambiar la placa. Es
// 100% local (sin servidor, a diferencia de usePushNotifications) y
// sobrevive a cerrar la app porque se guarda con timestamps absolutos en
// AsyncStorage en vez de depender de un setInterval en memoria.

export interface Temporizador {
  id: string;
  nombreTrabajo: string;
  unidades: number;
  horasPorLote: number;
  margenMinutos: number;
  maquinaNombre: string;
  capacidadPorLote: number;
  lotes: number;
  tiempoTotalHoras: number;
  inicioIso: string;
  finEstimadoIso: string;
  pedidoId: string | null;
  pedidoReferencia: string | null;
  idsNotificaciones: string[];
}

const CLAVE_ACTIVO = "llita3d:temporizador-activo";
const CLAVE_MARGEN_DEFAULT = "llita3d:temporizador-margen-default";

export function calcularLotes(unidades: number, capacidadPorLote: number): number {
  if (capacidadPorLote <= 0) return 1;
  return Math.max(1, Math.ceil(unidades / capacidadPorLote));
}

export async function obtenerMargenDefault(): Promise<number> {
  const guardado = await AsyncStorage.getItem(CLAVE_MARGEN_DEFAULT);
  const numero = guardado ? Number(guardado) : NaN;
  return Number.isFinite(numero) && numero > 0 ? numero : 20;
}

export async function guardarMargenDefault(minutos: number): Promise<void> {
  await AsyncStorage.setItem(CLAVE_MARGEN_DEFAULT, String(minutos));
}

export async function obtenerTemporizadorActivo(): Promise<Temporizador | null> {
  const crudo = await AsyncStorage.getItem(CLAVE_ACTIVO);
  if (!crudo) return null;
  try {
    return JSON.parse(crudo) as Temporizador;
  } catch {
    return null;
  }
}

interface IniciarArgs {
  nombreTrabajo: string;
  unidades: number;
  horasPorLote: number;
  margenMinutos: number;
  maquinaNombre: string;
  capacidadPorLote: number;
  pedidoId?: string | null;
  pedidoReferencia?: string | null;
}

export async function iniciarTemporizador(args: IniciarArgs): Promise<Temporizador> {
  const lotes = calcularLotes(args.unidades, args.capacidadPorLote);
  const tiempoTotalHoras = lotes * args.horasPorLote;
  const inicio = new Date();
  const finEstimado = new Date(inicio.getTime() + tiempoTotalHoras * 60 * 60 * 1000);

  const idsNotificaciones: string[] = [];
  for (let lote = 1; lote <= lotes; lote++) {
    const finLote = new Date(inicio.getTime() + lote * args.horasPorLote * 60 * 60 * 1000);
    const disparo = new Date(finLote.getTime() - args.margenMinutos * 60 * 1000);
    if (disparo.getTime() <= Date.now()) continue;

    const esUltimoLote = lote === lotes;
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: esUltimoLote ? "Impresión por terminar" : `Cambio de placa — lote ${lote}/${lotes}`,
        body: esUltimoLote
          ? `Faltan ${args.margenMinutos} min para que termine "${args.nombreTrabajo}".`
          : `Faltan ${args.margenMinutos} min — prepara el cambio de placa para "${args.nombreTrabajo}" (lote ${lote} de ${lotes}).`,
        data: { tipo: "temporizador", pedidoId: args.pedidoId ?? null },
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: disparo },
    });
    idsNotificaciones.push(id);
  }

  const temporizador: Temporizador = {
    id: `${Date.now()}`,
    nombreTrabajo: args.nombreTrabajo,
    unidades: args.unidades,
    horasPorLote: args.horasPorLote,
    margenMinutos: args.margenMinutos,
    maquinaNombre: args.maquinaNombre,
    capacidadPorLote: args.capacidadPorLote,
    lotes,
    tiempoTotalHoras,
    inicioIso: inicio.toISOString(),
    finEstimadoIso: finEstimado.toISOString(),
    pedidoId: args.pedidoId ?? null,
    pedidoReferencia: args.pedidoReferencia ?? null,
    idsNotificaciones,
  };

  await AsyncStorage.setItem(CLAVE_ACTIVO, JSON.stringify(temporizador));
  return temporizador;
}

export async function cancelarTemporizador(temporizador: Temporizador): Promise<void> {
  await Promise.all(
    temporizador.idsNotificaciones.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
  await AsyncStorage.removeItem(CLAVE_ACTIVO);
}

export function formatoCuentaRegresiva(msRestantes: number): string {
  if (msRestantes <= 0) return "Listo";
  const totalSegundos = Math.floor(msRestantes / 1000);
  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;
  const dosDigitos = (n: number) => String(n).padStart(2, "0");
  return `${dosDigitos(horas)}:${dosDigitos(minutos)}:${dosDigitos(segundos)}`;
}
