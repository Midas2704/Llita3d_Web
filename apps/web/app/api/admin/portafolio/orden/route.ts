import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { reordenarPortafolio } from "@/lib/portafolio";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function PATCH(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.items || !Array.isArray(body.items)) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const trabajos = await reordenarPortafolio(body.items);
    return NextResponse.json({ trabajos });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
