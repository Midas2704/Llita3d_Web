export type Producto = {
  slug: string;
  nombre: string;
  categoriaSlug: string;
  descripcion: string;
  especificaciones: string[];
  personalizacion: string[];
  colores: string[];
  precioDesde: number; // CLP
  precioOriginal?: number | null;
  descuentoPct?: number | null;
  descuentoVolumen: string;
  plazoEstimado: string;
  pesoBaseGramos?: number | null;
  imagenes: string[]; // ids de placeholder
  destacado?: boolean;
  visible?: boolean;
};

// Datos de ejemplo (contenido de prueba) para probar el catálogo y la ficha de producto.
// Los precios y plazos reales dependen de reglas de negocio aún no resueltas (ver RN pendientes).
export const productos: Producto[] = [
  {
    slug: "medalla-circular-deportiva",
    nombre: "Medalla circular deportiva",
    categoriaSlug: "medallas",
    descripcion: "Medalla circular en PLA/PETG con grabado de logo o texto, ideal para maratones y torneos.",
    especificaciones: ["Diámetro 6-8 cm", "Espesor 4-5 mm", "Incluye cinta"],
    personalizacion: ["Logo o texto grabado", "Diseño a doble cara", "Numeración individual"],
    colores: ["Dorado", "Plateado", "Bronce", "Multicolor"],
    precioDesde: 1500,
    descuentoVolumen: "Desde 50 unidades: 10% dto. Desde 100 unidades: 18% dto.",
    plazoEstimado: "5-8 días hábiles",
    imagenes: ["medalla-1", "medalla-2"],
  },
  {
    slug: "trofeo-copa-personalizada",
    nombre: "Trofeo copa personalizada",
    categoriaSlug: "trofeos",
    descripcion: "Trofeo tipo copa con base grabada, diseño exclusivo para tu evento o empresa.",
    especificaciones: ["Alto 15-30 cm", "Base de madera o PLA", "Placa grabable"],
    personalizacion: ["Forma de copa o figura libre", "Placa con texto", "Color a elección"],
    colores: ["Dorado", "Plateado", "Negro mate", "Natural"],
    precioDesde: 8000,
    descuentoVolumen: "Desde 10 unidades: 8% dto.",
    plazoEstimado: "7-10 días hábiles",
    imagenes: ["trofeo-1", "trofeo-2"],
  },
  {
    slug: "llavero-logo-empresa",
    nombre: "Llavero con logo de empresa",
    categoriaSlug: "llaveros",
    descripcion: "Llavero resistente con el logo de tu marca, perfecto para regalos corporativos.",
    especificaciones: ["Tamaño 4-6 cm", "Argolla incluida", "Múltiples colores en una pieza"],
    personalizacion: ["Logo o silueta personalizada", "Texto grabado"],
    colores: ["Negro", "Blanco", "Rojo", "Azul", "A elección"],
    precioDesde: 1200,
    descuentoVolumen: "Desde 50 unidades: 15% dto.",
    plazoEstimado: "3-5 días hábiles",
    imagenes: ["llavero-1"],
  },
  {
    slug: "llavero-nfc-digital",
    nombre: "Llavero NFC digital",
    categoriaSlug: "llaveros",
    descripcion: "Llavero con chip NFC programable para compartir contacto, Instagram o menú digital con un toque.",
    especificaciones: ["Chip NFC reprogramable", "Tamaño 4-5 cm", "Resistente al uso diario"],
    personalizacion: ["Diseño exterior a medida", "Programación del enlace incluida"],
    colores: ["Negro", "Blanco", "Transparente"],
    precioDesde: 4500,
    descuentoVolumen: "Desde 20 unidades: 10% dto.",
    plazoEstimado: "5-7 días hábiles",
    imagenes: ["llavero-nfc-1"],
  },
  {
    slug: "pin-metalico-personalizado",
    nombre: "Pin personalizado",
    categoriaSlug: "pins",
    descripcion: "Pin pequeño y liviano, ideal para eventos, uniformes y merchandising.",
    especificaciones: ["Tamaño 2-4 cm", "Broche de mariposa incluido"],
    personalizacion: ["Forma y color a medida", "Logo o ilustración propia"],
    colores: ["A elección"],
    precioDesde: 900,
    descuentoVolumen: "Desde 100 unidades: 20% dto.",
    plazoEstimado: "4-6 días hábiles",
    imagenes: ["pin-1"],
  },
  {
    slug: "posavasos-set-x4",
    nombre: "Set de posavasos x4",
    categoriaSlug: "posavasos",
    descripcion: "Set de 4 posavasos personalizados, ideales para el hogar o como regalo.",
    especificaciones: ["Diámetro 10 cm", "Set de 4 unidades"],
    personalizacion: ["Diseño individual por posavasos", "Texto o imagen"],
    colores: ["A elección por unidad"],
    precioDesde: 6000,
    descuentoVolumen: "Desde 10 sets: 10% dto.",
    plazoEstimado: "4-6 días hábiles",
    imagenes: ["posavasos-1"],
  },
  {
    slug: "soporte-celular-escritorio",
    nombre: "Soporte de escritorio para celular",
    categoriaSlug: "escritorio",
    descripcion: "Soporte estable para celular, personalizable con logo o diseño.",
    especificaciones: ["Compatible con la mayoría de celulares", "Base antideslizante"],
    personalizacion: ["Color a elección", "Grabado de logo o nombre"],
    colores: ["Negro", "Blanco", "A elección"],
    precioDesde: 3500,
    descuentoVolumen: "Desde 20 unidades: 12% dto.",
    plazoEstimado: "4-6 días hábiles",
    imagenes: ["soporte-1"],
  },
  {
    slug: "pack-corporativo-merchandising",
    nombre: "Pack corporativo de merchandising",
    categoriaSlug: "packs",
    descripcion: "Pack de productos personalizados con la identidad de tu marca para eventos y regalos corporativos.",
    especificaciones: ["Combinación de productos a elección", "Empaque incluido"],
    personalizacion: ["Logo corporativo", "Combinación de productos del catálogo"],
    colores: ["Según paleta de marca"],
    precioDesde: 15000,
    descuentoVolumen: "Cotización por volumen según cantidad de empresas/eventos.",
    plazoEstimado: "A definir según alcance",
    imagenes: ["corporativo-1"],
  },
  {
    slug: "proyecto-personalizado",
    nombre: "Proyecto personalizado",
    categoriaSlug: "proyectos",
    descripcion: "¿Tienes una idea distinta a nuestro catálogo? Cuéntanos tu proyecto y te enviamos una cotización a medida.",
    especificaciones: ["Depende del proyecto"],
    personalizacion: ["Totalmente a medida"],
    colores: ["A definir"],
    precioDesde: 0,
    descuentoVolumen: "A definir según proyecto.",
    plazoEstimado: "A definir según proyecto",
    imagenes: ["personalizado-1"],
  },
];

export function getProductosPorCategoria(categoriaSlug: string) {
  return productos.filter((p) => p.categoriaSlug === categoriaSlug);
}

export function getProducto(slug: string) {
  return productos.find((p) => p.slug === slug);
}
