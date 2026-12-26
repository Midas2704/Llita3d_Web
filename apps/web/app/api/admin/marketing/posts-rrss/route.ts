import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { crearPostRrss, listarPostsRrss } from "@/lib/postsRrss";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN", "MARKETING"];

export async function GET() {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const posts = await listarPostsRrss();
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.fechaProgramada || !body?.texto) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const post = await crearPostRrss({
      fechaProgramada: body.fechaProgramada,
      redSocial: body.redSocial ?? "TODAS",
      texto: body.texto,
      fotoUrl: body.fotoUrl ?? null,
      estado: body.estado ?? "BORRADOR",
    });
    return NextResponse.json({ post });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
