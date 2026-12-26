import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { generarCaptionPortafolio } from "@/lib/portafolio";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function POST(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    const resultado = await generarCaptionPortafolio(params.id);
    return NextResponse.json(resultado);
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
