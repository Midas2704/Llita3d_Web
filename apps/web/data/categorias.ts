export type Categoria = {
  slug: string;
  nombre: string;
  descripcion: string;
};

// Catálogo base según RF-WEB-CAT-001..009 (categorías aprobadas en la especificación).
export const categorias: Categoria[] = [
  { slug: "medallas", nombre: "Medallas", descripcion: "Medallas personalizadas para eventos deportivos y competencias." },
  { slug: "trofeos", nombre: "Trofeos", descripcion: "Trofeos a medida para premiaciones y reconocimientos." },
  { slug: "llaveros-tradicionales", nombre: "Llaveros tradicionales", descripcion: "Llaveros personalizados con logos, nombres o diseños propios." },
  { slug: "llaveros-nfc", nombre: "Llaveros NFC", descripcion: "Llaveros con chip NFC para compartir contacto, redes o menús digitales." },
  { slug: "pins", nombre: "Pins", descripcion: "Pins personalizados para marcas, equipos y eventos." },
  { slug: "posavasos", nombre: "Posavasos", descripcion: "Posavasos personalizados individuales o en sets." },
  { slug: "soportes-celulares", nombre: "Soportes para celulares", descripcion: "Soportes de escritorio para celulares, personalizables." },
  { slug: "corporativos", nombre: "Productos corporativos", descripcion: "Merchandising y regalos corporativos con tu marca." },
  { slug: "personalizados", nombre: "Otros proyectos personalizados", descripcion: "¿Tienes una idea distinta? Cotiza tu proyecto a medida." },
];

export function getCategoria(slug: string) {
  return categorias.find((c) => c.slug === slug);
}
