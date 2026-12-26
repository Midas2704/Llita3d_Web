import { NextResponse } from "next/server";
import { bundleSchema } from "@/lib/validation";
import { actualizarBundle, eliminarBundle } from "@/lib/bundles";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = bundleSchema.partial().safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const bundle = await actualizarBundle(params.id, resultado.data);
  if (!bundle) {
    return NextResponse.json({ error: "Pack no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ bundle });
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const eliminado = await eliminarBundle(params.id);
  if (!eliminado) {
    return NextResponse.json({ error: "Pack no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
