import { NextResponse } from "next/server";
import { obtenerRankingPuntos } from "@/lib/puntos";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "CRM"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const ranking = await obtenerRankingPuntos();
  return NextResponse.json({ ranking });
}
