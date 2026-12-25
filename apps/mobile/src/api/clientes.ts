import { apiRequest } from "./client";

export interface Cliente {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  direccion: string;
  emailVerificado: boolean;
  creadoEn: string;
}

// El backend no tiene (todavía) un endpoint de "crear cliente" para staff:
// /pedidos solo acepta un clienteEmail que ya exista (ver
// apps/api/app/api/v1/pedidos.py). Por eso la app busca sobre la lista
// completa de clientes en vez de ofrecer un buscador por query en el
// servidor.
export async function listarClientes(): Promise<Cliente[]> {
  return apiRequest<Cliente[]>("/clientes");
}

// El backend no expone nombre/teléfono en PedidoResponse (ver
// apps/api/app/schemas/comercial.py), así que la app los busca por correo
// contra la lista completa de clientes cuando los necesita (botón de
// WhatsApp en el detalle del pedido).
export async function buscarClientePorEmail(email: string): Promise<Cliente | null> {
  const clientes = await listarClientes();
  return clientes.find((c) => c.email.toLowerCase() === email.toLowerCase()) ?? null;
}
