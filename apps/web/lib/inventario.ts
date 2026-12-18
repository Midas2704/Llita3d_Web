import { leerColeccion, escribirColeccion } from "./store";
import { MATERIALES_FILAMENTO, type ItemInventario, type MaterialFilamento } from "./estadosInventario";

export { MATERIALES_FILAMENTO };
export type { ItemInventario, MaterialFilamento };

// Inventario de filamentos del módulo Taller/Inventario (E04), con almacenamiento
// temporal en archivo local mientras no exista el backend FastAPI/Postgres de
// Inventario (rol INVENTARIO, ver apps/api/app/models/rbac.py). Sin backend real
// aún, igual que CRM (E03) y Taller: ver lib/store.ts.
const ARCHIVO = "inventario.json";

const SEMILLA: ItemInventario[] = [
  {
    id: "inv-4001",
    nombre: "PLA Dorado",
    color: "Dorado",
    colorHex: "#D4AF37",
    marca: "Bambu Lab",
    material: "PLA",
    cantidadGramos: 1800,
    stockMinimoGramos: 500,
    actualizadoEn: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "inv-4002",
    nombre: "PETG Negro",
    color: "Negro",
    colorHex: "#1A1A1A",
    marca: "Bambu Lab",
    material: "PETG",
    cantidadGramos: 300,
    stockMinimoGramos: 500,
    actualizadoEn: "2026-12-12T15:00:00.000Z",
  },
  {
    id: "inv-4003",
    nombre: "TPU Transparente",
    color: "Transparente",
    colorHex: "#E8E8E8",
    marca: "eSun",
    material: "TPU",
    cantidadGramos: 950,
    stockMinimoGramos: 300,
    actualizadoEn: "2026-12-14T09:00:00.000Z",
  },
];

export async function listarInventario(): Promise<ItemInventario[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerItemInventario(id: string): Promise<ItemInventario | undefined> {
  const items = await listarInventario();
  return items.find((i) => i.id === id);
}

export function stockBajo(item: ItemInventario): boolean {
  return item.cantidadGramos <= item.stockMinimoGramos;
}

export async function crearItemInventario(datos: {
  nombre: string;
  color: string;
  colorHex: string;
  marca: string;
  material: MaterialFilamento;
  cantidadGramos: number;
  stockMinimoGramos: number;
}): Promise<ItemInventario> {
  const items = await listarInventario();
  const nuevo: ItemInventario = {
    id: `inv-${Date.now()}`,
    nombre: datos.nombre,
    color: datos.color,
    colorHex: datos.colorHex,
    marca: datos.marca,
    material: datos.material,
    cantidadGramos: datos.cantidadGramos,
    stockMinimoGramos: datos.stockMinimoGramos,
    actualizadoEn: new Date().toISOString(),
  };
  items.push(nuevo);
  await escribirColeccion(ARCHIVO, items);
  return nuevo;
}

export async function ajustarStockInventario(
  id: string,
  deltaGramos: number,
): Promise<ItemInventario | undefined> {
  const items = await listarInventario();
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) return undefined;
  const item = items[idx];
  item.cantidadGramos = Math.max(0, item.cantidadGramos + deltaGramos);
  item.actualizadoEn = new Date().toISOString();
  await escribirColeccion(ARCHIVO, items);
  return item;
}
