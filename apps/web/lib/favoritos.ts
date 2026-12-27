import { apiFetch } from "./apiClient";
import { obtenerTokenCliente } from "./session";
import type { Favorito, ItemFavoritoTipo } from "./favoritosCliente";

export type { Favorito, ItemFavoritoTipo } from "./favoritosCliente";

export async function listarFavoritos(): Promise<Favorito[]> {
  const token = await obtenerTokenCliente();
  if (!token) return [];
  try {
    return await apiFetch<Favorito[]>("/favoritos", { token });
  } catch {
    return [];
  }
}

export async function agregarFavorito(itemTipo: ItemFavoritoTipo, itemId: string): Promise<Favorito> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<Favorito>("/favoritos", { method: "POST", token, body: { itemTipo, itemId } });
}

export async function quitarFavorito(itemTipo: ItemFavoritoTipo, itemId: string): Promise<void> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("No autenticado.");
  await apiFetch<void>(`/favoritos/${itemTipo}/${encodeURIComponent(itemId)}`, { method: "DELETE", token });
}
