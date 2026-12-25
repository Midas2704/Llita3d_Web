import { NextResponse } from "next/server";
import { configuracionGlobalSchema } from "@/lib/validation";
import { actualizarConfiguracionGlobal, obtenerConfiguracionGlobal } from "@/lib/configuracionGlobal";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const configuracion = await obtenerConfiguracionGlobal();
  return NextResponse.json({ configuracion });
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

  const resultado = configuracionGlobalSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const configuracion = await actualizarConfiguracionGlobal(resultado.data);
  return NextResponse.json({ configuracion });
}
