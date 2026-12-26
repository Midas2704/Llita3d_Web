// Tipos de favoritos seguros para usar desde componentes cliente (igual que
// lib/portafolioCliente.ts): sin imports de next/headers.
export type ItemFavoritoTipo = "producto" | "tienda" | "portafolio";

export type Favorito = {
  itemTipo: ItemFavoritoTipo;
  itemId: string;
  nombre: string;
  imagenUrl: string | null;
  precio: number | null;
  slugOrId: string;
  disponible: boolean;
  creadoEn: string;
};
