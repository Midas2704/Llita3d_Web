import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { revisarMisionCompletada } from "@/lib/misiones";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.aprobar !== "boolean") {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const completada = await revisarMisionCompletada(id, body.aprobar, body.notaStaff);
    return NextResponse.json({ completada });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos revisar la misión." }, { status: 500 });
  }
}
