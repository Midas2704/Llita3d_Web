import { apiFetch } from "./apiClient";
import { obtenerTokenCliente } from "./session";
import type { ItemCarrito } from "@/components/carrito/CartContext";

// Carrito guardado en el backend por cliente logueado, para sincronizarlo
// entre dispositivos. El carrito de invitado sigue viviendo solo en
// localStorage (ver CartContext.tsx); estas funciones solo se usan cuando
// hay sesión de cliente.

export async function obtenerCarritoGuardado(): Promise<ItemCarrito[]> {
  const token = await obtenerTokenCliente();
  if (!token) return [];
  return apiFetch<ItemCarrito[]>("/carrito", { token });
}

export async function guardarCarrito(items: { productoId: string; cantidad: number }[]): Promise<ItemCarrito[]> {
  const token = await obtenerTokenCliente();
  if (!token) return [];
  return apiFetch<ItemCarrito[]>("/carrito", { method: "PUT", token, body: { items } });
}
