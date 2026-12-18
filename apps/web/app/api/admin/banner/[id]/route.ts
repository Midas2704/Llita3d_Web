import { NextResponse } from "next/server";
import { actualizarMensajeBannerSchema } from "@/lib/validation";
import { actualizarMensajeBanner, eliminarMensajeBanner } from "@/lib/marketing";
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

  const resultado = actualizarMensajeBannerSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const mensaje = await actualizarMensajeBanner(params.id, resultado.data);
  if (!mensaje) {
    return NextResponse.json({ error: "Mensaje no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ mensaje });
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  await eliminarMensajeBanner(params.id);
  return new NextResponse(null, { status: 204 });
}
