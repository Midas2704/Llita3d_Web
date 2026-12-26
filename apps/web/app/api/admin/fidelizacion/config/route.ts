import { NextResponse } from "next/server";
import { configFidelizacionSchema } from "@/lib/validation";
import { actualizarConfigFidelizacion, obtenerConfigFidelizacionAdmin } from "@/lib/fidelizacion";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const configuracion = await obtenerConfigFidelizacionAdmin();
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

  const resultado = configFidelizacionSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const configuracion = await actualizarConfigFidelizacion(resultado.data);
  return NextResponse.json({ configuracion });
}
