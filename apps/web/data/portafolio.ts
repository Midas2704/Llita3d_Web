export type TrabajoPortafolio = {
  slug: string;
  titulo: string;
  categoria: "deportivo" | "corporativo" | "especial";
  descripcion: string;
  imagenes: string[];
};

// Contenido de prueba para la galería de trabajos realizados (RF-WEB-POR-001..005).
// No incluye datos de clientes; solo fotos y descripción autorizadas para difusión pública.
export const trabajosPortafolio: TrabajoPortafolio[] = [
  {
    slug: "medallas-maraton-santiago",
    titulo: "Medallas para maratón local",
    categoria: "deportivo",
    descripcion: "300 medallas personalizadas para una carrera de 10K, con grabado de logo del evento.",
    imagenes: ["portafolio-deportivo-1"],
  },
  {
    slug: "trofeos-torneo-futbol",
    titulo: "Trofeos para torneo de fútbol amateur",
    categoria: "deportivo",
    descripcion: "Set de trofeos para primer, segundo y tercer lugar de un torneo barrial.",
    imagenes: ["portafolio-deportivo-2"],
  },
  {
    slug: "merchandising-startup-tech",
    titulo: "Merchandising para lanzamiento de startup",
    categoria: "corporativo",
    descripcion: "Llaveros y pins personalizados entregados en el evento de lanzamiento de una startup.",
    imagenes: ["portafolio-corporativo-1"],
  },
  {
    slug: "llaveros-nfc-restaurante",
    titulo: "Llaveros NFC para restaurante",
    categoria: "corporativo",
    descripcion: "Llaveros NFC que enlazan directamente a la carta digital de un restaurante.",
    imagenes: ["portafolio-corporativo-2"],
  },
  {
    slug: "figura-decorativa-cumpleanos",
    titulo: "Figura decorativa para cumpleaños temático",
    categoria: "especial",
    descripcion: "Pieza decorativa a medida diseñada para una fiesta temática.",
    imagenes: ["portafolio-especial-1"],
  },
];

export function getTrabajo(slug: string) {
  return trabajosPortafolio.find((t) => t.slug === slug);
}
