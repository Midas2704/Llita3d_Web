import AsyncStorage from "@react-native-async-storage/async-storage";

// Config local (sin backend) de las impresoras del taller: cuántas unidades
// caben en una placa/lote de cada una. El Temporizador de impresión la usa
// para avisar cuántos lotes hacen falta. Los nombres por defecto coinciden
// con los que ya se usan como texto libre en OrdenTaller.impresora
// (apps/api/app/models/produccion.py no define un enum de máquinas, es un
// campo de texto, así que estos nombres son solo la semilla inicial).
export interface Maquina {
  id: string;
  nombre: string;
  capacidadPorLote: number;
}

const CLAVE = "llita3d:maquinas";

const SEMILLA: Maquina[] = [
  { id: "a1-1", nombre: "Bambu Lab A1 #1", capacidadPorLote: 4 },
  { id: "a1-2", nombre: "Bambu Lab A1 #2", capacidadPorLote: 4 },
];

export async function obtenerMaquinas(): Promise<Maquina[]> {
  const crudo = await AsyncStorage.getItem(CLAVE);
  if (!crudo) {
    await AsyncStorage.setItem(CLAVE, JSON.stringify(SEMILLA));
    return SEMILLA;
  }
  try {
    const lista = JSON.parse(crudo) as Maquina[];
    return Array.isArray(lista) && lista.length > 0 ? lista : SEMILLA;
  } catch {
    return SEMILLA;
  }
}

export async function guardarMaquinas(maquinas: Maquina[]): Promise<void> {
  await AsyncStorage.setItem(CLAVE, JSON.stringify(maquinas));
}
