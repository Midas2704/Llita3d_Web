import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { crearMision } from "@/lib/misiones";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const mision = await crearMision(body);
    return NextResponse.json({ mision });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos crear la misión." }, { status: 500 });
  }
}
