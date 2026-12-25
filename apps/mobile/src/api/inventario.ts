import { apiRequest } from "./client";

export interface ItemInventario {
  id: string;
  nombre: string;
  color: string;
  colorHex: string;
  marca: string;
  material: string;
  cantidadGramos: number;
  stockMinimoGramos: number;
  actualizadoEn: string;
}

export async function listarInventario(): Promise<ItemInventario[]> {
  return apiRequest<ItemInventario[]>("/inventario");
}
