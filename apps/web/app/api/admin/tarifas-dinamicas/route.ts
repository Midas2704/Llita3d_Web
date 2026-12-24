import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { crearTarifaDinamica } from "@/lib/tarifasDinamicas";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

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
    const tarifa = await crearTarifaDinamica(body);
    return NextResponse.json({ tarifa });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message, issues: error.issues }, { status: error.status });
    }
    throw error;
  }
}
