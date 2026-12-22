import type { MetadataRoute } from "next";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosPublico } from "@/lib/catalogo";
import { listarPortafolioPublico } from "@/lib/portafolio";
import { listarArticulosPublicos } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";

const PAGINAS_ESTATICAS: Array<{ ruta: string; prioridad: number; frecuencia: MetadataRoute.Sitemap[number]["changeFrequency"] }> = [
  { ruta: "/", prioridad: 1, frecuencia: "weekly" },
  { ruta: "/catalogo", prioridad: 0.9, frecuencia: "weekly" },
  { ruta: "/tienda", prioridad: 0.8, frecuencia: "daily" },
  { ruta: "/cotizar", prioridad: 0.8, frecuencia: "monthly" },
  { ruta: "/portafolio", prioridad: 0.7, frecuencia: "weekly" },
  { ruta: "/impresion-3d", prioridad: 0.7, frecuencia: "monthly" },
  { ruta: "/tarifas", prioridad: 0.6, frecuencia: "monthly" },
  { ruta: "/blog", prioridad: 0.6, frecuencia: "weekly" },
  { ruta: "/privacidad", prioridad: 0.3, frecuencia: "yearly" },
  { ruta: "/nosotros", prioridad: 0.5, frecuencia: "monthly" },
  { ruta: "/contacto", prioridad: 0.5, frecuencia: "monthly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [productos, portafolio, categorias, articulos] = await Promise.all([
    listarProductosPublico().catch(() => []),
    listarPortafolioPublico().catch(() => []),
    listarCategoriasPublicas().catch(() => []),
    listarArticulosPublicos().catch(() => []),
  ]);

  const estaticas: MetadataRoute.Sitemap = PAGINAS_ESTATICAS.map(({ ruta, prioridad, frecuencia }) => ({
    url: `${SITE_URL}${ruta}`,
    changeFrequency: frecuencia,
    priority: prioridad,
  }));

  const categoriasSitemap: MetadataRoute.Sitemap = categorias.map((categoria) => ({
    url: `${SITE_URL}/catalogo/${categoria.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const productosSitemap: MetadataRoute.Sitemap = productos.map((producto) => ({
    url: `${SITE_URL}/producto/${producto.slug}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const portafolioSitemap: MetadataRoute.Sitemap = portafolio.map((trabajo) => ({
    url: `${SITE_URL}/portafolio/${trabajo.id}`,
    lastModified: trabajo.actualizadoEn,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  const blogSitemap: MetadataRoute.Sitemap = articulos.map((articulo) => ({
    url: `${SITE_URL}/blog/${articulo.slug}`,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...estaticas, ...categoriasSitemap, ...productosSitemap, ...portafolioSitemap, ...blogSitemap];
}
