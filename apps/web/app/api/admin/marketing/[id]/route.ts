import { NextResponse } from "next/server";
import { actualizarCampanaSchema } from "@/lib/validation";
import { actualizarCampana, obtenerCampana } from "@/lib/marketing";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const existente = await obtenerCampana(params.id);
  if (!existente) {
    return NextResponse.json({ error: "Campaña no encontrada." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarCampanaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const campana = await actualizarCampana(params.id, resultado.data);
  return NextResponse.json({ campana });
}
