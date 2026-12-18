import { NextResponse } from "next/server";
import { actualizarTarifaEnvioSchema } from "@/lib/validation";
import { actualizarTarifaEnvio, eliminarTarifaEnvio } from "@/lib/tarifasEnvio";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "LOGISTICA"];

type Params = { params: { id: string } };

export async function PUT(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarTarifaEnvioSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const tarifa = await actualizarTarifaEnvio(params.id, resultado.data);
  if (!tarifa) {
    return NextResponse.json({ error: "Tarifa no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ tarifa });
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const eliminado = await eliminarTarifaEnvio(params.id);
  if (!eliminado) {
    return NextResponse.json({ error: "Tarifa no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
