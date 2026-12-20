import { NextResponse } from "next/server";
import { actualizarProductoTienda } from "@/lib/tienda";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

// Toggle rápido de "ocultar sin borrar" desde /admin/tienda, sin pasar por
// productoTiendaSchema (que exige todos los campos del producto para editarlo).
export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.visible !== "boolean") {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const producto = await actualizarProductoTienda(params.id, { visible: body.visible });
  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ producto });
}
