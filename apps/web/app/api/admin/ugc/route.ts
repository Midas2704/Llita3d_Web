import { NextResponse } from "next/server";
import { listarFotosAdmin } from "@/lib/ugc";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const fotos = await listarFotosAdmin();
  return NextResponse.json({ fotos });
}
