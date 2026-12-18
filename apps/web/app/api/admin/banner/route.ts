import { NextResponse } from "next/server";
import { crearMensajeBannerSchema } from "@/lib/validation";
import { crearMensajeBanner } from "@/lib/marketing";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = crearMensajeBannerSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const mensaje = await crearMensajeBanner({
    texto: resultado.data.texto,
    icono: resultado.data.icono || "",
  });
  return NextResponse.json({ mensaje });
}
