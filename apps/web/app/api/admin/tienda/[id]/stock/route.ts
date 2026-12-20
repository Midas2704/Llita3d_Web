import { NextResponse } from "next/server";
import { stockTiendaSchema } from "@/lib/validation";
import { actualizarProductoTienda } from "@/lib/tienda";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

// Edición rápida de stock desde /admin/tienda, sin pasar por
// productoTiendaSchema (que exige todos los campos del producto para
// editarlo). Mismo patrón que la ruta "visible".
export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = stockTiendaSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const producto = await actualizarProductoTienda(params.id, { stock: resultado.data.stock });
  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ producto });
}
