import { NextResponse } from "next/server";
import { actualizarRetiroSchema } from "@/lib/validation";
import { actualizarRetiro } from "@/lib/retiros";
import { obtenerSesionStaff } from "@/lib/session";
import { ApiError } from "@/lib/apiClient";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function PUT(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarRetiroSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const retiro = await actualizarRetiro(params.id, resultado.data);
    return NextResponse.json({ retiro });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 409;
    const mensaje = error instanceof Error ? error.message : "No pudimos actualizar el retiro.";
    return NextResponse.json({ error: mensaje }, { status });
  }
}
