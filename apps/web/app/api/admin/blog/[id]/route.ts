import { NextResponse } from "next/server";
import { guardarArticuloBlogSchema } from "@/lib/validation";
import { actualizarArticulo, eliminarArticulo } from "@/lib/blog";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function PUT(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const resultado = guardarArticuloBlogSchema.safeParse(body);
  if (!resultado.success) {
    return NextResponse.json(
      { error: "Revisa los campos marcados.", issues: resultado.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  try {
    const articulo = await actualizarArticulo(params.id, resultado.data);
    return NextResponse.json({ articulo });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos actualizar el artículo.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  await eliminarArticulo(params.id);
  return new NextResponse(null, { status: 204 });
}
