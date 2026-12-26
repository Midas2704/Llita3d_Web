import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { actualizarTierSchema } from "@/lib/validation";
import { actualizarTier, eliminarTier } from "@/lib/clientes";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN"];

export async function PUT(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = actualizarTierSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const tier = await actualizarTier(params.id, {
      ...resultado.data,
      descripcion: resultado.data.descripcion ?? "",
    });
    return NextResponse.json({ tier });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  try {
    await eliminarTier(params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
