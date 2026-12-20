// Tipos de las categorías del catálogo, seguros para usar desde componentes
// cliente: no importa next/headers (lib/session.ts), así que no rompe el
// bundle del navegador. Ver apps/api/app/models/catalogo.py (dominio COM).
export type CategoriaCatalogo = {
  slug: string;
  nombre: string;
  descripcion: string;
  orden: number;
  activa: boolean;
};

export type NuevaCategoriaCatalogo = {
  nombre: string;
  descripcion: string;
  activa: boolean;
};
