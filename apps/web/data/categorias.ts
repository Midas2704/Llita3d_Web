export type Categoria = {
  slug: string;
  nombre: string;
  descripcion: string;
};

// Categorías reales del catálogo (reemplaza las categorías de ejemplo iniciales:
// se fusionó "llaveros tradicionales"/"llaveros NFC" en una sola "Llaveros", y
// "corporativos"/"personalizados" pasaron a ser "Packs" y "Proyectos").
export const categorias: Categoria[] = [
  { slug: "medallas", nombre: "Medallas", descripcion: "Medallas personalizadas para eventos deportivos y competencias." },
  { slug: "trofeos", nombre: "Trofeos", descripcion: "Trofeos a medida para premiaciones y reconocimientos." },
  { slug: "llaveros", nombre: "Llaveros", descripcion: "Llaveros personalizados con logo de empresa o diseño libre." },
  { slug: "pins", nombre: "Pins", descripcion: "Pins personalizados para marcas, equipos y eventos." },
  { slug: "posavasos", nombre: "Posavasos", descripcion: "Sets de posavasos personalizados." },
  { slug: "escritorio", nombre: "Escritorio y hogar", descripcion: "Accesorios de escritorio y hogar personalizables." },
  { slug: "packs", nombre: "Packs", descripcion: "Packs de varios productos: corporativos, fidgets y más." },
  { slug: "proyectos", nombre: "Proyectos personalizados", descripcion: "¿Tienes una idea distinta? Cotiza tu proyecto a medida." },
];

export function getCategoria(slug: string) {
  return categorias.find((c) => c.slug === slug);
}
