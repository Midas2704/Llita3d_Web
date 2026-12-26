import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { subirFotoStockFigura } from "@/lib/stockFiguras";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "PRODUCCION", "INVENTARIO"];

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const figura = await subirFotoStockFigura(params.id, formData);
    if (!figura) {
      return NextResponse.json({ error: "Figura no encontrada." }, { status: 404 });
    }
    return NextResponse.json({ figura });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
