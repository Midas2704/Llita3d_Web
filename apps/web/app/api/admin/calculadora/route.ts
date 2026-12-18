import { NextResponse } from "next/server";
import { actualizarConfiguracionCalculadoraSchema } from "@/lib/validation";
import { actualizarConfiguracionCalculadora, obtenerConfiguracionCalculadora } from "@/lib/calculadora";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "PRODUCCION"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const config = await obtenerConfiguracionCalculadora();
  if (!config) {
    return NextResponse.json({ error: "No pudimos cargar la configuración." }, { status: 502 });
  }
  return NextResponse.json({ config });
}

export async function PUT(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarConfiguracionCalculadoraSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const config = await actualizarConfiguracionCalculadora(resultado.data);
  if (!config) {
    return NextResponse.json({ error: "No pudimos guardar la configuración." }, { status: 502 });
  }
  return NextResponse.json({ config });
}
