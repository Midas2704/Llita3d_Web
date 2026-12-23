import { apiRequest, apiRequestFormData } from "./client";
import type { EstadoPedido, Pedido } from "../types";

export interface ArchivoComprobante {
  uri: string;
  nombre: string;
  tipoMime: string;
}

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

function formDataComprobante(comprobante: ArchivoComprobante, nota?: string): FormData {
  const formData = new FormData();
  // React Native acepta este objeto "parecido a File" para multipart; no
  // existe un tipo File real en el runtime nativo.
  formData.append("comprobante", {
    uri: comprobante.uri,
    name: comprobante.nombre,
    type: comprobante.tipoMime,
  } as unknown as Blob);
  if (nota) formData.append("nota", nota);
  return formData;
}

export async function confirmarPagoPedido(
  id: string,
  comprobante: ArchivoComprobante,
  nota?: string,
): Promise<Pedido> {
  return apiRequestFormData<Pedido>(`/pedidos/${id}/confirmar-pago`, formDataComprobante(comprobante, nota));
}

export async function registrarPagoManual(
  id: string,
  monto: number,
  comprobante: ArchivoComprobante,
  nota?: string,
): Promise<Pedido> {
  const formData = formDataComprobante(comprobante, nota);
  formData.append("monto", String(monto));
  return apiRequestFormData<Pedido>(`/pedidos/${id}/pagos/manual`, formData);
}
