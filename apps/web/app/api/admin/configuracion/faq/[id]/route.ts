import { NextResponse } from "next/server";
import { actualizarPreguntaFaqSchema } from "@/lib/validation";
import { actualizarPreguntaFaq, eliminarPreguntaFaq } from "@/lib/faq";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarPreguntaFaqSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const pregunta = await actualizarPreguntaFaq(params.id, resultado.data);
  if (!pregunta) {
    return NextResponse.json({ error: "Pregunta no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ pregunta });
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  await eliminarPreguntaFaq(params.id);
  return new NextResponse(null, { status: 204 });
}
