import { NextResponse } from "next/server";
import { actualizarProducto } from "@/lib/catalogo";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { slug: string } };

// Toggle rápido de "mostrar en home" desde /admin/catalogo, sin pasar por
// productoSchema (que exige todos los campos del producto para editarlo).
export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.destacado !== "boolean") {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const producto = await actualizarProducto(params.slug, { destacado: body.destacado });
  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ producto });
}
