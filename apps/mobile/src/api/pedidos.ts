import { apiRequest } from "./client";
import type { EstadoPedido, Pedido } from "../types";

export async function listarPedidos(): Promise<Pedido[]> {
  return apiRequest<Pedido[]>("/pedidos");
}

export async function obtenerPedido(id: string): Promise<Pedido> {
  return apiRequest<Pedido>(`/pedidos/${id}`);
}

export interface CrearPedidoInput {
  clienteEmail: string;
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
}

export async function crearPedido(input: CrearPedidoInput): Promise<Pedido> {
  return apiRequest<Pedido>("/pedidos", { method: "POST", body: input });
}

export interface ActualizarEstadoInput {
  estado: EstadoPedido;
  total?: number;
  nota?: string;
}

export async function actualizarEstadoPedido(id: string, input: ActualizarEstadoInput): Promise<Pedido> {
  return apiRequest<Pedido>(`/pedidos/${id}/estado`, { method: "PATCH", body: input });
}
