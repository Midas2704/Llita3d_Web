import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { eliminarFotoGaleriaEvento } from "@/lib/eventos";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string; fotoIndex: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const fotoIndex = Number(params.fotoIndex);
  if (!Number.isInteger(fotoIndex) || fotoIndex < 0) {
    return NextResponse.json({ error: "Índice inválido." }, { status: 400 });
  }

  try {
    const evento = await eliminarFotoGaleriaEvento(params.id, fotoIndex);
    return NextResponse.json({ evento });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
