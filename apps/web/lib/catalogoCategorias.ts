import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { CategoriaCatalogo, NuevaCategoriaCatalogo } from "./catalogoCategoriasTypes";

export type { CategoriaCatalogo, NuevaCategoriaCatalogo };

// Categorías del catálogo, gestionables desde /admin/catalogo/categorias
// (dominio COM, reemplaza el antiguo data/categorias.ts estático). Solo
// SUPERADMIN/COMERCIAL pueden listar todas (incluidas inactivas), crear,
// editar, reordenar o eliminar (ver apps/api/app/api/v1/catalogo.py).

export async function listarCategoriasPublicas(): Promise<CategoriaCatalogo[]> {
  try {
    return await apiFetch<CategoriaCatalogo[]>("/catalogo/categorias");
  } catch {
    return [];
  }
}

export async function listarCategoriasAdmin(): Promise<CategoriaCatalogo[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<CategoriaCatalogo[]>("/catalogo/categorias/admin", { token });
  } catch {
    return [];
  }
}

export async function crearCategoria(
  datos: NuevaCategoriaCatalogo,
): Promise<CategoriaCatalogo | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<CategoriaCatalogo>("/catalogo/categorias", { method: "POST", token, body: datos });
}

export async function actualizarCategoria(
  slug: string,
  datos: Partial<NuevaCategoriaCatalogo>,
): Promise<CategoriaCatalogo | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<CategoriaCatalogo>(`/catalogo/categorias/${encodeURIComponent(slug)}`, {
    method: "PUT",
    token,
    body: datos,
  });
}

export async function reordenarCategorias(
  items: { slug: string; orden: number }[],
): Promise<CategoriaCatalogo[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<CategoriaCatalogo[]>("/catalogo/categorias/orden", { method: "PATCH", token, body: { items } });
}

export async function eliminarCategoria(slug: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/catalogo/categorias/${encodeURIComponent(slug)}`, { method: "DELETE", token });
  return true;
}
