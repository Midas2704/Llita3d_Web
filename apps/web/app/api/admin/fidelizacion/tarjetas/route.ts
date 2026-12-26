import { NextResponse } from "next/server";
import { listarTarjetasAdmin } from "@/lib/fidelizacion";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function GET(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const soloConPendientes = searchParams.get("conPendientes") === "true";
  const tarjetas = await listarTarjetasAdmin(soloConPendientes);
  return NextResponse.json({ tarjetas });
}
