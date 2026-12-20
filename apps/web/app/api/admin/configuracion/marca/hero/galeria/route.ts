import { NextResponse } from "next/server";
import { listarProductos } from "@/lib/catalogo";
import { listarPortafolioPublico, urlImagenPortafolio } from "@/lib/portafolio";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN"];

// Miniaturas de fotos ya existentes en el catálogo y el portafolio, para
// que el admin pueda elegir una como portada sin volver a subirla. Las
// fotos de catálogo hoy se guardan embebidas (data URL); se devuelven tal
// cual, el selector las muestra igual que una imagen subida.
export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const [productos, portafolio] = await Promise.all([
    listarProductos().catch(() => []),
    listarPortafolioPublico().catch(() => []),
  ]);

  const deCatalogo = productos
    .filter((p) => p.imagenes.length > 0 && p.imagenes[0].startsWith("data:"))
    .map((p) => ({ url: p.imagenes[0], alt: p.nombre, origen: "catalogo" as const }));

  const dePortafolio = portafolio.map((t) => ({
    url: urlImagenPortafolio(t.imagenUrl),
    alt: t.titulo,
    origen: "portafolio" as const,
  }));

  return NextResponse.json({ catalogo: deCatalogo, portafolio: dePortafolio });
}
