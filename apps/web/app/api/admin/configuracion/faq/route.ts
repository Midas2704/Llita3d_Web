import { NextResponse } from "next/server";
import { crearPreguntaFaqSchema } from "@/lib/validation";
import { crearPreguntaFaq, listarFaqAdmin } from "@/lib/faq";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const preguntas = await listarFaqAdmin();
  return NextResponse.json({ preguntas });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearPreguntaFaqSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const pregunta = await crearPreguntaFaq(resultado.data);
  return NextResponse.json({ pregunta });
}
