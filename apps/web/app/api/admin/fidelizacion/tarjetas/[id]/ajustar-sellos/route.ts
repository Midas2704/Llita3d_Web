import { NextResponse } from "next/server";
import { ajustarSellosFidelizacionSchema } from "@/lib/validation";
import { ajustarSellos } from "@/lib/fidelizacion";
import { ApiError } from "@/lib/apiClient";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN"];

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = ajustarSellosFidelizacionSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const tarjeta = await ajustarSellos(params.id, resultado.data.delta, resultado.data.nota);
    return NextResponse.json({ tarjeta });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "No pudimos ajustar los sellos." }, { status: 500 });
  }
}
