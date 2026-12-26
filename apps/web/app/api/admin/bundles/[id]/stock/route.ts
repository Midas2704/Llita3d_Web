import { NextResponse } from "next/server";
import { stockBundleSchema } from "@/lib/validation";
import { actualizarBundle } from "@/lib/bundles";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

// Edición rápida de stock desde /admin/bundles, sin pasar por bundleSchema
// (que exige todos los campos del pack para editarlo). Mismo patrón que la
// ruta de stock de /admin/tienda.
export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = stockBundleSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const bundle = await actualizarBundle(params.id, { stock: resultado.data.stock });
  if (!bundle) {
    return NextResponse.json({ error: "Pack no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ bundle });
}
