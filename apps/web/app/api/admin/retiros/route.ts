import { NextResponse } from "next/server";
import { listarAgendaRetiros } from "@/lib/retiros";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }
  const retiros = await listarAgendaRetiros();
  return NextResponse.json({ retiros });
}
