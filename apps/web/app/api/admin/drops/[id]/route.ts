import { NextResponse } from "next/server";
import { actualizarDropSchema } from "@/lib/validation";
import { actualizarDrop, eliminarDrop } from "@/lib/drops";
import { obtenerSesionStaff } from "@/lib/session";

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

  const resultado = actualizarDropSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const drop = await actualizarDrop(params.id, resultado.data);
  if (!drop) {
    return NextResponse.json({ error: "Drop no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ drop });
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const eliminado = await eliminarDrop(params.id);
  if (!eliminado) {
    return NextResponse.json({ error: "Drop no encontrado." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
