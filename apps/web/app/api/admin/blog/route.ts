import { NextResponse } from "next/server";
import { guardarArticuloBlogSchema } from "@/lib/validation";
import { crearArticulo } from "@/lib/blog";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function POST(request: Request) {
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
    const articulo = await crearArticulo(resultado.data);
    return NextResponse.json({ articulo });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No pudimos crear el artículo.";
    return NextResponse.json({ error: mensaje }, { status: 409 });
  }
}
