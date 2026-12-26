import { NextResponse } from "next/server";
import { listarMovimientosStockFigura } from "@/lib/stockFiguras";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "PRODUCCION", "INVENTARIO"];

export async function GET(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const movimientos = await listarMovimientosStockFigura(params.id);
  return NextResponse.json({ movimientos });
}
