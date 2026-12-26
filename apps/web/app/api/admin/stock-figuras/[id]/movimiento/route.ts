import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { registrarMovimientoStockFiguraSchema } from "@/lib/validation";
import { registrarMovimientoStockFigura } from "@/lib/stockFiguras";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "PRODUCCION", "INVENTARIO"];

export async function POST(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = registrarMovimientoStockFiguraSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const figura = await registrarMovimientoStockFigura(params.id, {
      tipo: resultado.data.tipo,
      cantidad: resultado.data.cantidad,
      motivo: resultado.data.motivo || undefined,
      pedidoId: resultado.data.pedidoId || undefined,
    });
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
