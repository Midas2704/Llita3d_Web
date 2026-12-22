import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiClient";
import { eliminarFotoReferenciaTrabajo, subirFotoReferenciaTrabajo } from "@/lib/portafolio";
import { obtenerSesionStaff } from "@/lib/session";

type Params = { params: { id: string } };

const ROLES_PERMITIDOS = ["SUPERADMIN", "COMERCIAL", "MARKETING"];

export async function PUT(request: Request, { params }: Params) {
  const sesion = await obtenerSesionStaff();
  if (!sesion || !ROLES_PERMITIDOS.includes(sesion.rol)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  try {
    const trabajo = await subirFotoReferenciaTrabajo(params.id, formData);
    return NextResponse.json({ trabajo });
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
    const trabajo = await eliminarFotoReferenciaTrabajo(params.id);
    return NextResponse.json({ trabajo });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
