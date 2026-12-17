import { NextResponse } from "next/server";
import { generarCsvMovimientosCaja } from "@/lib/finanzas";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "FINANZAS"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const csv = await generarCsvMovimientosCaja();
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="flujo-caja-llita3d-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
