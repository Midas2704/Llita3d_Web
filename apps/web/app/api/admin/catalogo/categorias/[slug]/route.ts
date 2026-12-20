import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { actualizarCategoria, eliminarCategoria } from "@/lib/catalogoCategorias";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { slug: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL"];

export async function PUT(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const categoria = await actualizarCategoria(params.slug, body);
    return NextResponse.json({ categoria });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message, issues: error.issues }, { status: error.status });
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
    await eliminarCategoria(params.slug);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
