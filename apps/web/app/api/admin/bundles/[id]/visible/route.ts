import { NextResponse } from "next/server";
import { actualizarBundle } from "@/lib/bundles";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

// Toggle rápido de "ocultar sin borrar" desde /admin/bundles, sin pasar por
// bundleSchema (que exige todos los campos del pack para editarlo).
export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.visible !== "boolean") {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const bundle = await actualizarBundle(params.id, { visible: body.visible });
  if (!bundle) {
    return NextResponse.json({ error: "Pack no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ bundle });
}
