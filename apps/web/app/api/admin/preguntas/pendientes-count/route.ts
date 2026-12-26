import { NextResponse } from "next/server";
import { contarPreguntasPendientes } from "@/lib/preguntasProducto";
import { obtenerSesionStaff } from "@/lib/session";

// Sin esto, Next.js no detecta el uso de cookies() (indirecto, vía
// obtenerSesionStaff) y cachea esta respuesta como estática desde el build,
// devolviendo siempre el valor de cuando se compiló en vez del conteo real.
export const dynamic = "force-dynamic";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "ATENCION_CLIENTE"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ pendientes: 0 });
  }
  const pendientes = await contarPreguntasPendientes();
  return NextResponse.json({ pendientes });
}
