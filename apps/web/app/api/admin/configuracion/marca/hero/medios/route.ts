import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { listarMediosHero } from "@/lib/marca";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    const medios = await listarMediosHero();
    return NextResponse.json({ medios: medios ?? [] });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
