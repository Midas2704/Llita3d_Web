import { NextResponse } from "next/server";
import { actualizarPreguntaProductoSchema } from "@/lib/validation";
import { actualizarPreguntaAdmin } from "@/lib/preguntasProducto";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "ATENCION_CLIENTE"];

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarPreguntaProductoSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const pregunta = await actualizarPreguntaAdmin(params.id, resultado.data);
  if (!pregunta) {
    return NextResponse.json({ error: "Pregunta no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ pregunta });
}
