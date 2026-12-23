import { NextResponse } from "next/server";
import { actualizarFotoAdmin } from "@/lib/ugc";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.visible !== "boolean") {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const foto = await actualizarFotoAdmin(params.id, { visible: body.visible });
  if (!foto) {
    return NextResponse.json({ error: "Foto no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ foto });
}
