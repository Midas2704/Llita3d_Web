import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { agregarImagenHero, reordenarImagenesHero } from "@/lib/marca";
import { obtenerSesionStaff } from "@/lib/session";

const ROLES_PERMITIDOS = ["SUPERADMIN"];

export async function POST(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const configuracion = await agregarImagenHero(formData);
    return NextResponse.json({ configuracion });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

export async function PUT(request: Request) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.imagenesHero)) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const configuracion = await reordenarImagenesHero(body.imagenesHero);
    return NextResponse.json({ configuracion });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
